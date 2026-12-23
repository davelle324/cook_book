"""Tests for cookbook CRUD and cookbook-recipe association."""


def _create_cookbook(authed_client, name="My Cookbook", description="A test cookbook"):
    r = authed_client.post("/api/cookbooks", json={"name": name, "description": description})
    assert r.status_code == 200, r.text
    return r.json()


def _create_recipe(authed_client, title="Test Recipe"):
    r = authed_client.post("/api/recipes/manual", data={"title": title})
    assert r.status_code == 200
    return r.json()


# ---------------------------------------------------------------------------
# List
# ---------------------------------------------------------------------------

def test_list_cookbooks_includes_community(client):
    r = client.get("/api/cookbooks")
    assert r.status_code == 200
    names = [cb["name"] for cb in r.json()]
    assert "Community Cookbook" in names


def test_list_cookbooks_public(client):
    r = client.get("/api/cookbooks")
    assert r.status_code == 200


# ---------------------------------------------------------------------------
# Create
# ---------------------------------------------------------------------------

def test_create_cookbook(authed_client):
    cb = _create_cookbook(authed_client, name="Italian Favorites")
    assert cb["name"] == "Italian Favorites"
    assert cb["id"] is not None
    assert cb["is_community"] is False


def test_create_cookbook_requires_auth(client):
    r = client.post("/api/cookbooks", json={"name": "Sneaky"})
    assert r.status_code in (401, 403)


def test_create_cookbook_requires_name(authed_client):
    r = authed_client.post("/api/cookbooks", json={"description": "No name"})
    assert r.status_code == 422


# ---------------------------------------------------------------------------
# Get single
# ---------------------------------------------------------------------------

def test_get_cookbook(authed_client, client):
    cb = _create_cookbook(authed_client, name="Soups")
    r = client.get(f"/api/cookbooks/{cb['id']}")
    assert r.status_code == 200
    assert r.json()["name"] == "Soups"


def test_get_cookbook_not_found(client):
    r = client.get("/api/cookbooks/99999")
    assert r.status_code == 404


# ---------------------------------------------------------------------------
# Update
# ---------------------------------------------------------------------------

def test_update_cookbook(authed_client):
    cb = _create_cookbook(authed_client, name="Old Name")
    r = authed_client.put(f"/api/cookbooks/{cb['id']}", json={"name": "New Name", "description": "Updated"})
    assert r.status_code == 200
    assert r.json()["name"] == "New Name"


def test_update_community_cookbook_name_blocked(authed_client, client):
    community = next(cb for cb in client.get("/api/cookbooks").json() if cb["is_community"])
    r = authed_client.put(f"/api/cookbooks/{community['id']}", json={"name": "Renamed", "description": "Fine"})
    # name change on community cookbook should be rejected or silently ignored
    result = r.json()
    assert result["name"] == "Community Cookbook"


# ---------------------------------------------------------------------------
# Delete
# ---------------------------------------------------------------------------

def test_delete_cookbook(authed_client, client):
    cb = _create_cookbook(authed_client, name="Temporary")
    r = authed_client.delete(f"/api/cookbooks/{cb['id']}")
    assert r.status_code == 204
    assert client.get(f"/api/cookbooks/{cb['id']}").status_code == 404


def test_delete_community_cookbook_blocked(authed_client, client):
    community = next(cb for cb in client.get("/api/cookbooks").json() if cb["is_community"])
    r = authed_client.delete(f"/api/cookbooks/{community['id']}")
    assert r.status_code in (400, 403)


def test_delete_favorites_cookbook_blocked(authed_client, client):
    favorites = next(cb for cb in client.get("/api/cookbooks").json() if cb["is_favorites"])
    r = authed_client.delete(f"/api/cookbooks/{favorites['id']}")
    assert r.status_code in (400, 403)


def test_favorites_cookbook_exists(client):
    cookbooks = client.get("/api/cookbooks").json()
    assert any(cb["is_favorites"] for cb in cookbooks)


def test_favorites_cookbook_name_can_change(authed_client, client):
    favorites = next(cb for cb in client.get("/api/cookbooks").json() if cb["is_favorites"])
    r = authed_client.put(f"/api/cookbooks/{favorites['id']}", json={"name": "My Faves", "description": "Updated"})
    assert r.status_code == 200
    assert r.json()["name"] == "My Faves"
    assert r.json()["description"] == "Updated"


def test_delete_cookbook_requires_auth(authed_client, client):
    cb = _create_cookbook(authed_client, name="Protected")
    r = client.delete(f"/api/cookbooks/{cb['id']}")
    assert r.status_code in (401, 403)


# ---------------------------------------------------------------------------
# Recipe count
# ---------------------------------------------------------------------------

def test_cookbook_recipe_count(authed_client, client):
    cb = _create_cookbook(authed_client, name="Counted")
    recipe = _create_recipe(authed_client, title="Count Me")
    # Assign recipe to cookbook via update
    authed_client.put(
        f"/api/recipes/{recipe['id']}",
        data={"title": recipe["title"], "cookbook_ids_str": str(cb["id"])},
    )
    r = client.get(f"/api/cookbooks/{cb['id']}")
    assert r.json()["recipe_count"] == 1
