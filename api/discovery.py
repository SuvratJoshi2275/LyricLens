import numpy as np

from fastapi import APIRouter, Request, Query
from pydantic import BaseModel, Field

router = APIRouter(prefix="/api", tags=["Discovery"])


class GenreRequest(BaseModel):
    genre: str
    limit: int = Field(default=24, ge=1, le=100)
    offset: int = Field(default=0, ge=0)
    cold_only: bool = False
    beyond: bool = False


class EmotionRequest(BaseModel):
    emotion: str
    limit: int = Field(default=20, ge=1, le=100)
    genre_filter: str | None = None


class ThemeRequest(BaseModel):
    theme: str
    limit: int = Field(default=20, ge=1, le=100)
    cross_genre_diversity: bool = True


def get_engine(request):
    return request.app.state.engine


def genre_mask(model, genre):
    mask = np.array([
        str(g).casefold() == genre.strip().casefold()
        for g in model.genres
    ])

    if not mask.any():
        raise ValueError(f"Unknown genre: {genre}")

    return mask


def payload(rows, method, **extra):
    return {
        "method": method,
        "count": len(rows),
        "results": rows,
        **extra
    }


@router.get("/genres")
def genres(request: Request):
    model = get_engine(request)
    names, counts = np.unique(
        model.genres, return_counts=True
    )

    return {
        "genres": [
            {"genre": str(g), "songs": int(n)}
            for g, n in zip(names, counts)
        ]
    }


@router.post("/recommend/genre")
def recommend_genre(body: GenreRequest, request: Request):
    model = get_engine(request)
    mask = genre_mask(model, body.genre)

    if body.beyond:
        centroid = model.semantic[mask].mean(axis=0)
        centroid /= max(np.linalg.norm(centroid), 1e-8)
        scores = model.semantic @ centroid
        eligible = ~mask
        method = "genre_semantic_discovery"
    else:
        scores = model.support.astype(float)
        eligible = mask.copy()
        method = "genre_popularity"

    if body.cold_only:
        eligible &= ~model.seen

    indices = np.flatnonzero(eligible)
    order = np.argsort(-scores[indices], kind="stable")
    ranked = indices[order]

    page = ranked[body.offset:body.offset + body.limit]

    rows = []

    for idx in page:
        row = model.song(idx)
        row["score"] = float(scores[idx])
        row["listener_support"] = int(model.support[idx])
        rows.append(row)

    return payload(
        rows,
        method,
        genre=body.genre,
        total=len(ranked),
        offset=body.offset,
        has_more=body.offset + len(rows) < len(ranked)
    )


@router.get("/genres/{genre}/songs")
def browse_genre(
    genre: str,
    request: Request,
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0)
):
    return recommend_genre(
        GenreRequest(
            genre=genre,
            limit=limit,
            offset=offset
        ),
        request
    )


def feature_retrieval(model, label, prefix, limit, genre=None):
    label = label.strip().lower()
    label = label.replace(" ", "_").replace("-", "_")

    aliases = {
        "loss_and_grief": "loss_grief",
        "guilt_and_regret": "guilt_regret"
    }

    label = aliases.get(label, label)

    columns = getattr(model, prefix + "_cols")
    matrix = getattr(model, prefix)
    column = f"{prefix}_{label}"

    if column not in columns:
        raise ValueError(f"Unknown {prefix}: {label}")

    scores = matrix[:, columns.index(column)]
    eligible = np.isfinite(scores)

    if genre:
        eligible &= genre_mask(model, genre)

    return model.results(scores, eligible, limit)


@router.post("/recommend/emotion")
def emotion(body: EmotionRequest, request: Request):
    rows = feature_retrieval(
        get_engine(request),
        body.emotion,
        "emotion",
        body.limit,
        body.genre_filter
    )

    return payload(
        rows, "emotion_retrieval",
        emotion=body.emotion
    )


@router.post("/recommend/theme")
def theme(body: ThemeRequest, request: Request):
    model = get_engine(request)

    rows = feature_retrieval(
        model, body.theme, "theme",
        min(body.limit * 5, 500)
    )

    if body.cross_genre_diversity:
        selected = []
        remaining = []
        counts = {}
        cap = max(1, (body.limit + 3) // 4)

        for row in rows:
            genre = row["genre"]

            if counts.get(genre, 0) < cap:
                selected.append(row)
                counts[genre] = counts.get(genre, 0) + 1
            else:
                remaining.append(row)

        rows = selected + remaining

    return payload(
        rows[:body.limit],
        "theme_retrieval",
        theme=body.theme
    )


# Artist discovery using existing trained representations.

class ArtistRequest(BaseModel):
    artist: str = Field(min_length=1, max_length=200)
    limit: int = Field(default=24, ge=1, le=100)
    exclude_same_artist: bool = True


def artist_mask(model, artist):
    import ast
    import unicodedata

    def key(value):
        return unicodedata.normalize(
            "NFKC", str(value)
        ).strip().casefold()

    target = key(artist)

    def matches(value):
        text = str(value)

        if key(model.format_artist(text)) == target:
            return True

        try:
            parsed = ast.literal_eval(text)
            if isinstance(parsed, list):
                return any(key(a) == target for a in parsed)
        except (ValueError, SyntaxError):
            pass

        return key(text) == target

    return np.array([
        matches(a) for a in model.catalog.artist
    ], dtype=bool)


@router.get("/artists/songs")
def artist_songs(
    request: Request,
    artist: str = Query(min_length=1, max_length=200),
    limit: int = Query(default=50, ge=1, le=100),
    offset: int = Query(default=0, ge=0)
):
    model = get_engine(request)
    indices = np.flatnonzero(artist_mask(model, artist))

    ranked = indices[np.argsort(
        -model.support[indices], kind="stable"
    )]

    page = ranked[offset:offset + limit]

    return payload(
        [model.song(i) for i in page],
        "artist_catalogue",
        artist=artist,
        total=len(ranked),
        offset=offset,
        has_more=offset + len(page) < len(ranked)
    )


@router.post("/recommend/artist")
def recommend_artist(body: ArtistRequest, request: Request):
    model = get_engine(request)
    mask = artist_mask(model, body.artist)

    if not mask.any():
        raise ValueError("Artist not found in catalogue")

    def centroid_scores(matrix, selected):
        vector = matrix[selected].mean(axis=0)
        norm = np.linalg.norm(vector)

        if norm < 1e-8:
            return np.zeros(model.n_songs, dtype=np.float32)

        return matrix @ (vector / norm)

    signals = {
        "semantic": centroid_scores(model.semantic, mask),
        "crossgenre": centroid_scores(model.crossgenre, mask),
        "theme": centroid_scores(model.theme, mask),
        "emotion": centroid_scores(model.emotion, mask)
    }

    weights = model.config["discovery_weights"].copy()

    warm = mask & model.seen

    if warm.any():
        signals["collaborative"] = centroid_scores(
            model.normalized_items, warm
        )
    else:
        weights["collaborative"] = 0

    scores = sum(
        weights[name] * values
        for name, values in signals.items()
    ) / sum(weights.values())

    eligible = np.isfinite(scores)

    if body.exclude_same_artist:
        eligible &= ~mask

    rows = model.results(scores, eligible, body.limit)

    return payload(
        rows,
        "artist_hybrid_discovery",
        artist=body.artist,
        source_tracks=int(mask.sum()),
        related_artists=list(dict.fromkeys(
            row["artist"] for row in rows
        ))[:10]
    )
