import sys
import time
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from src.serving.engine import LyricLensEngine

started = time.perf_counter()

engine = LyricLensEngine()

print("Engine loaded:", round(time.perf_counter() - started, 2), "s")
print("Catalogue:", engine.n_songs)
print("Collaborative users:", engine.n_users)
print("Cold-start songs:", (~engine.seen).sum())


def check(name, function):
    start = time.perf_counter()

    results = function()

    assert len(results) > 0

    ids = [row["song_id"] for row in results]

    assert len(ids) == len(set(ids))

    elapsed = (time.perf_counter() - start) * 1000

    print(f"\n{name}: PASSED | {elapsed:.2f} ms")

    for row in results[:3]:
        print(
            row["title"], "|",
            row["artist"], "|",
            row["genre"]
        )

    return results


matches = check(
    "Metadata search",
    lambda: engine.search("Pink Floyd")
)

anchor = matches[0]["song_id"]

recommendations = check(
    "ALS personalization",
    lambda: engine.personalized(0, 20)
)

history = set(engine.train[0].indices)

assert not any(
    engine.resolve(row["song_id"]) in history
    for row in recommendations
)

discovery = check(
    "Cross-genre discovery",
    lambda: engine.discover(anchor, 20)
)

anchor_genre = engine.song(engine.resolve(anchor))["genre"]

assert all(
    row["genre"] != anchor_genre
    for row in discovery
)

seeds = [row["song_id"] for row in matches[:5]]

check(
    "Content-based exploration",
    lambda: engine.explore(seeds, 20)
)

cold = check(
    "Cold-start exploration",
    lambda: engine.explore(seeds, 20, cold_only=True)
)

assert all(row["cold_start"] for row in cold)

check(
    "Natural-language search",
    lambda: engine.semantic_search(
        "Songs about existential loneliness and regret",
        20
    )
)

print("\nAll serving engine smoke tests passed.")
