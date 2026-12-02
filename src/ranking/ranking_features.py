import numpy as np

from src.retrieval.candidate_engine import top_k


FEATURE_NAMES = [
    "collaborative_score",
    "collaborative_rank",
    "semantic_similarity",
    "interest_max",
    "interest_weighted",
    "crossgenre_similarity",
    "augmented_similarity",
    "emotion_similarity",
    "theme_similarity",
    "genre_affinity",
    "item_support",
    "user_history_size",
    "cold_start",
    "low_support",
    "collaborative_available"
]


def unit(x):
    return x / np.maximum(
        np.linalg.norm(x, axis=-1, keepdims=True), 1e-8
    )


class RankingFeatures:
    def __init__(
        self, train, semantic, crossgenre, projected,
        emotion, theme, user_factors, item_factors,
        interests, interest_weights, interest_counts,
        genres
    ):
        self.train = train
        self.semantic = semantic
        self.crossgenre = crossgenre
        self.projected = projected
        self.emotion = emotion
        self.theme = theme
        self.user_factors = user_factors
        self.item_factors = item_factors
        self.interests = interests
        self.interest_weights = interest_weights
        self.interest_counts = interest_counts
        self.genres = genres

        self.support = train.getnnz(axis=0)
        self.seen = self.support > 0
        self.n_items = train.shape[1]

    def build(self, uid, excluded=None):
        history = self.train[uid].indices

        eligible = np.ones(self.n_items, dtype=bool)
        eligible[history] = False

        if excluded is not None:
            eligible[excluded] = False

        user = self.user_factors[uid]

        cf = self.item_factors @ user

        mean = unit(self.semantic[history].mean(axis=0))
        semantic = self.semantic @ mean

        k = self.interest_counts[uid]

        similarities = (
            self.interests[uid, :k] @ self.semantic.T
        )

        interest_max = similarities.max(axis=0)

        interest_weighted = (
            self.interest_weights[uid, :k] @ similarities
        )

        cross = self.crossgenre @ unit(
            self.crossgenre[history].mean(axis=0)
        )

        augmented = self.projected @ unit(user)

        emotion = self.emotion @ unit(
            self.emotion[history].mean(axis=0)
        )

        theme = self.theme @ unit(
            self.theme[history].mean(axis=0)
        )

        genre_counts = np.bincount(
            self.genres[history],
            minlength=self.genres.max() + 1
        )

        affinity = genre_counts[self.genres] / len(history)

        pools = [
            top_k(cf, eligible & self.seen, 500),
            top_k(semantic, eligible, 150),
            top_k(interest_max, eligible, 150),
            top_k(cross, eligible, 150),
            top_k(interest_max, eligible & ~self.seen, 100)
        ]

        candidates = np.unique(np.concatenate(pools))

        # Rank collaborative candidates without treating
        # missing item factors as observed evidence.
        cf_rank = np.zeros(self.n_items, dtype=np.float32)

        als_items = pools[0]

        cf_rank[als_items] = 1 / np.log2(
            np.arange(len(als_items)) + 2
        )

        warm_scores = cf[eligible & self.seen]

        cf_scaled = (
            cf - warm_scores.mean()
        ) / max(warm_scores.std(), 1e-6)

        cf_scaled[~self.seen] = 0

        support = self.support[candidates]

        features = np.column_stack([
            cf_scaled[candidates],
            cf_rank[candidates],
            semantic[candidates],
            interest_max[candidates],
            interest_weighted[candidates],
            cross[candidates],
            augmented[candidates],
            emotion[candidates],
            theme[candidates],
            affinity[candidates],
            np.log1p(support),
            np.full(len(candidates), np.log1p(len(history))),
            support == 0,
            support <= 5,
            support > 0
        ]).astype(np.float32)

        assert features.shape[1] == len(FEATURE_NAMES)
        assert np.isfinite(features).all()

        return candidates, features, als_items
