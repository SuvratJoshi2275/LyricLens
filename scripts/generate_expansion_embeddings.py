import csv
import json
import time
import hashlib
from pathlib import Path

import numpy as np
import torch
from sentence_transformers import SentenceTransformer

ROOT = Path(__file__).resolve().parents[1]

SOURCE = ROOT / "data/new_songs_staging_20261201_204156.csv"
OUTPUT = ROOT / "artifacts/expansion_embeddings_v1"

MODEL_NAME = "all-MiniLM-L6-v2"
DIM = 384
BATCH_SIZE = 32
CHECKPOINT_SIZE = 1024

OUTPUT.mkdir(parents=True, exist_ok=True)

VECTOR_PATH = OUTPUT / "embeddings.npy"
STATE_PATH = OUTPUT / "progress.json"
IDS_PATH = OUTPUT / "song_ids.json"

def file_hash(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()

def atomic_json(path, data):
    temp = path.with_suffix(".tmp")
    temp.write_text(json.dumps(data, indent=2), encoding="utf-8")
    temp.replace(path)

source_hash = file_hash(SOURCE)

ids = []
texts = []

with SOURCE.open(encoding="utf-8-sig", newline="") as f:
    for row in csv.DictReader(f):
        ids.append(row["song_id"])
        texts.append(row["lyrics"].strip()[:500])

N = len(ids)

assert N == 29959, f"Unexpected row count: {N}"
assert len(set(ids)) == N
assert all(texts)

device = "mps" if torch.backends.mps.is_available() else "cpu"

print("Songs:", N)
print("Device:", device)
print("Model:", MODEL_NAME)

config = {
    "source_sha256": source_hash,
    "model": MODEL_NAME,
    "dimensions": DIM,
    "rows": N,
    "preprocessing": "lyrics.strip()[:500]",
    "normalize_embeddings": True,
    "dtype": "float32"
}

if STATE_PATH.exists():
    state = json.loads(STATE_PATH.read_text())

    for key, value in config.items():
        if state.get(key) != value:
            raise RuntimeError(f"Checkpoint mismatch: {key}")

    saved_ids = json.loads(IDS_PATH.read_text())
    assert saved_ids == ids, "Song ordering changed"

    completed = int(state["completed"])
    assert 0 <= completed <= N

    vectors = np.lib.format.open_memmap(
        VECTOR_PATH, mode="r+"
    )

    assert vectors.shape == (N, DIM)
    assert vectors.dtype == np.float32

    print(f"Resuming from {completed:,}/{N:,}")

else:
    if VECTOR_PATH.exists() or IDS_PATH.exists():
        raise RuntimeError(
            "Incomplete initialization. Inspect output directory."
        )

    vectors = np.lib.format.open_memmap(
        VECTOR_PATH,
        mode="w+",
        dtype=np.float32,
        shape=(N, DIM)
    )

    completed = 0
    atomic_json(IDS_PATH, ids)
    atomic_json(STATE_PATH, {
        **config,
        "completed": 0
    })

if completed < N:
    model = SentenceTransformer(
        MODEL_NAME,
        device=device,
        local_files_only=True
    )

    assert model.get_embedding_dimension() == DIM
    assert model.max_seq_length == 256

    start_time = time.perf_counter()
    initial = completed

    for start in range(completed, N, CHECKPOINT_SIZE):
        end = min(start + CHECKPOINT_SIZE, N)

        batch = model.encode(
            texts[start:end],
            batch_size=BATCH_SIZE,
            normalize_embeddings=True,
            convert_to_numpy=True,
            show_progress_bar=False
        ).astype(np.float32)

        assert batch.shape == (end - start, DIM)
        assert np.isfinite(batch).all()
        assert np.allclose(
            np.linalg.norm(batch, axis=1),
            1.0,
            atol=1e-4
        )

        vectors[start:end] = batch
        vectors.flush()

        atomic_json(STATE_PATH, {
            **config,
            "completed": end
        })

        elapsed = time.perf_counter() - start_time
        rate = (end - initial) / max(elapsed, 0.001)
        eta = (N - end) / max(rate, 0.001)

        print(
            f"{end:,}/{N:,} "
            f"({100*end/N:.1f}%) | "
            f"{rate:.1f} songs/sec | "
            f"ETA: {eta/60:.1f} min",
            flush=True
        )

print("\nFINAL VALIDATION")

assert np.isfinite(vectors).all()

norms = np.linalg.norm(vectors, axis=1)

assert np.allclose(norms, 1.0, atol=1e-4)

print("Shape:", vectors.shape)
print("Data type:", vectors.dtype)
print("Mean norm:", float(norms.mean()))
print("Minimum norm:", float(norms.min()))
print("Maximum norm:", float(norms.max()))

print("Embedding file:", VECTOR_PATH)
print("Song ID mapping:", IDS_PATH)
print("Checkpoint:", STATE_PATH)

print("Storage:", round(
    VECTOR_PATH.stat().st_size / 1024**2, 2
), "MiB")

print("\nEMBEDDING GENERATION COMPLETE")
