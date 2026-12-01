import React, { useState } from 'react';

interface AudioToggleProps {
  enabled: boolean;
  onToggle: () => void;
  onHover?: () => void;
}

export const AudioToggle: React.FC<AudioToggleProps> = ({ enabled, onToggle, onHover }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <button
      onClick={onToggle}
      onMouseEnter={() => {
        setIsHovered(true);
        onHover?.();
      }}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '11px',
        color: enabled ? (isHovered ? '#ffffff' : 'var(--red-bright)') : 'var(--text-muted)',
        border: `1px solid ${enabled ? (isHovered ? 'var(--red-neon)' : 'var(--red-border)') : '#444'}`,
        padding: '4px 8px',
        background: enabled 
          ? (isHovered ? 'rgba(255, 0, 60, 0.25)' : 'rgba(255, 0, 60, 0.08)')
          : 'rgba(0, 0, 0, 0.3)',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        boxShadow: enabled && isHovered ? '0 0 8px var(--red-neon)' : 'none',
        transition: 'all 0.2s ease'
      }}
    >
      <span>{enabled ? '🔊' : '🔇'}</span>
      <span>{enabled ? 'SFX: ON' : 'SFX: OFF'}</span>
    </button>
  );
};
