import os

os.environ["OMP_NUM_THREADS"] = "4"
os.environ["OPENBLAS_NUM_THREADS"] = "4"

import sys
import json
import time
import gc
from pathlib import Path

import numpy as np
import pandas as pd
import lightgbm as lgb

from threadpoolctl import threadpool_limits

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from src.ranking.artifact_loader import load_ranking_engine
from src.ranking.ranking_features import FEATURE_NAMES

OUT = ROOT / "artifacts/optimization_v3_2/ranker"
OUT.mkdir(parents=True, exist_ok=True)

SEED = 42
rng = np.random.default_rng(SEED)
started = time.perf_counter()

engine, validation, catalog = load_ranking_engine()

users = np.flatnonzero(validation.getnnz(axis=1) > 0)

users = rng.choice(
    users, size=min(4000, len(users)), replace=False
)

cut = int(len(users) * .80)

fit_users = users[:cut]
check_users = users[cut:]

assert not np.intersect1d(fit_users, check_users).size

print("Ranker training users:", len(fit_users))
print("Ranker validation users:", len(check_users))
print("Generating candidate features...")


def prepare(users, training=False):
    features, labels, groups, metadata = [], [], [], []

    with threadpool_limits(limits=4, user_api="blas"):
        for step, uid in enumerate(users, 1):
            candidates, x, als = engine.build(uid)

            relevant = validation[uid].indices

            y = np.isin(candidates, relevant).astype(np.int32)

            # Groups without positives cannot teach
            # the pairwise ranking objective.
            if not training or y.any():
                features.append(x)
                labels.append(y)
                groups.append(len(y))

                if not training:
                    metadata.append({
                        "user": int(uid),
                        "candidates": candidates,
                        "relevant": relevant,
                        "als": als
                    })

            if step % 800 == 0:
                print(f"Prepared {step:,}/{len(users):,}")

    return (
        np.concatenate(features),
        np.concatenate(labels),
        np.asarray(groups, dtype=np.int32),
        metadata
    )


x_train, y_train, g_train, _ = prepare(
    fit_users, training=True
)

x_val, y_val, g_val, meta = prepare(check_users)

assert g_train.sum() == len(y_train) == len(x_train)
assert g_val.sum() == len(y_val) == len(x_val)

print("Training rows:", f"{len(x_train):,}")
print("Validation rows:", f"{len(x_val):,}")
print("Training groups:", len(g_train))
print("Positive training candidates:", y_train.sum())
print("Feature count:", len(FEATURE_NAMES))

candidate_recall = np.mean([
    np.isin(m["candidates"], m["relevant"]).mean()
    if False else
    np.isin(m["relevant"], m["candidates"]).mean()
    for m in meta
])

print("Candidate recall:", round(candidate_recall, 5))

discount = 1 / np.log2(np.arange(20) + 2)


def evaluate(rankings):
    rows = []

    for ranked, m in zip(rankings, meta):
        relevant = m["relevant"]
        uid = m["user"]

        history = engine.train[uid].indices

        hits = np.isin(ranked, relevant)

        ideal = discount[:min(10, len(relevant))].sum()

        cold = relevant[~engine.seen[relevant]]

        counts = np.bincount(engine.genres[history])
        dominant = counts.argmax()

        cross = relevant[
            engine.genres[relevant] != dominant
        ]

        rows.append({
            "user": uid,
            "Recall@10": hits[:10].sum() / len(relevant),
            "Recall@20": hits[:20].sum() / len(relevant),
            "NDCG@10": hits[:10] @ discount[:10] / ideal,
            "HitRate@10": float(hits[:10].any()),
            "ColdRecall@20": (
                np.isin(ranked[:20], cold).sum() / len(cold)
                if len(cold) else np.nan
            ),
            "CrossGenreRecall@20": (
                np.isin(ranked[:20], cross).sum() / len(cross)
                if len(cross) else np.nan
            ),
            "ColdShare@20": (
                ~engine.seen[ranked[:20]]
            ).mean()
        })

    return pd.DataFrame(rows)


def rank_predictions(predictions):
    rankings = []
    offset = 0

    for size, m in zip(g_val, meta):
        scores = predictions[offset:offset + size]

        order = np.argsort(-scores, kind="stable")[:20]

        rankings.append(m["candidates"][order])

        offset += size

    return rankings


baseline = evaluate([m["als"][:20] for m in meta])

results = [{
    "model": "ALS",
    **baseline.drop(columns="user").mean().to_dict()
}]

baseline.to_csv(OUT / "als_user_metrics.csv", index=False)

configs = [
    ("Ranker-31", 31, .05, 50),
    ("Ranker-63", 63, .03, 80),
    ("Ranker-15", 15, .05, 100)
]

