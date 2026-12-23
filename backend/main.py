import io
import json
import logging
import mimetypes
import os
import sys
from typing import List, Optional

import boto3
import requests as _requests
from botocore.config import Config as BotocoreConfig
from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse, Response
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger
from sqlalchemy import text as _sql_text
from sqlalchemy.orm import Session

from auth import create_token, get_current_user, verify_token
from database import Base, engine, get_db, SessionLocal
from importer import fetch_post
from models import Cookbook, Media, Recipe, SiteSetting
from schemas import (
    BulkUpdateRequest, CookbookCreate, CookbookOut, LoginRequest,
    RecipeDetail, RecipeSummary, RenameValueRequest, SettingOut, SettingUpdate,
    StatsOut, SuggestImportRequest, ValuesOut, ValueCount, VideoImportRequest,
)

load_dotenv()

# Route standard logging (uvicorn, sqlalchemy, etc.) through loguru
class _InterceptHandler(logging.Handler):
    def emit(self, record: logging.LogRecord) -> None:
        try:
            level = logger.level(record.levelname).name
        except ValueError:
            level = record.levelno
        frame, depth = sys._getframe(6), 6  # pylint: disable=protected-access
        while frame.f_code.co_filename == logging.__file__:
            frame = frame.f_back
            depth += 1
        logger.opt(depth=depth, exception=record.exc_info).log(level, record.getMessage())

logger.remove()
logger.add(
    sys.stderr,
    level="INFO",
    colorize=True,
    format=(
        "<green>{time:HH:mm:ss}</green> | <level>{level: <8}</level> | "
        "<cyan>{name}</cyan> - <level>{message}</level>"
    ),
)

logging.basicConfig(handlers=[_InterceptHandler()], level=0, force=True)
for _name in ("uvicorn", "uvicorn.access", "uvicorn.error"):
    logging.getLogger(_name).handlers = [_InterceptHandler()]

Base.metadata.create_all(bind=engine)

# ALTER TABLE … IF NOT EXISTS is PostgreSQL-only; skip on SQLite (used in tests)
if engine.dialect.name != "sqlite":
    with engine.connect() as _conn:
        _conn.execute(_sql_text(
            "ALTER TABLE recipes ADD COLUMN IF NOT EXISTS status VARCHAR NOT NULL DEFAULT 'approved'"
        ))
        _conn.execute(_sql_text(
            "ALTER TABLE recipes ADD COLUMN IF NOT EXISTS suggested_by VARCHAR"
        ))
        _conn.execute(_sql_text(
            "ALTER TABLE recipes ADD COLUMN IF NOT EXISTS cookbook_id INTEGER REFERENCES cookbooks(id)"
        ))
        _conn.execute(_sql_text(
            "ALTER TABLE recipes ADD COLUMN IF NOT EXISTS time_minutes INTEGER"
        ))
        _conn.execute(_sql_text(
            "ALTER TABLE recipes ADD COLUMN IF NOT EXISTS inspired_from VARCHAR"
        ))
        _conn.execute(_sql_text(
            "ALTER TABLE recipes ADD COLUMN IF NOT EXISTS cuisine VARCHAR"
        ))
        _conn.execute(_sql_text(
            "ALTER TABLE recipes ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN NOT NULL DEFAULT FALSE"
        ))
        _conn.execute(_sql_text(
            "ALTER TABLE cookbooks ADD COLUMN IF NOT EXISTS is_favorites BOOLEAN NOT NULL DEFAULT FALSE"
        ))
        _conn.commit()

with engine.connect() as _conn:
    _conn.execute(_sql_text("""
        CREATE TABLE IF NOT EXISTS recipe_cookbooks (
            recipe_id INTEGER NOT NULL REFERENCES recipes(id) ON DELETE CASCADE,
            cookbook_id INTEGER NOT NULL REFERENCES cookbooks(id) ON DELETE CASCADE,
            PRIMARY KEY (recipe_id, cookbook_id)
        )
    """))
    _conn.execute(_sql_text("""
        INSERT INTO recipe_cookbooks (recipe_id, cookbook_id)
        SELECT id, cookbook_id FROM recipes
        WHERE cookbook_id IS NOT NULL
        ON CONFLICT DO NOTHING
    """))
    # Backfill is_favorite for recipes already in the Favorites cookbook
    _conn.execute(_sql_text("""
        UPDATE recipes SET is_favorite = TRUE
        WHERE id IN (
            SELECT rc.recipe_id FROM recipe_cookbooks rc
            JOIN cookbooks c ON rc.cookbook_id = c.id
            WHERE c.is_favorites = TRUE
        )
    """))
    _conn.commit()

