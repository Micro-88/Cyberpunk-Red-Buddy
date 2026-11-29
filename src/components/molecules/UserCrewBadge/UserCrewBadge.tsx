import React, { useState } from 'react';
import { CyberIcon } from '../../atoms/CyberIcon/CyberIcon';

interface UserCrewBadgeProps {
  onClick: () => void;
  onHover?: () => void;
}

export const UserCrewBadge: React.FC<UserCrewBadgeProps> = ({ onClick, onHover }) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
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
        padding: '4px 8px',
        border: `1px solid ${isHovered ? 'var(--red-border)' : 'transparent'}`,
        background: isHovered ? 'rgba(255, 0, 60, 0.1)' : 'transparent',
        transition: 'all 0.2s ease'
      }}
    >
      <span style={{ color: 'var(--red-neon)', opacity: 0.8 }}>//</span>
      <span>YOUR CREW</span>
      <span style={{ fontSize: '10px', color: 'var(--red-neon)' }}>&#9660;</span>
      <div
        style={{
          width: '32px',
          height: '32px',
          borderRadius: '50%',
          border: '2px solid var(--red-neon)',
          background: '#180005',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 0 10px rgba(255, 0, 60, 0.5)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        <CyberIcon name="user" size={18} color="var(--red-bright)" />
      </div>
    </div>
  );
};
