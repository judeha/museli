"""
Pydantic v2 request and response schemas for the Museli API.
"""

from pydantic import BaseModel


class FetchLyricsRequest(BaseModel):
    """Request body for fetching lyrics for a given song."""

    title: str
    artist: str


class LyricLine(BaseModel):
    """A single unique lyric line with its provenance metadata."""

    id: str
    text: str
    song_title: str
    artist: str


class FetchLyricsResponse(BaseModel):
    """Response containing all unique lyric lines for a song."""

    lines: list[LyricLine]
