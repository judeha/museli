import React from 'react';
import styles from '../../styles/Toolbar.module.css';

interface UploadSongButtonProps {
  onClick: () => void;
}

export default function UploadSongButton({ onClick }: UploadSongButtonProps) {
  return (
    <button className={styles.button} onClick={onClick}>
      Upload Song
    </button>
  );
}
