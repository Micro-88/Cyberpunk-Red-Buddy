import React from 'react';
import { NavItem } from './NavItem';
import { NavItemData } from '../../types/cyberpunk';
import { getAssetUrl } from '../../utils/assets';
import { ActiveCampaignPill } from './ActiveCampaignPill';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { PlayerSidebar } from './PlayerSidebar';
import { GmSidebar } from './GmSidebar';
import { useCyberAudio } from '../../audio/useCyberAudio';

interface SidebarNavProps {
  items: NavItemData[];
  activeId: string;
  onSelect: (item: NavItemData) => void;
  onNavigateRoute?: (routeId: string) => void;
  onHover?: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  items,
  activeId,
  onSelect,
  onNavigateRoute,
  onHover
}) => {
  const { activeRole } = useCampaign();
  const { playClickSfx } = useCyberAudio();

  if (activeRole === 'player' && onNavigateRoute) {
    return (
      <PlayerSidebar
        activeId={activeId}
        onNavigate={onNavigateRoute}
        onHover={onHover}
        onClickSfx={playClickSfx}
      />
    );
  }

  if (activeRole === 'gm' && onNavigateRoute) {
    return (
      <GmSidebar
        activeId={activeId}
        onNavigate={onNavigateRoute}
        onHover={onHover}
        onClickSfx={playClickSfx}
      />
    );
  }
  return (
    <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px', height: '100%' }}>
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {items.map(item => (
          <NavItem
            key={item.id}
            id={item.id}
            label={item.label}
            icon={item.icon}
            isActive={activeId === item.id}
            onClick={() => onSelect(item)}
            onHover={onHover}
          />
        ))}
      </nav>

      <ActiveCampaignPill onHover={onHover} />

      <div
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: '#060608',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          flex: 1,
          minHeight: '400px',
          boxShadow: 'inset 0 0 25px rgba(0, 0, 0, 0.85), 0 0 14px rgba(255, 0, 60, 0.2)',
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
            objectPosition: 'center',
            display: 'block',
            filter: 'contrast(1.15) brightness(0.95)',
            transition: 'filter 0.4s ease'
          }}
        />
      </div>
    </aside>
  );
};