with SessionLocal() as _seed_session:
    if not _seed_session.query(Cookbook).filter(Cookbook.is_community.is_(True)).first():
        _seed_session.add(Cookbook(name="Community Cookbook", is_community=True))
        _seed_session.commit()
        logger.info("Created Community Cookbook")
    # Mark existing "Favorites" cookbook (or create it) as the designated favorites cookbook
    _fav_cb = _seed_session.query(Cookbook).filter(Cookbook.is_favorites.is_(True)).first()
    if not _fav_cb:
        _existing = _seed_session.query(Cookbook).filter(Cookbook.name == "Favorites").first()
        if _existing:
            _existing.is_favorites = True
        else:
            _seed_session.add(Cookbook(name="Favorites", is_favorites=True))
        _seed_session.commit()
        logger.info("Marked Favorites cookbook")

# Cloudflare R2 (S3-compatible)
_r2 = boto3.client(
    "s3",
    endpoint_url=f"https://{os.environ['R2_ACCOUNT_ID']}.r2.cloudflarestorage.com",
    aws_access_key_id=os.environ["R2_ACCESS_KEY_ID"],
    aws_secret_access_key=os.environ["R2_SECRET_ACCESS_KEY"],
    config=BotocoreConfig(signature_version="s3v4"),
    region_name="auto",
)
R2_BUCKET = os.environ["R2_BUCKET_NAME"]
R2_PUBLIC_URL = os.environ["R2_PUBLIC_URL"].rstrip("/")

_db_url = os.environ["DATABASE_URL"]
_db_host = _db_url.split("@")[-1].split("/")[0] if "@" in _db_url else _db_url
try:
    with engine.connect() as _probe:
        _probe.execute(_sql_text("SELECT 1"))
    logger.info("Database connected: {}", _db_host)
except Exception as _exc:  # pylint: disable=broad-except
    logger.error("Database connection FAILED ({}): {}", _db_host, _exc)

try:
    _r2.head_bucket(Bucket=R2_BUCKET)
    logger.info("R2 connected: bucket={} account={}...", R2_BUCKET, os.environ["R2_ACCOUNT_ID"][:8])
except Exception as _exc:  # pylint: disable=broad-except
    logger.error("R2 connection FAILED (bucket={}): {}", R2_BUCKET, _exc)


def _upload_to_r2(file_obj: io.IOBase, filename: str, content_type: str) -> None:
    file_obj.seek(0)
    _r2.upload_fileobj(file_obj, R2_BUCKET, filename, ExtraArgs={"ContentType": content_type})
    logger.debug("Uploaded {} to R2", filename)


def _delete_from_r2(filename: str) -> None:
    try:
        _r2.delete_object(Bucket=R2_BUCKET, Key=filename)
        logger.debug("Deleted {} from R2", filename)
    except Exception as exc:  # pylint: disable=broad-except
        logger.warning("R2 delete failed for {}: {}", filename, exc)


app = FastAPI(title="Personal Cookbook")

