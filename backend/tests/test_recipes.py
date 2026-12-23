"""Tests for recipe CRUD, filtering, approval flow, and suggest flow."""
import pytest


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _create(authed_client, **kwargs):
    data = {"title": "Test Recipe", **kwargs}
    r = authed_client.post("/api/recipes/manual", data=data)
    assert r.status_code == 200, r.text
    return r.json()


# ---------------------------------------------------------------------------
# Create
# ---------------------------------------------------------------------------

def test_create_recipe_minimal(authed_client):
    recipe = _create(authed_client, title="Pasta Carbonara")
    assert recipe["title"] == "Pasta Carbonara"
    assert recipe["id"] is not None
    assert recipe["status"] == "approved"
    assert recipe["source_type"] == "manual"


def test_create_recipe_full(authed_client):
    recipe = _create(
        authed_client,
        title="Chicken Tikka",
        description="A classic Indian dish",
        ingredients="Chicken, yogurt, spices",
        steps="1. Marinate\n2. Grill",
        tags="indian, chicken",
        cuisine="Indian",
        inspired_from="Grandma",
        time_minutes_str="45",
    )
    assert recipe["title"] == "Chicken Tikka"
    assert recipe["tags"] == "indian, chicken"
    assert recipe["cuisine"] == "Indian"
    assert recipe["inspired_from"] == "Grandma"
    assert recipe["time_minutes"] == 45


def test_create_recipe_requires_title(authed_client):
    r = authed_client.post("/api/recipes/manual", data={"description": "No title"})
    assert r.status_code == 422


# ---------------------------------------------------------------------------
# Read
# ---------------------------------------------------------------------------

def test_get_recipe(authed_client, client):
    recipe = _create(authed_client, title="Soup")
    r = client.get(f"/api/recipes/{recipe['id']}")
    assert r.status_code == 200
    assert r.json()["title"] == "Soup"


def test_get_recipe_not_found(client):
    r = client.get("/api/recipes/99999")
    assert r.status_code == 404


def test_list_recipes(authed_client, client):
    _create(authed_client, title="Apple Pie")
    _create(authed_client, title="Beef Stew")
    r = client.get("/api/recipes")
    assert r.status_code == 200
    titles = [rec["title"] for rec in r.json()]
    assert "Apple Pie" in titles
    assert "Beef Stew" in titles


def test_list_recipes_empty(client):
    r = client.get("/api/recipes")
    assert r.status_code == 200
    assert r.json() == []


# ---------------------------------------------------------------------------
# Update
# ---------------------------------------------------------------------------

def test_update_recipe(authed_client):
    recipe = _create(authed_client, title="Old Title")
    r = authed_client.put(
        f"/api/recipes/{recipe['id']}",
        data={"title": "New Title", "description": "Updated"},
    )
    assert r.status_code == 200
    updated = r.json()
    assert updated["title"] == "New Title"
    assert updated["description"] == "Updated"


def test_update_recipe_not_found(authed_client):
    r = authed_client.put("/api/recipes/99999", data={"title": "Ghost"})
    assert r.status_code == 404


def test_update_recipe_requires_auth(authed_client, client):
    recipe = _create(authed_client, title="Protected")
    r = client.put(f"/api/recipes/{recipe['id']}", data={"title": "Hacked"})
    assert r.status_code in (401, 403)


# ---------------------------------------------------------------------------
# Delete
# ---------------------------------------------------------------------------

def test_delete_recipe(authed_client, client):
    recipe = _create(authed_client, title="Temporary")
    r = authed_client.delete(f"/api/recipes/{recipe['id']}")
    assert r.status_code == 204
    # Should be gone
    assert client.get(f"/api/recipes/{recipe['id']}").status_code == 404


def test_delete_recipe_not_found(authed_client):
    r = authed_client.delete("/api/recipes/99999")
    assert r.status_code == 404


