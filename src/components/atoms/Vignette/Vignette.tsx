import React from 'react';

export const Vignette: React.FC = () => {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        boxShadow: 'inset 0 0 130px rgba(0, 0, 0, 0.9)',
        zIndex: 998
      }}
    />
  );
};
