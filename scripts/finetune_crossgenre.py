import json
import time
from pathlib import Path
from copy import deepcopy

import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.nn.functional as F

from torch.utils.data import DataLoader, TensorDataset
from scipy.sparse import load_npz

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "artifacts"
MODEL = ART / "collaborative_v3_20261202_204231"
OUT = ART / "optimization_v3_2"
DATA = ROOT / "data/training_v3/prepared"

SEED = 42
rng = np.random.default_rng(SEED)
torch.manual_seed(SEED)

device = torch.device(
    "mps" if torch.backends.mps.is_available() else "cpu"
)

started = time.perf_counter()

ids = json.loads((DATA / "song_ids.json").read_text())

lyrics = np.load(
    ART / "full_lyrics_embeddings_v1/embeddings.npy"
).astype(np.float32)

catalog = pd.read_csv(
    ROOT / "data/catalogue_v2/songs.csv",
    usecols=["song_id", "genre", "song_name", "artist"]
).set_index("song_id").loc[ids]

nlp = pd.read_csv(
    ART / "nlp_features_v1/nlp_features.csv"
).set_index("song_id").loc[ids]

checkpoint = torch.load(
    MODEL / "crossgenre/crossgenre_encoder.pt",
    map_location="cpu",
    weights_only=True
)

with np.load(MODEL / "best_collaborative_factors.npz") as f:
    cf = f["item_factors"]

train = load_npz(DATA / "train_binary.npz").tocsr()
support = train.getnnz(axis=0)

assert ids == json.loads(
    (MODEL / "crossgenre/song_ids.json").read_text()
)
assert ids == json.loads(
    (ART / "full_lyrics_embeddings_v1/song_ids.json").read_text()
)

def normalize(x):
    x = np.asarray(x, dtype=np.float32)
    return x / np.maximum(
        np.linalg.norm(x, axis=1, keepdims=True), 1e-8
    )

emotion = normalize(
    nlp[checkpoint["emotion_columns"]].to_numpy()
)
theme = normalize(
    nlp[checkpoint["theme_columns"]].to_numpy()
)

features = np.concatenate(
    [lyrics, emotion, theme], axis=1
).astype(np.float32)

cf = normalize(cf)
genres = pd.factorize(catalog.genre)[0]

assert features.shape == (len(ids), 412)
assert np.isfinite(features).all()

old_triplets = np.load(
    MODEL / "crossgenre/triplets.npz"
)

fit_pool = np.unique(old_triplets["train"])
val_pool = np.unique(old_triplets["validation"])

assert not np.intersect1d(fit_pool, val_pool).size

s = torch.tensor(lyrics, device=device)
b = torch.tensor(cf, device=device)
t = torch.tensor(theme, device=device)
e = torch.tensor(emotion, device=device)


def mine(pool, max_anchors):
    anchors = rng.choice(
        pool, min(max_anchors, len(pool)), replace=False
    )

    idx = torch.tensor(pool, device=device)
    sp, bp, tp, ep = s[idx], b[idx], t[idx], e[idx]

    result = []

    for start in range(0, len(anchors), 128):
        batch = anchors[start:start + 128]
        a = torch.tensor(batch, device=device)

        with torch.no_grad():
            sem = (s[a] @ sp.T).cpu().numpy()
            beh = (b[a] @ bp.T).cpu().numpy()
            th = (t[a] @ tp.T).cpu().numpy()
            emo = (e[a] @ ep.T).cpu().numpy()

        for row, anchor in enumerate(batch):
            positive = (
                (genres[pool] != genres[anchor])
                & (sem[row] >= .40)
                & (sem[row] < .90)
                & (beh[row] >= .15)
                & (th[row] >= .65)
            )

            candidates = np.flatnonzero(positive)

            if not len(candidates):
                continue

            quality = (
                .4 * sem[row]
                + .3 * beh[row]
                + .2 * th[row]
                + .1 * emo[row]
            )

            positives = candidates[
                np.argsort(quality[candidates])[-3:]
            ]

            for p in positives:
                # Match lexical difficulty while requiring
                # weaker thematic and behavioural evidence.
                negative = (
                    (pool != anchor)
                    & (pool != pool[p])
                    & (sem[row] >= sem[row, p] - .05)
                    & (sem[row] < .90)
                    & (th[row] <= th[row, p] - .15)
                    & (beh[row] <= beh[row, p] - .10)
                )

                negatives = np.flatnonzero(negative)

                if not len(negatives):
                    continue

                hard = negatives[
                    np.argsort(sem[row, negatives])[-10:]
                ]

                n = rng.choice(hard)

                result.append(
                    [anchor, pool[p], pool[n]]
                )

    return np.asarray(result, dtype=np.int64).reshape(-1, 3)


