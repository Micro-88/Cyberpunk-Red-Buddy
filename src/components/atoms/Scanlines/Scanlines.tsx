import React from 'react';

export const Scanlines: React.FC = () => {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        background: 'linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.3) 50%)',
        backgroundSize: '100% 4px',
        zIndex: 999,
        opacity: 0.6
      }}
    />
  );
};
