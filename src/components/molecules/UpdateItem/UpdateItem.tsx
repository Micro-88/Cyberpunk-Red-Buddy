import React, { useState } from 'react';

interface UpdateItemProps {
  date: string;
  title: string;
  summary?: string;
  onClick: () => void;
  onHover?: () => void;
  isLast?: boolean;
}

export const UpdateItem: React.FC<UpdateItemProps> = ({
  date,
  title,
  summary,
  onClick,
  onHover,
  isLast = false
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
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
        paddingBottom: isLast ? 0 : '12px',
        borderBottom: isLast ? 'none' : '1px solid rgba(255, 0, 60, 0.2)',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        transform: isHovered ? 'translateX(4px)' : 'none'
      }}
    >
      <span style={{
        fontFamily: 'var(--font-mono)',
        fontSize: '14px',
        fontWeight: 800,
        color: '#ff3366',
        letterSpacing: '1.2px'
      }}>
        {date}
      </span>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <span style={{
          fontSize: '16.5px',
          fontWeight: 700,
          color: isHovered ? '#ffffff' : '#eaeaf5',
          lineHeight: 1.45,
          fontFamily: 'var(--font-body)',
          transition: 'color 0.2s ease',
          textShadow: isHovered ? '0 0 8px rgba(255, 0, 60, 0.6)' : 'none'
        }}>
          {title}
        </span>
        <span style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '15px',
          fontWeight: 'bold',
          color: 'var(--red-neon)',
          marginLeft: '8px'
        }}>
          &gt;
        </span>
      </div>

      {summary && (
        <p style={{
          margin: '6px 0 0 0',
          fontSize: '14.5px',
          color: '#b5b5c8',
          lineHeight: 1.5,
          fontFamily: 'var(--font-body)'
        }}>
          {summary}
        </p>
      )}
    </div>
  );
};
