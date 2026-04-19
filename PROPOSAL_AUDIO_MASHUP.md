# Feature Proposal: Audio Mashup Generation

## Overview

When the user saves their lyric composition, the app would generate an audio clip by extracting the exact audio segments corresponding to each dragged lyric from the original song recordings, then concatenating and crossfading those segments into a single playable audio file.

Example: the user drags "Sugar" (Maroon 5), "I might just drop dead" (Olivia Rodrigo), and "please please please" (Sabrina Carpenter) onto the whiteboard. The exported audio plays Maroon 5 singing "Sugar" → Olivia Rodrigo singing "I might just drop dead" → Sabrina Carpenter singing "please please please" — each transition crossfaded.

This is a genuinely hard problem. It requires audio acquisition, lyric timing, segment extraction, and transition generation.

---

## Why This Is Hard

There are three distinct hard subproblems:

1. **Audio acquisition**: YouTube is the most accessible source for song audio, but downloading it raises copyright concerns, and the audio quality/length varies. Alternatives (Spotify, Apple Music) have no programmatic access to raw audio.

2. **Lyric-to-timestamp alignment**: Given a song's audio and its lyrics, where in the audio does "I might just drop dead" begin and end? This is the **forced alignment** problem and requires either an ML model or an external service.

3. **Segment stitching and transition**: Raw audio cuts sound jarring. Segments in different keys, tempos, and timbres require crossfading, pitch normalization, and possibly tempo matching to sound coherent.

---

## Component Architecture

```
User clicks "Export Audio"
        |
        v
[Audio Acquisition]
yt-dlp downloads the song audio from YouTube
ffmpeg converts to WAV (normalized sample rate)
        |
        v
[Lyric Timestamp Alignment]
forced alignment model maps each lyric line to [start_ms, end_ms]
        |
        v
[Segment Extraction]
ffmpeg cuts the audio segment for each lyric used on the whiteboard
        |
        v
[Mashup Assembly]
crossfade between segments
optional: pitch shift / tempo match each segment
write final MP3 → send to browser for download
```

---

## Proposed Technical Stack

### Audio Acquisition: yt-dlp + ffmpeg

`yt-dlp` is the maintained successor to youtube-dl. Given a song title and artist, the backend would:

1. Search YouTube for `{title} {artist} official audio` using `yt-dlp`'s search feature
2. Download the best audio-only stream (e.g., 160kbps m4a)
3. Convert to 44100 Hz 16-bit WAV with ffmpeg for downstream processing

```python
import yt_dlp

ydl_opts = {
    'format': 'bestaudio/best',
    'postprocessors': [{'key': 'FFmpegExtractAudio', 'preferredcodec': 'wav'}],
    'quiet': True,
}
with yt_dlp.YoutubeDL(ydl_opts) as ydl:
    ydl.download([f'ytsearch1:{title} {artist} official audio'])
```

This is the most realistic source for audio. Legal gray area — the app is local-only and non-commercial, which reduces risk, but audio should not be cached or redistributed.

### Lyric Timestamp Alignment: WhisperX

WhisperX is the most practical open-source solution for lyric-to-timestamp alignment. It runs OpenAI Whisper for transcription, then uses the `phoneme_align` backend (wav2vec2 or faster-whisper) to achieve **word-level timestamps**.

Given the WAV file, WhisperX produces output like:
```json
[
  { "word": "sugar", "start": 14.32, "end": 14.64 },
  { "word": "yes", "start": 14.70, "end": 14.90 },
  { "word": "please", "start": 14.90, "end": 15.20 }
]
```

To find the timestamp for a lyric line (e.g., "Sugar, yes please"), we:
1. Normalize the lyric and the WhisperX transcript (lowercase, strip punctuation)
2. Find the substring match in the word-level token list
3. Return `[first_word.start, last_word.end]` as the segment boundary

WhisperX runs on CPU but is slow (roughly 1x-2x realtime on CPU, much faster on GPU). For a local app targeting short mashups, this is acceptable.

Alternative: **Gentle** (older, CPU-only, based on kaldi) is more deterministic but less accurate on modern pop vocals.

Alternative: **AssemblyAI forced alignment API** (cloud, paid) gives commercial-grade accuracy without local GPU.

### Segment Extraction and Assembly: pydub + ffmpeg

```python
from pydub import AudioSegment

def extract_segment(wav_path: str, start_ms: float, end_ms: float) -> AudioSegment:
    audio = AudioSegment.from_wav(wav_path)
    # Add 100ms padding on each side for smoother crossfade
    return audio[max(0, start_ms - 100) : end_ms + 100]

def build_mashup(segments: list[AudioSegment], crossfade_ms: int = 300) -> AudioSegment:
    mashup = segments[0]
    for segment in segments[1:]:
        mashup = mashup.append(segment, crossfade=crossfade_ms)
    return mashup
```

