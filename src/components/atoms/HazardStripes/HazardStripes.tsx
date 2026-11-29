import React from 'react';

interface HazardStripesProps {
  count?: number;
}

export const HazardStripes: React.FC<HazardStripesProps> = ({ count = 5 }) => {
  return (
    <div style={{ display: 'flex', gap: '4px', marginLeft: '6px' }}>
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          style={{
            width: '7px',
            height: '14px',
            background: 'var(--red-neon)',
            transform: 'skewX(-24deg)',
            boxShadow: '0 0 5px var(--red-neon)',
            animation: 'pulseBar 2s infinite ease-in-out',
            animationDelay: `${i * 0.2}s`
          }}
        />
      ))}
    </div>
  );
};
