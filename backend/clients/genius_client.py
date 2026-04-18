"""
lyricsgenius client for fetching raw lyrics.

Uses the lyricsgenius Python library, which wraps the Genius API and handles
authentication, search, and HTML lyrics scraping. Because lyricsgenius is a
synchronous library, all calls are dispatched to a thread pool via
asyncio.to_thread so the FastAPI event loop is never blocked.

Requires a GENIUS_API_TOKEN environment variable. If the token is absent the
client returns None immediately so the caller can fall back to another source.
"""

import asyncio
import os

import lyricsgenius
from dotenv import load_dotenv

load_dotenv()


def _build_genius_client(token: str) -> lyricsgenius.Genius:
    return lyricsgenius.Genius(
        token,
        verbose=False,
        remove_section_headers=True,
        retries=2,
    )


def _search_sync(token: str, title: str, artist: str) -> str | None:
    """Run lyricsgenius search synchronously (called inside a thread)."""
    genius = _build_genius_client(token)
    result = genius.search_song(title, artist)
    if result is None:
        return None
    return result.lyrics


async def fetch_lyrics(title: str, artist: str) -> str | None:
    """Fetch raw lyrics from Genius for the given song.

    Dispatches the synchronous lyricsgenius call to a thread pool so the
    event loop remains unblocked.

    Parameters
    ----------
    title:
        Song title.
    artist:
        Artist name.

    Returns
    -------
    str | None
        Raw lyrics string if found, None otherwise.
    """
    token = os.getenv("GENIUS_API_TOKEN")
    if not token:
        return None

    try:
        return await asyncio.to_thread(_search_sync, token, title, artist)
    except Exception as exc:
        print(f"genius_client error for '{title}' by '{artist}': {exc}")
        return None
