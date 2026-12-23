import React from 'react';
import { NavItem } from './NavItem';
import { getNavigationItemsForRole } from './navigationData';
import { getAssetUrl } from '../../utils/assets';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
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
  const { activeRole, activeEdition } = useCampaign();
  const { playClickSfx } = useCyberAudio();
  const isEdgerunners = activeEdition === 'cyberpunk_edgerunners_2070s';

  if (activeRole === 'player') {
    return (
      <div className="cyber-desktop-sidebar-slot">
        <PlayerSidebar
          activeId={activeId}
          onNavigate={onNavigate}
          onHover={onHover}
          onClickSfx={playClickSfx}
        />
      </div>
    );
  }

  if (activeRole === 'gm') {
    return (
      <div className="cyber-desktop-sidebar-slot">
        <GmSidebar
          activeId={activeId}
          onNavigate={onNavigate}
          onHover={onHover}
          onClickSfx={playClickSfx}
        />
      </div>
    );
  }

  const roleNavItems = getNavigationItemsForRole(activeRole);
  return (
    <div className="cyber-desktop-sidebar-slot">
    <aside className="cyber-sidebar-scroll" style={{ gap: '14px' }}>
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
          boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.8), 0 0 10px var(--red-glow)',
          clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
        }}
      >
        <img
          src={getAssetUrl(isEdgerunners ? '/images/skyline-edgerunners.jpg' : '/images/skyline.jpg')}
          alt={isEdgerunners ? 'Night City 2077 Skyline' : 'Night City Skyline'}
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
            textShadow: '0 0 12px var(--red-tint-border-strong), 2px 2px 0 #000',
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
    </div>
  );
};
