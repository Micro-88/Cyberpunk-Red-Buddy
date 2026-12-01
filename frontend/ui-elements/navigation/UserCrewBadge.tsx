import React, { useState } from 'react';

interface UserCrewBadgeProps {
  onClick: () => void;
  onHover?: () => void;
}

export const UserCrewBadge: React.FC<UserCrewBadgeProps> = ({ onClick, onHover }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseEnter={() => {
        setIsHovered(true);
        onHover?.();
      }}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        fontFamily: 'var(--font-mono)',
        fontSize: '13px',
        letterSpacing: '1.5px',
        color: isHovered ? '#ffffff' : '#dedede',
        cursor: 'pointer',
        padding: '6px 12px',
        whiteSpace: 'nowrap',
        flexShrink: 0,
        border: `1px solid ${isHovered ? 'var(--red-border)' : 'rgba(255, 0, 60, 0.3)'}`,
        background: isHovered ? 'rgba(255, 0, 60, 0.14)' : 'rgba(10, 10, 16, 0.85)',
        transition: 'all 0.2s ease'
      }}
    >
      <span style={{ color: 'var(--red-neon)', opacity: 0.85 }}>//</span>
      <span>YOUR CREW</span>
      <span style={{ fontSize: '10px', color: 'var(--red-neon)' }}>&#9660;</span>
    </button>
  );
};
