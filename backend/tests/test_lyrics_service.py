"""
Unit tests for lyrics_service.

The external client modules are patched so no network calls are made.
"""

import sys
import os

import pytest

# Allow imports from the backend package root
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from unittest.mock import AsyncMock, patch

from fastapi import HTTPException

from services.lyrics_service import _parse_lyrics, get_song_lyrics


SAMPLE_RAW = """Sugar Lyrics
[Verse 1]
I'm hurtin' baby
I'm broken down

[Chorus]
Sugar
yes please

Sugar
yes please
"""


@pytest.mark.asyncio
async def test_genius_lyrics_are_parsed():
    """When Genius returns lyrics, get_song_lyrics returns a non-empty list."""
    with patch(
        "services.lyrics_service.genius_client.fetch_lyrics",
        new=AsyncMock(return_value=SAMPLE_RAW),
    ):
        result = await get_song_lyrics("Sugar", "Maroon 5")

    assert len(result) > 0
    texts = [d["text"] for d in result]
    assert "Sugar" in texts
    assert "yes please" in texts
    for d in result:
        assert d["song_title"] == "Sugar"
        assert d["artist"] == "Maroon 5"
        assert "id" in d


@pytest.mark.asyncio
async def test_fallback_to_lyricsovh_when_genius_returns_none():
    """When Genius returns None, lyricsovh_client is called as a fallback."""
    fallback_raw = "Line one\nLine two\n"
    with patch(
        "services.lyrics_service.genius_client.fetch_lyrics",
        new=AsyncMock(return_value=None),
    ) as mock_genius, patch(
        "services.lyrics_service.lyricsovh_client.fetch_lyrics",
        new=AsyncMock(return_value=fallback_raw),
    ) as mock_ovh:
        result = await get_song_lyrics("Some Song", "Some Artist")

    mock_genius.assert_awaited_once()
    mock_ovh.assert_awaited_once()
    assert len(result) == 2


@pytest.mark.asyncio
async def test_raises_404_when_both_clients_return_none():
    """A 404 HTTPException is raised when neither source provides lyrics."""
    with patch(
        "services.lyrics_service.genius_client.fetch_lyrics",
        new=AsyncMock(return_value=None),
    ), patch(
        "services.lyrics_service.lyricsovh_client.fetch_lyrics",
        new=AsyncMock(return_value=None),
    ):
        with pytest.raises(HTTPException) as exc_info:
            await get_song_lyrics("Unknown Song", "Unknown Artist")

    assert exc_info.value.status_code == 404


def test_duplicate_lines_are_removed():
    """Duplicate lines (case/punctuation-insensitive) appear only once."""
    raw = "Hello world\nhello world\nHello, World!\nNew line\n"
    result = _parse_lyrics(raw, "Test Song", "Test Artist")
    texts = [d["text"] for d in result]
    assert texts.count("Hello world") == 1
    assert len(texts) == 2


def test_section_headers_are_filtered():
    """Lines matching [Anything] are dropped."""
    raw = "[Verse 1]\nActual lyric\n[Chorus]\nAnother lyric\n"
    result = _parse_lyrics(raw, "Test Song", "Test Artist")
    texts = [d["text"] for d in result]
    assert "[Verse 1]" not in texts
    assert "[Chorus]" not in texts
    assert "Actual lyric" in texts
    assert "Another lyric" in texts


def test_empty_lines_are_filtered():
    """Blank lines produce no entries in the output."""
    raw = "\n\nOnly line\n\n"
    result = _parse_lyrics(raw, "Test Song", "Test Artist")
    assert len(result) == 1
    assert result[0]["text"] == "Only line"
