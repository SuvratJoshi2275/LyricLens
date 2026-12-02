import json
from pathlib import Path

import numpy as np
import pandas as pd

from scipy.sparse import load_npz

from src.ranking.ranking_features import RankingFeatures, unit


ROOT = Path(__file__).resolve().parents[2]
ART = ROOT / "artifacts"
DATA = ROOT / "data/training_v3/prepared"

BASE = ART / "collaborative_v3_20261202_204231"
PROD = ART / "production_v3_1"
OPT = ART / "optimization_v3_2"


def load_ranking_engine():
    ids = json.loads((DATA / "song_ids.json").read_text())

    for path in [
        ART / "full_lyrics_embeddings_v1/song_ids.json",
        BASE / "crossgenre/song_ids.json",
        OPT / "song_ids.json"
    ]:
        assert ids == json.loads(path.read_text()), path

    train = load_npz(DATA / "train_binary.npz").tocsr()
    validation = load_npz(DATA / "validation.npz").tocsr()

    assert train.multiply(validation).nnz == 0

    semantic = np.load(
        ART / "full_lyrics_embeddings_v1/embeddings.npy",
        mmap_mode="r"
    )

    crossgenre = np.load(
        OPT / "crossgenre_finetuned.npy", mmap_mode="r"
    )

    projected = np.load(
        BASE / "content_augmentation/projected_embeddings.npy",
        mmap_mode="r"
    )

    with np.load(BASE / "best_collaborative_factors.npz") as f:
        users = f["user_factors"]
        items = f["item_factors"]
        seen = f["seen_items"]

    assert np.array_equal(seen, train.getnnz(axis=0) > 0)

    nlp = pd.read_csv(
        ART / "nlp_features_v1/nlp_features.csv"
    ).set_index("song_id").loc[ids]

    emotion_cols = [
        c for c in nlp if c.startswith("emotion_")
        and c not in ["emotion_margin", "emotion_uncertain"]
    ]

    theme_cols = [
        c for c in nlp if c.startswith("theme_")
        and c not in ["theme_margin", "theme_uncertain"]
    ]

    assert len(emotion_cols) == 12
    assert len(theme_cols) == 16

    emotion = unit(
        nlp[emotion_cols].to_numpy(dtype=np.float32)
    )

    theme = unit(
        nlp[theme_cols].to_numpy(dtype=np.float32)
    )

    catalog = pd.read_csv(
        ROOT / "data/catalogue_v2/songs.csv",
        usecols=["song_id", "song_name", "artist", "genre"]
    ).set_index("song_id").loc[ids].reset_index()

    genres = pd.factorize(catalog.genre)[0]

    interests = np.load(
        PROD / "interest_vectors.npy", mmap_mode="r"
    )

    weights = np.load(PROD / "interest_weights.npy")
    counts = np.load(PROD / "interest_counts.npy")

    assert semantic.shape == (len(ids), 384)
    assert crossgenre.shape == projected.shape == items.shape
    assert users.shape[0] == train.shape[0]
    assert interests.shape == (train.shape[0], 5, 384)
    assert np.all((counts >= 1) & (counts <= 5))

    engine = RankingFeatures(
        train, semantic, crossgenre, projected,
        emotion, theme, users, items,
        interests, weights, counts, genres
    )

    return engine, validation, catalog
