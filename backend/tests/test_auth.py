"""Tests for authentication endpoints and token gating."""


def test_login_success(client):
    r = client.post("/api/auth/login", json={"password": "testpassword123"})
    assert r.status_code == 200
    data = r.json()
    assert "token" in data
    assert isinstance(data["token"], str)
    assert len(data["token"]) > 10


def test_login_wrong_password(client):
    r = client.post("/api/auth/login", json={"password": "wrongpassword"})
    assert r.status_code == 401


def test_login_empty_password(client):
    r = client.post("/api/auth/login", json={"password": ""})
    assert r.status_code == 401


def test_protected_endpoint_no_token(client):
    r = client.post("/api/recipes/manual", data={"title": "Test"})
    assert r.status_code == 401 or r.status_code == 403


def test_protected_endpoint_bad_token(client):
    r = client.post(
        "/api/recipes/manual",
        data={"title": "Test"},
        headers={"Authorization": "Bearer notavalidtoken"},
    )
    assert r.status_code == 401


def test_protected_endpoint_valid_token(authed_client):
    r = authed_client.post("/api/recipes/manual", data={"title": "My Recipe"})
    assert r.status_code == 200
    assert r.json()["title"] == "My Recipe"
