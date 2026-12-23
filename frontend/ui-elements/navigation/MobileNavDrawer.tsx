import React from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { PlayerSidebar } from './PlayerSidebar';
import { GmSidebar } from './GmSidebar';
import { useMobileNav } from './MobileNavContext';

interface MobileNavDrawerProps {
  currentPage: string;
  onNavigate: (routeId: string) => void;
}

export const MobileNavDrawer: React.FC<MobileNavDrawerProps> = ({
  currentPage,
  onNavigate,
}) => {
  const { activeCampaign, activeRole } = useCampaign();
  const { playClickSfx, playHoverSfx } = useCyberAudio();
  const { isMobileNavOpen, closeMobileNav } = useMobileNav();

  if (!isMobileNavOpen || !activeCampaign || !activeRole) return null;

  const isGm = activeRole === 'gm';

  const handleNavigate = (routeId: string) => {
    closeMobileNav();
    onNavigate(routeId);
  };

  return (
    <div
      className="mobile-nav-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          playClickSfx();
          closeMobileNav();
        }
      }}
    >
      <div
        className="mobile-nav-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={isGm ? 'GM Campaign Navigation' : 'Operative Navigation'}
      >
        <div className="mobile-nav-drawer-header">
          <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                fontWeight: 800,
                letterSpacing: '1.1px',
                color: isGm ? 'var(--red-neon)' : '#00f0ff',
              }}
            >
              {isGm ? '★ GM TERMINAL' : '◈ OPERATIVE NAV'}
            </span>
            <span
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '13px',
                fontWeight: 800,
                color: '#ffffff',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {activeCampaign.name}
            </span>
          </div>

          <button
            type="button"
            className="mobile-nav-drawer-close"
            onClick={() => {
              playClickSfx();
              closeMobileNav();
            }}
            aria-label="Close navigation menu"
          >
            ✕
          </button>
        </div>

        <div className="mobile-nav-drawer-body">
          {isGm ? (
            <GmSidebar
              activeId={currentPage}
              onNavigate={handleNavigate}
              onHover={playHoverSfx}
              onClickSfx={playClickSfx}
            />
          ) : (
            <PlayerSidebar
              activeId={currentPage}
              onNavigate={handleNavigate}
              onHover={playHoverSfx}
              onClickSfx={playClickSfx}
            />
          )}
        </div>
      </div>
    </div>
  );
};
