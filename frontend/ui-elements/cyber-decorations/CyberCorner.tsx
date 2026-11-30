import React from 'react';

interface CyberCornerProps {
  position: 'tl' | 'tr' | 'bl' | 'br';
  color?: string;
  size?: number;
}

export const CyberCorner: React.FC<CyberCornerProps> = ({ 
  position, 
  color = 'var(--red-neon)', 
  size = 16 
}) => {
  const styles: React.CSSProperties = {
    position: 'absolute',
    width: `${size}px`,
    height: `${size}px`,
    pointerEvents: 'none',
  };

  switch (position) {
    case 'tl':
      styles.top = '-2px';
      styles.left = '-2px';
      styles.borderTop = `3px solid ${color}`;
      styles.borderLeft = `3px solid ${color}`;
      break;
    case 'tr':
      styles.top = '-2px';
      styles.right = '-2px';
      styles.borderTop = `3px solid ${color}`;
      styles.borderRight = `3px solid ${color}`;
      break;
    case 'bl':
      styles.bottom = '-2px';
      styles.left = '-2px';
      styles.borderBottom = `3px solid ${color}`;
      styles.borderLeft = `3px solid ${color}`;
      break;
    case 'br':
      styles.bottom = '-2px';
      styles.right = '-2px';
      styles.borderBottom = `3px solid ${color}`;
      styles.borderRight = `3px solid ${color}`;
      break;
  }

  return <div style={styles} />;
};
