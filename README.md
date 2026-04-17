# museli

Museli is a local creative writing tool that lets you upload songs and drag their lyrics onto a whiteboard to compose poems and essays — like fridge magnet poetry. You supply one or more song titles and artists; the app fetches the lyrics, breaks them into individual lines, and populates a Lyric Bank on the right panel. From there you drag lines onto the main whiteboard, arrange them into text separated by slashes, hover to see each line's source song, and export the finished piece as a plain-text file. Everything runs locally and nothing persists between sessions.

## Prerequisites

- Node.js 18+
- Python 3.11+
- A free Genius API token — obtain one at https://genius.com/api-clients

## Quick Start

```bash
# Backend
cd backend
cp .env.example .env        # add your GENIUS_API_TOKEN
python -m venv venv
source venv/bin/activate    # Windows: venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload

# Frontend (separate terminal)
cd frontend
npm install
npm run dev
```

Then open http://localhost:5173

## Usage

- **Upload**: click the Upload button at any time to add a song by title and artist. Lyrics are fetched automatically and added to the Lyric Bank.
- **Drag and drop**: drag any lyric line from the Lyric Bank onto the whiteboard. Lines are arranged in justified rows separated by ` / `.
- **Hover tooltip**: hover over any lyric on the whiteboard to see the song and artist it came from.
- **Delete**: click a lyric on the whiteboard to select it, then press Backspace to remove it.
- **Background image**: upload an image file to replace the plain white whiteboard background.
- **Search**: use the search bar at the top of the Lyric Bank to filter lines by keyword.
- **Save**: click Save to download your current whiteboard composition as a `.txt` file.

## License

See LICENSE.
