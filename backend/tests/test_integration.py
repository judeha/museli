"""
Integration tests for the full lyrics pipeline against real external sources.

These tests make live network requests. They use whichever source is available:
Genius if GENIUS_API_TOKEN is set in the environment, lyrics.ovh otherwise.
Each test asserts that the pipeline returns a non-empty, deduplicated set of
lyric lines and that key lines known to be in the song are present.

Run with:
    pytest tests/test_integration.py -v -s
"""

import sys
import os

import pytest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from services.lyrics_service import get_song_lyrics

# ---------------------------------------------------------------------------
# Songs chosen because they are widely available on both Genius and lyrics.ovh
# ---------------------------------------------------------------------------

SONGS = [
    {
        "title": "Bohemian Rhapsody",
        "artist": "Queen",
        "expected_fragments": ["gallileo", "mama"],  # lyrics.ovh spells it "gallileo"
    },
    {
        "title": "Hotel California",
        "artist": "Eagles",
        "expected_fragments": ["california", "heaven"],
    },
    {
        "title": "Sugar",
        "artist": "Maroon 5",
        "expected_fragments": ["sugar"],
    },
]


@pytest.mark.asyncio
@pytest.mark.parametrize("song", SONGS, ids=[s["title"] for s in SONGS])
async def test_lyrics_pipeline_returns_lines(song):
    """Pipeline returns at least one line for a well-known song."""
    lines = await get_song_lyrics(song["title"], song["artist"])

    assert isinstance(lines, list), "result must be a list"
    assert len(lines) > 0, f"got zero lines for '{song['title']}'"

    for line in lines:
        assert "id" in line
        assert "text" in line
        assert line["song_title"] == song["title"]
        assert line["artist"] == song["artist"]


@pytest.mark.asyncio
@pytest.mark.parametrize("song", SONGS, ids=[s["title"] for s in SONGS])
async def test_lyrics_contain_expected_fragments(song):
    """Known lyric fragments appear somewhere in the returned lines."""
    lines = await get_song_lyrics(song["title"], song["artist"])
    all_text = " ".join(line["text"].lower() for line in lines)

    for fragment in song["expected_fragments"]:
        assert fragment in all_text, (
            f"Expected '{fragment}' to appear in lyrics for '{song['title']}'"
        )


@pytest.mark.asyncio
@pytest.mark.parametrize("song", SONGS, ids=[s["title"] for s in SONGS])
async def test_lyrics_are_deduplicated(song):
    """No two returned lines have identical normalised text."""
    import re

    lines = await get_song_lyrics(song["title"], song["artist"])

    def norm(s: str) -> str:
        return re.sub(r"[^a-z0-9]", "", s.lower())

    norms = [norm(line["text"]) for line in lines]
    assert len(norms) == len(set(norms)), (
        f"Duplicate lines found in lyrics for '{song['title']}'"
    )


@pytest.mark.asyncio
@pytest.mark.parametrize("song", SONGS, ids=[s["title"] for s in SONGS])
async def test_no_section_headers_in_output(song):
    """Lines like [Verse 1] or [Chorus] must not appear in output."""
    import re

    header_re = re.compile(r"^\[.*\]$")
    lines = await get_song_lyrics(song["title"], song["artist"])

    for line in lines:
        assert not header_re.match(line["text"]), (
            f"Section header leaked into output: {line['text']!r}"
        )
