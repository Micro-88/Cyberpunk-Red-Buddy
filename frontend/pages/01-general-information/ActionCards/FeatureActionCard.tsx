import React, { useState } from 'react';
import { CyberIcon } from '../../../ui-elements/cyber-decorations/CyberIcon';
import { CyberButton } from '../../../ui-elements/buttons/CyberButton';
import { FeatureCardData } from '../../../types/cyberpunk';

interface FeatureActionCardProps {
  card: FeatureCardData;
  onAction: () => void;
  onHover?: () => void;
}

export const FeatureActionCard: React.FC<FeatureActionCardProps> = ({
  card,
  onAction,
  onHover
}) => {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      onMouseEnter={() => {
        setIsHovered(true);
        onHover?.();
      }}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        border: `1.5px solid ${isHovered ? 'var(--red-neon)' : 'var(--red-tint-border)'}`,
        background: 'rgba(10, 10, 16, 0.94)',
        padding: '14px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        position: 'relative',
        boxShadow: isHovered ? '0 0 20px var(--red-tint-border)' : '0 0 12px var(--red-tint-md)',
        transition: 'all 0.25s ease',
        transform: isHovered ? 'translateY(-3px)' : 'none',
        clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
      }}
    >
      <div
        style={{
          width: '100%',
          height: '135px',
          overflow: 'hidden',
          border: '1px solid var(--red-tint-border-strong)',
          position: 'relative'
        }}
      >
        <img
          src={card.image}
          alt={card.title}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'center',
            transform: isHovered ? 'scale(1.05)' : 'none',
            transition: 'transform 0.4s ease'
          }}
        />
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{ width: '20px', height: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CyberIcon name={card.icon} size={20} color="var(--red-neon)" />
          </div>
          <h3
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '18px',
              fontWeight: 800,
              letterSpacing: '1.2px',
              color: '#ffffff',
              textTransform: 'uppercase',
              margin: 0
            }}
          >
            {card.title}
          </h3>
        </div>
        <p style={{ fontSize: '15.5px', color: '#d5d5e8', lineHeight: 1.5, margin: 0 }}>
          {card.description}
        </p>
      </div>

      <div style={{ marginTop: 'auto', paddingTop: '4px' }}>
        <CyberButton onClick={onAction} onMouseEnter={onHover} variant="pill">
          {card.buttonText}
        </CyberButton>
      </div>
    </div>
  );
};
