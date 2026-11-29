import React from 'react';

interface CyberBadgeProps {
  children: React.ReactNode;
  variant?: 'district' | 'tag';
  className?: string;
  style?: React.CSSProperties;
}

export const CyberBadge: React.FC<CyberBadgeProps> = ({ 
  children, 
  variant = 'tag',
  className = '',
  style = {}
}) => {
  if (variant === 'district') {
    return (
      <span
        className={className}
        style={{
          display: 'inline-block',
          border: '1px solid var(--red-neon)',
          background: 'rgba(10, 0, 3, 0.85)',
          color: 'var(--red-bright)',
          fontFamily: 'var(--font-mono)',
          fontSize: '10px',
          fontWeight: 700,
          letterSpacing: '1.5px',
          padding: '3px 7px',
          borderRadius: '4px',
          textTransform: 'uppercase',
          boxShadow: '0 0 8px rgba(255, 0, 60, 0.5)',
          whiteSpace: 'nowrap',
          ...style
        }}
      >
        {children}
      </span>
    );
  }

  return (
    <span
      className={className}
      style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '11px',
        color: 'var(--red-bright)',
        letterSpacing: '1px',
        ...style
      }}
    >
      {children}
    </span>
  );
};
