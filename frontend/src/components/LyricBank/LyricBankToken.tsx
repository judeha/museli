import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { LyricToken } from '../../types';
import styles from '../../styles/LyricBank.module.css';

interface LyricBankTokenProps {
  token: LyricToken;
}

export default function LyricBankToken({ token }: LyricBankTokenProps) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `bank-${token.id}`,
    data: { type: 'bank-token', token },
  });

  return (
    <div
      ref={setNodeRef}
      className={`${styles.chip} ${isDragging ? styles.chipDragging : ''}`}
      {...listeners}
      {...attributes}
    >
      <span className={styles.chipText}>{token.text}</span>
      <span className={styles.chipAttribution}>
        {token.songTitle} by {token.artist}
      </span>
    </div>
  );
}
