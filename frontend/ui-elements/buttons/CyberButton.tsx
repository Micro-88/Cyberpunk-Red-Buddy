import React, { useState } from 'react';

interface CyberButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  onMouseEnter?: () => void;
  variant?: 'pill' | 'chamfer' | 'ghost';
  className?: string;
  style?: React.CSSProperties;
}

export const CyberButton: React.FC<CyberButtonProps> = ({
  children,
  onClick,
  onMouseEnter,
  variant = 'pill',
  className = '',
  style = {}
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const getBaseStyle = (): React.CSSProperties => {
    if (variant === 'pill') {
      return {
        alignSelf: 'center',
        width: '100%',
        maxWidth: '130px',
        padding: '5px 0',
        background: isHovered ? 'var(--red-neon)' : 'transparent',
        border: `1px solid ${isHovered ? 'var(--accent-highlight)' : 'var(--red-border)'}`,
        borderRadius: '14px',
        color: isHovered ? 'var(--accent-contrast-text)' : 'var(--red-bright)',
        fontFamily: 'var(--font-body)',
        fontSize: '12px',
        fontWeight: 700,
        letterSpacing: '1.5px',
        textTransform: 'uppercase',
        textAlign: 'center',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        boxShadow: isHovered ? '0 0 12px var(--red-neon)' : 'none',
        ...style
      };
    }

    if (variant === 'chamfer') {
      return {
        fontFamily: 'var(--font-mono)',
        fontSize: '13px',
        color: isHovered ? 'var(--accent-contrast-text)' : 'var(--red-neon)',
        background: isHovered ? 'var(--red-neon)' : 'transparent',
        border: '1px solid var(--red-border)',
        padding: '4px 10px',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        boxShadow: isHovered ? '0 0 10px var(--red-neon)' : 'none',
        ...style
      };
    }

    return {
      background: 'transparent',
      border: 'none',
      color: 'inherit',
      cursor: 'pointer',
      ...style
    };
  };

  return (
    <button
      className={className}
      style={getBaseStyle()}
      onClick={onClick}
      onMouseEnter={() => {
        setIsHovered(true);
        onMouseEnter?.();
      }}
      onMouseLeave={() => setIsHovered(false)}
    >
      {children}
    </button>
  );
};
