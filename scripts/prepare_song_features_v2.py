import json
import ast
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.preprocessing import MinMaxScaler

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data/catalogue_v2"
OUT = ROOT / "data/training_v2"

AUDIO = [
    "danceability", "energy", "loudness",
    "speechiness", "acousticness",
    "instrumentalness", "liveness",
    "valence", "tempo"
]

columns = [
    "song_id", "song_name", "artist",
    "album_name", "genre", "niche_genres",
    "year", "popularity",
    "total_artist_followers",
    "avg_artist_popularity"
] + AUDIO

print("Loading compact catalogue metadata...")

df = pd.read_csv(
    SOURCE / "songs.csv",
    usecols=columns,
    dtype={"song_id": str}
)

ids = json.loads(
    (SOURCE / "song_ids.json").read_text()
)

assert len(df) == 59959
assert df.song_id.is_unique
assert df.song_id.tolist() == ids
assert df.genre.nunique() == 16

df = df.rename(columns={
    "song_name": "name",
    "artist": "artists"
})

numeric = [
    "year", "popularity",
    "total_artist_followers",
    "avg_artist_popularity"
] + AUDIO

for col in numeric:
    df[col] = pd.to_numeric(
        df[col], errors="coerce"
    )

assert np.isfinite(df[AUDIO].to_numpy()).all()

print("Handling missing artist metadata...")

imputation = {}

for col in [
    "total_artist_followers",
    "avg_artist_popularity"
]:
    missing = df[col].isna()

    df[f"missing_{col}"] = missing.astype("int8")

    medians = df.groupby("genre")[col].transform("median")

    df[col] = (
        df[col]
        .fillna(medians)
        .fillna(df[col].median())
    )

    imputation[col] = int(missing.sum())

print("Recovering effective popularity...")

old = pd.read_csv(
    ROOT / "data/song_characteristics.csv",
    usecols=["song_id", "effective_popularity"]
).set_index("song_id")

assert old.index.is_unique

df["effective_popularity"] = (
    df.song_id.map(old.effective_popularity)
    .fillna(df.popularity)
    .clip(0, 100)
)

print("Engineering audio features...")

df["dance_energy"] = (
    df.danceability + df.energy
) / 2

df["mood_score"] = df.valence * df.energy

df["tempo_bucket"] = pd.cut(
    df.tempo,
    bins=[-np.inf, 90, 130, np.inf],
    labels=["slow", "mid", "fast"]
).astype(str)

df["log_artist_followers"] = np.log1p(
    df.total_artist_followers.clip(lower=0)
)

# Stable popularity buckets.
df["popularity_tier"] = pd.cut(
    df.effective_popularity,
    bins=[-np.inf, 10, 25, 50, 75, np.inf],
    labels=[
        "very_low", "low", "mid",
        "high", "very_high"
    ]
).astype(str)

scaler = MinMaxScaler()

scaled = scaler.fit_transform(df[AUDIO])

for i, col in enumerate(AUDIO):
    df[f"norm_{col}"] = scaled[:, i]

print("Encoding recovered subgenres...")

def parse_tags(value):
    try:
        tags = ast.literal_eval(str(value))

        if isinstance(tags, (list, tuple)):
            return sorted({
                str(t).strip().lower()
                for t in tags
                if str(t).strip()
            })

    except (ValueError, SyntaxError):
        pass

    return []

tags = df.niche_genres.map(parse_tags)

counts = tags.explode().value_counts()

# Compact multi-label representation.
# Preserve complete tags in catalogue_v2.
vocabulary = counts.head(40).index.tolist()

tag_sets = tags.map(set)

for i, tag in enumerate(vocabulary):
    df[f"subgenre_{i:02d}"] = tag_sets.map(
        lambda values: int(tag in values)
    ).astype("int8")

df["subgenre_count"] = tags.map(len)

# Raw tag lists remain in catalogue_v2,
# not in the model's categorical encoder.
df = df.drop(columns=["niche_genres"])

numeric_df = df.select_dtypes(include="number")

assert np.isfinite(numeric_df.to_numpy()).all()
assert df.song_id.tolist() == ids

OUT.mkdir(parents=True, exist_ok=True)

target = OUT / "song_characteristics.csv"
manifest_path = OUT / "feature_manifest.json"

if target.exists() or manifest_path.exists():
    raise RuntimeError(
        "Output already exists. Inspect before rerunning."
    )

manifest = {
    "songs": len(df),
    "genres": sorted(df.genre.unique().tolist()),
    "columns": df.columns.tolist(),
    "imputed_artist_metadata": imputation,
    "subgenre_vocabulary": {
        f"subgenre_{i:02d}": tag
        for i, tag in enumerate(vocabulary)
    },
    "audio_scaler": {
        "columns": AUDIO,
        "min": scaler.data_min_.tolist(),
        "max": scaler.data_max_.tolist()
    },
    "embedding_path": str(
        SOURCE / "embeddings.npy"
    ),
    "embedding_dimensions": 384,
    "effective_popularity_policy":
        "Preserve existing; source popularity for new songs"
}

df.to_csv(target, index=False, mode="x")

with manifest_path.open("x") as f:
    json.dump(manifest, f, indent=2)

print("\nFEATURE VALIDATION")
print("Shape:", df.shape)
print("Unique IDs:", df.song_id.nunique())
print("Genres:", df.genre.nunique())
print("Missing values:", int(df.isna().sum().sum()))
print("Subgenre features:", len(vocabulary))
print("Imputed metadata:", imputation)
print("Output size:",
      round(target.stat().st_size / 1024**2, 2),
      "MiB")

print("\nOutput:", target)
print("Manifest:", manifest_path)
print("SONG FEATURE PREPARATION COMPLETE")
