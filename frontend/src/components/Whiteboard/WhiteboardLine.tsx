import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import type { WhiteboardLine as WhiteboardLineType } from '../../types';
import WhiteboardToken from './WhiteboardToken';
import LineDropZone from './LineDropZone';
import styles from '../../styles/Whiteboard.module.css';

interface WhiteboardLineProps {
  line: WhiteboardLineType;
  lineIndex: number;
  selectedTokenId: string | null;
  onSelectToken: (id: string) => void;
}

export default function WhiteboardLine({
  line,
  lineIndex: _lineIndex,
  selectedTokenId,
  onSelectToken,
}: WhiteboardLineProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: line.id,
    data: { type: 'line', lineId: line.id },
  });

  return (
    <div
      ref={setNodeRef}
      className={`${styles.whiteboardLine} ${isOver ? styles.whiteboardLineOver : ''}`}
      role="group"
      aria-label={`Line ${_lineIndex + 1}`}
    >
      {/* Drop zone at start of line */}
      <LineDropZone lineId={line.id} afterTokenId={null} />

      {line.tokens.map((token, idx) => (
        <React.Fragment key={token.id}>
          <WhiteboardToken
            token={token}
            isSelected={selectedTokenId === token.id}
            onSelect={() => onSelectToken(token.id)}
          />
          {/* Separator between tokens */}
          {idx < line.tokens.length - 1 && (
            <span className={styles.tokenSeparator}> / </span>
          )}
          {/* Drop zone after each token */}
          <LineDropZone lineId={line.id} afterTokenId={token.id} />
        </React.Fragment>
      ))}
    </div>
  );
}
