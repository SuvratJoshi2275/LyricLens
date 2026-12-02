import sys
import json
import time
import types
import argparse
from pathlib import Path

import numpy as np
import pandas as pd
import torch
from torch.utils.data import Dataset

ROOT = Path(__file__).resolve().parents[1]

for folder in [
    "src/data",
    "src/evaluation",
    "src/models",
    "src/training",
    "src/features"
]:
    sys.path.insert(0, str(ROOT / folder))

from preprocess import (
    PreparedHybridData,
    fit_tabular_feature_encoder,
    transform_tabular_features,
    split_interactions_by_user,
    TEXT_METADATA_COLUMNS
)

parser = argparse.ArgumentParser()
parser.add_argument(
    "--device",
    choices=["cpu", "mps"],
    default="mps"
)
parser.add_argument(
    "--prepare-only",
    action="store_true"
)
args = parser.parse_args()

DATA = ROOT / "data/training_v2"
PILOT = DATA / "pilot"
CATALOG = ROOT / "data/catalogue_v2"
OUT = ROOT / "artifacts/training_v2_pilot"

SEED = 42
HARD_POOL = 256

if args.device == "mps":
    assert torch.backends.mps.is_available()

# Load the existing trainer in isolation.
# Only its device selection is changed.
trainer_path = ROOT / "src/training/trainer.py"

source = trainer_path.read_text()

old = (
    'device = torch.device('
    '"cuda" if torch.cuda.is_available() else "cpu")'
)

new = f'device = torch.device("{args.device}")'

assert source.count(old) == 1, (
    "Unexpected trainer implementation."
)

trainer = types.ModuleType("trainer_v2_runtime")
trainer.__file__ = str(trainer_path)

sys.modules[trainer.__name__] = trainer

exec(
    compile(
        source.replace(old, new),
        str(trainer_path),
        "exec"
    ),
    trainer.__dict__
)

# Memory-efficient replacement for the original
# pairwise dataset, with the same interface.
class EfficientPairwiseDataset(Dataset):

    def __init__(
        self,
        positive_interactions,
        num_songs,
        positives_to_avoid,
        negatives_per_positive=20,
        hard_negative_ratio=0.4,
        lyric_embeddings=None,
        song_metadata=None,
        song_genres=None,
        seed=42
    ):
        rng = np.random.default_rng(seed)

        n_neg = negatives_per_positive
        n_hard = int(n_neg * hard_negative_ratio)

        total = len(positive_interactions) * n_neg

        users = np.empty(total, dtype=np.int64)
        positives = np.empty(total, dtype=np.int64)
        negatives = np.empty(total, dtype=np.int64)
        confidence = np.empty(total, dtype=np.float32)

        genres = np.asarray(song_genres)

        pools = {
            g: np.flatnonzero(genres == g)
            for g in np.unique(genres)
        }

        vectors = lyric_embeddings

        cursor = 0
        hard_count = 0

        for row in positive_interactions.itertuples(
            index=False
        ):
            uid = int(row.user_idx)
            sid = int(row.song_idx)

            avoid = set(
                positives_to_avoid.get(uid, set())
            ) | {sid}

            if num_songs - len(avoid) < n_neg:
                raise ValueError(
                    "Insufficient negative candidates"
                )

            selected = []

            # Bounded same-genre semantic search.
            pool = pools[genres[sid]]

            sample = rng.choice(
                pool,
                size=min(HARD_POOL, len(pool)),
                replace=False
            )

            candidates = np.asarray([
                i for i in sample if int(i) not in avoid
            ], dtype=np.int64)

            if len(candidates) and n_hard > 0:
                sims = (
                    vectors[candidates] @ vectors[sid]
                )

                k = min(n_hard * 5, len(candidates))

                top = np.argpartition(
                    -sims, k - 1
                )[:k]

                chosen = rng.choice(
                    candidates[top],
                    size=min(n_hard, k),
                    replace=False
                )

                selected.extend(
                    int(i) for i in chosen
                )

                hard_count += len(chosen)

            excluded = avoid | set(selected)

            # Random negatives without scanning
            # the entire catalogue.
            while len(selected) < n_neg:
                candidate = int(
                    rng.integers(0, num_songs)
                )

                if candidate not in excluded:
                    selected.append(candidate)
                    excluded.add(candidate)

            end = cursor + n_neg

            users[cursor:end] = uid
            positives[cursor:end] = sid
            negatives[cursor:end] = selected
            confidence[cursor:end] = row.confidence

            cursor = end

        assert cursor == total

        self.user_idx = torch.from_numpy(users)
        self.positive_song_idx = torch.from_numpy(
            positives
        )
        self.negative_song_idx = torch.from_numpy(
            negatives
        )
        self.confidence = torch.from_numpy(confidence)

        print(
            f"Generated {total:,} pairs | "
            f"Hard negatives: {hard_count:,} "
            f"({100*hard_count/max(total,1):.1f}%)",
            flush=True
        )

    def __len__(self):
        return len(self.user_idx)

    def __getitem__(self, index):
        return (
            self.user_idx[index],
            self.positive_song_idx[index],
            self.negative_song_idx[index],
            self.confidence[index]
        )

trainer.PairwiseInteractionDataset = (
    EfficientPairwiseDataset
)

print("Loading prepared catalogue...")

songs = pd.read_csv(
    DATA / "song_characteristics.csv"
)

users = pd.read_csv(
    PILOT / "user_features.csv"
)

interactions = pd.read_csv(
    PILOT / "interactions.csv"
)

ids = json.loads(
    (CATALOG / "song_ids.json").read_text()
)

