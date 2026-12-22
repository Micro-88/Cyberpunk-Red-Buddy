import React, { useState } from 'react';
import { getAssetUrl } from '../../utils/assets';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';

interface HeroBannerProps {
  onClick: () => void;
  onHover?: () => void;
}

export const HeroBanner: React.FC<HeroBannerProps> = ({ onClick, onHover }) => {
  const [isHovered, setIsHovered] = useState(false);
  const { activeEdition } = useCampaign();
  const isEdgerunners = activeEdition === 'cyberpunk_edgerunners_2070s';

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => {
        setIsHovered(true);
        onHover?.();
      }}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'relative',
        height: '250px',
        border: '1.5px solid var(--red-border)',
        overflow: 'hidden',
        background: '#000',
        clipPath: 'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))',
        boxShadow: '0 0 25px var(--red-glow)',
        cursor: 'pointer'
      }}
    >
      <img
        src={getAssetUrl(isEdgerunners ? '/images/hero-edgerunners.jpg' : '/images/hero.jpg')}
        alt={isEdgerunners ? 'Night City 2077' : 'Night City'}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'center',
          display: 'block',
          filter: 'brightness(0.95)',
          transform: isHovered ? 'scale(1.015)' : 'none',
          transition: 'transform 0.6s ease'
        }}
      />
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-end',
          padding: '24px',
          background: 'linear-gradient(90deg, rgba(0,0,0,0.3) 0%, transparent 60%)'
        }}
      />
    </div>
  );
};
