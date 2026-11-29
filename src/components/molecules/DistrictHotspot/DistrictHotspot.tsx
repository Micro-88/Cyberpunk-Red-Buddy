import React, { useState } from 'react';
import { DistrictData } from '../../../types/cyberpunk';

interface DistrictHotspotProps {
  district: DistrictData;
  onClick: () => void;
  onHover?: () => void;
}

export const DistrictHotspot: React.FC<DistrictHotspotProps> = ({
  district,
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
      title={`${district.name} - Threat: ${district.threat}`}
      style={{
        position: 'absolute',
        top: district.top,
        left: district.left,
        width: district.width,
        height: district.height,
        transform: 'translate(-50%, -50%)',
        cursor: 'pointer',
        zIndex: 10,
        padding: '6px 12px',
        border: `1px solid ${isHovered ? 'var(--red-neon)' : 'transparent'}`,
        borderRadius: '4px',
        background: isHovered ? 'rgba(255, 0, 60, 0.25)' : 'transparent',
        boxShadow: isHovered ? '0 0 12px var(--red-neon)' : 'none',
        transition: 'all 0.2s ease'
      }}
    />
  );
};
