import csv
import json
import time
import hashlib
import shutil
from pathlib import Path

import numpy as np
import torch
import torch.nn.functional as F
from sentence_transformers import SentenceTransformer

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/catalogue_v2"
OUT = ROOT / "artifacts/full_lyrics_embeddings_v1"

MODEL_NAME = "all-MiniLM-L6-v2"
DIM = 384
CHUNK_SIZE = 254
OVERLAP = 32
STRIDE = CHUNK_SIZE - OVERLAP

BATCH_SIZE = 32
CHECKPOINT_SIZE = 512

DEVICE = (
    "mps" if torch.backends.mps.is_available()
    else "cpu"
)

VECTOR_PATH = OUT / "embeddings.npy"
STATE_PATH = OUT / "progress.json"
IDS_PATH = OUT / "song_ids.json"
COUNTS_PATH = OUT / "chunk_counts.npy"


def file_hash(path):
    h = hashlib.sha256()

    with path.open("rb") as f:
        for block in iter(
            lambda: f.read(1024 * 1024), b""
        ):
            h.update(block)

    return h.hexdigest()


def atomic_json(path, data):
    temp = path.with_suffix(".tmp")

    temp.write_text(
        json.dumps(data, indent=2),
        encoding="utf-8"
    )

    temp.replace(path)


free = shutil.disk_usage(ROOT).free

print("Free storage:",
      round(free / 1024**3, 2), "GiB")

if free < 1024**3:
    raise RuntimeError("Insufficient free storage")


ids = json.loads(
    (SOURCE / "song_ids.json").read_text()
)

N = len(ids)

assert N == 59959
assert len(set(ids)) == N

source_hash = file_hash(SOURCE / "songs.csv")

print("Songs:", N)
print("Device:", DEVICE)
print("Model:", MODEL_NAME)

model = SentenceTransformer(
    MODEL_NAME,
    device=DEVICE,
    local_files_only=True
)

model.eval()

tokenizer = model.tokenizer

assert model.get_embedding_dimension() == DIM
assert model.max_seq_length == 256
assert tokenizer.num_special_tokens_to_add(
    pair=False
) == 2

CLS_ID = tokenizer.cls_token_id
SEP_ID = tokenizer.sep_token_id
PAD_ID = tokenizer.pad_token_id

assert all(
    x is not None
    for x in [CLS_ID, SEP_ID, PAD_ID]
)


def embed_song_batch(texts):

    chunks = []
    owners = []
    weights = []
    counts = []

    for song_idx, text in enumerate(texts):

        tokens = tokenizer.encode(
            text.strip(),
            add_special_tokens=False,
            truncation=False,
            verbose=False
        )

        if not tokens:
            raise ValueError(
                f"Empty lyrics at batch index {song_idx}"
            )

        count = 0
        covered = 0

        for start in range(
            0, len(tokens), STRIDE
        ):

            end = min(
                start + CHUNK_SIZE,
                len(tokens)
            )

            content = tokens[start:end]

            chunks.append(
                [CLS_ID] + content + [SEP_ID]
            )

            weight = (
                len(content) if start == 0
                else len(content) - OVERLAP
            )

            assert weight > 0

            owners.append(song_idx)
            weights.append(weight)

            covered += weight
            count += 1

            if end == len(tokens):
                break

        assert covered == len(tokens)

        counts.append(count)

    pooled = np.zeros(
        (len(texts), DIM),
        dtype=np.float64
    )

    weight_sums = np.zeros(
        len(texts), dtype=np.float64
    )

    # Group similarly sized chunks to reduce padding.
    order = sorted(
        range(len(chunks)),
        key=lambda i: len(chunks[i])
    )

    with torch.inference_mode():

        for start in range(
            0, len(order), BATCH_SIZE
        ):

            indices = order[
                start:start + BATCH_SIZE
            ]

            batch_chunks = [
                chunks[i] for i in indices
            ]

            max_len = max(map(len, batch_chunks))

            assert max_len <= 256

            input_ids = torch.full(
                (len(indices), max_len),
                PAD_ID,
                dtype=torch.long
            )

            mask = torch.zeros_like(input_ids)

            for i, chunk in enumerate(batch_chunks):

                length = len(chunk)

                input_ids[i, :length] = torch.tensor(
                    chunk, dtype=torch.long
                )

                mask[i, :length] = 1

            batch = {
                "input_ids": input_ids.to(DEVICE),
                "attention_mask": mask.to(DEVICE),
                "token_type_ids":
                    torch.zeros_like(input_ids).to(DEVICE)
            }

            output = model(batch)["sentence_embedding"]

            output = F.normalize(
                output, p=2, dim=1
            ).cpu().numpy()

            for j, idx in enumerate(indices):

                owner = owners[idx]
                weight = weights[idx]

                pooled[owner] += output[j] * weight
                weight_sums[owner] += weight

    assert (weight_sums > 0).all()

    pooled /= weight_sums[:, None]

    norms = np.linalg.norm(
        pooled, axis=1, keepdims=True
    )

    assert (norms > 0).all()

    pooled /= norms

    return (
        pooled.astype(np.float32),
        np.asarray(counts, dtype=np.int32)
    )


print("\nRunning numerical compatibility test...")

test_texts = [
    "A short song about hope and friendship.",
    "A song about loneliness and finding peace."
]

