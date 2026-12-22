import React from 'react';
import { StatKey } from '../../types/character';

interface StatBoxProps {
  stat: StatKey;
  value: number;
  max?: number;
  onChange: (newValue: number) => void;
  onHover?: () => void;
  min?: number;
}

export const StatBox: React.FC<StatBoxProps> = ({
  stat,
  value,
  max = 10,
  min = 2,
  onChange,
  onHover
}) => {
  const handleDecrement = () => {
    if (value > min) onChange(value - 1);
  };

  const handleIncrement = () => {
    if (value < max) onChange(value + 1);
  };

  return (
    <div
      onMouseEnter={onHover}
      style={{
        background: '#09090d',
        border: '1px solid var(--red-border)',
        padding: '6px 4px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        clipPath: 'polygon(0 0, calc(100% - 5px) 0, 100% 5px, 100% 100%, 5px 100%, 0 calc(100% - 5px))',
        boxShadow: 'inset 0 0 10px rgba(0, 0, 0, 0.8)',
        transition: 'border-color 0.2s, box-shadow 0.2s',
        minWidth: 0,
        boxSizing: 'border-box'
      }}
    >
      <span
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: '13px',
          fontWeight: 700,
          letterSpacing: '0.5px',
          color: 'var(--red-bright)',
          marginBottom: '2px',
          whiteSpace: 'nowrap'
        }}
      >
        {stat}
      </span>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px', margin: '2px 0', width: '100%' }}>
        <button
          type="button"
          onClick={handleDecrement}
          disabled={value <= min}
          style={{
            background: 'var(--red-tint-sm)',
            border: '1px solid var(--red-tint-border)',
            color: value <= min ? 'rgba(255, 255, 255, 0.2)' : 'var(--red-bright)',
            width: '20px',
            height: '20px',
            borderRadius: '2px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: value <= min ? 'not-allowed' : 'pointer',
            fontSize: '13px',
            fontWeight: 'bold',
            padding: 0,
            flexShrink: 0
          }}
        >
          -
        </button>

        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '18px',
            fontWeight: 800,
            color: '#ffffff',
            minWidth: '20px',
            textAlign: 'center',
            textShadow: '0 0 6px var(--red-tint-border-strong)'
          }}
        >
          {value}
        </span>

        <button
          type="button"
          onClick={handleIncrement}
          disabled={value >= max}
          style={{
            background: 'var(--red-tint-sm)',
            border: '1px solid var(--red-tint-border)',
            color: value >= max ? 'rgba(255, 255, 255, 0.2)' : 'var(--red-bright)',
            width: '20px',
            height: '20px',
            borderRadius: '2px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: value >= max ? 'not-allowed' : 'pointer',
            fontSize: '13px',
            fontWeight: 'bold',
            padding: 0,
            flexShrink: 0
          }}
        >
          +
        </button>
      </div>

      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '11.5px',
          color: 'rgba(255, 255, 255, 0.55)',
          letterSpacing: '0.5px'
        }}
      >
        /{max}
      </span>
    </div>
  );
};
