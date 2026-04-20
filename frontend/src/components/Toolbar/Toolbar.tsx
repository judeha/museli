import React, { useRef, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import UploadSongButton from '../UploadSong/UploadSongButton';
import UploadSongModal from '../UploadSong/UploadSongModal';
import SaveButton from './SaveButton';
import RenderButton from './RenderButton';
import styles from '../../styles/Toolbar.module.css';

export default function Toolbar() {
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const setBgImage = useAppStore((s) => s.setBgImage);
  const bgInputRef = useRef<HTMLInputElement>(null);

  const handleBgChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setBgImage(url);
    }
    // Reset input so the same file can be re-selected
    e.target.value = '';
  };

  return (
    <>
      <div className={styles.bar}>
        <span className={styles.title}>museli</span>

        <UploadSongButton onClick={() => setIsUploadModalOpen(true)} />
        <SaveButton />
        <RenderButton />

        <button
          className={styles.button}
          onClick={() => bgInputRef.current?.click()}
        >
          Set Background
        </button>
        <input
          ref={bgInputRef}
          type="file"
          accept="image/*"
          style={{ display: 'none' }}
          onChange={handleBgChange}
        />
      </div>

      <UploadSongModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
      />
    </>
  );
}
