import os

os.environ["OMP_NUM_THREADS"] = "4"
os.environ["OPENBLAS_NUM_THREADS"] = "4"

import sys
import json
import time
from pathlib import Path

import numpy as np
import pandas as pd

from scipy.sparse import load_npz
from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from src.retrieval.candidate_engine import (
    CandidateEngine, RetrievalConfig, top_k
)

art = ROOT / "artifacts"
out = art / "production_v3_1"
model = art / "collaborative_v3_20261202_204231"

paths = list(
    (ROOT / "data/training_v3").rglob("train_binary.npz")
)
assert len(paths) == 1

data = paths[0].parent

train = load_npz(data / "train_binary.npz").tocsr()
val = load_npz(data / "validation.npz").tocsr()

song_ids = json.loads((data / "song_ids.json").read_text())

semantic_dir = art / "full_lyrics_embeddings_v1"
cross_dir = model / "crossgenre"

assert song_ids == json.loads(
    (semantic_dir / "song_ids.json").read_text()
)
assert song_ids == json.loads(
    (cross_dir / "song_ids.json").read_text()
)

semantic = np.load(
    semantic_dir / "embeddings.npy", mmap_mode="r"
)
crossgenre = np.load(
    cross_dir / "crossgenre_embeddings.npy", mmap_mode="r"
)

with np.load(model / "best_collaborative_factors.npz") as f:
    user_factors = f["user_factors"]
    item_factors = f["item_factors"]
    seen = f["seen_items"]

interests = np.load(
    out / "interest_vectors.npy", mmap_mode="r"
)
counts = np.load(out / "interest_counts.npy")
means = np.load(out / "mean_profiles.npy", mmap_mode="r")

n_users, n_songs = train.shape
support = train.getnnz(axis=0)

assert np.array_equal(seen, support > 0)
assert train.multiply(val).nnz == 0
assert user_factors.shape == (n_users, 128)
assert item_factors.shape == (n_songs, 128)
assert interests.shape == (n_users, 5, 384)
assert np.all((counts >= 1) & (counts <= 5))

catalog = pd.read_csv(
    ROOT / "data/training_v2/song_characteristics.csv",
    low_memory=False
).set_index("song_id").loc[song_ids]

genres = catalog.genre.to_numpy()

users = np.load(model / "validation_users.npy").astype(int)
assert users.min() >= 0 and users.max() < n_users
assert len(np.unique(users)) == len(users)

config = RetrievalConfig()
engine = CandidateEngine(
    semantic, crossgenre, item_factors, support, config
)

methods = [
    "ALS",
    "Hybrid single",
    "Hybrid multi",
    "Hybrid multi + cold 1",
    "Hybrid multi + cold 2"
]

discount = 1 / np.log2(np.arange(20) + 2)
coverage = {name: set() for name in methods}
records = []


def reserve_cold(ranked, cold_pool, quota, k=20):
    selected = ranked[:k].tolist()
    existing = sum(not seen[i] for i in selected)

    needed = max(0, quota - existing)

    additions = [
        int(i) for i in cold_pool if i not in selected
    ][:needed]

    # Reserve discovery slots near the end of the list.
    for item in additions:
        for pos in range(len(selected) - 1, 9, -1):
            if seen[selected[pos]]:
                selected[pos] = item
                break

    return np.asarray(selected, dtype=int)


def evaluate(uid, name, ranked, relevant, elapsed):
    hits = np.isin(ranked, relevant)
    history = train[uid].indices

    labels, freq = np.unique(
        genres[history], return_counts=True
    )
    dominant = labels[freq.argmax()]

    cold = relevant[~seen[relevant]]
    cross = relevant[genres[relevant] != dominant]

    def subset_recall(items):
        return (
            np.isin(ranked[:20], items).sum() / len(items)
            if len(items) else np.nan
        )

    ideal = discount[:min(10, len(relevant))].sum()

    coverage[name].update(ranked[:20].tolist())

    return {
        "user": uid,
        "method": name,
        "Recall@10": hits[:10].sum() / len(relevant),
        "Recall@20": hits[:20].sum() / len(relevant),
        "NDCG@10": hits[:10] @ discount[:10] / ideal,
        "HitRate@10": float(hits[:10].any()),
        "ColdRecall@20": subset_recall(cold),
        "CrossGenreRecall@20": subset_recall(cross),
        "ColdShare@20": (~seen[ranked[:20]]).mean(),
        "CrossGenreShare@20": (
            genres[ranked[:20]] != dominant
        ).mean(),
        "latency_ms": elapsed * 1000
    }


