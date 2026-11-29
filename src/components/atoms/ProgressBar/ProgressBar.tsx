import React from 'react';

interface ProgressBarProps {
  progress: number; // 0 to 100
  segments?: number;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({ progress, segments = 8 }) => {
  const normalizedProgress = Math.max(0, Math.min(100, progress));
  const activeSegments = Math.round((normalizedProgress / 100) * segments);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <div style={{ display: 'flex', gap: '3px' }}>
        {Array.from({ length: segments }).map((_, i) => {
          const isActive = i < activeSegments;
          return (
            <div
              key={i}
              style={{
                width: '12px',
                height: '14px',
                transform: 'skewX(-20deg)',
                background: isActive ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.12)',
                border: '1px solid ' + (isActive ? 'var(--red-neon)' : 'rgba(216, 17, 36, 0.35)'),
                boxShadow: isActive ? '0 0 6px var(--red-neon)' : 'none',
                transition: 'all 0.3s ease'
              }}
            />
          );
        })}
      </div>

      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
          fontWeight: 700,
          color: normalizedProgress === 100 ? '#00ff66' : 'var(--red-bright)',
          letterSpacing: '1px',
          minWidth: '36px'
        }}
      >
        {normalizedProgress}%
      </span>
    </div>
  );
};
