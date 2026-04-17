"""
lyrics.ovh API client — used as a fallback when Genius is unavailable or
returns no results.

API endpoint: https://api.lyrics.ovh/v1/{artist}/{title}
No authentication required.
"""

from urllib.parse import quote

import httpx


async def fetch_lyrics(title: str, artist: str) -> str | None:
    """Fetch raw lyrics from lyrics.ovh for the given song.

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
    url = f"https://api.lyrics.ovh/v1/{quote(artist)}/{quote(title)}"
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(url)
        if response.status_code == 200:
            data = response.json()
            if "lyrics" in data:
                return data["lyrics"]
        return None
    except Exception as exc:
        print(f"lyricsovh_client error for '{title}' by '{artist}': {exc}")
        return None
