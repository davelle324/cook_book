"""Tests for stats endpoint, admin value manager, and rename logic."""


def _create(authed_client, **kwargs):
    data = {"title": "Recipe", **kwargs}
    r = authed_client.post("/api/recipes/manual", data=data)
    assert r.status_code == 200
    return r.json()


# ---------------------------------------------------------------------------
# Stats
# ---------------------------------------------------------------------------

def test_stats_empty(client):
    r = client.get("/api/stats")
    assert r.status_code == 200
    data = r.json()
    assert data["total_recipes"] == 0
    assert data["total_cookbooks"] >= 1  # Community Cookbook always present
    assert data["top_tags"] == []
    assert data["top_cuisines"] == []
    assert data["top_inspired_from"] == []


def test_stats_counts_recipes(authed_client, client):
    _create(authed_client, title="R1")
    _create(authed_client, title="R2")
    r = client.get("/api/stats")
    assert r.json()["total_recipes"] == 2


def test_stats_source_breakdown(authed_client, client):
    _create(authed_client, title="Manual One")
    _create(authed_client, title="Manual Two")
    r = client.get("/api/stats")
    breakdown = r.json()["source_breakdown"]
    assert breakdown.get("manual", 0) == 2


def test_stats_top_tags(authed_client, client):
    _create(authed_client, tags="pasta, italian")
    _create(authed_client, tags="pasta, quick")
    r = client.get("/api/stats")
    tags = {item["value"]: item["count"] for item in r.json()["top_tags"]}
    assert tags.get("pasta") == 2
    assert tags.get("italian") == 1


def test_stats_cuisine_splits_comma_separated(authed_client, client):
    # Ensure a stored "portuguese,american" value is split into 2 entries
    _create(authed_client, cuisine="Portuguese,American")
    r = client.get("/api/stats")
    cuisines = {item["value"]: item["count"] for item in r.json()["top_cuisines"]}
    assert cuisines.get("Portuguese") == 1
    assert cuisines.get("American") == 1
    assert "Portuguese,American" not in cuisines


def test_stats_inspired_from(authed_client, client):
    _create(authed_client, inspired_from="Grandma, YouTube")
    r = client.get("/api/stats")
    inspired = {item["value"]: item["count"] for item in r.json()["top_inspired_from"]}
    assert inspired.get("Grandma") == 1
    assert inspired.get("YouTube") == 1


def test_stats_avg_time(authed_client, client):
    _create(authed_client, time_minutes_str="30")
    _create(authed_client, time_minutes_str="60")
    r = client.get("/api/stats")
    assert r.json()["avg_time_minutes"] == 45.0


def test_stats_avg_time_none_when_no_time(authed_client, client):
    _create(authed_client)
    r = client.get("/api/stats")
    assert r.json()["avg_time_minutes"] is None


# ---------------------------------------------------------------------------
# Admin values
# ---------------------------------------------------------------------------

def test_admin_values_requires_auth(client):
    r = client.get("/api/admin/values")
    assert r.status_code in (401, 403)


def test_admin_values_lists_tags(authed_client):
    _create(authed_client, tags="spicy, quick")
    r = authed_client.get("/api/admin/values")
    assert r.status_code == 200
    assert "spicy" in r.json()["tags"]
    assert "quick" in r.json()["tags"]


def test_admin_values_splits_cuisines(authed_client):
    _create(authed_client, cuisine="Japanese,Korean")
    r = authed_client.get("/api/admin/values")
    cuisines = r.json()["cuisines"]
    assert "Japanese" in cuisines
    assert "Korean" in cuisines
    assert "Japanese,Korean" not in cuisines


def test_admin_values_lists_inspired_from(authed_client):
    _create(authed_client, inspired_from="Nonna")
    r = authed_client.get("/api/admin/values")
    assert "Nonna" in r.json()["inspired_from"]


# ---------------------------------------------------------------------------
# Rename value
# ---------------------------------------------------------------------------

def test_rename_tag(authed_client):
    recipe = _create(authed_client, tags="bbq, smoky")
    r = authed_client.post("/api/admin/rename-value", json={
        "field": "tags", "old_value": "bbq", "new_value": "BBQ",
    })
    assert r.status_code == 200
    assert r.json()["updated"] == 1
    updated = authed_client.get(f"/api/recipes/{recipe['id']}").json()
    assert "BBQ" in updated["tags"]
    assert "bbq" not in updated["tags"]


def test_rename_cuisine(authed_client):
    recipe = _create(authed_client, cuisine="french")
    r = authed_client.post("/api/admin/rename-value", json={
        "field": "cuisine", "old_value": "french", "new_value": "French",
    })
    assert r.status_code == 200
    updated = authed_client.get(f"/api/recipes/{recipe['id']}").json()
    assert updated["cuisine"] == "French"


def test_rename_cuisine_comma_separated(authed_client):
    # Recipe has two cuisines; renaming one should not affect the other
    recipe = _create(authed_client, cuisine="greek, turkish")
    authed_client.post("/api/admin/rename-value", json={
        "field": "cuisine", "old_value": "greek", "new_value": "Greek",
    })
    updated = authed_client.get(f"/api/recipes/{recipe['id']}").json()
    assert "Greek" in updated["cuisine"]
    assert "turkish" in updated["cuisine"]


def test_rename_nonexistent_value(authed_client):
    r = authed_client.post("/api/admin/rename-value", json={
        "field": "tags", "old_value": "doesnotexist", "new_value": "whatever",
    })
    assert r.status_code == 200
    assert r.json()["updated"] == 0


def test_rename_invalid_field(authed_client):
    r = authed_client.post("/api/admin/rename-value", json={
        "field": "title", "old_value": "foo", "new_value": "bar",
    })
    assert r.status_code == 400


def test_rename_requires_auth(client):
    r = client.post("/api/admin/rename-value", json={
        "field": "tags", "old_value": "foo", "new_value": "bar",
    })
    assert r.status_code in (401, 403)
