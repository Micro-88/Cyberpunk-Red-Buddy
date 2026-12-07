import React from 'react';
import { NavItem } from './NavItem';
import { getNavigationItemsForRole } from './navigationData';
import { getAssetUrl } from '../../utils/assets';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { ActiveCampaignPill } from './ActiveCampaignPill';
import { PlayerSidebar } from './PlayerSidebar';
import { GmSidebar } from './GmSidebar';
import { useCyberAudio } from '../../audio/useCyberAudio';

interface CyberSidebarProps {
  activeId: string;
  onNavigate: (routeId: string) => void;
  onHover?: () => void;
}

export const CyberSidebar: React.FC<CyberSidebarProps> = ({
  activeId,
  onNavigate,
  onHover
}) => {
  const { user, signOut } = useAuth();
  const { activeRole } = useCampaign();
  const { playClickSfx } = useCyberAudio();

  if (activeRole === 'player') {
    return (
      <PlayerSidebar
        activeId={activeId}
        onNavigate={onNavigate}
        onHover={onHover}
        onClickSfx={playClickSfx}
      />
    );
  }

  if (activeRole === 'gm') {
    return (
      <GmSidebar
        activeId={activeId}
        onNavigate={onNavigate}
        onHover={onHover}
        onClickSfx={playClickSfx}
      />
    );
  }

  const roleNavItems = getNavigationItemsForRole(activeRole);
  return (
    <aside style={{ display: 'flex', flexDirection: 'column', gap: '14px', height: '100%' }}>
      {/* Logo */}
      <div
        onClick={() => onNavigate('general')}
        onMouseEnter={onHover}
        style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', marginBottom: '4px' }}
      >
        <img
          src={getAssetUrl('/images/logo.png')}
          alt="CYBERPUNK RED"
          style={{
            height: '48px',
            objectFit: 'contain',
            filter: 'drop-shadow(0 0 8px rgba(255, 0, 60, 0.6))',
            transition: 'filter 0.2s ease'
          }}
        />
      </div>

      {/* Nav Menu */}
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
        {roleNavItems.map(item => (
          <NavItem
            key={item.id}
            id={item.id}
            label={item.label}
            icon={item.icon}
            isActive={activeId === item.id}
            onClick={() => onNavigate(item.id)}
            onHover={onHover}
          />
        ))}
      </nav>

      {/* Active Campaign Switcher */}
      <ActiveCampaignPill onHover={onHover} />

      {/* Operative Account Pill */}
      {user && (
        <div
          style={{
            background: 'rgba(255, 0, 60, 0.08)',
            border: '1px solid rgba(255, 0, 60, 0.35)',
            padding: '8px 10px',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px'
          }}
        >
          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <span style={{ color: '#888899', display: 'block', fontSize: '9px' }}>LINKED OPERATIVE:</span>
            <span style={{ color: '#00f0ff', fontWeight: 700 }}>{user.username.toUpperCase()}</span>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
            title="Disconnect"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--red-bright)',
              cursor: 'pointer',
              fontSize: '11px',
              padding: '2px 4px',
              fontFamily: 'var(--font-mono)',
              textDecoration: 'underline'
            }}
          >
            EXIT
          </button>
        </div>
      )}

      {/* Skyline with NEVER FADE AWAY (matching the Design Inspire images) */}
      <div
        style={{
          border: '1px solid var(--red-border)',
          position: 'relative',
          background: '#060608',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          minHeight: '260px',
          flex: 1,
          boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.8), 0 0 10px rgba(255, 0, 60, 0.15)',
          clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
        }}
      >
        <img
          src={getAssetUrl('/images/skyline.jpg')}
          alt="Night City Skyline"
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            display: 'block',
            opacity: 0.85
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: '24px',
            left: '14px',
            color: 'var(--red-neon)',
            fontFamily: 'var(--font-display)',
            fontWeight: 900,
            fontSize: '22px',
            lineHeight: '1.05',
            letterSpacing: '1px',
            transform: 'rotate(-5deg)',
            textShadow: '0 0 12px rgba(255, 0, 60, 0.9), 2px 2px 0 #000',
            userSelect: 'none'
          }}
        >
          NEVER
          <br />
          FADE
          <br />
          AWAY
        </div>
      </div>
    </aside>
  );
};
