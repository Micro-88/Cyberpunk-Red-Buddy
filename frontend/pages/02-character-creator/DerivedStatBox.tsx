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
        padding: '8px 10px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        position: 'relative',
        clipPath: 'polygon(0 0, calc(100% - 5px) 0, 100% 5px, 100% 100%, 5px 100%, 0 calc(100% - 5px))',
        boxShadow: 'inset 0 0 10px rgba(0, 0, 0, 0.8)',
        minWidth: 0,
        boxSizing: 'border-box'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '12.5px',
            fontWeight: 700,
            letterSpacing: '0.5px',
            color: 'var(--red-bright)',
            textTransform: 'uppercase',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}
          title={label}
        >
          {label}
        </span>
        {badge && (
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              padding: '1px 5px',
              background: 'var(--red-tint-md)',
              border: '1px solid var(--red-neon)',
              color: '#ffffff',
              borderRadius: '2px',
              whiteSpace: 'nowrap',
              flexShrink: 0
            }}
          >
            {badge}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px', margin: '3px 0 1px 0' }}>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '19px',
            fontWeight: 800,
            color: '#ffffff',
            textShadow: '0 0 8px var(--red-tint-border-strong)',
            flexShrink: 0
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
            fontSize: '11px',
            color: 'var(--red-neon)',
            letterSpacing: '0.3px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis'
          }}
          title={sublabel}
        >
          {sublabel}
        </span>
      )}
    </div>
  );
};
