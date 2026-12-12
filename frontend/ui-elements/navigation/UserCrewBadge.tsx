import React, { useState } from 'react';

interface UserCrewBadgeProps {
  onClick: () => void;
  onHover?: () => void;
  isInGlobalNavbar?: boolean;
  disabled?: boolean;
}

export const UserCrewBadge: React.FC<UserCrewBadgeProps> = ({
  onClick,
  onHover,
  isInGlobalNavbar = false,
  disabled = false,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  if (!isInGlobalNavbar) return null;

  return (
    <button
      type="button"
      disabled={disabled}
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
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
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
