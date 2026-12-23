import os

# Must be set before any app imports so database.py picks up the SQLite URL
os.environ.setdefault("DATABASE_URL", "sqlite:///./test.db")

# Remove stale test.db so schema always matches the current models
if os.path.exists("./test.db"):
    os.remove("./test.db")
os.environ.setdefault("SECRET_KEY", "test-secret-key-for-ci-at-least-32-bytes!!")
os.environ.setdefault("ADMIN_PASSWORD", "testpassword123")
os.environ.setdefault("R2_ACCOUNT_ID", "testaccount")
os.environ.setdefault("R2_ACCESS_KEY_ID", "test-key-id")
os.environ.setdefault("R2_SECRET_ACCESS_KEY", "test-secret")
os.environ.setdefault("R2_BUCKET_NAME", "test-bucket")
os.environ.setdefault("R2_PUBLIC_URL", "https://test.example.com")

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from auth import create_token
from database import SessionLocal, get_db
from main import app


def _wipe(session):
    """Delete all recipe/cookbook data; preserve Community and Favorites cookbooks."""
    session.execute(text("DELETE FROM recipe_cookbooks"))
    session.execute(text("DELETE FROM media"))
    session.execute(text("DELETE FROM recipes"))
    session.execute(text("DELETE FROM cookbooks WHERE NOT is_community AND NOT is_favorites"))
    session.execute(text("DELETE FROM site_settings"))
    session.commit()


@pytest.fixture(scope="function")
def db():
    session = SessionLocal()
    _wipe(session)
    yield session
    session.close()


@pytest.fixture(scope="function")
def client(db):
    def override():
        yield db

    app.dependency_overrides[get_db] = override
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture(scope="function")
def auth_headers():
    return {"Authorization": f"Bearer {create_token()}"}


@pytest.fixture(scope="function")
def authed_client(db, auth_headers):
    """Separate TestClient instance with auth headers pre-set."""
    def override():
        yield db

    app.dependency_overrides[get_db] = override
    with TestClient(app, headers=auth_headers) as c:
        yield c
    app.dependency_overrides.clear()
