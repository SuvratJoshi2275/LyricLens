import os
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from api.schemas import (
    PersonalizedRequest,
    DiscoveryRequest,
    ExploreRequest,
    InterestRequest,
    SemanticRequest
)

from src.serving.engine import LyricLensEngine


@asynccontextmanager
async def lifespan(app):
    app.state.engine = LyricLensEngine()
    yield
    app.state.engine = None


app = FastAPI(
    title="LyricLens API",
    version="3.2.0",
    description="Collaborative and cross-genre music recommendation",
    lifespan=lifespan
)

origins = os.getenv(
    "LYRICLENS_CORS_ORIGINS",
    "http://localhost:3000,http://localhost:5173,"
    "http://127.0.0.1:3000,http://127.0.0.1:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in origins],
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"]
)


@app.exception_handler(KeyError)
async def missing_resource(request, exc):
    return JSONResponse(
        status_code=404,
        content={"detail": str(exc)}
    )


@app.exception_handler(ValueError)
async def invalid_request(request, exc):
    return JSONResponse(
        status_code=400,
        content={"detail": str(exc)}
    )


def engine(request):
    return request.app.state.engine


def response(results, method):
    return {
        "method": method,
        "count": len(results),
        "results": results
    }


@app.get("/")
def root():
    return {
        "name": "LyricLens",
        "version": "3.2.0",
        "documentation": "/docs"
    }


@app.get("/api/health")
def health(request: Request):
    model = engine(request)

    return {
        "status": "ready",
        "version": model.config["version"],
        "songs": model.n_songs,
        "collaborative_model": "ALS-128"
    }


@app.get("/api/catalogue")
def catalogue(request: Request):
    model = engine(request)

    return {
        "songs": model.n_songs,
        "genres": sorted(set(model.genres.tolist())),
        "cold_start_songs": int((~model.seen).sum()),
        "collaborative_users": model.n_users
    }


@app.get("/api/search")
def search(
    request: Request,
    q: str = Query(min_length=1, max_length=200),
    limit: int = Query(default=20, ge=1, le=100)
):
    return response(
        engine(request).search(q, limit),
        "metadata_search"
    )


@app.get("/api/songs/{song_id}")
def song(song_id: str, request: Request):
    model = engine(request)
    return model.enriched_song(model.resolve(song_id))


@app.post("/api/recommend/personalized")
def personalized(body: PersonalizedRequest, request: Request):
    return response(
        engine(request).personalized(
            body.user_idx, body.limit
        ),
        "ALS-128"
    )


@app.post("/api/recommend/discover")
def discover(body: DiscoveryRequest, request: Request):
    return response(
        engine(request).discover(
            body.song_id, body.limit, body.cross_genre
        ),
        "thematic_hybrid"
    )


@app.post("/api/recommend/explore")
def explore(body: ExploreRequest, request: Request):
    return response(
        engine(request).explore(
            body.song_ids, body.limit, body.cold_only
        ),
        "content_exploration"
    )


@app.post("/api/recommend/interests")
def interests(body: InterestRequest, request: Request):
    return response(
        engine(request).explore_user(
            body.user_idx, body.limit, body.cold_only
        ),
        "multi_interest"
    )


@app.post("/api/recommend/semantic")
def semantic(body: SemanticRequest, request: Request):
    try:
        results = engine(request).semantic_search(
            body.query, body.limit
        )
    except OSError:
        raise HTTPException(
            status_code=503,
            detail="Local semantic model is unavailable"
        )

    return response(results, "semantic_search")

from api.discovery import router as discovery_router

app.include_router(discovery_router)
