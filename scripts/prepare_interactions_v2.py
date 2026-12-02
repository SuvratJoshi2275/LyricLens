import sys
import json
from pathlib import Path

import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]

sys.path.insert(0, str(ROOT / "src/evaluation"))

from preprocess import split_interactions_by_user

DATA = ROOT / "data/training_v2"
CATALOG = ROOT / "data/catalogue_v2"
OUT = DATA / "pilot"

SEED = 42
N_USERS = 200
N_POSITIVES = 20
VALIDATION_RATIO = 0.2

rng = np.random.default_rng(SEED)

AUDIO = [
    "danceability", "energy", "loudness",
    "speechiness", "acousticness",
    "instrumentalness", "liveness",
    "valence", "tempo"
]

print("Loading song features...")

songs = pd.read_csv(DATA / "song_characteristics.csv")

ids = json.loads(
    (CATALOG / "song_ids.json").read_text()
)

vectors = np.load(
    CATALOG / "embeddings.npy",
    mmap_mode="r",
    allow_pickle=False
)

assert songs.song_id.tolist() == ids
assert vectors.shape == (len(songs), 384)

genres = sorted(songs.genre.unique())
assert len(genres) == 16

genre_values = songs.genre.to_numpy()

genre_indices = {
    g: np.flatnonzero(genre_values == g)
    for g in genres
}

popularity = songs.effective_popularity.to_numpy(
    dtype=np.float32
)

records = []

print("Generating synthetic positive interactions...")

for uid in range(N_USERS):

    # Ensure every genre receives primary listeners.
    primary = genres[uid % len(genres)]

    remaining = [g for g in genres if g != primary]

    n_extra = int(rng.integers(0, 3))

    preferred = [primary] + rng.choice(
        remaining,
        size=n_extra,
        replace=False
    ).tolist()

    pool = np.concatenate([
        genre_indices[g] for g in preferred
    ])

    anchor = int(rng.choice(pool))

    semantic = vectors[pool] @ vectors[anchor]

    pop_bias = float(rng.uniform(-1, 1))

    pop_weight = (
        (popularity[pool] + 10) / 110
    ) ** pop_bias

    weights = np.exp(
        (semantic - semantic.max()) / 0.35
    ) * pop_weight

    weights /= weights.sum()

    n_preferred = 18

    chosen = rng.choice(
        pool,
        size=n_preferred,
        replace=False,
        p=weights
    ).tolist()

    exploration = np.flatnonzero(
        ~np.isin(genre_values, preferred)
    )

    chosen += rng.choice(
        exploration,
        size=N_POSITIVES - n_preferred,
        replace=False
    ).tolist()

    assert len(set(chosen)) == N_POSITIVES

    for idx in chosen:
        records.append({
            "user_id": f"user_{uid:04d}",
            "song_id": ids[idx],
            "play_count": 1,
            "user_idx": uid,
            "song_idx": idx
        })

interactions = pd.DataFrame(records)

# Reproduce the existing preprocessing order
# before calling its actual split function.
interactions = interactions.sort_values(
    ["user_id", "song_id"]
).reset_index(drop=True)

train, validation = split_interactions_by_user(
    interactions,
    validation_ratio=VALIDATION_RATIO,
    seed=SEED
)

train_pairs = set(zip(
    train.user_id, train.song_id
))

val_pairs = set(zip(
    validation.user_id, validation.song_id
))

assert not train_pairs.intersection(val_pairs)
assert len(train) == 3200
assert len(validation) == 800

print("Building user features from training positives only...")

global_audio = songs[AUDIO].mean().to_numpy()

user_rows = []

for user_id, group in train.groupby("user_id", sort=True):

    indices = group.song_idx.to_numpy(dtype=int)

    selected = songs.iloc[indices]

    fractions = selected.genre.value_counts(
        normalize=True
    )

    row = {"user_id": user_id}

    for genre in genres:
        name = (
            genre.replace(" ", "_")
            .replace("/", "_")
            .replace("&", "and")
        )

        row[f"affinity_{name}"] = float(
            fractions.get(genre, 0.0)
        )

    relative = (
        selected[AUDIO].mean().to_numpy()
        - global_audio
    )

    for col, value in zip(AUDIO, relative):
        row[f"rel_pref_{col}"] = float(value)

    avg_pop = float(
        selected.effective_popularity.mean()
    )

    probabilities = fractions.to_numpy()

    row["avg_popularity_pref"] = avg_pop
    row["mainstream_score"] = avg_pop / 100

    row["listening_entropy"] = float(
        -(probabilities * np.log(probabilities)).sum()
    )

    emb = vectors[indices]
    sim = emb @ emb.T

    mask = ~np.eye(len(indices), dtype=bool)

    row["diversity_score"] = float(
        (1 - sim[mask]).mean()
    )

    row["n_positives"] = len(indices)

    user_rows.append(row)

users = pd.DataFrame(user_rows)

assert users.shape == (N_USERS, 31)
assert np.isfinite(
    users.drop(columns=["user_id"]).to_numpy()
).all()

affinity_cols = [
    c for c in users.columns
    if c.startswith("affinity_")
]

assert np.allclose(
    users[affinity_cols].sum(axis=1), 1.0
)

assert not interactions.duplicated(
    ["user_id", "song_id"]
).any()

OUT.mkdir(parents=True, exist_ok=False)

interactions[
    ["user_id", "song_id", "play_count"]
].to_csv(
    OUT / "interactions.csv", index=False
)

users.to_csv(
    OUT / "user_features.csv", index=False
)

train.to_csv(
    OUT / "train_split.csv", index=False
)

validation.to_csv(
    OUT / "validation_split.csv", index=False
)

coverage = songs.iloc[
    interactions.song_idx.to_numpy()
].genre.value_counts()

manifest = {
    "synthetic": True,
    "seed": SEED,
    "users": N_USERS,
    "positives_per_user": N_POSITIVES,
    "total_positives": len(interactions),
    "train_positives": len(train),
    "validation_positives": len(validation),
    "validation_ratio": VALIDATION_RATIO,
    "user_feature_dimensions": 30,
    "train_validation_overlap": 0,
    "unique_positive_songs": int(
        interactions.song_id.nunique()
    ),
    "user_features_from_training_only": True,
    "genre_coverage": {
        k: int(v) for k, v in coverage.items()
    }
}

(OUT / "manifest.json").write_text(
    json.dumps(manifest, indent=2)
)

print("\nVALIDATION RESULTS")
print(json.dumps(manifest, indent=2))

print("\nUser feature shape:", users.shape)
print("Output:", OUT)
print("PILOT DATA PREPARATION COMPLETE")
