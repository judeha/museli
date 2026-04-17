import React from 'react';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { useState } from 'react';
import type { LyricToken } from './types';
import { useAppStore } from './store/useAppStore';
import Whiteboard from './components/Whiteboard/Whiteboard';
import './styles/index.css';

// Layout styles (inline for App-level shell; component styles use CSS modules)
const appStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  height: '100%',
  overflow: 'hidden',
};

const topBarStyle: React.CSSProperties = {
  height: '56px',
  backgroundColor: '#1a1a2e',
  display: 'flex',
  alignItems: 'center',
  padding: '0 16px',
  flexShrink: 0,
  color: '#ffffff',
  fontSize: '1rem',
  letterSpacing: '0.02em',
};

const mainAreaStyle: React.CSSProperties = {
  display: 'flex',
  flex: 1,
  overflow: 'hidden',
};

const whiteboardWrapperStyle: React.CSSProperties = {
  flex: 1,
  overflow: 'hidden',
  display: 'flex',
  flexDirection: 'column',
};

const lyricBankPlaceholderStyle: React.CSSProperties = {
  width: '300px',
  flexShrink: 0,
  borderLeft: '1px solid #e0e0e0',
  backgroundColor: '#fafafa',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: '#bbb',
  fontSize: '0.9rem',
  fontStyle: 'italic',
};

const dragOverlayStyle: React.CSSProperties = {
  backgroundColor: '#e8f0fe',
  border: '1px solid #4a90e2',
  borderRadius: '3px',
  padding: '2px 10px',
  fontSize: '1rem',
  color: '#222',
  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
  cursor: 'grabbing',
  pointerEvents: 'none',
};

export default function App() {
  const addTokenToNewLine = useAppStore((s) => s.addTokenToNewLine);
  const addTokenToLine = useAppStore((s) => s.addTokenToLine);
  const moveToken = useAppStore((s) => s.moveToken);

  const [activeToken, setActiveToken] = useState<LyricToken | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 4 },
    })
  );

  const handleDragStart = (event: DragStartEvent) => {
    const data = event.active.data.current;
    if (data && (data.type === 'bank-token' || data.type === 'whiteboard-token')) {
      setActiveToken(data.token as LyricToken);
    }
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveToken(null);

    const activeData = event.active.data.current;
    const overData = event.over?.data.current;

    if (!event.over || !activeData || !overData) return;

    const token: LyricToken = activeData.token;
    const dragType: string = activeData.type;

    if (overData.type === 'drop-zone') {
      const { lineId, afterTokenId } = overData as {
        lineId: string;
        afterTokenId: string | null;
      };
      if (dragType === 'bank-token') {
        addTokenToLine(token, lineId, afterTokenId);
      } else if (dragType === 'whiteboard-token') {
        moveToken(token.id, lineId, afterTokenId);
      }
      return;
    }

    if (overData.type === 'line') {
      const { lineId } = overData as { lineId: string };
      if (dragType === 'bank-token') {
        addTokenToLine(token, lineId, null);
      } else if (dragType === 'whiteboard-token') {
        moveToken(token.id, lineId, null);
      }
      return;
    }

    if (event.over.id === 'drop-new-line' || overData.type === 'new-line') {
      addTokenToNewLine(token);
      return;
    }
  };

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div style={appStyle}>
        {/* Top bar — Toolbar placeholder (Agent 4 will build the real Toolbar) */}
        <div style={topBarStyle}>
          <span>museli</span>
        </div>

        {/* Main two-column area */}
        <div style={mainAreaStyle}>
          {/* Left/main: Whiteboard */}
          <div style={whiteboardWrapperStyle}>
            <Whiteboard />
          </div>

          {/* Right: LyricBank placeholder (Agent 4 builds this) */}
          <div style={lyricBankPlaceholderStyle}>
            Lyric Bank
          </div>
        </div>
      </div>

      {/* Drag overlay for visual feedback */}
      <DragOverlay>
        {activeToken ? (
          <span style={dragOverlayStyle}>{activeToken.text}</span>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
