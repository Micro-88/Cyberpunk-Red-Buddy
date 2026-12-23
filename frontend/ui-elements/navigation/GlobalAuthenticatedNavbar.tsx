import React, { useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { getAssetUrl } from '../../utils/assets';
import { ActiveCampaignPill } from './ActiveCampaignPill';
import { CampaignCrewModal } from './CampaignCrewModal';
import { UserCrewBadge } from './UserCrewBadge';
import { UserProfileMenu } from './UserProfileMenu';
import { useMobileNav } from './MobileNavContext';

interface GlobalAuthenticatedNavbarProps {
  onNavigate: (routeId: string) => void;
}

export const GlobalAuthenticatedNavbar: React.FC<GlobalAuthenticatedNavbarProps> = ({
  onNavigate,
}) => {
  const { user } = useAuth();
  const { activeCampaign, activeEdition } = useCampaign();
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();
  const { isMobileNavOpen, hasCampaignDrawer, toggleMobileNav } = useMobileNav();
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);
  const isEdgerunners = Boolean(activeCampaign && activeEdition === 'cyberpunk_edgerunners_2070s');

  if (!user) return null;

  return (
    <>
      <header className="global-auth-navbar">
        <div className="global-nav-brand-group">
          {hasCampaignDrawer && (
            <button
              type="button"
              className="mobile-nav-trigger"
              onClick={() => {
                playClickSfx();
                toggleMobileNav();
              }}
              aria-expanded={isMobileNavOpen}
              aria-label="Open campaign navigation menu"
            >
              <span style={{ fontSize: '15px', lineHeight: 1 }}>☰</span>
              <span className="mobile-nav-trigger-label">MENU</span>
            </button>
          )}
          <button
            type="button"
            className="global-nav-brand"
            onClick={() => {
              playClickSfx();
              onNavigate('home');
            }}
            onMouseEnter={playHoverSfx}
            aria-label="Go to campaign home"
          >
            <img
              src={getAssetUrl(isEdgerunners ? '/images/edgerunners-logo.png' : '/images/logo.png')}
              alt={isEdgerunners ? 'Cyberpunk Edgerunners Buddy' : 'Cyberpunk RED Buddy'}
              className={isEdgerunners ? 'global-nav-logo--edgerunners' : ''}
            />
          </button>
        </div>
        <div className="global-nav-actions">
          {activeCampaign ? (
            <ActiveCampaignPill
              compact
              isInGlobalNavbar
              onHover={playHoverSfx}
              onClickSfx={playClickSfx}
            />
          ) : (
            <button
              type="button"
              className="global-nav-campaigns-button"
              onClick={() => {
                playClickSfx();
                onNavigate('home');
              }}
              onMouseEnter={playHoverSfx}
            >
              CAMPAIGNS
            </button>
          )}
          <div data-tour="crew-badge" style={{ display: 'inline-flex' }}>
            <UserCrewBadge
              isInGlobalNavbar
              disabled={!activeCampaign}
              onClick={() => {
                if (!activeCampaign) return;
                playModalSfx();
                setIsCrewModalOpen(true);
              }}
              onHover={playHoverSfx}
            />
          </div>
          <UserProfileMenu
            isInGlobalNavbar
            onHover={playHoverSfx}
            onClickSfx={playClickSfx}
          />
        </div>
      </header>
      <CampaignCrewModal
        isOpen={isCrewModalOpen}
        onClose={() => {
          playClickSfx();
          setIsCrewModalOpen(false);
        }}
        onHover={playHoverSfx}
      />
    </>
  );
};