# ---------------------------------------------------------------------------
# Filtering
# ---------------------------------------------------------------------------

def test_filter_by_tag(authed_client, client):
    _create(authed_client, title="Vegan Bowl", tags="vegan, healthy")
    _create(authed_client, title="Steak", tags="meat, grilled")
    r = client.get("/api/recipes?tag=vegan")
    titles = [rec["title"] for rec in r.json()]
    assert "Vegan Bowl" in titles
    assert "Steak" not in titles


def test_cuisine_field_returned(authed_client, client):
    # Cuisine/inspired_from filtering is client-side; verify fields are present in list response
    _create(authed_client, title="Ramen", cuisine="Japanese")
    r = client.get("/api/recipes")
    recipes = {rec["title"]: rec for rec in r.json()}
    assert recipes["Ramen"]["cuisine"] == "Japanese"


def test_inspired_from_field_returned(authed_client, client):
    _create(authed_client, title="Mom's Cake", inspired_from="Mom")
    r = client.get("/api/recipes")
    recipes = {rec["title"]: rec for rec in r.json()}
    assert recipes["Mom's Cake"]["inspired_from"] == "Mom"


def test_search_by_title(authed_client, client):
    _create(authed_client, title="Chocolate Lava Cake")
    _create(authed_client, title="Vanilla Ice Cream")
    r = client.get("/api/recipes?q=lava")
    titles = [rec["title"] for rec in r.json()]
    assert "Chocolate Lava Cake" in titles
    assert "Vanilla Ice Cream" not in titles


def test_search_by_description(authed_client, client):
    _create(authed_client, title="Mystery Dish", description="A slow-braised short rib recipe")
    _create(authed_client, title="Other Recipe", description="Quick stir fry")
    r = client.get("/api/recipes?q=braised")
    titles = [rec["title"] for rec in r.json()]
    assert "Mystery Dish" in titles
    assert "Other Recipe" not in titles


def test_search_by_ingredients(authed_client, client):
    _create(authed_client, title="Fancy Dish", ingredients="2 cups arborio rice, saffron, parmesan")
    _create(authed_client, title="Simple Dish", ingredients="pasta, butter")
    r = client.get("/api/recipes?q=saffron")
    titles = [rec["title"] for rec in r.json()]
    assert "Fancy Dish" in titles
    assert "Simple Dish" not in titles


def test_search_description_and_ingredients_in_summary(authed_client, client):
    _create(authed_client, title="Rich Stew", description="Hearty winter meal", ingredients="beef, carrots")
    r = client.get("/api/recipes")
    recipe = next(rec for rec in r.json() if rec["title"] == "Rich Stew")
    assert recipe["description"] == "Hearty winter meal"
    assert recipe["ingredients"] == "beef, carrots"


# ---------------------------------------------------------------------------
# Approval flow (suggest → pending → approve)
# ---------------------------------------------------------------------------

def test_suggest_recipe_is_pending(client):
    r = client.post("/api/recipes/suggest", data={
        "title": "Community Dish",
        "suggested_by": "alice@example.com",
    })
    assert r.status_code == 200
    recipe = r.json()
    assert recipe["status"] == "pending"


def test_pending_recipes_not_in_main_list(authed_client, client):
    client.post("/api/recipes/suggest", data={
        "title": "Hidden Dish",
        "suggested_by": "user@example.com",
    })
    r = client.get("/api/recipes")
    titles = [rec["title"] for rec in r.json()]
    assert "Hidden Dish" not in titles


def test_pending_list_requires_auth(client):
    r = client.get("/api/recipes/pending")
    assert r.status_code in (401, 403)


def test_pending_list_shows_pending(authed_client, client):
    client.post("/api/recipes/suggest", data={
        "title": "Waiting Recipe",
        "suggested_by": "someone@example.com",
    })
    r = authed_client.get("/api/recipes/pending")
    assert r.status_code == 200
    titles = [rec["title"] for rec in r.json()]
    assert "Waiting Recipe" in titles


