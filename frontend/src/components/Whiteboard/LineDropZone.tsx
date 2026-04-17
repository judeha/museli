import React from 'react';
import { useDroppable } from '@dnd-kit/core';

interface LineDropZoneProps {
  lineId: string;
  afterTokenId: string | null;
}

export default function LineDropZone({ lineId, afterTokenId }: LineDropZoneProps) {
  const dropId = `drop-${lineId}-${afterTokenId ?? 'start'}`;

  const { setNodeRef, isOver } = useDroppable({
    id: dropId,
    data: { type: 'drop-zone', lineId, afterTokenId },
  });

  const style: React.CSSProperties = {
    display: 'inline-block',
    minHeight: '100%',
    width: isOver ? '4px' : '8px',
    alignSelf: 'stretch',
    backgroundColor: isOver ? '#4a90e2' : 'transparent',
    transition: 'background-color 0.1s ease, width 0.1s ease',
    flexShrink: 0,
  };

  return <div ref={setNodeRef} style={style} aria-hidden="true" />;
}
