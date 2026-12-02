import time

import pytest
from fastapi.testclient import TestClient

from api.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="module")
def anchor(client):
    response = client.get(
        "/api/search", params={"q": "Pink Floyd"}
    )

    assert response.status_code == 200
    return response.json()["results"][0]


def check_results(response):
    assert response.status_code == 200

    payload = response.json()
    rows = payload["results"]

    assert 0 < len(rows) <= 20
    assert payload["count"] == len(rows)

    ids = [row["song_id"] for row in rows]
    assert len(ids) == len(set(ids))

    return rows


def test_health(client):
    result = client.get("/api/health")
    assert result.status_code == 200
    assert result.json()["status"] == "ready"


def test_catalogue(client):
    result = client.get("/api/catalogue").json()
    assert result["songs"] == 59959
    assert len(result["genres"]) == 16


def test_search(client):
    rows = check_results(
        client.get("/api/search", params={"q": "Pink Floyd"})
    )

    assert all(not row["artist"].startswith("[") for row in rows)


def test_song(client, anchor):
    result = client.get("/api/songs/" + anchor["song_id"])
    assert result.status_code == 200
    assert result.json()["song_id"] == anchor["song_id"]


def test_personalization(client):
    check_results(client.post(
        "/api/recommend/personalized",
        json={"user_idx": 0}
    ))


def test_crossgenre(client, anchor):
    rows = check_results(client.post(
        "/api/recommend/discover",
        json={"song_id": anchor["song_id"]}
    ))

    assert all(row["genre"] != anchor["genre"] for row in rows)
    assert all("similarities" in row for row in rows)


def test_explore(client, anchor):
    rows = check_results(client.post(
        "/api/recommend/explore",
        json={"song_ids": [anchor["song_id"]]}
    ))

    assert all(row["song_id"] != anchor["song_id"] for row in rows)


def test_cold_start(client, anchor):
    rows = check_results(client.post(
        "/api/recommend/explore",
        json={
            "song_ids": [anchor["song_id"]],
            "cold_only": True
        }
    ))

    assert all(row["cold_start"] for row in rows)


def test_interests(client):
    check_results(client.post(
        "/api/recommend/interests",
        json={"user_idx": 0}
    ))


def test_semantic_search(client):
    body = {"query": "Existential loneliness and regret"}

    check_results(client.post(
        "/api/recommend/semantic", json=body
    ))

    start = time.perf_counter()

    check_results(client.post(
        "/api/recommend/semantic", json=body
    ))

    print("\nWarm semantic latency:",
          round((time.perf_counter() - start) * 1000, 2),
          "ms")


def test_unknown_song(client):
    result = client.get("/api/songs/nonexistent-song")
    assert result.status_code == 404


def test_invalid_user(client):
    result = client.post(
        "/api/recommend/personalized",
        json={"user_idx": 999999}
    )
    assert result.status_code == 400


def test_invalid_limit(client):
    result = client.post(
        "/api/recommend/semantic",
        json={"query": "Love", "limit": 1000}
    )
    assert result.status_code == 422


def test_empty_seeds(client):
    result = client.post(
        "/api/recommend/explore",
        json={"song_ids": []}
    )
    assert result.status_code == 422
