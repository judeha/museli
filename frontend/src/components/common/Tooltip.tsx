import React, { useState } from 'react';

interface TooltipProps {
  children: React.ReactNode;
  content: string;
}

const tooltipStyle: React.CSSProperties = {
  position: 'absolute',
  bottom: '100%',
  left: '50%',
  transform: 'translateX(-50%)',
  marginBottom: '6px',
  backgroundColor: '#ffffff',
  border: '1px solid #ccc',
  borderRadius: '4px',
  padding: '4px 8px',
  fontSize: '0.75rem',
  whiteSpace: 'nowrap',
  color: '#333',
  boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
  zIndex: 1000,
  pointerEvents: 'none',
};

const wrapperStyle: React.CSSProperties = {
  position: 'relative',
  display: 'inline-block',
};

export default function Tooltip({ children, content }: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div
      style={wrapperStyle}
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {visible && <div style={tooltipStyle}>{content}</div>}
    </div>
  );
}