started = time.perf_counter()

print("Validation users:", len(users))
print("Catalogue:", n_songs)
print("Cold-start songs:", (~seen).sum())

with threadpool_limits(limits=4, user_api="blas"):
    for step, uid in enumerate(users, 1):
        history = train[uid].indices
        relevant = val[uid].indices

        if not len(relevant):
            continue

        eligible = seen.copy()
        eligible[history] = False

        t = time.perf_counter()
        als = top_k(
            item_factors @ user_factors[uid],
            eligible, 20
        )
        als_time = time.perf_counter() - t

        t = time.perf_counter()
        single, _, _ = engine.retrieve(
            history, means[uid], user_factors[uid]
        )
        single_time = time.perf_counter() - t

        t = time.perf_counter()
        multi, _, pools = engine.retrieve(
            history,
            interests[uid, :counts[uid]],
            user_factors[uid]
        )
        multi_time = time.perf_counter() - t

        t = time.perf_counter()
        cold1 = reserve_cold(multi, pools["cold"], 1)
        cold1_time = multi_time + time.perf_counter() - t

        t = time.perf_counter()
        cold2 = reserve_cold(multi, pools["cold"], 2)
        cold2_time = multi_time + time.perf_counter() - t

        rankings = [
            (als, als_time),
            (single, single_time),
            (multi, multi_time),
            (cold1, cold1_time),
            (cold2, cold2_time)
        ]

        for name, (ranked, elapsed) in zip(methods, rankings):
            ranked = ranked[:20]

            assert len(ranked) == 20
            assert len(np.unique(ranked)) == 20
            assert not np.isin(ranked, history).any()

            records.append(
                evaluate(uid, name, ranked, relevant, elapsed)
            )

        if step % 500 == 0:
            print(f"Evaluated {step:,}/{len(users):,}")

details = pd.DataFrame(records)

results = details.groupby("method").mean(numeric_only=True)
results = results.drop(columns="user")

results["Coverage@20"] = [
    len(coverage[name]) / n_songs for name in results.index
]

results["P95_latency_ms"] = details.groupby(
    "method"
).latency_ms.quantile(.95)

baseline = results.loc["ALS", "NDCG@10"]

results["NDCG_change_pct"] = (
    results["NDCG@10"] / baseline - 1
) * 100

results = results.sort_values("NDCG@10", ascending=False)

# Allow at most 2% relative NDCG degradation for discovery.
qualified = results[
    results["NDCG@10"] >= baseline * .98
]

discovery = qualified.sort_values(
    ["ColdRecall@20", "CrossGenreRecall@20", "NDCG@10"],
    ascending=False
).index[0]

selection = {
    "version": "3.1",
    "personalization": "ALS",
    "discovery": discovery,
    "ranking_config": vars(config),
    "maximum_relative_ndcg_drop": 0.02,
    "validation_users": int(details.user.nunique()),
    "cold_quota": {
        "Hybrid multi + cold 1": 1,
        "Hybrid multi + cold 2": 2
    }.get(discovery, 0),
    "selection_split": "validation"
}

results.to_csv(out / "retrieval_validation.csv")
details.to_parquet(
    out / "retrieval_user_metrics.parquet", index=False
)

(out / "retrieval_selection.json").write_text(
    json.dumps(selection, indent=2)
)

print("\nRanking performance")
print(results[[
    "Recall@10", "Recall@20", "NDCG@10",
    "HitRate@10", "NDCG_change_pct"
]].round(5).to_string())

print("\nDiscovery performance")
print(results[[
    "ColdRecall@20", "CrossGenreRecall@20",
    "ColdShare@20", "Coverage@20"
]].round(5).to_string())

print("\nRetrieval latency")
print(results[[
    "latency_ms", "P95_latency_ms"
]].round(2).to_string())

print("\nSelected configuration")
print(json.dumps(selection, indent=2))

print("\nRuntime:",
      round((time.perf_counter() - started) / 60, 2),
      "minutes")

print("Artifacts:", out)
