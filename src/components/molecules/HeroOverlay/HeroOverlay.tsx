import React from 'react';

export const HeroOverlay: React.FC = () => {
  return (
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
  );
};
