# Museli — Architecture

## Overview

Museli is a two-process local application: a Python FastAPI backend and a React/TypeScript frontend. No database. No persistence. All session state lives in the frontend.

```
Browser (localhost:5173)          Backend (localhost:8000)
       |                                   |
  React + Vite                      FastAPI + uvicorn
  Zustand store                     lyricsgenius client
  dnd-kit DnD                       lyrics.ovh fallback
       |                                   |
       |--- POST /lyrics/fetch ----------->|
       |<-- { lines: LyricToken[] } -------|
```

## Tech Stack

| Layer | Technology | Version |
|---|---|---|
| Frontend framework | React | 19 |
| Language | TypeScript | 6 |
| Build | Vite | 8 |
| Drag and drop | @dnd-kit/core | 6 |
| State | Zustand | 5 |
| Backend | FastAPI | 0.111 |
| Lyrics | lyricsgenius | 3 |
| Fallback lyrics | httpx → lyrics.ovh | 0.27 |
| Validation | Pydantic | v2 |

## Directory Structure

```
museli/
├── backend/
│   ├── main.py                   FastAPI app entry point, CORS
│   ├── routers/lyrics.py         POST /lyrics/fetch route
│   ├── services/lyrics_service.py  orchestration + dedup pipeline
│   ├── clients/
│   │   ├── genius_client.py      lyricsgenius wrapper (async via thread pool)
│   │   └── lyricsovh_client.py   httpx fallback client
│   ├── models/schemas.py         Pydantic request/response models
│   └── tests/
│       ├── test_lyrics_service.py  unit tests (mocked clients)
│       ├── test_routers.py         router integration tests
│       └── test_integration.py     live network tests (3 songs)
└── frontend/src/
    ├── types/index.ts             LyricToken, WhiteboardLine
    ├── store/useAppStore.ts       Zustand store (all global state)
    ├── api/lyricsApi.ts           fetch wrapper
    ├── components/
    │   ├── Whiteboard/            drag-drop canvas
    │   ├── LyricBank/             right panel + search
    │   ├── Toolbar/               top bar
    │   ├── UploadSong/            upload modal
    │   └── common/                Tooltip, Modal
    └── styles/                    CSS modules
```

## Data Model

```typescript
interface LyricToken {
  id: string;        // uuid — unique per token instance
  text: string;      // the lyric line
  songTitle: string;
  artist: string;
}

interface WhiteboardLine {
  id: string;        // uuid — unique per row
  tokens: LyricToken[];
}
```

Tokens in the Lyric Bank have IDs assigned by the backend. When a bank token is dragged to the whiteboard, a **new uuid** is assigned — this allows the same lyric to appear multiple times on the whiteboard while preserving distinct identities.

## Zustand Store

The store is the only source of truth for the application:

```
lyricBank: LyricToken[]          all loaded tokens from all songs
whiteboardLines: WhiteboardLine[] the composition, ordered top-to-bottom
bgImage: string | null           object URL for whiteboard background
```

Search state (`searchQuery`) is intentionally **not** in the store. It is local component state inside `LyricBank`. Putting it in the global store caused Zustand to trigger global re-renders on every keystroke, which interfered with dnd-kit's internal draggable registry — resulting in a blank screen. Keeping it local confines re-renders to the `LyricBank` subtree.

## Drag and Drop Architecture

A single `DndContext` in `App.tsx` wraps both the Whiteboard and the LyricBank. This is required by dnd-kit — drag sources and drop targets must share the same context.

```
App.tsx
  DndContext (onDragEnd routes all drops)
    Toolbar
    Whiteboard          ← contains WhiteboardLine (droppable) + WhiteboardToken (draggable)
    LyricBank           ← contains LyricBankToken (draggable)
```

`onDragEnd` in App.tsx reads the `data` objects from the active and over elements to determine what happened:

| active.data.type | over.data.type | Action |
|---|---|---|
| bank-token | drop-zone | `addTokenToLine(token, lineId, afterTokenId)` |
| bank-token | line | `addTokenToLine(token, lineId, null)` (append) |
| bank-token | new-line | `addTokenToNewLine(token)` |
| whiteboard-token | drop-zone | `moveToken(id, lineId, afterTokenId)` |
| whiteboard-token | line | `moveToken(id, lineId, null)` |
| whiteboard-token | new-line | `addTokenToNewLine(token)` then delete old |

## Whiteboard Line Model

The whiteboard is not a pixel canvas. It is an ordered list of `WhiteboardLine` rows. Each row is a horizontal flex container of `LyricToken` chips separated by ` / ` spans. This gives straight left-justified lines and makes `.txt` export trivial (`line.tokens.map(t => t.text).join(' / ')`).

Drop zones (`LineDropZone`) are invisible 8px-wide elements woven between tokens and at line boundaries. They use `useDroppable` with metadata encoding which line and which insertion position they represent. This is what allows precise token placement within a line.

## Backend Lyrics Pipeline

```
POST /lyrics/fetch { title, artist }
         |
    genius_client.fetch_lyrics()    [asyncio.to_thread — lyricsgenius is sync]
         |
    None? --> lyricsovh_client.fetch_lyrics()    [httpx async]
         |
    None? --> HTTP 404
         |
    _parse_lyrics(raw, title, artist)
         |
    split \n → strip → drop empty → drop [headers] → deduplicate (norm key)
         |
    [{ id: uuid, text, song_title, artist }, ...]
```

`lyricsgenius` is a synchronous library. Calling it directly inside an `async` function would block the FastAPI event loop. It is dispatched to a thread pool via `asyncio.to_thread()`.

Deduplication is **within a single song fetch** only. Two different songs can share a lyric line; they appear separately in the Lyric Bank with their own attribution.

## Difficult Implementation Decisions

### Single DndContext spanning two panels

dnd-kit cannot detect cross-panel drags unless both panels share the same `DndContext`. The context must live high enough in the tree to be a common ancestor of both panels. `App.tsx` is the natural home for it.

The consequence: `App.tsx` holds the `onDragEnd` dispatch logic, which must understand the `data` objects from both LyricBank tokens and Whiteboard tokens and route them to the correct store action.

### Search state as local (not global) state

The initial implementation stored `searchQuery` in Zustand. This caused every keystroke to trigger `selectFilteredBank`, a selector that returns a new array reference. In React 19 + dnd-kit v6, this produced spurious global re-renders that corrupted dnd-kit's draggable registry — resulting in a blank screen. Moved to `useState` inside `LyricBank`. Nothing outside the LyricBank subtree needs to know about the search query.

### lyricsgenius runs in a thread pool

`lyricsgenius.search_song()` makes synchronous HTTP requests. FastAPI is async; blocking the event loop would prevent it from handling other requests while waiting for Genius. `asyncio.to_thread()` offloads the call to a thread pool, keeping the event loop free.

### Whiteboard tokens get fresh UUIDs

When a `LyricBankToken` is dropped onto the whiteboard, `addTokenToLine` creates a copy with a new `uuidv4()`. This allows the same lyric line to appear multiple times on the whiteboard (each instance is independent). The original bank token is never consumed or removed.

### No pixel canvas

A free-form canvas (HTML5 `<canvas>` or SVG) would require custom text rendering, hit testing, keyboard handling, and export logic. The line-based model (ordered flex rows) delivers the "straight justified lines" spec requirement naturally and makes `.txt` export trivially a data mapping operation on `whiteboardLines`.
