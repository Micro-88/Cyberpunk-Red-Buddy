import React, { useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { getAssetUrl } from '../../utils/assets';
import { ActiveCampaignPill } from './ActiveCampaignPill';
import { CampaignCrewModal } from './CampaignCrewModal';
import { UserCrewBadge } from './UserCrewBadge';
import { UserProfileMenu } from './UserProfileMenu';

interface GlobalAuthenticatedNavbarProps {
  onNavigate: (routeId: string) => void;
}

export const GlobalAuthenticatedNavbar: React.FC<GlobalAuthenticatedNavbarProps> = ({
  onNavigate,
}) => {
  const { user } = useAuth();
  const { activeCampaign, activeEdition } = useCampaign();
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);
  const isEdgerunners = Boolean(activeCampaign && activeEdition === 'cyberpunk_edgerunners_2070s');

  if (!user) return null;

  return (
    <>
      <header className="global-auth-navbar">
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
