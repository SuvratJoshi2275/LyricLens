from pathlib import Path
import json
import time

import duckdb
import numpy as np
import pandas as pd
from scipy.sparse import csr_matrix, save_npz

root = Path(__file__).resolve().parents[1]
data = root / "data/training_v3"
out = data / "prepared"

out.mkdir(parents=True, exist_ok=True)

start = time.perf_counter()
min_songs = 20

db = duckdb.connect(
    str(data / "consolidated/listening_history.duckdb")
)

db.execute("SET memory_limit = '2GB'")
db.execute("SET threads = 4")
db.execute("SET TimeZone = 'UTC'")

song_ids = json.loads(
    (root / "data/catalogue_v2/song_ids.json").read_text()
)

assert len(song_ids) == len(set(song_ids)) == 59959

song_index = {sid: i for i, sid in enumerate(song_ids)}

print("Preparing chronological splits...")

db.execute("""
    CREATE OR REPLACE TEMP TABLE ranked_pairs AS
    SELECT
        p.*,
        ROW_NUMBER() OVER (
            PARTITION BY p.user_id
            ORDER BY p.first_listen, p.song_id
        ) AS position,
        COUNT(*) OVER (
            PARTITION BY p.user_id
        ) AS history_size
    FROM user_song_pairs p
    JOIN listener_stats s USING (user_id)
    WHERE s.unique_songs >= ?
""", [min_songs])

# Timestamp ties stay on the same side of a boundary.
db.execute("""
    CREATE OR REPLACE TEMP TABLE boundaries AS
    SELECT
        user_id,
        MAX(first_listen) FILTER (
            WHERE position <= FLOOR(history_size * 0.70)
        ) AS train_end,
        MAX(first_listen) FILTER (
            WHERE position <= FLOOR(history_size * 0.85)
        ) AS val_end
    FROM ranked_pairs
    GROUP BY user_id
""")

db.execute("""
    CREATE OR REPLACE TEMP TABLE split_pairs AS
    SELECT
        p.user_id,
        p.song_id,
        p.first_listen,
        CASE
            WHEN p.first_listen <= b.train_end THEN 'train'
            WHEN p.first_listen <= b.val_end THEN 'validation'
            ELSE 'test'
        END AS split
    FROM ranked_pairs p
    JOIN boundaries b USING (user_id)
""")

# Remove users whose timestamp ties prevent valid splits.
db.execute("""
    CREATE OR REPLACE TEMP TABLE eligible_users AS
    SELECT user_id
    FROM split_pairs
    GROUP BY user_id
    HAVING COUNT(*) FILTER (WHERE split = 'train') >= 10
       AND COUNT(*) FILTER (WHERE split = 'validation') >= 2
       AND COUNT(*) FILTER (WHERE split = 'test') >= 2
""")

print("Building training-only play counts...")

train = db.execute("""
    SELECT
        p.user_id,
        p.song_id,
        COUNT(*) AS play_count,
        MIN(l.listened_at) AS first_listen,
        MAX(l.listened_at) AS last_listen
    FROM split_pairs p
    JOIN eligible_users e USING (user_id)
    JOIN boundaries b USING (user_id)
    JOIN listens l
        ON l.user_id = p.user_id
       AND l.song_id = p.song_id
    WHERE p.split = 'train'
      AND l.listened_at <= b.train_end
    GROUP BY p.user_id, p.song_id
""").df()

heldout = db.execute("""
    SELECT p.*
    FROM split_pairs p
    JOIN eligible_users e USING (user_id)
    WHERE split != 'train'
""").df()

validation = heldout[
    heldout.split == "validation"
].drop(columns="split").copy()

test = heldout[
    heldout.split == "test"
].drop(columns="split").copy()

db.close()

users = sorted(train.user_id.unique())
user_index = {uid: i for i, uid in enumerate(users)}

for frame in (train, validation, test):
    frame["user_idx"] = frame.user_id.map(user_index)
    frame["song_idx"] = frame.song_id.map(song_index)

    assert frame[["user_idx", "song_idx"]].notna().all().all()

    frame["user_idx"] = frame.user_idx.astype("int32")
    frame["song_idx"] = frame.song_idx.astype("int32")

    assert not frame.duplicated(
        ["user_idx", "song_idx"]
    ).any()

# Check that no user-song pair crosses splits.
def pair_keys(frame):
    return (
        frame.user_idx.to_numpy(dtype=np.int64)
        * len(song_ids)
        + frame.song_idx.to_numpy(dtype=np.int64)
    )