_allowed_origins = os.getenv(
    "ALLOWED_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _primary_media(recipe: Recipe) -> Optional[Media]:
    for m in recipe.media:
        if m.is_primary:
            return m
    return recipe.media[0] if recipe.media else None


@app.post("/api/auth/login")
def login(payload: LoginRequest):
    if payload.password != os.environ.get("ADMIN_PASSWORD", ""):
        raise HTTPException(status_code=401, detail="Wrong password")
    return {"token": create_token()}


@app.get("/api/tags", response_model=List[str])
def list_tags(db: Session = Depends(get_db)):
    rows = db.query(Recipe.tags).filter(Recipe.tags.isnot(None), Recipe.status == "approved").all()
    tags: set[str] = set()
    for (raw,) in rows:
        for t in raw.split(","):
            t = t.strip()
            if t:
                tags.add(t)
    return sorted(tags)


@app.get("/api/inspired-from", response_model=List[str])
def list_inspired_from(db: Session = Depends(get_db)):
    rows = db.query(Recipe.inspired_from).filter(Recipe.inspired_from.isnot(None), Recipe.status == "approved").all()
    values: set[str] = set()
    for (raw,) in rows:
        for v in raw.split(","):
            v = v.strip()
            if v:
                values.add(v)
    return sorted(values)


@app.get("/api/cuisines", response_model=List[str])
def list_cuisines(db: Session = Depends(get_db)):
    rows = db.query(Recipe.cuisine).filter(Recipe.cuisine.isnot(None), Recipe.status == "approved").all()
    values: set[str] = set()
    for (raw,) in rows:
        for v in raw.split(","):
            v = v.strip()
            if v:
                values.add(v)
    return sorted(values)


@app.get("/api/recipes", response_model=List[RecipeSummary])
def list_recipes(
    tag: Optional[str] = None,
    cookbook_id: Optional[int] = None,
    q: Optional[str] = None,
    db: Session = Depends(get_db),
):
    query = db.query(Recipe).filter(Recipe.status == "approved").order_by(Recipe.created_at.desc())
    if tag:
        query = query.filter(Recipe.tags.contains(tag))
    if cookbook_id is not None:
        query = query.filter(Recipe.cookbook_id == cookbook_id)
    if q:
        query = query.filter(
            Recipe.title.ilike(f"%{q}%") |
            Recipe.ingredients.ilike(f"%{q}%") |
            Recipe.description.ilike(f"%{q}%")
        )
    recipes = query.all()
    logger.debug("Listed {} recipes (tag={!r} cookbook_id={} q={!r})", len(recipes), tag, cookbook_id, q)
    result = []
    for r in recipes:
        summary = RecipeSummary(
            id=r.id,
            title=r.title,
            description=r.description,
            ingredients=r.ingredients,
            source_type=r.source_type,
            tags=r.tags,
            inspired_from=r.inspired_from,
            cuisine=r.cuisine,
            is_favorite=r.is_favorite,
            created_at=r.created_at,
            primary_media=_primary_media(r),
            cookbooks=r.cookbooks,
            time_minutes=r.time_minutes,
        )
        result.append(summary)
    return result


@app.get("/api/recipes/pending", response_model=List[RecipeDetail])
def list_pending(
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    recipes = db.query(Recipe).filter(Recipe.status == "pending").order_by(Recipe.created_at.asc()).all()
    logger.debug("Listed {} pending recipes", len(recipes))
    return recipes


@app.get("/api/recipes/{recipe_id}", response_model=RecipeDetail)
def get_recipe(recipe_id: int, db: Session = Depends(get_db)):
    recipe = db.query(Recipe).filter(Recipe.id == recipe_id).first()
    if not recipe:
        logger.warning("Recipe {} not found", recipe_id)
        raise HTTPException(status_code=404, detail="Recipe not found")
    return recipe


@app.post("/api/recipes/import", response_model=RecipeDetail)
async def import_video(
    payload: VideoImportRequest,
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    logger.info("Import request for URL: {}", payload.url)
    try:
        post_data = await fetch_post(payload.url)
    except ValueError as exc:
        logger.warning("Import rejected: {}", exc)
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("Import failed: {}", exc)
        raise HTTPException(status_code=502, detail=f"Failed to fetch post: {exc}") from exc

    title = payload.title or post_data["title"]
    recipe = Recipe(
        title=title,
        description=post_data["caption"],
        source_url=payload.url,
        source_type=post_data["source_type"],
    )
    db.add(recipe)
    db.flush()

    thumb_url = post_data.get("thumbnail_url")
    if thumb_url:
        try:
            resp = _requests.get(thumb_url, timeout=10)
            resp.raise_for_status()
            filename = f"{recipe.id}_thumb.jpg"
            _upload_to_r2(io.BytesIO(resp.content), filename, "image/jpeg")
            db.add(Media(recipe_id=recipe.id, filename=filename, media_type="image", is_primary=True))
        except Exception as exc:  # pylint: disable=broad-except
            logger.warning("Thumbnail upload failed: {}", exc)

    db.commit()
    db.refresh(recipe)
    logger.info("Saved recipe id={} title={!r}", recipe.id, recipe.title[:60])
    return recipe


@app.post("/api/recipes/manual", response_model=RecipeDetail)
async def create_manual_recipe(  # pylint: disable=too-many-arguments,too-many-positional-arguments,too-many-locals
    title: str = Form(...),
    description: Optional[str] = Form(None),
    ingredients: Optional[str] = Form(None),
    steps: Optional[str] = Form(None),
    tags: Optional[str] = Form(None),
    cookbook_ids_str: Optional[str] = Form(None),
    time_minutes_str: Optional[str] = Form(None),
    inspired_from: Optional[str] = Form(None),
    cuisine: Optional[str] = Form(None),
    files: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    logger.info("Creating manual recipe title={!r} files={}", title, len(files))
    time_minutes = int(time_minutes_str) if time_minutes_str and time_minutes_str.isdigit() else None
    recipe = Recipe(
        title=title,
        description=description,
        ingredients=ingredients,
        steps=steps,
        tags=tags,
        source_type="manual",
        time_minutes=time_minutes,
        inspired_from=inspired_from or None,
        cuisine=cuisine or None,
    )
    db.add(recipe)
    db.flush()
    if cookbook_ids_str:
        ids = [int(x) for x in cookbook_ids_str.split(",") if x.strip().isdigit()]
        recipe.cookbooks = db.query(Cookbook).filter(Cookbook.id.in_(ids)).all()

    for idx, upload in enumerate(files):
        ext = (upload.filename or "").rsplit(".", 1)[-1].lower()
        filename = f"manual_{recipe.id}_{idx}.{ext}"
        content_type = upload.content_type or mimetypes.guess_type(upload.filename or "")[0] or "application/octet-stream"
        _upload_to_r2(upload.file, filename, content_type)
        media_type = "video" if ext in {"mp4", "mov", "avi", "webm"} else "image"
        db.add(Media(recipe_id=recipe.id, filename=filename, media_type=media_type, is_primary=(idx == 0)))
        logger.debug("Uploaded {} to R2 as {}", upload.filename, filename)

    db.commit()
    db.refresh(recipe)
    logger.info("Saved manual recipe id={}", recipe.id)
    return recipe


@app.put("/api/recipes/{recipe_id}", response_model=RecipeDetail)
async def update_recipe(  # pylint: disable=too-many-arguments,too-many-positional-arguments,too-many-locals
    recipe_id: int,
    title: str = Form(...),
    description: Optional[str] = Form(None),
    ingredients: Optional[str] = Form(None),
    steps: Optional[str] = Form(None),
    tags: Optional[str] = Form(None),
    cookbook_ids_str: Optional[str] = Form(None),
    time_minutes_str: Optional[str] = Form(None),
    inspired_from: Optional[str] = Form(None),
    cuisine: Optional[str] = Form(None),
    files: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    recipe = db.query(Recipe).filter(Recipe.id == recipe_id).first()
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")

    logger.info("Updating recipe id={} title={!r}", recipe_id, title)
    recipe.title = title
    recipe.description = description
    recipe.ingredients = ingredients
    recipe.steps = steps
    recipe.tags = tags
    if cookbook_ids_str is not None:
        ids = [int(x) for x in cookbook_ids_str.split(",") if x.strip().isdigit()]
        new_cookbooks = db.query(Cookbook).filter(Cookbook.id.in_(ids)).all() if ids else []
        recipe.cookbooks = new_cookbooks
        favorites_cb = db.query(Cookbook).filter(Cookbook.is_favorites.is_(True)).first()
        if favorites_cb:
            recipe.is_favorite = any(cb.id == favorites_cb.id for cb in new_cookbooks)
    recipe.time_minutes = int(time_minutes_str) if time_minutes_str and time_minutes_str.isdigit() else None
    recipe.inspired_from = inspired_from or None
    recipe.cuisine = cuisine or None

    existing_count = len(recipe.media)
    for idx, upload in enumerate(files):
        ext = (upload.filename or "").rsplit(".", 1)[-1].lower()
        filename = f"manual_{recipe_id}_{existing_count + idx}.{ext}"
        content_type = upload.content_type or mimetypes.guess_type(upload.filename or "")[0] or "application/octet-stream"
        _upload_to_r2(upload.file, filename, content_type)
        media_type = "video" if ext in {"mp4", "mov", "avi", "webm"} else "image"
        is_primary = existing_count == 0 and idx == 0
        db.add(Media(recipe_id=recipe_id, filename=filename, media_type=media_type, is_primary=is_primary))
        logger.debug("Uploaded {} to R2 as {}", upload.filename, filename)

    db.commit()
    db.refresh(recipe)
    logger.info("Updated recipe id={}", recipe_id)
    return recipe


@app.delete("/api/recipes/{recipe_id}", status_code=204)
def delete_recipe(
    recipe_id: int,
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    recipe = db.query(Recipe).filter(Recipe.id == recipe_id).first()
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")

    for media in recipe.media:
        _delete_from_r2(media.filename)

    db.delete(recipe)
    db.commit()
    logger.info("Deleted recipe id={}", recipe_id)


@app.post("/api/recipes/bulk-update")
def bulk_update_recipes(
    payload: BulkUpdateRequest,
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    if not payload.ids:
        return {"updated": 0}
    recipes = db.query(Recipe).filter(Recipe.id.in_(payload.ids)).all()

    for recipe in recipes:
        if payload.cookbook_ids_set is not None:
            if payload.cookbook_ids_set:
                recipe.cookbooks = db.query(Cookbook).filter(Cookbook.id.in_(payload.cookbook_ids_set)).all()
            else:
                recipe.cookbooks = []

        if payload.cuisine is not None:
            recipe.cuisine = None if payload.cuisine == "" else payload.cuisine

        if payload.time_minutes is not None:
            recipe.time_minutes = None if payload.time_minutes == -1 else payload.time_minutes

        if payload.tags_replace is not None:
            recipe.tags = payload.tags_replace or None
        elif payload.tags_add is not None and payload.tags_add:
            existing = {t.strip() for t in (recipe.tags or "").split(",") if t.strip()}
            new_tags = {t.strip() for t in payload.tags_add.split(",") if t.strip()}
            recipe.tags = ", ".join(sorted(existing | new_tags)) or None

        if payload.inspired_from_replace is not None:
            recipe.inspired_from = payload.inspired_from_replace or None
        elif payload.inspired_from_add is not None and payload.inspired_from_add:
            existing = {v.strip() for v in (recipe.inspired_from or "").split(",") if v.strip()}
            new_vals = {v.strip() for v in payload.inspired_from_add.split(",") if v.strip()}
            recipe.inspired_from = ", ".join(sorted(existing | new_vals)) or None

    db.commit()
    logger.info("Bulk updated {} recipes ids={}", len(recipes), payload.ids)
    return {"updated": len(recipes)}


@app.delete("/api/media/{media_id}", status_code=204)
def delete_media(media_id: int, db: Session = Depends(get_db), _: bool = Depends(get_current_user)):
    media = db.query(Media).filter(Media.id == media_id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")
    _delete_from_r2(media.filename)
    db.delete(media)
    db.commit()
    logger.info("Deleted media id={}", media_id)


@app.post("/api/media/{media_id}/set-primary")
def set_primary_media(media_id: int, db: Session = Depends(get_db), _: bool = Depends(get_current_user)):
    media = db.query(Media).filter(Media.id == media_id).first()
    if not media:
        raise HTTPException(status_code=404, detail="Media not found")
    db.query(Media).filter(Media.recipe_id == media.recipe_id).update({"is_primary": False})
    media.is_primary = True
    db.commit()
    logger.info("Set primary media id={} for recipe id={}", media_id, media.recipe_id)
    return {"ok": True}


@app.post("/api/preview")
async def preview_url(payload: VideoImportRequest):
    logger.info("Preview request for URL: {}", payload.url)
    try:
        post_data = await fetch_post(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("Preview fetch failed: {}", exc)
        raise HTTPException(status_code=502, detail=f"Failed to fetch: {exc}") from exc
    return {
        "title": post_data.get("title", ""),
        "description": post_data.get("caption", ""),
        "source_type": post_data.get("source_type", ""),
    }


@app.get("/api/recipes/pending/count")
def pending_count(db: Session = Depends(get_db), _: bool = Depends(get_current_user)):
    count = db.query(Recipe).filter(Recipe.status == "pending").count()
    return {"count": count}


@app.post("/api/recipes/suggest", response_model=RecipeDetail)
async def suggest_recipe(  # pylint: disable=too-many-arguments,too-many-positional-arguments,too-many-locals
    title: str = Form(...),
    description: Optional[str] = Form(None),
    ingredients: Optional[str] = Form(None),
    steps: Optional[str] = Form(None),
    tags: Optional[str] = Form(None),
    inspired_from: Optional[str] = Form(None),
    cuisine: Optional[str] = Form(None),
    time_minutes_str: Optional[str] = Form(None),
    suggested_by: Optional[str] = Form(None),
    source_url: Optional[str] = Form(None),
    source_type: Optional[str] = Form(None),
    files: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
):
    logger.info("Suggestion received title={!r} from={!r}", title, suggested_by)
    recipe = Recipe(
        title=title,
        description=description,
        ingredients=ingredients,
        steps=steps,
        tags=tags,
        inspired_from=inspired_from or None,
        cuisine=cuisine or None,
        time_minutes=int(time_minutes_str) if time_minutes_str and time_minutes_str.isdigit() else None,
        source_url=source_url,
        source_type=source_type or "manual",
        status="pending",
        suggested_by=suggested_by,
    )
    db.add(recipe)
    db.flush()

    for idx, upload in enumerate(files):
        ext = (upload.filename or "").rsplit(".", 1)[-1].lower()
        filename = f"suggest_{recipe.id}_{idx}.{ext}"
        content_type = upload.content_type or mimetypes.guess_type(upload.filename or "")[0] or "application/octet-stream"
        _upload_to_r2(upload.file, filename, content_type)
        media_type = "video" if ext in {"mp4", "mov", "avi", "webm"} else "image"
        db.add(Media(
            recipe_id=recipe.id, filename=filename,
            media_type=media_type, is_primary=idx == 0,
        ))

    db.commit()
    db.refresh(recipe)
    return recipe


@app.post("/api/recipes/suggest/import", response_model=RecipeDetail)
async def suggest_import(payload: SuggestImportRequest, db: Session = Depends(get_db)):
    logger.info("Suggestion import request URL={} from={!r}", payload.url, payload.suggested_by)
    try:
        post_data = await fetch_post(payload.url)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("Suggest import failed: {}", exc)
        raise HTTPException(status_code=502, detail=f"Failed to fetch post: {exc}") from exc

    title = payload.title or post_data["title"]
    recipe = Recipe(
        title=title,
        description=post_data["caption"],
        source_url=payload.url,
        source_type=post_data["source_type"],
        status="pending",
        suggested_by=payload.suggested_by,
    )
    db.add(recipe)
    db.flush()

    thumb_url = post_data.get("thumbnail_url")
    if thumb_url:
        try:
            resp = _requests.get(thumb_url, timeout=10)
            resp.raise_for_status()
            filename = f"suggest_{recipe.id}_thumb.jpg"
            _upload_to_r2(io.BytesIO(resp.content), filename, "image/jpeg")
            db.add(Media(
                recipe_id=recipe.id, filename=filename,
                media_type="image", is_primary=True,
            ))
        except Exception as exc:  # pylint: disable=broad-except
            logger.warning("Thumbnail upload failed: {}", exc)

    db.commit()
    db.refresh(recipe)
    return recipe


@app.get("/api/cookbooks", response_model=List[CookbookOut])
def list_cookbooks(db: Session = Depends(get_db)):
    return db.query(Cookbook).order_by(Cookbook.is_community.desc(), Cookbook.name).all()


@app.get("/api/cookbooks/{cookbook_id}", response_model=CookbookOut)
def get_cookbook(cookbook_id: int, db: Session = Depends(get_db)):
    cookbook = db.query(Cookbook).filter(Cookbook.id == cookbook_id).first()
    if not cookbook:
        raise HTTPException(status_code=404, detail="Cookbook not found")
    return cookbook


@app.post("/api/cookbooks", response_model=CookbookOut)
def create_cookbook(payload: CookbookCreate, db: Session = Depends(get_db), _: bool = Depends(get_current_user)):
    cookbook = Cookbook(name=payload.name, description=payload.description)
    db.add(cookbook)
    db.commit()
    db.refresh(cookbook)
    logger.info("Created cookbook name={!r}", cookbook.name)
    return cookbook


@app.put("/api/cookbooks/{cookbook_id}", response_model=CookbookOut)
def update_cookbook(
    cookbook_id: int,
    payload: CookbookCreate,
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    cookbook = db.query(Cookbook).filter(Cookbook.id == cookbook_id).first()
    if not cookbook:
        raise HTTPException(status_code=404, detail="Cookbook not found")
    if not cookbook.is_community:
        cookbook.name = payload.name
    cookbook.description = payload.description
    db.commit()
    db.refresh(cookbook)
    return cookbook


@app.delete("/api/cookbooks/{cookbook_id}", status_code=204)
def delete_cookbook(cookbook_id: int, db: Session = Depends(get_db), _: bool = Depends(get_current_user)):
    cookbook = db.query(Cookbook).filter(Cookbook.id == cookbook_id).first()
    if not cookbook:
        raise HTTPException(status_code=404, detail="Cookbook not found")
    if cookbook.is_community or cookbook.is_favorites:
        raise HTTPException(status_code=400, detail="Cannot delete this cookbook")
    db.query(Recipe).filter(Recipe.cookbook_id == cookbook_id).update({"cookbook_id": None})
    db.delete(cookbook)
    db.commit()
    logger.info("Deleted cookbook id={}", cookbook_id)


@app.get("/api/settings/{key}", response_model=SettingOut)
def get_setting(key: str, db: Session = Depends(get_db)):
    row = db.query(SiteSetting).filter(SiteSetting.key == key).first()
    if not row:
        return SettingOut(key=key, value=None)
    return row


@app.put("/api/settings/{key}", response_model=SettingOut)
def update_setting(
    key: str,
    payload: SettingUpdate,
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    row = db.query(SiteSetting).filter(SiteSetting.key == key).first()
    if row:
        row.value = payload.value
    else:
        row = SiteSetting(key=key, value=payload.value)
        db.add(row)
    db.commit()
    db.refresh(row)
    logger.info("Updated setting key={!r}", key)
    return row


@app.post("/api/recipes/{recipe_id}/favorite")
def toggle_favorite(
    recipe_id: int,
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    recipe = db.query(Recipe).filter(Recipe.id == recipe_id).first()
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")
    favorites_cb = db.query(Cookbook).filter(Cookbook.is_favorites.is_(True)).first()
    recipe.is_favorite = not recipe.is_favorite
    if favorites_cb:
        if recipe.is_favorite and favorites_cb not in recipe.cookbooks:
            recipe.cookbooks.append(favorites_cb)
        elif not recipe.is_favorite and favorites_cb in recipe.cookbooks:
            recipe.cookbooks.remove(favorites_cb)
    db.commit()
    logger.info("Toggled favorite recipe id={} is_favorite={}", recipe_id, recipe.is_favorite)
    return {"is_favorite": recipe.is_favorite}


@app.post("/api/recipes/{recipe_id}/approve", response_model=RecipeDetail)
def approve_recipe(
    recipe_id: int,
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    recipe = db.query(Recipe).filter(Recipe.id == recipe_id).first()
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")
    community = db.query(Cookbook).filter(Cookbook.is_community.is_(True)).first()
    recipe.status = "approved"
    if community and community not in recipe.cookbooks:
        recipe.cookbooks.append(community)
    db.commit()
    db.refresh(recipe)
    logger.info("Approved recipe id={}", recipe_id)
    return recipe


@app.get("/api/stats", response_model=StatsOut)
def get_stats(db: Session = Depends(get_db)):
    recipes = db.query(Recipe).filter(Recipe.status == "approved").all()
    cookbooks_count = db.query(Cookbook).count()
    media_count = db.query(Media).count()

    source_breakdown: dict = {}
    tag_counts: dict = {}
    cuisine_counts: dict = {}
    inspired_counts: dict = {}
    total_time = 0
    time_count = 0

    for r in recipes:
        st = r.source_type or "manual"
        source_breakdown[st] = source_breakdown.get(st, 0) + 1
        if r.tags:
            for t in r.tags.split(","):
                t = t.strip()
                if t:
                    tag_counts[t] = tag_counts.get(t, 0) + 1
        if r.cuisine:
            for c in r.cuisine.split(","):
                c = c.strip()
                if c:
                    cuisine_counts[c] = cuisine_counts.get(c, 0) + 1
        if r.inspired_from:
            for v in r.inspired_from.split(","):
                v = v.strip()
                if v:
                    inspired_counts[v] = inspired_counts.get(v, 0) + 1
        if r.time_minutes:
            total_time += r.time_minutes
            time_count += 1

    def _top(d: dict, n: int = 10):
        return [ValueCount(value=k, count=v) for k, v in sorted(d.items(), key=lambda x: -x[1])[:n]]

    return StatsOut(
        total_recipes=len(recipes),
        total_cookbooks=cookbooks_count,
        total_media=media_count,
        source_breakdown=source_breakdown,
        top_tags=_top(tag_counts),
        top_cuisines=_top(cuisine_counts),
        top_inspired_from=_top(inspired_counts),
        avg_time_minutes=total_time / time_count if time_count else None,
    )


@app.get("/api/export")
def export_recipes(token: Optional[str] = None, db: Session = Depends(get_db)):
    if not token or not verify_token(token):
        raise HTTPException(status_code=401, detail="Valid admin token required")
    recipes = db.query(Recipe).filter(Recipe.status == "approved").order_by(Recipe.created_at.desc()).all()
    data = [
        {
            "id": r.id,
            "title": r.title,
            "description": r.description,
            "ingredients": r.ingredients,
            "steps": r.steps,
            "source_url": r.source_url,
            "source_type": r.source_type,
            "tags": r.tags,
            "cuisine": r.cuisine,
            "inspired_from": r.inspired_from,
            "time_minutes": r.time_minutes,
            "created_at": r.created_at.isoformat(),
            "cookbooks": [{"id": cb.id, "name": cb.name} for cb in r.cookbooks],
        }
        for r in recipes
    ]
    logger.info("Export: {} recipes", len(data))
    return Response(
        content=json.dumps(data, indent=2, ensure_ascii=False),
        media_type="application/json",
        headers={"Content-Disposition": "attachment; filename=cookbook_export.json"},
    )


@app.get("/api/admin/values", response_model=ValuesOut)
def get_admin_values(db: Session = Depends(get_db), _: bool = Depends(get_current_user)):
    tag_rows = db.query(Recipe.tags).filter(Recipe.tags.isnot(None)).all()
    tags: set = set()
    for (raw,) in tag_rows:
        for t in raw.split(","):
            t = t.strip()
            if t:
                tags.add(t)

    cuisine_rows = db.query(Recipe.cuisine).filter(Recipe.cuisine.isnot(None)).all()
    cuisines: set = set()
    for (raw,) in cuisine_rows:
        for c in raw.split(","):
            c = c.strip()
            if c:
                cuisines.add(c)

    insp_rows = db.query(Recipe.inspired_from).filter(Recipe.inspired_from.isnot(None)).all()
    inspired: set = set()
    for (raw,) in insp_rows:
        for v in raw.split(","):
            v = v.strip()
            if v:
                inspired.add(v)

    return ValuesOut(tags=sorted(tags), cuisines=sorted(cuisines), inspired_from=sorted(inspired))


@app.post("/api/admin/rename-value")
def rename_value(
    payload: RenameValueRequest,
    db: Session = Depends(get_db),
    _: bool = Depends(get_current_user),
):
    old = payload.old_value.strip()
    new = payload.new_value.strip()
    if not old or not new:
        raise HTTPException(status_code=400, detail="old_value and new_value required")
    if payload.field not in ("tags", "cuisine", "inspired_from"):
        raise HTTPException(status_code=400, detail="field must be tags, cuisine, or inspired_from")

    updated = 0
    attr = payload.field
    rows = db.query(Recipe).filter(getattr(Recipe, attr).isnot(None)).all()
    for r in rows:
        vals = [v.strip() for v in getattr(r, attr).split(",") if v.strip()]
        if old in vals:
            new_vals = [new if v == old else v for v in vals]
            seen: set = set()
            deduped = [v for v in new_vals if not (v in seen or seen.add(v))]  # type: ignore[func-returns-value]
            setattr(r, attr, ", ".join(deduped) or None)
            updated += 1

    db.commit()
    logger.info("Renamed value field={!r} {} → {} updated={}", payload.field, old, new, updated)
    return {"updated": updated}


@app.get("/api/admin/orphaned-media")
def list_orphaned_media(db: Session = Depends(get_db), _: bool = Depends(get_current_user)):
    db_filenames = {m.filename for m in db.query(Media).all()}
    r2_keys: set = set()
    paginator = _r2.get_paginator("list_objects_v2")
    for page in paginator.paginate(Bucket=R2_BUCKET):
        for obj in page.get("Contents", []):
            r2_keys.add(obj["Key"])
    orphaned = sorted(r2_keys - db_filenames)
    logger.info("Orphaned media scan: {} orphaned of {} R2 keys", len(orphaned), len(r2_keys))
    return {"files": orphaned, "count": len(orphaned)}


@app.delete("/api/admin/orphaned-media")
def delete_orphaned_media(db: Session = Depends(get_db), _: bool = Depends(get_current_user)):
    db_filenames = {m.filename for m in db.query(Media).all()}
    r2_keys: set = set()
    paginator = _r2.get_paginator("list_objects_v2")
    for page in paginator.paginate(Bucket=R2_BUCKET):
        for obj in page.get("Contents", []):
            r2_keys.add(obj["Key"])
    orphaned = r2_keys - db_filenames
    for filename in orphaned:
        _delete_from_r2(filename)
    logger.info("Deleted {} orphaned R2 files", len(orphaned))
    return {"deleted": len(orphaned), "files": sorted(orphaned)}
