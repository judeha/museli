import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import type { LyricToken, WhiteboardLine } from '../types';

export interface AppState {
  lyricBank: LyricToken[];
  whiteboardLines: WhiteboardLine[];
  bgImage: string | null;

  addSongLyrics: (tokens: LyricToken[]) => void;
  addTokenToNewLine: (token: LyricToken) => void;
  addTokenToLine: (token: LyricToken, lineId: string, afterTokenId: string | null) => void;
  moveToken: (tokenId: string, toLineId: string, afterTokenId: string | null) => void;
  deleteToken: (tokenId: string) => void;
  setBgImage: (url: string) => void;
  exportToTxt: () => void;
  renderFromTxt: (text: string) => void;
}

export const useAppStore = create<AppState>((set, get) => ({
  lyricBank: [],
  whiteboardLines: [],
  bgImage: null,

  addSongLyrics: (tokens: LyricToken[]) => {
    set((state) => {
      const existingKeys = new Set(
        state.lyricBank.map((t) => `${t.songTitle}|||${t.text}`)
      );
      const newTokens = tokens.filter(
        (t) => !existingKeys.has(`${t.songTitle}|||${t.text}`)
      );
      return { lyricBank: [...state.lyricBank, ...newTokens] };
    });
  },

  addTokenToNewLine: (token: LyricToken) => {
    const newLine: WhiteboardLine = {
      id: uuidv4(),
      tokens: [{ ...token, id: uuidv4() }],
    };
    set((state) => ({
      whiteboardLines: [...state.whiteboardLines, newLine],
    }));
  },

  addTokenToLine: (token: LyricToken, lineId: string, afterTokenId: string | null) => {
    set((state) => {
      const lines = state.whiteboardLines.map((line) => {
        if (line.id !== lineId) return line;
        const newToken: LyricToken = { ...token, id: uuidv4() };
        if (afterTokenId === null) {
          return { ...line, tokens: [...line.tokens, newToken] };
        }
        const idx = line.tokens.findIndex((t) => t.id === afterTokenId);
        if (idx === -1) {
          return { ...line, tokens: [...line.tokens, newToken] };
        }
        const updated = [...line.tokens];
        updated.splice(idx + 1, 0, newToken);
        return { ...line, tokens: updated };
      });
      return { whiteboardLines: lines };
    });
  },

  moveToken: (tokenId: string, toLineId: string, afterTokenId: string | null) => {
    set((state) => {
      // Find the token and its source line
      let movedToken: LyricToken | null = null;
      let sourceLineId: string | null = null;

      for (const line of state.whiteboardLines) {
        const found = line.tokens.find((t) => t.id === tokenId);
        if (found) {
          movedToken = found;
          sourceLineId = line.id;
          break;
        }
      }

      if (!movedToken) return state;

      // Remove from source line
      let lines = state.whiteboardLines.map((line) => {
        if (line.id !== sourceLineId) return line;
        return { ...line, tokens: line.tokens.filter((t) => t.id !== tokenId) };
      });

      // Remove empty source lines
      lines = lines.filter((line) => line.tokens.length > 0);

      // Insert into target line
      lines = lines.map((line) => {
        if (line.id !== toLineId) return line;
        if (afterTokenId === null) {
          return { ...line, tokens: [...line.tokens, movedToken!] };
        }
        const idx = line.tokens.findIndex((t) => t.id === afterTokenId);
        if (idx === -1) {
          return { ...line, tokens: [...line.tokens, movedToken!] };
        }
        const updated = [...line.tokens];
        updated.splice(idx + 1, 0, movedToken!);
        return { ...line, tokens: updated };
      });

      return { whiteboardLines: lines };
    });
  },

  deleteToken: (tokenId: string) => {
    set((state) => {
      let lines = state.whiteboardLines.map((line) => ({
        ...line,
        tokens: line.tokens.filter((t) => t.id !== tokenId),
      }));
      lines = lines.filter((line) => line.tokens.length > 0);
      return { whiteboardLines: lines };
    });
  },

  setBgImage: (url: string) => {
    set({ bgImage: url });
  },

  exportToTxt: () => {
    const { whiteboardLines } = get();
    // Each token: "text\tsongTitle\tartist", rows separated by blank lines
    const text = whiteboardLines
      .map((line) => line.tokens.map((t) => `${t.text}\t${t.songTitle}\t${t.artist}`).join('\n'))
      .join('\n\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'museli-poem.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  },

  renderFromTxt: (text: string) => {
    const whiteboardLines: WhiteboardLine[] = [];
    let currentTokens: LyricToken[] = [];

    for (const raw of text.split('\n')) {
      const line = raw.trimEnd();
      if (line === '') {
        if (currentTokens.length > 0) {
          whiteboardLines.push({ id: uuidv4(), tokens: currentTokens });
          currentTokens = [];
        }
      } else {
        const parts = line.split('\t');
        if (parts.length >= 3) {
          currentTokens.push({
            id: uuidv4(),
            text: parts[0],
            songTitle: parts[1],
            artist: parts[2],
          });
        }
      }
    }
    if (currentTokens.length > 0) {
      whiteboardLines.push({ id: uuidv4(), tokens: currentTokens });
    }
    set({ whiteboardLines });
  },
}));

