import React, { useState } from 'react';
import { CyberIcon } from '../../../ui-elements/cyber-decorations/CyberIcon';
import { IconType } from '../../../types/cyberpunk';

interface QuickAccessCardProps {
  title: string;
  description: string;
  icon: IconType;
  onClick: () => void;
  onHover?: () => void;
}

export const QuickAccessCard: React.FC<QuickAccessCardProps> = ({
  title,
  description,
  icon,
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
        background: isHovered ? 'rgba(255, 0, 60, 0.16)' : 'rgba(14, 14, 22, 0.85)',
        border: `1.5px solid ${isHovered ? 'var(--red-neon)' : 'rgba(216, 17, 36, 0.45)'}`,
        padding: '14px 16px',
        borderRadius: '2px',
        clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))',
        cursor: 'pointer',
        position: 'relative',
        transition: 'all 0.22s ease',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        transform: isHovered ? 'translateY(-2px)' : 'none',
        boxShadow: isHovered ? '0 0 16px rgba(255, 0, 60, 0.4)' : 'none'
      }}
    >
      <div style={{ width: '28px', height: '28px', marginBottom: '2px', filter: 'drop-shadow(0 0 6px var(--red-glow))' }}>
        <CyberIcon name={icon} color="var(--red-neon)" size={28} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{
          fontFamily: 'var(--font-body)',
          fontSize: '17px',
          fontWeight: 800,
          letterSpacing: '1.2px',
          color: '#ffffff',
          textTransform: 'uppercase'
        }}>
          {title}
        </span>
        <span style={{
          fontFamily: 'var(--font-mono)',
          color: 'var(--red-neon)',
          fontSize: '16px',
          fontWeight: 'bold',
          transition: 'transform 0.2s ease',
          transform: isHovered ? 'translateX(4px)' : 'none'
        }}>
          &gt;
        </span>
      </div>

      <p style={{
        fontSize: '15px',
        color: '#d0d0e4',
        lineHeight: 1.5,
        fontFamily: 'var(--font-body)',
        margin: 0
      }}>
        {description}
      </p>
    </div>
  );
};
