"""
Lyrics router — exposes the /lyrics endpoints consumed by the frontend.
"""

from fastapi import APIRouter

from models.schemas import FetchLyricsRequest, FetchLyricsResponse, LyricLine
from services import lyrics_service

router = APIRouter(prefix="/lyrics", tags=["lyrics"])


@router.post("/fetch", response_model=FetchLyricsResponse)
async def fetch_lyrics(request: FetchLyricsRequest) -> FetchLyricsResponse:
    """Fetch and return unique lyric lines for the requested song.

    The service layer handles source selection (Genius -> lyrics.ovh fallback)
    and parsing. A 404 is raised if no lyrics are found from any source.

    Parameters
    ----------
    request:
        JSON body containing ``title`` and ``artist``.

    Returns
    -------
    FetchLyricsResponse
        A ``lines`` array of unique lyric lines with provenance metadata.
    """
    lines = await lyrics_service.get_song_lyrics(request.title, request.artist)
    return FetchLyricsResponse(lines=[LyricLine(**d) for d in lines])
