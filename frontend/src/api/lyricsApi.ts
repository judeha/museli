import type { LyricToken } from '../types';

export async function fetchSongLyrics(title: string, artist: string): Promise<LyricToken[]> {
  const response = await fetch('http://localhost:8000/lyrics/fetch', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, artist }),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail ?? `Failed to fetch lyrics (${response.status})`);
  }
  const data = await response.json();
  // Backend returns snake_case; map to camelCase
  return data.lines.map((l: { id: string; text: string; song_title: string; artist: string }) => ({
    id: l.id,
    text: l.text,
    songTitle: l.song_title,
    artist: l.artist,
  }));
}
