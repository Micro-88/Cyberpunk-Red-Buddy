import React, { useState } from 'react';
import { CyberIcon } from '../../atoms/CyberIcon/CyberIcon';
import { IconType } from '../../../types/cyberpunk';

interface NavItemProps {
  id: string;
  label: string;
  icon: IconType;
  isActive: boolean;
  onClick: () => void;
  onHover?: () => void;
}

export const NavItem: React.FC<NavItemProps> = ({
  label,
  icon,
  isActive,
  onClick,
  onHover
}) => {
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
        justifyContent: 'space-between',
        padding: '11px 16px',
        background: isActive 
          ? 'var(--red-neon)' 
          : isHovered 
            ? 'rgba(255, 0, 60, 0.18)' 
            : '#09090d',
        border: `1px solid ${isActive ? '#ff3366' : isHovered ? 'var(--red-neon)' : 'rgba(216, 17, 36, 0.55)'}`,
        color: isActive || isHovered ? '#ffffff' : 'var(--red-bright)',
        fontFamily: 'var(--font-body)',
        fontWeight: 700,
        fontSize: '16.5px',
        letterSpacing: '1.2px',
        textTransform: 'uppercase',
        cursor: 'pointer',
        position: 'relative',
        clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
        transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
        transform: !isActive && isHovered ? 'translateX(4px)' : 'none',
        boxShadow: isActive 
          ? '0 0 16px rgba(255, 0, 60, 0.7)' 
          : isHovered 
            ? '0 0 12px rgba(255, 0, 60, 0.35)' 
            : 'none'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{ width: '18px', height: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <CyberIcon 
            name={icon} 
            color={isActive || isHovered ? '#ffffff' : 'var(--red-bright)'} 
          />
        </div>
        <span>{label}</span>
      </div>
      <div style={{ 
        fontFamily: 'var(--font-mono)', 
        fontSize: '14px', 
        color: isActive || isHovered ? '#ffffff' : 'var(--red-bright)',
        transform: !isActive && isHovered ? 'translateX(3px)' : 'none',
        transition: 'transform 0.2s ease'
      }}>
        &gt;
      </div>
    </div>
  );
};
