import csv
import json
import sys
import hashlib
import shutil
from pathlib import Path
from collections import Counter

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

OLD = DATA / "final_songs_FIXED.csv"
OLD_META = DATA / "song_characteristics.csv"

RECOVERED = DATA / "catalogue_metadata_staging_20261201_203522.csv"
NEW = DATA / "new_songs_staging_20261201_204156.csv"

EMB = ROOT / "artifacts/expansion_embeddings_v1"

OUT = DATA / "catalogue_v2"
TEMP = DATA / "catalogue_v2_building"

DIM = 384
OLD_COUNT = 30000
NEW_COUNT = 29959
TOTAL = OLD_COUNT + NEW_COUNT

csv.field_size_limit(sys.maxsize)

def read_rows(path):
    with path.open(encoding="utf-8-sig", newline="") as f:
        yield from csv.DictReader(f)

def file_hash(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()

def index_by_id(path):
    result = {}
    for row in read_rows(path):
        sid = row["song_id"]
        assert sid not in result, f"Duplicate ID in {path}: {sid}"
        result[sid] = row
    return result

if OUT.exists() or TEMP.exists():
    raise SystemExit(
        "Output or unfinished build already exists. "
        "Inspect before rerunning."
    )

free = shutil.disk_usage(DATA).free

print("Free storage:", round(free / 1024**3, 2), "GiB")

if free < 1024**3:
    raise SystemExit("Insufficient free storage.")

print("Validating expansion embedding artifacts...")

state = json.loads((EMB / "progress.json").read_text())
new_ids = json.loads((EMB / "song_ids.json").read_text())

assert state["completed"] == NEW_COUNT
assert state["rows"] == NEW_COUNT
assert state["dimensions"] == DIM
assert state["model"] == "all-MiniLM-L6-v2"
assert state["preprocessing"] == "lyrics.strip()[:500]"
assert state["normalize_embeddings"] is True
assert state["source_sha256"] == file_hash(NEW)

assert len(new_ids) == NEW_COUNT
assert len(set(new_ids)) == NEW_COUNT

new_vectors = np.load(
    EMB / "embeddings.npy",
    mmap_mode="r",
    allow_pickle=False
)

assert new_vectors.shape == (NEW_COUNT, DIM)
assert new_vectors.dtype == np.float32

print("Loading compact metadata indexes...")

metadata = index_by_id(OLD_META)
recovered = index_by_id(RECOVERED)

assert len(metadata) == OLD_COUNT
assert len(recovered) == OLD_COUNT
assert set(metadata) == set(recovered)

columns = [
    "song_id", "song_name", "artist", "lyrics",
    "genre", "source_genre", "niche_genres",
    "source", "language", "album_name", "year",
    "popularity", "artist_ids",
    "total_artist_followers", "avg_artist_popularity",
    "danceability", "energy", "key", "loudness",
    "mode", "speechiness", "acousticness",
    "instrumentalness", "liveness", "valence",
    "tempo", "duration_ms",
    "genre_conflict", "high_instrumentalness",
    "catalogue_origin"
]

TEMP.mkdir()

vectors = np.lib.format.open_memmap(
    TEMP / "embeddings.npy",
    mode="w+",
    dtype=np.float32,
    shape=(TOTAL, DIM)
)

ids = []
seen = set()
genres = Counter()
embedding_columns = [f"emb_{i}" for i in range(DIM)]

def validate_vector(vector):
    assert vector.shape == (DIM,)
    assert np.isfinite(vector).all()
    assert abs(float(np.linalg.norm(vector)) - 1.0) < 1e-4

def register(row):
    sid = row["song_id"]
    assert sid not in seen, f"Duplicate ID: {sid}"
    seen.add(sid)
    ids.append(sid)
    genres[row["genre"]] += 1

with (TEMP / "songs.csv").open(
    "x", encoding="utf-8", newline=""
) as f:

    writer = csv.DictWriter(f, fieldnames=columns)
    writer.writeheader()

    print("Copying existing catalogue and embeddings...")

    old_rows = 0

    for i, row in enumerate(read_rows(OLD)):
        assert i < OLD_COUNT

        sid = row["song_id"]
        m = metadata[sid]
        r = recovered[sid]

        assert row["genre"] == r["current_genre"]

        combined = {c: m.get(c, "") for c in columns}

        combined.update({
            "song_id": sid,
            "song_name": row["song_name"],
            "artist": row["artist"],
            "lyrics": row["lyrics"],
            "genre": r["proposed_genre"],
            "source_genre": r["source_genre"],
            "niche_genres": r["niche_genres"],
            "artist_ids": r["artist_ids"],
            "album_name": r["album_name"],
            "year": r["year"],
            "popularity": r["popularity"],
            "instrumentalness": r["instrumentalness"],
            "genre_conflict": r["genre_conflict"],
            "high_instrumentalness": r["high_instrumentalness"],
            "source": "archive-3",
            "language": "unlabelled",
            "catalogue_origin": "existing"
        })

        vector = np.array(
            [float(row[c]) for c in embedding_columns],
            dtype=np.float32
        )

        validate_vector(vector)
        register(combined)

        vectors[i] = vector
        writer.writerow(combined)

        old_rows += 1

        if old_rows % 5000 == 0:
            print("Existing songs copied:", old_rows)

    assert old_rows == OLD_COUNT
    assert seen == set(metadata)

    print("\nAppending new songs and embeddings...")

    new_rows = 0

    for j, row in enumerate(read_rows(NEW)):
        assert j < NEW_COUNT
        assert row["song_id"] == new_ids[j]

        combined = {c: row.get(c, "") for c in columns}

        combined["catalogue_origin"] = "expansion"
        combined["genre_conflict"] = "0"
        combined["high_instrumentalness"] = str(
            int(float(row["instrumentalness"]) >= 0.8)
        )

        vector = new_vectors[j]

        validate_vector(vector)
        register(combined)

        vectors[OLD_COUNT + j] = vector
        writer.writerow(combined)

        new_rows += 1

        if new_rows % 5000 == 0:
            print("New songs appended:", new_rows)

    assert new_rows == NEW_COUNT

vectors.flush()
del vectors

assert len(ids) == TOTAL
assert len(seen) == TOTAL
assert sum(genres.values()) == TOTAL
assert len(genres) == 16

(TEMP / "song_ids.json").write_text(
    json.dumps(ids),
    encoding="utf-8"
)

print("\nVerifying final row alignment...")

verified = 0

for i, row in enumerate(read_rows(TEMP / "songs.csv")):
    assert row["song_id"] == ids[i]
    verified += 1

assert verified == TOTAL

manifest = {
    "version": "catalogue_v2",
    "status": "staging",
    "total_songs": TOTAL,
    "existing_songs": OLD_COUNT,
    "new_songs": NEW_COUNT,
    "unique_song_ids": len(seen),
    "primary_genres": len(genres),
    "genre_distribution": dict(genres),
    "embedding_model": state["model"],
    "embedding_dimensions": DIM,
    "embedding_dtype": "float32",
    "embedding_preprocessing": state["preprocessing"],
    "normalize_embeddings": True,
    "existing_embeddings_recomputed": 0,
    "source_hashes": {
        "existing_catalogue": file_hash(OLD),
        "existing_metadata": file_hash(OLD_META),
        "recovered_metadata": file_hash(RECOVERED),
        "new_catalogue": state["source_sha256"]
    },
    "output_hashes": {
        name: file_hash(TEMP / name)
        for name in [
            "songs.csv", "embeddings.npy", "song_ids.json"
        ]
    }
}

(TEMP / "manifest.json").write_text(
    json.dumps(manifest, indent=2),
    encoding="utf-8"
)

TEMP.rename(OUT)

print("\nFINAL CATALOGUE DISTRIBUTION")

for genre, count in genres.most_common():
    print(f"{genre:<15} {count:>7,}")

print("\nTotal songs:", f"{TOTAL:,}")
print("Unique IDs:", f"{len(seen):,}")
print("Embedding shape:", (TOTAL, DIM))
print("Primary genres:", len(genres))

size = sum(
    p.stat().st_size for p in OUT.iterdir()
    if p.is_file()
)

print("Total storage:", round(size / 1024**2, 2), "MiB")
print("Output:", OUT)
print("\nCATALOGUE ASSEMBLY COMPLETE")