def test_approve_recipe(authed_client, client):
    suggest_r = client.post("/api/recipes/suggest", data={
        "title": "Approvable",
        "suggested_by": "user@example.com",
    })
    recipe_id = suggest_r.json()["id"]
    r = authed_client.post(f"/api/recipes/{recipe_id}/approve")
    assert r.status_code == 200
    assert r.json()["status"] == "approved"
    # Now visible in main list
    main = client.get("/api/recipes")
    titles = [rec["title"] for rec in main.json()]
    assert "Approvable" in titles


# ---------------------------------------------------------------------------
# Value endpoints (tags, cuisines, inspired-from lists)
# ---------------------------------------------------------------------------

def test_tags_list(authed_client, client):
    _create(authed_client, tags="italian, pasta")
    r = client.get("/api/tags")
    assert r.status_code == 200
    tags = r.json()
    assert "italian" in tags
    assert "pasta" in tags


def test_cuisines_list(authed_client, client):
    _create(authed_client, cuisine="French")
    r = client.get("/api/cuisines")
    assert r.status_code == 200
    assert "French" in r.json()


def test_inspired_from_list(authed_client, client):
    _create(authed_client, inspired_from="Bon Appétit")
    r = client.get("/api/inspired-from")
    assert r.status_code == 200
    assert "Bon Appétit" in r.json()


# ---------------------------------------------------------------------------
# Favorites
# ---------------------------------------------------------------------------

def test_favorite_toggle_on(authed_client):
    recipe = _create(authed_client, title="Fav Me")
    assert recipe["is_favorite"] is False
    r = authed_client.post(f"/api/recipes/{recipe['id']}/favorite")
    assert r.status_code == 200
    assert r.json()["is_favorite"] is True


def test_favorite_toggle_off(authed_client):
    recipe = _create(authed_client, title="Unfav Me")
    authed_client.post(f"/api/recipes/{recipe['id']}/favorite")
    r = authed_client.post(f"/api/recipes/{recipe['id']}/favorite")
    assert r.json()["is_favorite"] is False


def test_favorite_requires_auth(authed_client, client):
    recipe = _create(authed_client, title="Protected Fav")
    r = client.post(f"/api/recipes/{recipe['id']}/favorite")
    assert r.status_code in (401, 403)


def test_favorite_adds_to_favorites_cookbook(authed_client, client):
    fav_cb_id = next(cb["id"] for cb in client.get("/api/cookbooks").json() if cb["is_favorites"])
    recipe = _create(authed_client, title="In Favorites")
    authed_client.post(f"/api/recipes/{recipe['id']}/favorite")
    detail = authed_client.get(f"/api/recipes/{recipe['id']}").json()
    cookbook_ids = [cb["id"] for cb in detail["cookbooks"]]
    assert fav_cb_id in cookbook_ids


def test_unfavorite_removes_from_favorites_cookbook(authed_client, client):
    fav_cb_id = next(cb["id"] for cb in client.get("/api/cookbooks").json() if cb["is_favorites"])
    recipe = _create(authed_client, title="Out of Favorites")
    authed_client.post(f"/api/recipes/{recipe['id']}/favorite")
    authed_client.post(f"/api/recipes/{recipe['id']}/favorite")
    detail = authed_client.get(f"/api/recipes/{recipe['id']}").json()
    cookbook_ids = [cb["id"] for cb in detail["cookbooks"]]
    assert fav_cb_id not in cookbook_ids


def test_is_favorite_in_list_response(authed_client, client):
    recipe = _create(authed_client, title="Listed Fav")
    authed_client.post(f"/api/recipes/{recipe['id']}/favorite")
    recipes = client.get("/api/recipes").json()
    match = next(r for r in recipes if r["id"] == recipe["id"])
    assert match["is_favorite"] is True
