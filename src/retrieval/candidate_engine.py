from dataclasses import dataclass

import numpy as np


@dataclass
class RetrievalConfig:
    collaborative_depth: int = 500
    semantic_depth: int = 300
    crossgenre_depth: int = 300
    cold_depth: int = 100

    collaborative_weight: float = 0.75
    semantic_weight: float = 0.15
    crossgenre_weight: float = 0.10


def normalize(x):
    x = np.asarray(x, dtype=np.float32)
    norm = np.linalg.norm(x, axis=-1, keepdims=True)
    return x / np.maximum(norm, 1e-8)


def top_k(scores, mask, k):
    indices = np.flatnonzero(mask)

    if k <= 0 or not len(indices):
        return np.empty(0, dtype=np.int32)

    k = min(k, len(indices))
    values = scores[indices]

    selected = np.argpartition(-values, k - 1)[:k]
    selected = selected[np.argsort(-values[selected])]

    return indices[selected]


def scale_scores(scores):
    from scipy.stats import rankdata

    scores = np.asarray(scores, dtype=np.float32)

    if len(scores) <= 1:
        return np.ones_like(scores)

    ranks = rankdata(scores, method="average")
    return ((ranks - 1) / (len(scores) - 1)).astype(np.float32)


class CandidateEngine:
    def __init__(
        self,
        semantic,
        crossgenre,
        item_factors,
        item_support,
        config=None
    ):
        self.semantic = semantic
        self.crossgenre = crossgenre
        self.item_factors = item_factors
        self.seen = np.asarray(item_support) > 0
        self.config = config or RetrievalConfig()
        self.n_items = len(semantic)

        assert len(crossgenre) == self.n_items
        assert len(item_factors) == self.n_items
        assert len(self.seen) == self.n_items

    def retrieve(
        self,
        history,
        interests,
        user_factor=None,
        excluded=None
    ):
        cfg = self.config
        history = np.asarray(history, dtype=int)
        interests = normalize(np.atleast_2d(interests))

        if not len(interests) or not np.any(interests):
            raise ValueError("At least one valid interest is required")

        eligible = np.ones(self.n_items, dtype=bool)
        eligible[history] = False

        if excluded is not None:
            eligible[np.asarray(excluded, dtype=int)] = False

        mean_interest = normalize(interests.mean(axis=0))

        single = self.semantic @ mean_interest
        multi = (interests @ self.semantic.T).max(axis=0)

        semantic_scores = 0.3 * single + 0.7 * multi

        if len(history):
            cross_profile = normalize(
                self.crossgenre[history].mean(axis=0)
            )
            cross_scores = self.crossgenre @ cross_profile
        else:
            cross_scores = semantic_scores.copy()

        pools = {
            "semantic": top_k(
                semantic_scores, eligible, cfg.semantic_depth
            ),
            "crossgenre": top_k(
                cross_scores, eligible, cfg.crossgenre_depth
            ),
            "cold": top_k(
                semantic_scores,
                eligible & ~self.seen,
                cfg.cold_depth
            )
        }

        cf_scores = None

        if user_factor is not None:
            cf_scores = self.item_factors @ user_factor

            pools["collaborative"] = top_k(
                cf_scores,
                eligible & self.seen,
                cfg.collaborative_depth
            )

        candidates = np.unique(
            np.concatenate(list(pools.values()))
        )

        if not len(candidates):
            return candidates, np.empty(0), pools

        sem = scale_scores(semantic_scores[candidates])
        cross = scale_scores(cross_scores[candidates])

        content = (
            cfg.semantic_weight * sem
            + cfg.crossgenre_weight * cross
        ) / (cfg.semantic_weight + cfg.crossgenre_weight)

        scores = content.copy()

        if cf_scores is None:
            order = np.argsort(-scores, kind="stable")
            return candidates[order], scores[order], pools

        warm = self.seen[candidates]

        # Calibrate collaborative and content signals
        # within the same eligible warm candidate pool.
        if warm.any():
            cf = scale_scores(cf_scores[candidates[warm]])
            warm_content = (
                cfg.semantic_weight
                * scale_scores(semantic_scores[candidates[warm]])
                + cfg.crossgenre_weight
                * scale_scores(cross_scores[candidates[warm]])
            ) / (cfg.semantic_weight + cfg.crossgenre_weight)

            scores[warm] = (
                cfg.collaborative_weight * cf
                + (1 - cfg.collaborative_weight) * warm_content
            )

        warm_positions = np.flatnonzero(warm)
        cold_positions = np.flatnonzero(~warm)

        warm_order = warm_positions[
            np.argsort(-scores[warm_positions], kind="stable")
        ]

        cold_order = cold_positions[
            np.argsort(-scores[cold_positions], kind="stable")
        ]

        # Cold items are inserted separately by the
        # discovery allocation policy.
        order = np.concatenate([warm_order, cold_order])

        pools["cold"] = candidates[cold_order]

        return candidates[order], scores[order], pools
