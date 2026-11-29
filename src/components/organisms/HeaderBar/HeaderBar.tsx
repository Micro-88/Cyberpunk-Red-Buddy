import React from 'react';
import { HazardStripes } from '../../atoms/HazardStripes/HazardStripes';
import { AudioToggle } from '../../molecules/AudioToggle/AudioToggle';
import { UserCrewBadge } from '../../molecules/UserCrewBadge/UserCrewBadge';
import { getAssetUrl } from '../../../utils/assets';
import { useAuth } from '../../../context/AuthContext';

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
  const { user, signOut } = useAuth();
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

      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        <AudioToggle
          enabled={sfxEnabled}
          onToggle={onToggleAudio}
          onHover={onHover}
        />
        <UserCrewBadge
          onClick={onCrewClick}
          onHover={onHover}
        />
        {user && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              borderLeft: '1px solid rgba(255, 0, 60, 0.3)',
              paddingLeft: '12px'
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', fontFamily: 'var(--font-mono)' }}>
              <span style={{ fontSize: '9px', color: '#888899', letterSpacing: '1px' }}>
                {user.isGuest ? 'GUEST SESSION' : 'ONLINE OPERATIVE'}
              </span>
              <span style={{ fontSize: '13px', color: '#00f0ff', fontWeight: 700, letterSpacing: '1px' }}>
                {user.username.toUpperCase()}
              </span>
            </div>
            <button
              type="button"
              onClick={() => signOut()}
              title="Disconnect from NC-NET"
              style={{
                background: 'rgba(255, 0, 60, 0.1)',
                border: '1px solid rgba(255, 0, 60, 0.45)',
                color: '#ff6685',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                fontWeight: 700,
                padding: '5px 9px',
                cursor: 'pointer',
                letterSpacing: '1px',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = 'var(--red-neon)';
                e.currentTarget.style.color = '#ffffff';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'rgba(255, 0, 60, 0.1)';
                e.currentTarget.style.color = '#ff6685';
              }}
            >
              <span>LOGOUT</span>
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