best_score = -np.inf
best_name = None

for name, leaves, lr, min_child in configs:
    print("\nTraining", name)

    ranker = lgb.LGBMRanker(
        objective="lambdarank",
        metric="ndcg",
        n_estimators=400,
        learning_rate=lr,
        num_leaves=leaves,
        min_child_samples=min_child,
        reg_alpha=.1,
        reg_lambda=1.0,
        colsample_bytree=.9,
        subsample=.85,
        subsample_freq=1,
        lambdarank_truncation_level=30,
        random_state=SEED,
        n_jobs=4,
        verbosity=-1
    )

    ranker.fit(
        x_train, y_train,
        group=g_train,
        eval_set=[(x_val, y_val)],
        eval_group=[g_val],
        eval_at=[10, 20],
        feature_name=FEATURE_NAMES,
        callbacks=[
            lgb.early_stopping(30, first_metric_only=True),
            lgb.log_evaluation(50)
        ]
    )

    predictions = ranker.predict(x_val)

    details = evaluate(rank_predictions(predictions))

    metrics = details.drop(columns="user").mean().to_dict()

    results.append({
        "model": name,
        "best_iteration": ranker.best_iteration_,
        **metrics
    })

    ranker.booster_.save_model(str(OUT / f"{name}.txt"))

    details.to_csv(
        OUT / f"{name}_user_metrics.csv", index=False
    )

    importance = pd.DataFrame({
        "feature": FEATURE_NAMES,
        "gain": ranker.booster_.feature_importance(
            importance_type="gain"
        )
    }).sort_values("gain", ascending=False)

    importance.to_csv(
        OUT / f"{name}_importance.csv", index=False
    )

    print(
        f"NDCG@10: {metrics['NDCG@10']:.5f} | "
        f"Recall@20: {metrics['Recall@20']:.5f} | "
        f"Cold recall: {metrics['ColdRecall@20']:.5f}"
    )

    if metrics["NDCG@10"] > best_score:
        best_score = metrics["NDCG@10"]
        best_name = name

        ranker.booster_.save_model(
            str(OUT / "best_ranker.txt")
        )

        importance.to_csv(
            OUT / "feature_importance.csv", index=False
        )

    pd.DataFrame(results).to_csv(
        OUT / "ranking_results.csv", index=False
    )

    del ranker, predictions
    gc.collect()

table = pd.DataFrame(results).set_index("model")

als_score = table.loc["ALS", "NDCG@10"]

table["NDCG_change_pct"] = (
    table["NDCG@10"] / als_score - 1
) * 100

table = table.sort_values("NDCG@10", ascending=False)

# Compare the selected ranker against ALS using paired users.
best_details = pd.read_csv(
    OUT / f"{best_name}_user_metrics.csv"
)

paired = baseline.merge(
    best_details, on="user", suffixes=("_als", "_ranker")
)

delta = (
    paired["NDCG@10_ranker"] - paired["NDCG@10_als"]
).to_numpy()

bootstrap = np.array([
    rng.choice(delta, len(delta), replace=True).mean()
    for _ in range(2000)
])

lower, upper = np.percentile(bootstrap, [2.5, 97.5])

# Conservative release decision.
selected = (
    best_name if best_score > als_score and lower > 0
    else "ALS"
)

selection = {
    "version": "3.2",
    "personalization": selected,
    "best_learned_ranker": best_name,
    "crossgenre_encoder": "crossgenre_finetuned.npy",
    "features": FEATURE_NAMES,
    "training_users": len(fit_users),
    "effective_training_groups": len(g_train),
    "validation_users": len(check_users),
    "candidate_recall": float(candidate_recall),
    "als_ndcg": float(als_score),
    "ranker_ndcg": float(best_score),
    "ndcg_difference_ci": [float(lower), float(upper)],
    "test_used_for_training": False,
    "evaluation": "ranker_development_validation"
}

(OUT / "selection.json").write_text(
    json.dumps(selection, indent=2)
)

np.savez(
    OUT / "user_split.npz",
    train=fit_users,
    validation=check_users
)

table.to_csv(OUT / "ranking_results.csv")

print("\nFINAL RANKING COMPARISON")
print(table.round(5).to_string())

print("\nFEATURE IMPORTANCE")
print(pd.read_csv(
    OUT / "feature_importance.csv"
).head(10).to_string(index=False))

print("\nPRODUCTION SELECTION")
print(json.dumps(selection, indent=2))

print("\nRuntime:", round(
    (time.perf_counter() - started) / 60, 2
), "minutes")

print("Artifacts:", OUT)
print("LambdaMART training complete.")
