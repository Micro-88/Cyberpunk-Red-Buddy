import React from 'react';
import { HazardStripes } from '../cyber-decorations/HazardStripes';
import { AudioToggle } from './AudioToggle';
import { UserCrewBadge } from './UserCrewBadge';
import { getAssetUrl } from '../../utils/assets';
import { ActiveCampaignPill } from './ActiveCampaignPill';
import { UserProfileMenu } from './UserProfileMenu';

interface HeaderBarProps {
  onLogoClick: () => void;
  onCrewClick: () => void;
  onHover?: () => void;
  sfxEnabled: boolean;
  onToggleAudio: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  onLogoClick,
  onCrewClick,
  onHover,
  sfxEnabled,
  onToggleAudio
}) => {
  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid var(--red-border)',
        paddingBottom: '10px',
        marginBottom: '16px',
        position: 'relative'
      }}
    >
      <div 
        onClick={onLogoClick} 
        onMouseEnter={onHover}
        style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
      >
        <img
          src={getAssetUrl('/images/logo.png')}
          alt="CYBERPUNK RED"
          style={{
            height: '58px',
            objectFit: 'contain',
            filter: 'drop-shadow(0 0 10px rgba(255, 0, 60, 0.7))',
            transition: 'filter 0.2s ease'
          }}
        />
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '14px',
          fontFamily: 'var(--font-mono)',
          fontSize: '14.5px',
          letterSpacing: '2.5px',
          color: 'var(--red-bright)',
          fontWeight: 800
        }}
      >
        <span 
          onMouseEnter={onHover}
          style={{ cursor: 'default', transition: 'color 0.2s ease' }}
        >
          NIGHT CITY
        </span>
        <span style={{ color: 'var(--red-neon)', opacity: 0.8 }}>//</span>
        <span 
          onMouseEnter={onHover}
          style={{ cursor: 'default', transition: 'color 0.2s ease' }}
        >
          2077
        </span>
        <span style={{ color: 'var(--red-neon)', opacity: 0.8 }}>//</span>
        <span 
          onMouseEnter={onHover}
          style={{ cursor: 'default', transition: 'color 0.2s ease' }}
        >
          STAY ALIVE
        </span>
        <span style={{ color: 'var(--red-neon)', opacity: 0.8 }}>//</span>
        <span 
          onMouseEnter={onHover}
          style={{ cursor: 'default', transition: 'color 0.2s ease' }}
        >
          CHROME YOURSELF
        </span>
        <span style={{ color: 'var(--red-neon)', opacity: 0.8 }}>//</span>
        <HazardStripes count={5} />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
        <ActiveCampaignPill compact onHover={onHover} />
        <AudioToggle
          enabled={sfxEnabled}
          onToggle={onToggleAudio}
          onHover={onHover}
        />
        <UserCrewBadge
          onClick={onCrewClick}
          onHover={onHover}
        />
        <UserProfileMenu
          onHover={onHover}
        />
      </div>
    </header>
  );
};
