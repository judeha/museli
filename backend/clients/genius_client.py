"""
Genius API client for fetching raw lyrics.

Requires a GENIUS_API_TOKEN environment variable. If the token is absent the
client returns None immediately so the caller can fall back to another source.
"""

import os

from dotenv import load_dotenv

load_dotenv()


async def fetch_lyrics(title: str, artist: str) -> str | None:
    """Fetch raw lyrics from Genius for the given song.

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
        import lyricsgenius

        genius = lyricsgenius.Genius(token, verbose=False, remove_section_headers=True)
        result = genius.search_song(title, artist)
        if result is None:
            return None
        return result.lyrics
    except Exception as exc:
        print(f"genius_client error for '{title}' by '{artist}': {exc}")
        return None