print("Mining difficult training examples...")

fit = mine(fit_pool, 18000)
val = mine(val_pool, 4000)

print("Training triplets:", len(fit))
print("Validation triplets:", len(val))

assert len(fit) >= 1000, "Insufficient training triplets"
assert len(val) >= 200, "Insufficient validation triplets"
assert not np.intersect1d(fit.ravel(), val.ravel()).size

np.savez_compressed(
    OUT / "hard_triplets.npz", train=fit, validation=val
)

del s, b, t, e

if device.type == "mps":
    torch.mps.empty_cache()


class CrossGenreEncoder(nn.Module):
    def __init__(self):
        super().__init__()
        self.encoder = nn.Sequential(
            nn.Linear(412, 512),
            nn.LayerNorm(512),
            nn.GELU(),
            nn.Dropout(.20),
            nn.Linear(512, 256),
            nn.LayerNorm(256),
            nn.GELU(),
            nn.Dropout(.10),
            nn.Linear(256, 128)
        )

    def forward(self, x):
        return F.normalize(self.encoder(x), dim=-1)


model = CrossGenreEncoder().to(device)
model.load_state_dict(checkpoint["state_dict"])

x = torch.tensor(features, device=device)
original = torch.tensor(lyrics, device=device)

loader = DataLoader(
    TensorDataset(torch.from_numpy(fit)),
    batch_size=512,
    shuffle=True
)

optimizer = torch.optim.AdamW(
    model.parameters(), lr=1e-4, weight_decay=1e-3
)


def evaluate(vectors):
    a, p, n = val.T
    positive = (vectors[a] * vectors[p]).sum(axis=1)
    negative = (vectors[a] * vectors[n]).sum(axis=1)
    gap = positive - negative

    return {
        "pair_accuracy": float((gap > 0).mean()),
        "margin_accuracy": float((gap >= .20).mean()),
        "mean_gap": float(gap.mean())
    }


def encode():
    model.eval()

    with torch.no_grad():
        return np.concatenate([
            model(x[i:i + 2048]).cpu().numpy()
            for i in range(0, len(x), 2048)
        ])


baseline = evaluate(lyrics)
previous = evaluate(encode())

print("SBERT:", baseline)
print("Previous encoder:", previous)

best = previous["pair_accuracy"]
best_state = deepcopy(model.state_dict())
best_epoch = 0
log = []

for epoch in range(1, 26):
    model.train()
    total_loss = 0

    for (batch,) in loader:
        a, p, n = batch.to(device).T

        za, zp, zn = model(x[a]), model(x[p]), model(x[n])

        positive = (za * zp).sum(dim=1)
        negative = (za * zn).sum(dim=1)

        triplet = F.relu(.20 + negative - positive).mean()

        perm = torch.randperm(len(a), device=device)

        preservation = F.mse_loss(
            (za * za[perm]).sum(dim=1),
            (original[a] * original[a[perm]]).sum(dim=1)
        )

        loss = triplet + .5 * preservation

        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()

        total_loss += loss.item() * len(a)

    metrics = evaluate(encode())

    log.append({
        "epoch": epoch,
        "loss": total_loss / len(fit),
        **metrics
    })

    print(
        f"Epoch {epoch:02d} | "
        f"Loss {total_loss / len(fit):.4f} | "
        f"Accuracy {metrics['pair_accuracy']:.2%} | "
        f"Gap {metrics['mean_gap']:.4f}"
    )

    if metrics["pair_accuracy"] > best + 1e-4:
        best = metrics["pair_accuracy"]
        best_epoch = epoch
        best_state = deepcopy(model.state_dict())

    elif epoch - best_epoch >= 5:
        print("Early stopping")
        break

model.load_state_dict(best_state)
vectors = encode()

assert vectors.shape == (len(ids), 128)
assert np.isfinite(vectors).all()

comparison = pd.DataFrame({
    "SBERT": baseline,
    "Previous encoder": previous,
    "Fine-tuned encoder": evaluate(vectors)
}).T

display_table = comparison.round(5)
print("\nHard-triplet validation")
print(display_table.to_string())

torch.save({
    **checkpoint,
    "state_dict": {
        k: v.cpu() for k, v in model.state_dict().items()
    },
    "best_epoch": best_epoch
}, OUT / "crossgenre_finetuned.pt")

np.save(OUT / "crossgenre_finetuned.npy", vectors)

(OUT / "song_ids.json").write_text(json.dumps(ids))

pd.DataFrame(log).to_csv(
    OUT / "finetuning_history.csv", index=False
)

comparison.to_csv(OUT / "hard_triplet_results.csv")

print("Best epoch:", best_epoch)
print("Runtime:", round((time.perf_counter() - started) / 60, 2), "min")
print("Fine-tuning complete.")
