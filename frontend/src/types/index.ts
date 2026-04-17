export interface LyricToken {
  id: string;
  text: string;
  songTitle: string;
  artist: string;
}

export interface WhiteboardLine {
  id: string;
  tokens: LyricToken[];
}
