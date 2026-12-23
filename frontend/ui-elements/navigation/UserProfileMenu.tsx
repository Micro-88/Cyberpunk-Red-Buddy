import React from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { CyberIcon } from '../cyber-decorations/CyberIcon';

interface UserProfileMenuProps {
  onHover?: () => void;
  onClickSfx?: () => void;
  isInGlobalNavbar?: boolean;
}

export const UserProfileMenu: React.FC<UserProfileMenuProps> = ({
  onHover,
  onClickSfx,
  isInGlobalNavbar = false,
}) => {
  const { user, signOut } = useAuth();
  const { displayName } = useCampaign();

  if (!user || !isInGlobalNavbar) return null;

  const handleLogout = async () => {
    onClickSfx?.();
    await signOut();
  };

  return (
    <div
      className="global-nav-profile-menu"
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        flexShrink: 0,
        whiteSpace: 'nowrap',
      }}
    >
      {/* Static [ Username  PROFILE ICON ] display */}
      <div
        className="global-nav-profile-chip"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: 'rgba(10, 10, 16, 0.85)',
          border: '1px solid var(--red-tint-border)',
          padding: '4px 10px',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            fontFamily: 'var(--font-mono)',
            minWidth: 0,
          }}
        >
          <span className="global-nav-user-role-label" style={{ fontSize: '9px', color: '#8f8fa8', letterSpacing: '1px' }}>
            {user.isGuest ? 'GUEST SESSION' : 'ONLINE OPERATIVE'}
          </span>
          <span style={{ fontSize: '13px', color: '#00f0ff', fontWeight: 700, letterSpacing: '1px', maxWidth: '140px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {displayName.toUpperCase()}
          </span>
        </div>

        <div
          style={{
            width: '32px',
            height: '32px',
            borderRadius: '50%',
            border: '2px solid var(--red-neon)',
            background: '#180005',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 10px var(--red-tint-border-strong)',
            flexShrink: 0,
          }}
        >
          <CyberIcon name="user" size={18} color="var(--red-bright)" />
        </div>
      </div>

      {/* Separate Logout button */}
      <button
        type="button"
        onClick={handleLogout}
        onMouseEnter={onHover}
        title="Disconnect from NC-NET"
        style={{
          background: 'var(--red-tint-sm)',
          border: '1px solid var(--red-tint-border)',
          color: 'var(--accent-label)',
          fontFamily: 'var(--font-mono)',
          fontSize: '11.5px',
          fontWeight: 700,
          padding: '8px 11px',
          cursor: 'pointer',
          letterSpacing: '1px',
          transition: 'all 0.2s ease',
        }}
      >
        LOGOUT
      </button>
    </div>
  );
};
