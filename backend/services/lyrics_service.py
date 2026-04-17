"""
Lyrics service — orchestrates fetching from Genius (primary) and lyrics.ovh
(fallback), then parses and deduplicates the raw text into structured lines.
"""

import re
from uuid import uuid4

from fastapi import HTTPException

from clients import genius_client, lyricsovh_client


async def get_song_lyrics(title: str, artist: str) -> list[dict]:
    """Return a list of unique lyric line dicts for the requested song.

    Tries Genius first; falls back to lyrics.ovh if Genius returns nothing.
    Raises HTTP 404 if neither source returns lyrics.

    Parameters
    ----------
    title:
        Song title.
    artist:
        Artist name.

    Returns
    -------
    list[dict]
        Each dict has keys: id, text, song_title, artist.
    """
    raw = await genius_client.fetch_lyrics(title, artist)

    if raw is None:
        raw = await lyricsovh_client.fetch_lyrics(title, artist)

    if raw is None:
        raise HTTPException(status_code=404, detail="Lyrics not found")

    return _parse_lyrics(raw, title, artist)


def _parse_lyrics(raw: str, song_title: str, artist: str) -> list[dict]:
    """Parse a raw lyrics string into a deduplicated list of line dicts.

    Steps:
    1. Split on newlines.
    2. Strip whitespace from each line.
    3. Drop empty lines.
    4. Drop section headers of the form [Verse 1], [Chorus], etc.
    5. Drop lines that are exactly the song title followed by "Lyrics"
       (lyricsgenius prepends this as a header).
    6. Deduplicate: keep first occurrence, comparing normalised versions
       (lowercase, non-alphanumeric chars removed).
    7. Assign a UUID to each surviving line.

    Parameters
    ----------
    raw:
        Raw lyrics string from any client.
    song_title:
        Song title — used to strip the lyricsgenius header line.
    artist:
        Artist name — stored in every returned dict.

    Returns
    -------
    list[dict]
        Each dict has keys: id, text, song_title, artist.
    """
    section_header_re = re.compile(r"^\[.*\]$")
    title_header_norm = re.sub(r"[^a-z0-9]", "", (song_title + "lyrics").lower())

    seen_norms: set[str] = set()
    result: list[dict] = []

    for line in raw.split("\n"):
        line = line.strip()

        if not line:
            continue

        if section_header_re.match(line):
            continue

        norm = re.sub(r"[^a-z0-9]", "", line.lower())

        if norm == title_header_norm:
            continue

        if norm in seen_norms:
            continue

        seen_norms.add(norm)
        result.append(
            {
                "id": str(uuid4()),
                "text": line,
                "song_title": song_title,
                "artist": artist,
            }
        )

    return result
