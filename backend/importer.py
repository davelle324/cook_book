import asyncio
from pathlib import Path

import yt_dlp
from loguru import logger

UPLOADS_DIR = Path(__file__).parent / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)


def _source_type(url: str) -> str:
    if "instagram.com" in url:
        return "instagram"
    if "youtube.com" in url or "youtu.be" in url:
        return "youtube"
    return "url"


def _fetch_youtube_meta(url: str) -> dict:
    """Fetch YouTube title/description without downloading anything."""
    ydl_opts = {"quiet": True, "no_warnings": True, "skip_download": True}
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
    except yt_dlp.utils.DownloadError as exc:
        raise ValueError(str(exc)) from exc

    caption = info.get("description") or ""
    title = info.get("title") or caption.split("\n")[0].strip()[:200] or info["id"]
    logger.info("Fetched YouTube metadata title={!r}", title[:60])
    return {"caption": caption, "title": title, "filename": None,
            "media_type": None, "source_type": "youtube"}


def _fetch_post_sync(url: str) -> dict:
    logger.info("Fetching URL: {}", url)

    if _source_type(url) == "youtube":
        return _fetch_youtube_meta(url)

    ydl_opts = {
        "outtmpl": str(UPLOADS_DIR / "%(id)s.%(ext)s"),
        "format": "best[ext=mp4]/best",
        "quiet": True,
        "no_warnings": True,
    }

    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=True)
    except yt_dlp.utils.UnsupportedError as exc:
        raise ValueError(f"Unsupported URL: {url}") from exc
    except yt_dlp.utils.DownloadError as exc:
        raise ValueError(str(exc)) from exc

    video_id = info["id"]
    downloaded = list(UPLOADS_DIR.glob(f"{video_id}.*"))
    if not downloaded:
        raise RuntimeError("yt-dlp completed but no file found in uploads/")
    dest = downloaded[0]

    suffix = dest.suffix.lower().lstrip(".")
    media_type = "video" if suffix in {"mp4", "mov", "avi", "webm", "mkv"} else "image"
    caption = info.get("description") or ""
    title = info.get("title") or (caption.split("\n")[0].strip()[:200] if caption else video_id)

    logger.info("Imported {} ({}) title={!r}", _source_type(url), media_type, title[:60])
    return {"caption": caption, "title": title, "filename": dest.name,
            "media_type": media_type, "source_type": _source_type(url)}


async def fetch_post(url: str) -> dict:
    return await asyncio.to_thread(_fetch_post_sync, url)