`pydub` wraps ffmpeg and handles crossfading. The `crossfade` parameter in `append()` overlaps the tail of the previous segment with the head of the next by `crossfade_ms` milliseconds, applying equal-power crossfade. For a simple mashup this is sufficient.

### Optional: Pitch and Tempo Normalization

Raw crossfades between songs in different keys sound unnatural. Two optional improvements:

**Pitch normalization via librosa**:
```python
import librosa
import soundfile as sf

y, sr = librosa.load(segment_path)
# Shift pitch to a reference key (e.g., C major)
n_steps = librosa.estimate_tuning(y=y, sr=sr) * 12  # rough key detection
y_shifted = librosa.effects.pitch_shift(y, sr=sr, n_steps=-n_steps)
```

This is approximate and cannot account for complex chord progressions. Audibly it helps at transitions.

**Tempo matching via librosa**:
```python
tempo, _ = librosa.beat.beat_track(y=y, sr=sr)
target_tempo = 120.0
rate = target_tempo / tempo
y_stretched = librosa.effects.time_stretch(y, rate=rate)
```

Tempo matching is optional — many mashups intentionally contrast tempos. Whether to apply it should be a user-facing toggle.

---

## Backend API Design

This feature adds one new endpoint:

```
POST /mashup/generate
Request:  { "clips": [{ "songTitle": str, "artist": str, "lyricText": str }] }
Response: audio/mpeg binary (streamed) or { "taskId": str } for async polling
```

Because audio acquisition + alignment can take 30-120 seconds per song, this MUST be asynchronous. Options:

1. **Background task with polling**: Backend returns a `taskId`. Client polls `GET /mashup/status/{taskId}`. On completion, `GET /mashup/download/{taskId}` streams the MP3.
2. **WebSocket**: Client opens a WebSocket and receives progress events. More complex but better UX.
3. **SSE (Server-Sent Events)**: One-directional streaming of progress events. Simplest async option with good UX.

Recommendation: SSE for simplicity. FastAPI has native SSE support via `EventSourceResponse`.

A caching layer (keyed by `{title}_{artist}`) would prevent re-downloading the same song audio for a second mashup. Files should be stored in a temp directory and cleaned on session end.

---

## Estimated ML Compute Requirements

| Step | CPU time (per song) | GPU time |
|---|---|---|
| yt-dlp download | 5-20s (network) | same |
| ffmpeg convert | < 1s | same |
| WhisperX transcription | 60-180s | 5-20s |
| WhisperX alignment | 10-30s | 2-5s |
| pydub assembly | < 1s | same |

On a laptop CPU, generating a mashup from 3 songs takes approximately 5-10 minutes. With a consumer GPU (RTX 3060 or better), this drops to under 2 minutes.

For a demo or personal use, CPU is acceptable. For broader deployment, GPU is required.

---

## Key Risks and Open Questions

**Copyright**: Downloading song audio from YouTube, even for personal local use, is legally ambiguous in most jurisdictions. The app should include a clear disclaimer that this feature is for personal/educational use only. Audio files should never leave the user's machine.

**YouTube availability**: Not every song has an official audio upload on YouTube, and search results are not always correct. The backend should validate that the downloaded audio matches the expected song (e.g., by checking duration against known track length from MusicBrainz or Spotify metadata API).

**WhisperX accuracy on music**: Whisper was trained on speech, not vocals over musical accompaniment. Accuracy drops on heavily produced pop vocals, fast rap, non-English lyrics, and songs with prominent background vocals. Forced alignment of lyrics known to exist in the song (rather than transcription of unknown audio) improves accuracy significantly — passing the known lyric text to WhisperX's alignment step is the right approach.

**Segment boundaries mid-word**: If "Sugar" is the lyric but the singer holds the "ar" sound for three seconds, the extracted segment should capture the entire held note, not just cut at the word-end timestamp. A practical fix: extend each segment end by 300-500ms and let the crossfade absorb the boundary.

**Transition quality**: Equal-power crossfade is the minimum. Better options include beat-aligned transitions (cut at the nearest beat boundary), vocal isolation + remix (requires source separation via Demucs), or learned transition models (very complex). For v1, equal-power crossfade with pitch normalization is a reasonable baseline.

---

## Phased Implementation Plan

**Phase 1 (MVP)**: Audio download → WhisperX alignment → ffmpeg segment cut → simple crossfade → MP3 download. No pitch/tempo adjustment. Expect rough transitions. Demonstrates the concept end-to-end.

**Phase 2**: Beat-aligned cuts using librosa. Pitch normalization at segment boundaries. Progress streaming via SSE.

**Phase 3**: Source separation via Demucs to isolate vocals before alignment (dramatically improves WhisperX accuracy on music). Tempo matching. UI for adjusting crossfade length.

**Phase 4 (ambitious)**: Learned transition generation using a small fine-tuned audio diffusion model (e.g., fine-tuned AudioLDM2 or MusicGen) to synthesize a brief bridging passage between two segments in different keys/tempos. This is a research-level problem as of 2026.
