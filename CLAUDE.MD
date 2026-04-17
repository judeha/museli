# Museli -- Developer Specification

## Project Overview

Museli is a session-local creative writing tool modeled on fridge magnet poetry. Users upload song titles and artists; the backend fetches and parses the lyrics into individual line-level tokens. Those tokens populate a Lyric Bank in the right panel of the UI. Users drag tokens onto a central whiteboard, where they are arranged in left-justified rows separated by ` / `. Hovering over a token on the whiteboard reveals its source song and artist. Users can delete tokens with Backspace, swap in a background image, search the Lyric Bank by keyword, and export the whiteboard text as a `.txt` file. No state persists after the session ends.

## Architecture

The app is two cooperating processes:

- **Backend** — Python FastAPI server, runs on port 8000. Exposes a single REST endpoint. Fetches and processes lyrics on demand. Stateless; holds no session data.
- **Frontend** — React/TypeScript app built with Vite, runs on port 5173. All session state lives in a Zustand store. Communicates with the backend via `fetch`.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend framework | React 18 |
| Language | TypeScript |
| Build tool | Vite |
| Drag and drop | dnd-kit |
| State management | Zustand |
| Backend framework | FastAPI |
| Lyrics client | lyricsgenius |
| HTTP client (fallback) | httpx |
| Data validation | Pydantic |

## Key Architectural Decisions

**Line-based whiteboard model (not pixel canvas)**: The whiteboard is composed of horizontal flex rows. Each row holds an ordered list of `LyricToken` objects rendered inline, separated by ` / `. This keeps the layout predictable and makes export to plain text trivial.

**Single DndContext in App.tsx**: dnd-kit requires a single `DndContext` to coordinate drag sources and drop targets across component subtrees. The context is placed at the top level in `App.tsx` so that dragging from the Lyric Bank to the whiteboard works without lifting the drag state manually.

**All state in Zustand**: There is no React context for application state. The Zustand store (`src/store/`) holds the Lyric Bank token list, the whiteboard line list, and the background image URL. Components read and write the store directly. Because the session is intentionally ephemeral, there is no localStorage persistence and no server-side state.

**Stateless backend**: The backend does not store lyrics or session data. Every `POST /lyrics/fetch` call fetches lyrics fresh from the external source, processes them, and returns the result. If the Genius API is unavailable or the token is missing, the backend falls back to the public lyrics.ovh API.

## Data Types

```typescript
interface LyricToken {
  id: string;        // uuid, unique per token instance
  text: string;      // the lyric line text
  songTitle: string;
  artist: string;
}

interface WhiteboardLine {
  id: string;           // uuid, unique per row
  tokens: LyricToken[]; // ordered left to right
}
```

## Backend API

### POST /lyrics/fetch

Fetch and parse lyrics for a single song.

**Request body**
```json
{ "title": "string", "artist": "string" }
```

**Response body**
```json
{ "lines": [ { "id": "...", "text": "...", "songTitle": "...", "artist": "..." } ] }
```

**Behavior**: tries the Genius API first (requires `GENIUS_API_TOKEN` in the environment). If the Genius request fails or returns no results, falls back to the lyrics.ovh public API (`https://api.lyrics.ovh/v1/{artist}/{title}`). Returns a 404 if neither source yields lyrics.

## Lyrics Pipeline

Raw lyrics string from the API source are processed as follows:

1. Split on newline characters (`\n`).
2. Strip leading and trailing whitespace from each segment.
3. Filter out empty segments.
4. Filter out section headers — lines that match the pattern `[...]` (e.g., `[Verse 1]`, `[Chorus]`).
5. Deduplicate within the song: normalize each line to lowercase with collapsed whitespace and discard any line whose normalized form has already been seen.
6. Assign a UUID and attach `songTitle` and `artist` metadata to produce `LyricToken` objects.

## File Ownership

See `AGENTS.MD` for the authoritative mapping of agents to files. Do not edit files outside your designated scope.

## Development Setup

See `README.md` for prerequisites and quick-start commands.
