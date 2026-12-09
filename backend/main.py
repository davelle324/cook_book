import logging
import os
import shutil
import sys
from pathlib import Path
from typing import List, Optional

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from loguru import logger
from sqlalchemy.orm import Session

from database import Base, engine, get_db
from importer import fetch_post
from models import Media, Recipe
from schemas import VideoImportRequest, RecipeDetail, RecipeSummary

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

# Migrate existing DB: add columns that may not exist yet
with engine.connect() as _conn:
    for _col, _ddl in [("tags", "TEXT")]:
        try:
            _conn.execute(
                __import__("sqlalchemy").text(f"ALTER TABLE recipes ADD COLUMN {_col} {_ddl}")
            )
            _conn.commit()
            logger.info("Migration: added column recipes.{}", _col)
        except Exception:  # pylint: disable=broad-except
            pass  # column already exists

UPLOADS_DIR = Path(__file__).parent / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)

app = FastAPI(title="Personal Cookbook")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/api/media", StaticFiles(directory=str(UPLOADS_DIR)), name="media")


def _primary_media(recipe: Recipe) -> Optional[Media]:
    for m in recipe.media:
        if m.is_primary:
            return m
    return recipe.media[0] if recipe.media else None


@app.get("/api/tags", response_model=List[str])
def list_tags(db: Session = Depends(get_db)):
    rows = db.query(Recipe.tags).filter(Recipe.tags.isnot(None)).all()
    tags: set[str] = set()
    for (raw,) in rows:
        for t in raw.split(","):
            t = t.strip()
            if t:
                tags.add(t)
    return sorted(tags)


@app.get("/api/recipes", response_model=List[RecipeSummary])
def list_recipes(tag: Optional[str] = None, db: Session = Depends(get_db)):
    query = db.query(Recipe).order_by(Recipe.created_at.desc())
    if tag:
        query = query.filter(Recipe.tags.contains(tag))
    recipes = query.all()
    logger.debug("Listed {} recipes (tag={!r})", len(recipes), tag)
    result = []
    for r in recipes:
        summary = RecipeSummary(
            id=r.id,
            title=r.title,
            source_type=r.source_type,
            tags=r.tags,
            created_at=r.created_at,
            primary_media=_primary_media(r),
        )
        result.append(summary)
    return result


@app.get("/api/recipes/{recipe_id}", response_model=RecipeDetail)
def get_recipe(recipe_id: int, db: Session = Depends(get_db)):
    recipe = db.query(Recipe).filter(Recipe.id == recipe_id).first()
    if not recipe:
        logger.warning("Recipe {} not found", recipe_id)
        raise HTTPException(status_code=404, detail="Recipe not found")
    return recipe


@app.post("/api/recipes/import", response_model=RecipeDetail)
async def import_video(payload: VideoImportRequest, db: Session = Depends(get_db)):
    logger.info("Import request for URL: {}", payload.url)
    try:
        post_data = await fetch_post(payload.url)
    except ValueError as exc:
        logger.warning("Import rejected: {}", exc)
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        logger.error("Import failed: {}", exc)
        raise HTTPException(
            status_code=502, detail=f"Failed to fetch Instagram post: {exc}"
        ) from exc

    title = payload.title or post_data["title"]
    recipe = Recipe(
        title=title,
        description=post_data["caption"],
        source_url=payload.url,
        source_type=post_data["source_type"],
    )
    db.add(recipe)
    db.flush()

    if post_data["filename"]:
        media = Media(
            recipe_id=recipe.id,
            filename=post_data["filename"],
            media_type=post_data["media_type"],
            is_primary=True,
        )
        db.add(media)

    db.commit()
    db.refresh(recipe)
    logger.info("Saved Instagram recipe id={} title={!r}", recipe.id, recipe.title[:60])
    return recipe


@app.post("/api/recipes/manual", response_model=RecipeDetail)
async def create_manual_recipe(  # pylint: disable=too-many-arguments,too-many-positional-arguments,too-many-locals
    title: str = Form(...),
    description: Optional[str] = Form(None),
    ingredients: Optional[str] = Form(None),
    steps: Optional[str] = Form(None),
    tags: Optional[str] = Form(None),
    files: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
):
    logger.info("Creating manual recipe title={!r} files={}", title, len(files))
    recipe = Recipe(
        title=title,
        description=description,
        ingredients=ingredients,
        steps=steps,
        tags=tags,
        source_type="manual",
    )
    db.add(recipe)
    db.flush()

    for idx, upload in enumerate(files):
        ext = Path(upload.filename).suffix.lower() if upload.filename else ""
        filename = f"manual_{recipe.id}_{idx}{ext}"
        dest = UPLOADS_DIR / filename

        with open(dest, "wb") as f:
            shutil.copyfileobj(upload.file, f)

        suffix = ext.lstrip(".")
        media_type = "video" if suffix in {"mp4", "mov", "avi", "webm"} else "image"
        media = Media(
            recipe_id=recipe.id,
            filename=filename,
            media_type=media_type,
            is_primary=(idx == 0),
        )
        db.add(media)
        logger.debug("Saved file {} as {}", upload.filename, filename)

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
    files: List[UploadFile] = File(default=[]),
    db: Session = Depends(get_db),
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

    existing_count = len(recipe.media)
    for idx, upload in enumerate(files):
        ext = Path(upload.filename).suffix.lower() if upload.filename else ""
        filename = f"manual_{recipe_id}_{existing_count + idx}{ext}"
        dest = UPLOADS_DIR / filename
        with open(dest, "wb") as f:
            shutil.copyfileobj(upload.file, f)
        suffix = ext.lstrip(".")
        media_type = "video" if suffix in {"mp4", "mov", "avi", "webm"} else "image"
        is_primary = existing_count == 0 and idx == 0
        db.add(Media(
            recipe_id=recipe_id, filename=filename,
            media_type=media_type, is_primary=is_primary,
        ))
        logger.debug("Added file {} to recipe id={}", filename, recipe_id)

    db.commit()
    db.refresh(recipe)
    logger.info("Updated recipe id={}", recipe_id)
    return recipe


@app.delete("/api/recipes/{recipe_id}", status_code=204)
def delete_recipe(recipe_id: int, db: Session = Depends(get_db)):
    recipe = db.query(Recipe).filter(Recipe.id == recipe_id).first()
    if not recipe:
        raise HTTPException(status_code=404, detail="Recipe not found")

    for media in recipe.media:
        file_path = UPLOADS_DIR / media.filename
        if file_path.exists():
            os.remove(file_path)
            logger.debug("Deleted file {}", media.filename)

    db.delete(recipe)
    db.commit()
    logger.info("Deleted recipe id={}", recipe_id)