train_keys = pair_keys(train)
val_keys = pair_keys(validation)
test_keys = pair_keys(test)

assert np.intersect1d(train_keys, val_keys).size == 0
assert np.intersect1d(train_keys, test_keys).size == 0
assert np.intersect1d(val_keys, test_keys).size == 0

# Verify temporal separation for every retained listener.
train_end = train.groupby("user_id").last_listen.max()
val_start = validation.groupby("user_id").first_listen.min()
val_end = validation.groupby("user_id").first_listen.max()
test_start = test.groupby("user_id").first_listen.min()

assert (train_end < val_start).all()
assert (val_end < test_start).all()

# Confidence grows slowly with repeated listening.
train["confidence"] = (
    1 + 2 * np.log1p(train.play_count.clip(upper=100))
).astype("float32")

shape = (len(users), len(song_ids))

def make_matrix(frame, values):
    return csr_matrix(
        (
            np.asarray(values, dtype=np.float32),
            (frame.user_idx, frame.song_idx)
        ),
        shape=shape
    )

matrices = {
    "train_binary": make_matrix(train, np.ones(len(train))),
    "train_confidence": make_matrix(train, train.confidence),
    "validation": make_matrix(validation, np.ones(len(validation))),
    "test": make_matrix(test, np.ones(len(test)))
}

for name, matrix in matrices.items():
    save_npz(out / f"{name}.npz", matrix)

for name, frame in [
    ("train", train),
    ("validation", validation),
    ("test", test)
]:
    frame.to_parquet(out / f"{name}.parquet", index=False)

(out / "user_ids.json").write_text(json.dumps(users))
(out / "song_ids.json").write_text(json.dumps(song_ids))

print("\nDataset splits")

for name, frame in [
    ("Train", train),
    ("Validation", validation),
    ("Test", test)
]:
    print(
        f"{name:12s} | "
        f"Pairs: {len(frame):,} | "
        f"Users: {frame.user_id.nunique():,} | "
        f"Songs: {frame.song_id.nunique():,}"
    )

seen_songs = set(train.song_idx)

cold_test = ~test.song_idx.isin(seen_songs)
cold_val = ~validation.song_idx.isin(seen_songs)

print("\nCold-start interactions")
print("Validation:", int(cold_val.sum()))
print("Test:", int(cold_test.sum()))
print("Test percentage:", round(cold_test.mean() * 100, 2))

# Genre discovery relative to each user's training history.
catalogue = pd.read_csv(
    root / "data/catalogue_v2/songs.csv",
    usecols=["song_id", "genre"]
)

genres = catalogue.set_index("song_id").genre.to_dict()

train_genres = train.song_id.map(genres)
test_genres = test.song_id.map(genres)

assert train_genres.notna().all()
assert test_genres.notna().all()

history = (
    train.assign(genre=train_genres)
    .groupby("user_id").genre.agg(set)
    .to_dict()
)

novel_genre = np.array([
    genre not in history[uid]
    for uid, genre in zip(test.user_id, test_genres)
])

print("\nCross-genre discovery")
print("Previously unseen genre interactions:", novel_genre.sum())
print("Percentage:", round(novel_genre.mean() * 100, 2))

manifest = {
    "source": "ListenBrainz",
    "synthetic": False,
    "minimum_unique_songs": min_songs,
    "users": len(users),
    "catalogue_size": len(song_ids),
    "train_pairs": len(train),
    "validation_pairs": len(validation),
    "test_pairs": len(test),
    "training_songs": len(seen_songs),
    "split": "per_user_chronological_first_listen",
    "target_split_ratio": [0.70, 0.15, 0.15],
    "split_overlap": 0,
    "temporal_checks_passed": True,
    "training_counts_exclude_future_events": True,
    "cold_start_test_pairs": int(cold_test.sum()),
    "novel_genre_test_pairs": int(novel_genre.sum()),
    "matrix_shape": list(shape),
    "confidence": "1 + 2 * log1p(min(play_count, 100))"
}

(out / "manifest.json").write_text(
    json.dumps(manifest, indent=2)
)

print("\nMatrix shape:", shape)
print("Training density:", matrices["train_binary"].nnz / np.prod(shape))

print("\nGenerated files")
for path in sorted(out.iterdir()):
    print(path.name, round(path.stat().st_size / 1024**2, 2), "MiB")

print("\nRuntime:", round((time.perf_counter() - start) / 60, 2), "minutes")
print("Real training dataset ready.")
