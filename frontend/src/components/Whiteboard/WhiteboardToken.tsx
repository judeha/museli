import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import type { LyricToken } from '../../types';
import Tooltip from '../common/Tooltip';
import styles from '../../styles/Whiteboard.module.css';

interface WhiteboardTokenProps {
  token: LyricToken;
  isSelected: boolean;
  onSelect: () => void;
}

export default function WhiteboardToken({ token, isSelected, onSelect }: WhiteboardTokenProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: token.id,
    data: { type: 'whiteboard-token', token },
  });

  const style: React.CSSProperties = {
    transform: transform
      ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
      : undefined,
    opacity: isDragging ? 0.4 : 1,
    cursor: isDragging ? 'grabbing' : 'grab',
  };

  return (
    <Tooltip content={`"${token.songTitle}" by ${token.artist}`}>
      <span
        ref={setNodeRef}
        style={style}
        className={`${styles.whiteboardToken} ${isSelected ? styles.whiteboardTokenSelected : ''}`}
        onClick={onSelect}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            onSelect();
          }
        }}
        aria-label={`Lyric: ${token.text} from ${token.songTitle} by ${token.artist}`}
        {...listeners}
        {...attributes}
      >
        {token.text}
      </span>
    </Tooltip>
  );
}
