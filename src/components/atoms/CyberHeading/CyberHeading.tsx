import React from 'react';

interface CyberHeadingProps {
  children: React.ReactNode;
  level?: 1 | 2 | 3;
  className?: string;
  style?: React.CSSProperties;
}

export const CyberHeading: React.FC<CyberHeadingProps> = ({ 
  children, 
  level = 2,
  className = '',
  style = {}
}) => {
  const commonStyle: React.CSSProperties = {
    fontFamily: 'var(--font-display)',
    letterSpacing: '1.5px',
    color: 'var(--text-white)',
    textTransform: 'uppercase',
    ...style
  };

  if (level === 1) {
    return <h1 className={className} style={{ ...commonStyle, fontSize: '24px', fontWeight: 900 }}>{children}</h1>;
  }
  if (level === 2) {
    return <h2 className={className} style={{ ...commonStyle, fontSize: '15px', fontWeight: 700 }}>{children}</h2>;
  }
  return <h3 className={className} style={{ ...commonStyle, fontSize: '14px', fontWeight: 700, fontFamily: 'var(--font-body)' }}>{children}</h3>;
};
