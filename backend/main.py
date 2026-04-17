"""
Museli API entry point.

Run locally with:
    uvicorn main:app --reload --port 8000

The frontend dev server is expected at http://localhost:5173 (Vite default).
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routers import lyrics

app = FastAPI(title="Museli API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(lyrics.router)


@app.get("/health")
async def health() -> dict:
    """Liveness probe — returns 200 when the server is running."""
    return {"status": "ok"}