vectors = np.load(
    CATALOG / "embeddings.npy",
    mmap_mode="r",
    allow_pickle=False
)

assert songs.song_id.tolist() == ids
assert songs.song_id.is_unique
assert users.user_id.is_unique
assert vectors.shape == (59959, 384)
assert vectors.dtype == np.float32

assert len(users) == 200
assert len(interactions) == 4000

assert not interactions.duplicated(
    ["user_id", "song_id"]
).any()

for start in range(0, len(vectors), 4096):
    block = vectors[start:start+4096]

    assert np.isfinite(block).all()

    assert np.allclose(
        np.linalg.norm(block, axis=1),
        1.0,
        atol=1e-4
    )

user_ids = users.user_id.tolist()

user_map = {
    uid: i for i, uid in enumerate(user_ids)
}

song_map = {
    sid: i for i, sid in enumerate(ids)
}

# Reproduce original interaction preprocessing.
interactions = interactions.sort_values(
    ["user_id", "song_id"]
).reset_index(drop=True)

interactions["play_count"] = np.log1p(
    interactions.play_count.clip(lower=0)
)

interactions["play_count"] /= (
    interactions.play_count.max()
)

interactions["user_idx"] = (
    interactions.user_id.map(user_map)
)

interactions["song_idx"] = (
    interactions.song_id.map(song_map)
)

assert interactions[
    ["user_idx", "song_idx"]
].notna().all().all()

interactions["user_idx"] = (
    interactions.user_idx.astype(int)
)

interactions["song_idx"] = (
    interactions.song_idx.astype(int)
)

interactions["preference"] = 1.0

interactions["confidence"] = (
    1.0 + np.log1p(interactions.play_count)
)

train, validation = split_interactions_by_user(
    interactions,
    validation_ratio=0.2,
    seed=SEED
)

def pair_set(frame):
    return set(zip(frame.user_id, frame.song_id))

expected_train = pd.read_csv(
    PILOT / "train_split.csv"
)

expected_validation = pd.read_csv(
    PILOT / "validation_split.csv"
)

assert pair_set(train) == pair_set(expected_train)
assert pair_set(validation) == pair_set(
    expected_validation
)

assert not pair_set(train) & pair_set(validation)

print("Training split verified:", len(train))
print("Validation split verified:", len(validation))

# Reuse the existing feature encoders.
user_encoder = fit_tabular_feature_encoder(
    users,
    id_column="user_id"
)

song_encoder = fit_tabular_feature_encoder(
    songs,
    id_column="song_id",
    exclude_columns=(
        TEXT_METADATA_COLUMNS |
        {"name", "artists", "album_name"}
    )
)

user_matrix = transform_tabular_features(
    users, user_encoder
)

song_matrix = transform_tabular_features(
    songs, song_encoder
)

assert np.isfinite(user_matrix).all()
assert np.isfinite(song_matrix).all()

assert user_matrix.shape == (200, 30)

song_catalog = songs.copy()

song_catalog.insert(
    0, "song_idx", np.arange(len(songs))
)

# One writable float32 copy for PyTorch.
# No CSV embedding conversion.
lyric_matrix = np.array(
    vectors,
    dtype=np.float32,
    copy=True
)

prepared = PreparedHybridData(
    interactions=interactions,
    train_interactions=train,
    validation_interactions=validation,
    user_features=user_matrix,
    song_metadata=song_matrix,
    lyric_embeddings=lyric_matrix,
    user_id_to_index=user_map,
    song_id_to_index=song_map,
    index_to_user_id=user_ids,
    index_to_song_id=ids,
    user_feature_encoder=user_encoder,
    song_feature_encoder=song_encoder,
    song_catalog=song_catalog
)

print("\nPREPARED DATA")
print("User features:", user_matrix.shape)
print("Song features:", song_matrix.shape)
print("Lyric embeddings:", lyric_matrix.shape)

print(
    "Core feature storage:",
    round(
        (
            user_matrix.nbytes +
            song_matrix.nbytes +
            lyric_matrix.nbytes
        ) / 1024**2, 2
    ),
    "MiB"
)

print("Device:", args.device)

if args.prepare_only:
    print("\nPREFLIGHT PASSED")
    sys.exit(0)

if OUT.exists():
    raise RuntimeError(
        "Pilot output already exists. "
        "Inspect before rerunning."
    )

OUT.mkdir(parents=True)

config = trainer.TrainingConfig(
    data_dir=str(PILOT),
    output_dir=str(OUT),
    epochs=2,
    batch_size=128,
    latent_dim=64,
    hidden_dim=128,
    dropout=0.1,
    learning_rate=0.0005,
    weight_decay=1e-5,
    negatives_per_positive=10,
    hard_negative_ratio=0.4,
    lambda_point=1.0,
    lambda_rank=1.5,
    l2_reg=1e-6,
    validation_ratio=0.2,
    interaction_type="dot",
    ranking_eval_k=10,
    ranking_eval_candidates=100,
    max_ranking_users=200,
    seed=SEED
)

print("\nSTARTING PILOT TRAINING")

start = time.perf_counter()

model, metrics = trainer.train_hybrid_model(
    prepared=prepared,
    config=config,
    model_path=OUT / "hybrid_model.pt",
    metrics_path=OUT / "hybrid_training_metrics.json"
)

elapsed = time.perf_counter() - start

for parameter in model.parameters():
    assert torch.isfinite(parameter).all()

print("\nPILOT TRAINING COMPLETE")
print("Elapsed minutes:", round(elapsed/60, 2))
print("Best epoch:", metrics["best_epoch"])
print(
    "Best validation NDCG@10:",
    metrics["best_validation_ndcg_at_10"]
)
print("Artifacts:", OUT)
