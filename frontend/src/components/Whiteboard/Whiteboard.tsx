import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useDroppable } from '@dnd-kit/core';
import { useAppStore } from '../../store/useAppStore';
import WhiteboardLine from './WhiteboardLine';
import styles from '../../styles/Whiteboard.module.css';

function AddLineDropZone() {
  const { setNodeRef, isOver } = useDroppable({
    id: 'drop-new-line',
    data: { type: 'new-line' },
  });

  return (
    <div
      ref={setNodeRef}
      className={`${styles.addLineDropZone} ${isOver ? styles.addLineDropZoneOver : ''}`}
      aria-label="Drop here to add a new line"
    />
  );
}

export default function Whiteboard() {
  const whiteboardLines = useAppStore((s) => s.whiteboardLines);
  const bgImage = useAppStore((s) => s.bgImage);
  const deleteToken = useAppStore((s) => s.deleteToken);

  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const handleSelectToken = useCallback((id: string) => {
    setSelectedTokenId((prev) => (prev === id ? null : id));
  }, []);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Backspace' && selectedTokenId !== null) {
        // Prevent browser navigation on backspace
        e.preventDefault();
        deleteToken(selectedTokenId);
        setSelectedTokenId(null);
      }
    },
    [selectedTokenId, deleteToken]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Deselect when clicking on whiteboard background
  const handleBackgroundClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      setSelectedTokenId(null);
    }
  };

  const panelStyle: React.CSSProperties = {
    backgroundImage: bgImage ? `url(${bgImage})` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
  };

  return (
    <div
      ref={containerRef}
      className={styles.whiteboardPanel}
      style={panelStyle}
      onClick={handleBackgroundClick}
      tabIndex={-1}
      aria-label="Whiteboard"
    >
      {whiteboardLines.map((line, idx) => (
        <WhiteboardLine
          key={line.id}
          line={line}
          lineIndex={idx}
          selectedTokenId={selectedTokenId}
          onSelectToken={handleSelectToken}
        />
      ))}
      <AddLineDropZone />
    </div>
  );
}