reference = model.encode(
    test_texts,
    normalize_embeddings=True,
    convert_to_numpy=True,
    show_progress_bar=False
)

test_vectors, test_counts = embed_song_batch(
    test_texts
)

similarity = np.sum(
    reference * test_vectors, axis=1
)

print("Single-chunk cosine:", similarity)

assert similarity.min() >= 0.999
assert (test_counts == 1).all()

print("Compatibility test passed.")

config = {
    "source_sha256": source_hash,
    "model": MODEL_NAME,
    "rows": N,
    "dimensions": DIM,
    "chunk_size": CHUNK_SIZE,
    "overlap": OVERLAP,
    "stride": STRIDE,
    "pooling": "token_weighted_mean",
    "normalize_embeddings": True,
    "dtype": "float32"
}

OUT.mkdir(parents=True, exist_ok=True)

if STATE_PATH.exists():

    state = json.loads(STATE_PATH.read_text())

    for key, value in config.items():
        assert state[key] == value, (
            f"Checkpoint mismatch: {key}"
        )

    completed = int(state["completed"])

    assert 0 <= completed <= N

    assert json.loads(
        IDS_PATH.read_text()
    ) == ids

    vectors = np.lib.format.open_memmap(
        VECTOR_PATH, mode="r+"
    )

    chunk_counts = np.lib.format.open_memmap(
        COUNTS_PATH, mode="r+"
    )

    assert vectors.shape == (N, DIM)
    assert vectors.dtype == np.float32
    assert chunk_counts.shape == (N,)
    assert chunk_counts.dtype == np.int32

    print("Resuming from:", completed)

else:

    if any(p.exists() for p in [
        VECTOR_PATH, IDS_PATH, COUNTS_PATH
    ]):
        raise RuntimeError(
            "Incomplete initialization. Inspect artifacts."
        )

    completed = 0

    vectors = np.lib.format.open_memmap(
        VECTOR_PATH,
        mode="w+",
        dtype=np.float32,
        shape=(N, DIM)
    )

    chunk_counts = np.lib.format.open_memmap(
        COUNTS_PATH,
        mode="w+",
        dtype=np.int32,
        shape=(N,)
    )

    atomic_json(IDS_PATH, ids)

    atomic_json(STATE_PATH, {
        **config,
        "completed": 0
    })


def process_block(texts, start):

    end = start + len(texts)

    batch_vectors, counts = embed_song_batch(
        texts
    )

    assert np.isfinite(batch_vectors).all()

    assert np.allclose(
        np.linalg.norm(batch_vectors, axis=1),
        1.0,
        atol=1e-4
    )

    vectors[start:end] = batch_vectors
    chunk_counts[start:end] = counts

    vectors.flush()
    chunk_counts.flush()

    atomic_json(STATE_PATH, {
        **config,
        "completed": end
    })

    return end


print("\nGENERATING FULL-LYRICS EMBEDDINGS")

start_time = time.perf_counter()
initial = completed

buffer = []
rows_seen = 0

with (SOURCE / "songs.csv").open(
    encoding="utf-8-sig", newline=""
) as f:

    for idx, row in enumerate(csv.DictReader(f)):

        assert idx < N
        assert row["song_id"] == ids[idx]

        rows_seen += 1

        if idx < completed:
            continue

        buffer.append(row["lyrics"])

        if (
            len(buffer) == CHECKPOINT_SIZE
            or idx + 1 == N
        ):

            completed = process_block(
                buffer, completed
            )

            buffer.clear()

            elapsed = time.perf_counter() - start_time

            rate = (
                (completed - initial)
                / max(elapsed, 0.001)
            )

            eta = (
                (N - completed)
                / max(rate, 0.001)
            )

            print(
                f"{completed:,}/{N:,} "
                f"({100*completed/N:.1f}%) | "
                f"{rate:.1f} songs/sec | "
                f"ETA: {eta/60:.1f} min",
                flush=True
            )

assert rows_seen == N
assert completed == N

print("\nFINAL VALIDATION")

for start in range(0, N, 4096):

    block = vectors[start:start + 4096]

    assert np.isfinite(block).all()

    assert np.allclose(
        np.linalg.norm(block, axis=1),
        1.0,
        atol=1e-4
    )

assert (chunk_counts > 0).all()

manifest = {
    **config,
    "status": "complete",
    "total_chunks": int(chunk_counts.sum()),
    "average_chunks": float(chunk_counts.mean()),
    "maximum_chunks": int(chunk_counts.max()),
    "single_chunk_songs": int(
        (chunk_counts == 1).sum()
    ),
    "output_hashes": {
        name: file_hash(OUT / name)
        for name in [
            "embeddings.npy",
            "song_ids.json",
            "chunk_counts.npy"
        ]
    }
}

atomic_json(
    OUT / "manifest.json", manifest
)

print("Shape:", vectors.shape)
print("Dtype:", vectors.dtype)
print("Total chunks:", chunk_counts.sum())
print("Average chunks:", chunk_counts.mean())
print("Maximum chunks:", chunk_counts.max())
print("Single-chunk songs:",
      (chunk_counts == 1).sum())

print("Storage:",
      round(VECTOR_PATH.stat().st_size / 1024**2, 2),
      "MiB")

print("Output:", OUT)

print("\nFULL-LYRICS EMBEDDING GENERATION COMPLETE")
