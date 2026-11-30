import React from 'react';

interface DerivedStatBoxProps {
  label: string;
  value: number | string;
  max?: number | string;
  sublabel?: string;
  badge?: string;
  onHover?: () => void;
}

export const DerivedStatBox: React.FC<DerivedStatBoxProps> = ({
  label,
  value,
  max,
  sublabel,
  badge,
  onHover
}) => {
  return (
    <div
      onMouseEnter={onHover}
      style={{
        background: '#07070b',
        border: '1px solid var(--red-border)',
        padding: '8px 12px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        position: 'relative',
        clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))',
        boxShadow: 'inset 0 0 10px rgba(0, 0, 0, 0.8)'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '14px',
            fontWeight: 700,
            letterSpacing: '1px',
            color: 'var(--red-bright)',
            textTransform: 'uppercase'
          }}
        >
          {label}
        </span>
        {badge && (
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              padding: '2px 6px',
              background: 'rgba(255, 0, 60, 0.2)',
              border: '1px solid var(--red-neon)',
              color: '#ffffff',
              borderRadius: '2px'
            }}
          >
            {badge}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', margin: '4px 0 2px 0' }}>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '20px',
            fontWeight: 800,
            color: '#ffffff',
            textShadow: '0 0 8px rgba(255, 0, 60, 0.6)'
          }}
        >
          {value}
        </span>
        {max !== undefined && (
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: 'rgba(255, 255, 255, 0.5)'
            }}
          >
            / {max}
          </span>
        )}
      </div>

      {sublabel && (
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '12.5px',
            color: 'var(--red-neon)',
            letterSpacing: '0.5px'
          }}
        >
          {sublabel}
        </span>
      )}
    </div>
  );
};
