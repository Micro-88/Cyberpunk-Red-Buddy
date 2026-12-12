import React from 'react';
import { AudioToggle } from './AudioToggle';

interface HeaderBarProps {
  onHover?: () => void;
  sfxEnabled: boolean;
  onToggleAudio: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onHover,
  sfxEnabled,
  onToggleAudio
}) => {
  return (
    <header
      className="general-information-header"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
        flexWrap: 'wrap',
        borderBottom: '1px solid var(--red-border)',
        padding: '0 0 10px',
        marginBottom: '16px',
        position: 'relative'
      }}
    >
      <div
        className="cyber-header-tagline"
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '13px',
          letterSpacing: '1.8px',
          color: 'var(--red-bright)',
          fontWeight: 800
        }}
      >
        <span onMouseEnter={onHover}>NIGHT CITY // STAY ALIVE // CHROME YOURSELF</span>
      </div>

      <div className="cyber-header-actions">
        <AudioToggle
          enabled={sfxEnabled}
          onToggle={onToggleAudio}
          onHover={onHover}
        />
      </div>
    </header>
  );
};
