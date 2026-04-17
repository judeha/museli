"""
Integration tests for the /lyrics router and the /health endpoint.

The lyrics_service is patched so no real network calls are made.
"""

import sys
import os

import pytest
import pytest_asyncio

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from unittest.mock import AsyncMock, patch

import httpx
from fastapi import HTTPException
from httpx import ASGITransport

from main import app


@pytest_asyncio.fixture
async def async_client():
    """Return an httpx AsyncClient backed by the FastAPI ASGI app."""
    transport = ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://test") as client:
        yield client


@pytest.mark.asyncio
async def test_fetch_lyrics_returns_200_with_lines(async_client):
    """POST /lyrics/fetch returns 200 and a non-empty lines array."""
    mock_lines = [
        {"id": "abc-123", "text": "Sugar", "song_title": "Sugar", "artist": "Maroon 5"},
        {"id": "def-456", "text": "yes please", "song_title": "Sugar", "artist": "Maroon 5"},
    ]
    with patch(
        "routers.lyrics.lyrics_service.get_song_lyrics",
        new=AsyncMock(return_value=mock_lines),
    ):
        response = await async_client.post(
            "/lyrics/fetch",
            json={"title": "Sugar", "artist": "Maroon 5"},
        )

    assert response.status_code == 200
    data = response.json()
    assert "lines" in data
    assert len(data["lines"]) == 2
    assert data["lines"][0]["text"] == "Sugar"


@pytest.mark.asyncio
async def test_fetch_lyrics_returns_404_when_not_found(async_client):
    """POST /lyrics/fetch returns 404 when the service raises HTTPException(404)."""
    with patch(
        "routers.lyrics.lyrics_service.get_song_lyrics",
        new=AsyncMock(side_effect=HTTPException(status_code=404, detail="Lyrics not found")),
    ):
        response = await async_client.post(
            "/lyrics/fetch",
            json={"title": "Nonexistent Song", "artist": "Nobody"},
        )

    assert response.status_code == 404
    assert response.json()["detail"] == "Lyrics not found"


@pytest.mark.asyncio
async def test_health_returns_200(async_client):
    """GET /health returns 200 with status ok."""
    response = await async_client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
