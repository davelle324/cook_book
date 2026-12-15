import asyncio

import yt_dlp
from loguru import logger


def _source_type(url: str) -> str:
    if "instagram.com" in url:
        return "instagram"
    if "youtube.com" in url or "youtu.be" in url:
        return "youtube"
    return "url"


def _fetch_meta(url: str, source_type: str) -> dict:
    ydl_opts = {"quiet": True, "no_warnings": True, "skip_download": True}
    try:
        with yt_dlp.YoutubeDL(ydl_opts) as ydl:
            info = ydl.extract_info(url, download=False)
    except yt_dlp.utils.DownloadError as exc:
        raise ValueError(str(exc)) from exc

    caption = info.get("description") or ""
    title = info.get("title") or (caption.split("\n")[0].strip()[:200] if caption else "Untitled")
    thumbnail_url = info.get("thumbnail")
    logger.info("Fetched {} metadata title={!r}", source_type, title[:60])
    return {"caption": caption, "title": title, "thumbnail_url": thumbnail_url,
            "source_type": source_type}


def _fetch_post_sync(url: str) -> dict:
    logger.info("Fetching URL: {}", url)
    source = _source_type(url)
    if source in ("youtube", "instagram"):
        return _fetch_meta(url, source)
    raise ValueError(f"Unsupported URL: {url}")


async def fetch_post(url: str) -> dict:
    return await asyncio.to_thread(_fetch_post_sync, url)
