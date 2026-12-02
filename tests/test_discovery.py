import pytest

from fastapi.testclient import TestClient
from api.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_genre_catalogue(client):
    data = client.get("/api/genres").json()

    assert len(data["genres"]) == 16
    assert sum(g["songs"] for g in data["genres"]) == 59959


def test_rock_pagination(client):
    first = client.get(
        "/api/genres/Rock/songs",
        params={"limit": 24, "offset": 0}
    ).json()

    second = client.get(
        "/api/genres/Rock/songs",
        params={"limit": 24, "offset": 24}
    ).json()

    assert first["total"] == 5500
    assert first["count"] == second["count"] == 24
    assert first["has_more"]

    a = {s["song_id"] for s in first["results"]}
    b = {s["song_id"] for s in second["results"]}

    assert not a.intersection(b)

    assert all(
        s["genre"] == "Rock"
        for s in first["results"] + second["results"]
    )


def test_beyond_genre(client):
    response = client.post(
        "/api/recommend/genre",
        json={"genre": "Rock", "beyond": True}
    )

    assert response.status_code == 200

    rows = response.json()["results"]

    assert rows
    assert all(s["genre"] != "Rock" for s in rows)


@pytest.mark.parametrize("emotion", [
    "happy", "sad", "angry", "calm",
    "motivational", "romantic", "nostalgic",
    "melancholic", "hopeful", "anxious",
    "defiant", "euphoric"
])
def test_emotions(client, emotion):
    response = client.post(
        "/api/recommend/emotion",
        json={"emotion": emotion, "limit": 24}
    )

    assert response.status_code == 200
    assert response.json()["count"] == 24


@pytest.mark.parametrize("theme", [
    "heartbreak", "loneliness", "loss-and-grief",
    "guilt-and-regret", "self-reflection",
    "ambition", "struggle", "love", "friendship",
    "freedom", "identity", "existentialism",
    "social-commentary", "rebellion",
    "spirituality", "memories"
])
def test_themes(client, theme):
    response = client.post(
        "/api/recommend/theme",
        json={"theme": theme, "limit": 24}
    )

    assert response.status_code == 200
    assert response.json()["count"] == 24


def test_artist_catalogue(client):
    response = client.get(
        "/api/artists/songs",
        params={"artist": "Pink Floyd"}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total"] > 0
    assert data["results"]


def test_artist_recommendations(client):
    response = client.post(
        "/api/recommend/artist",
        json={"artist": "Pink Floyd", "limit": 24}
    )

    assert response.status_code == 200

    data = response.json()

    assert data["count"] == 24
    assert data["source_tracks"] > 0

    source = client.get(
        "/api/artists/songs",
        params={"artist": "Pink Floyd", "limit": 100}
    ).json()

    ids = {s["song_id"] for s in source["results"]}

    assert not ids.intersection(
        s["song_id"] for s in data["results"]
    )


def test_enriched_song(client):
    model = client.app.state.engine

    for prefix, field in [
        ("emotion", "emotions"),
        ("theme", "themes")
    ]:
        flags = model.nlp_uncertainty.get(prefix)

        assert flags is not None

        indices = [
            i for i, uncertain in enumerate(flags)
            if not uncertain
        ]

        assert indices, f"No confident {prefix} predictions"

        idx = indices[0]

        response = client.get(
            f"/api/songs/{model.song_ids[idx]}"
        )

        assert response.status_code == 200
        assert response.json().get(field)


@pytest.mark.parametrize("endpoint, body", [
    ("genre", {"genre": "nonexistent"}),
    ("emotion", {"emotion": "nonexistent"}),
    ("theme", {"theme": "nonexistent"}),
    ("artist", {"artist": "nonexistent_xyz_123"})
])
def test_invalid_discovery(client, endpoint, body):
    response = client.post(
        f"/api/recommend/{endpoint}",
        json=body
    )

    assert response.status_code == 400
