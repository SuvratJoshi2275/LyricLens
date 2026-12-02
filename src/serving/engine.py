import json
import re
import ast
import unicodedata
from threading import Lock
from pathlib import Path

import numpy as np
import pandas as pd

from scipy.sparse import load_npz

from src.retrieval.candidate_engine import top_k, normalize


ROOT = Path(__file__).resolve().parents[2]


class LyricLensEngine:
    def __init__(self):
        self.config = json.loads(
            (ROOT / "configs/production.json").read_text()
        )

        cfg = self.config

        data = ROOT / cfg["training_data"]
        semantic_dir = ROOT / cfg["semantic_embeddings"]
        model_dir = ROOT / cfg["collaborative_model"]
        cross_dir = ROOT / cfg["crossgenre_model"]
        interest_dir = ROOT / cfg["interest_profiles"]

        self.song_ids = json.loads(
            (data / "song_ids.json").read_text()
        )

        self.song_index = {
            sid: i for i, sid in enumerate(self.song_ids)
        }

        for folder in [semantic_dir, cross_dir]:
            assert self.song_ids == json.loads(
                (folder / "song_ids.json").read_text()
            )

        self.catalog = pd.read_csv(
            ROOT / cfg["catalogue"],
            usecols=["song_id", "song_name", "artist", "genre"]
        ).set_index("song_id").loc[self.song_ids].reset_index()

        self.genres = self.catalog.genre.to_numpy()

        self.semantic = np.load(
            semantic_dir / "embeddings.npy", mmap_mode="r"
        )

        self.crossgenre = np.load(
            cross_dir / "crossgenre_finetuned.npy", mmap_mode="r"
        )

        self.train = load_npz(
            data / "train_binary.npz"
        ).tocsr()

        self.support = self.train.getnnz(axis=0)
        self.seen = self.support > 0

        with np.load(
            model_dir / "best_collaborative_factors.npz"
        ) as factors:
            self.user_factors = factors["user_factors"]
            self.item_factors = factors["item_factors"]

            assert np.array_equal(
                factors["seen_items"], self.seen
            )

        self.normalized_items = normalize(self.item_factors)

        self.interests = np.load(
            interest_dir / "interest_vectors.npy",
            mmap_mode="r"
        )

        self.interest_counts = np.load(
            interest_dir / "interest_counts.npy"
        )

        nlp = pd.read_csv(
            ROOT / cfg["nlp_features"] / "nlp_features.csv"
        ).set_index("song_id").loc[self.song_ids]

        self.emotion_cols = [
            c for c in nlp if c.startswith("emotion_")
            and c not in ["emotion_margin", "emotion_uncertain"]
        ]

        self.theme_cols = [
            c for c in nlp if c.startswith("theme_")
            and c not in ["theme_margin", "theme_uncertain"]
        ]

        self.nlp_uncertainty = {}

        for prefix in ("emotion", "theme"):
            column = prefix + "_uncertain"

            if column in nlp.columns:
                self.nlp_uncertainty[prefix] = (
                    nlp[column].astype(str)
                    .str.strip().str.lower()
                    .map({
                        "true": True, "false": False,
                        "1": True, "0": False,
                        "1.0": True, "0.0": False
                    })
                    .fillna(True).to_numpy(dtype=bool)
                )

        self.emotion = normalize(
            nlp[self.emotion_cols].to_numpy(dtype=np.float32)
        )

        self.theme = normalize(
            nlp[self.theme_cols].to_numpy(dtype=np.float32)
        )

        self.n_songs = len(self.song_ids)
        self.n_users = self.train.shape[0]

        assert self.semantic.shape == (self.n_songs, 384)
        assert self.crossgenre.shape == (self.n_songs, 128)
        assert self.item_factors.shape == (self.n_songs, 128)
        assert self.user_factors.shape == (self.n_users, 128)
        assert self.emotion.shape == (self.n_songs, 12)
        assert self.theme.shape == (self.n_songs, 16)

        self.query_model = None
        self.query_lock = Lock()

    @staticmethod
    def format_artist(value):
        text = str(value).strip()

        if text.startswith("["):
            try:
                artists = ast.literal_eval(text)

                if isinstance(artists, list):
                    return ", ".join(map(str, artists))
            except (ValueError, SyntaxError):
                pass

        return text

    @staticmethod
    def title_key(title):
        text = unicodedata.normalize("NFKC", str(title))
        text = text.casefold()

        version = (
            r"live|remaster(?:ed)?|acoustic|radio edit|"
            r"stereo|mono|alternate|demo|original version"
        )

        text = re.sub(
            rf"\s*[\(\[][^(\[]*(?:{version})[^)\]]*[)\]]",
            "", text
        )

        text = re.sub(
            rf"\s+-\s+.*(?:{version}).*$",
            "", text
        )

        return re.sub(r"[^\w]+", " ", text).strip()

    def song(self, idx):
        row = self.catalog.iloc[int(idx)]

        return {
            "song_id": str(row.song_id),
            "title": str(row.song_name),
            "artist": self.format_artist(row.artist),
            "genre": str(row.genre),
            "cold_start": bool(not self.seen[idx])
        }

    def enriched_song(self, idx):
        row = self.song(idx)

        for prefix, field in [
            ("emotion", "emotions"),
            ("theme", "themes")
        ]:
            uncertainty = self.nlp_uncertainty.get(prefix)

            if uncertainty is None or uncertainty[idx]:
                continue

            values = getattr(self, prefix)[idx]
            columns = getattr(self, prefix + "_cols")

            if not np.isfinite(values).all():
                continue

            best = int(np.argmax(values))

            if values[best] <= 0:
                continue

            label = columns[best].removeprefix(
                prefix + "_"
            ).replace("_", " ").title()

            row[field] = [label]

            if prefix == "emotion":
                row["dominant_emotion"] = label

        return row

    def resolve(self, song_id):
        if song_id not in self.song_index:
            raise KeyError("Unknown song ID")

        return self.song_index[song_id]

    def results(self, scores, eligible, limit):
        ranked = top_k(scores, eligible, limit * 5)

        output = []
        used = set()

        for idx in ranked:
            row = self.song(idx)

            key = (
                self.title_key(row["title"]),
                row["artist"].casefold()
            )

            if key in used:
                continue

            used.add(key)

            row["score"] = round(float(scores[idx]), 6)
            output.append(row)

            if len(output) == limit:
                break

        return output

    def search(self, query, limit=20):
        query = query.strip()

        if not query:
            return []

        titles = self.catalog.song_name.astype(str)
        artists = self.catalog.artist.astype(str)

        matches = (
            titles.str.contains(query, case=False, regex=False)
            | artists.str.contains(query, case=False, regex=False)
        )

        indices = np.flatnonzero(matches.to_numpy())

        return [self.song(i) for i in indices[:limit]]

    def personalized(self, user_idx, limit=20):
        if not 0 <= user_idx < self.n_users:
            raise ValueError("Unknown user index")

        scores = self.item_factors @ self.user_factors[user_idx]

        eligible = self.seen.copy()
        eligible[self.train[user_idx].indices] = False

        return self.results(scores, eligible, limit)

    def discover(self, song_id, limit=20, cross_genre=True):
        anchor = self.resolve(song_id)

        signals = {
            "semantic": self.semantic @ self.semantic[anchor],
            "crossgenre": self.crossgenre @ self.crossgenre[anchor],
            "theme": self.theme @ self.theme[anchor],
            "emotion": self.emotion @ self.emotion[anchor],
            "collaborative": (
                self.normalized_items
                @ self.normalized_items[anchor]
            )
        }

        weights = self.config["discovery_weights"].copy()

        if not self.seen[anchor]:
            weights["collaborative"] = 0

        total = sum(weights.values())

        scores = sum(
            weights[name] * values
            for name, values in signals.items()
        ) / total

        eligible = np.ones(self.n_songs, dtype=bool)
        eligible[anchor] = False

        # Suppress probable identical lyric records.
        eligible &= signals["semantic"] < .995

        if cross_genre:
            eligible &= self.genres != self.genres[anchor]

        results = self.results(scores, eligible, limit)

        for row in results:
            idx = self.resolve(row["song_id"])

            row["similarities"] = {
                name: round(float(values[idx]), 4)
                for name, values in signals.items()
            }

        return results

    def explore(self, song_ids, limit=20, cold_only=False):
        if not song_ids:
            raise ValueError("Select at least one song")

        indices = np.unique([
            self.resolve(sid) for sid in song_ids
        ])

        vectors = self.semantic[indices]

        similarities = vectors @ self.semantic.T

        scores = (
            .30 * similarities.mean(axis=0)
            + .70 * similarities.max(axis=0)
        )

        eligible = np.ones(self.n_songs, dtype=bool)
        eligible[indices] = False

        if cold_only:
            eligible &= ~self.seen

        return self.results(scores, eligible, limit)

    def explore_user(self, user_idx, limit=20, cold_only=False):
        if not 0 <= user_idx < self.n_users:
            raise ValueError("Unknown user index")

        history = self.train[user_idx].indices
        k = int(self.interest_counts[user_idx])

        vectors = self.interests[user_idx, :k]
        similarities = vectors @ self.semantic.T

        mean = normalize(self.semantic[history].mean(axis=0))

        scores = (
            .30 * (self.semantic @ mean)
            + .70 * similarities.max(axis=0)
        )

        eligible = np.ones(self.n_songs, dtype=bool)
        eligible[history] = False

        if cold_only:
            eligible &= ~self.seen

        return self.results(scores, eligible, limit)

    def semantic_search(self, query, limit=20):
        if not query.strip():
            raise ValueError("Query cannot be empty")

        with self.query_lock:
            if self.query_model is None:
                from sentence_transformers import SentenceTransformer

                self.query_model = SentenceTransformer(
                    self.config["embedding_model"],
                    device="cpu",
                    local_files_only=True
                )

            vector = self.query_model.encode(
                query,
                normalize_embeddings=True
            )

        scores = self.semantic @ vector

        return self.results(
            scores,
            np.ones(self.n_songs, dtype=bool),
            limit
        )
