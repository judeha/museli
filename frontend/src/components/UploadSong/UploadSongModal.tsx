import React, { useState } from 'react';
import Modal from '../common/Modal';
import { fetchSongLyrics } from '../../api/lyricsApi';
import { useAppStore } from '../../store/useAppStore';

interface UploadSongModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const formStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '12px',
};

const labelStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
  fontSize: '0.9rem',
  color: '#333',
};

const inputStyle: React.CSSProperties = {
  padding: '7px 10px',
  border: '1px solid #ccc',
  borderRadius: '4px',
  fontSize: '0.9rem',
  color: '#222',
  outline: 'none',
};

const inputDisabledStyle: React.CSSProperties = {
  ...inputStyle,
  backgroundColor: '#f5f5f5',
  cursor: 'not-allowed',
};

const submitRowStyle: React.CSSProperties = {
  display: 'flex',
  justifyContent: 'flex-end',
  marginTop: '4px',
};

const submitBtnStyle: React.CSSProperties = {
  padding: '7px 18px',
  border: '1px solid #ccc',
  borderRadius: '4px',
  cursor: 'pointer',
  background: '#fff',
  fontSize: '0.9rem',
  color: '#222',
};

const submitBtnDisabledStyle: React.CSSProperties = {
  ...submitBtnStyle,
  opacity: 0.5,
  cursor: 'not-allowed',
};

const errorStyle: React.CSSProperties = {
  color: '#cc0000',
  fontSize: '0.85rem',
  marginTop: '4px',
};

export default function UploadSongModal({ isOpen, onClose }: UploadSongModalProps) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addSongLyrics = useAppStore((s) => s.addSongLyrics);

  const resetForm = () => {
    setTitle('');
    setArtist('');
    setLoading(false);
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) {
      setError('Please fill in both song title and artist.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const tokens = await fetchSongLyrics(title.trim(), artist.trim());
      addSongLyrics(tokens);
      resetForm();
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(message);
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Upload Song">
      <form style={formStyle} onSubmit={handleSubmit}>
        <label style={labelStyle}>
          Song Title
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Sugar"
            disabled={loading}
            style={loading ? inputDisabledStyle : inputStyle}
          />
        </label>
        <label style={labelStyle}>
          Artist
          <input
            type="text"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            placeholder="e.g. Maroon 5"
            disabled={loading}
            style={loading ? inputDisabledStyle : inputStyle}
          />
        </label>
        {error && <p style={errorStyle}>{error}</p>}
        <div style={submitRowStyle}>
          <button
            type="submit"
            disabled={loading}
            style={loading ? submitBtnDisabledStyle : submitBtnStyle}
          >
            {loading ? 'Loading...' : 'Fetch Lyrics'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
