import React from 'react';
import { CyberIcon } from '../../ui-elements/cyber-decorations/CyberIcon';

interface CoordinatesBarProps {
  latitude?: string;
  longitude?: string;
}

export const CoordinatesBar: React.FC<CoordinatesBarProps> = ({
  latitude = '10.8929° N',
  longitude = '106.7717° W'
}) => {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: '10px',
        fontFamily: 'var(--font-mono)',
        fontSize: '12px',
        color: 'var(--red-bright)',
        borderTop: '1px solid rgba(255, 0, 60, 0.25)'
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', letterSpacing: '1px' }}>
        <span style={{ fontWeight: 800, color: '#ffffff' }}>NIGHT CITY TELEMETRY</span>
        <span style={{ color: '#00f0ff' }}>{latitude} &nbsp; {longitude}</span>
      </div>

      <div style={{ animation: 'rotateReticle 20s linear infinite', width: '26px', height: '26px' }}>
        <CyberIcon name="crosshair" size={26} color="var(--red-neon)" />
      </div>
    </div>
  );
};
