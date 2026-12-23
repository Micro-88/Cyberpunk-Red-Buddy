import React from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { useMobileNav } from './MobileNavContext';

interface MobileQuickBarProps {
  currentPage: string;
  onNavigate: (routeId: string) => void;
}

export const MobileQuickBar: React.FC<MobileQuickBarProps> = ({
  currentPage,
  onNavigate,
}) => {
  const { activeCampaign, activeRole, playerCharacters } = useCampaign();
  const { playClickSfx } = useCyberAudio();
  const { isMobileNavOpen, toggleMobileNav, closeMobileNav } = useMobileNav();

  if (!activeCampaign || !activeRole) return null;

  const isGm = activeRole === 'gm';
  const charTarget = isGm
    ? 'gm-roster'
    : playerCharacters.length > 0
      ? 'character-overview'
      : 'character-creator';
  const charLabel = isGm
    ? 'ROSTER'
    : playerCharacters.length > 0
      ? 'SHEET'
      : 'CREATE';
  const isCharActive =
    currentPage === charTarget ||
    (!isGm && ['character-sheet', 'character-progression', 'inventory', 'weapon-stash', 'cybernetics'].includes(currentPage));

  const buttonStyle = (active: boolean): React.CSSProperties => ({
    flex: 1,
    minWidth: 0,
    minHeight: '44px',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2px',
    padding: '4px 6px',
    background: active ? 'var(--red-tint-md)' : 'rgba(12, 12, 20, 0.92)',
    border: `1px solid ${active ? 'var(--red-neon)' : 'var(--red-tint-border)'}`,
    color: active ? '#ffffff' : '#c6c6db',
    fontFamily: 'var(--font-mono)',
    fontSize: '10px',
    fontWeight: 800,
    letterSpacing: '0.6px',
    cursor: 'pointer',
  });

  const handleGo = (routeId: string) => {
    playClickSfx();
    closeMobileNav();
    onNavigate(routeId);
  };

  return (
    <nav className="mobile-quick-bar" aria-label="Quick Mobile Navigation">
      <button
        type="button"
        style={buttonStyle(isMobileNavOpen)}
        onClick={() => {
          playClickSfx();
          toggleMobileNav();
        }}
        aria-expanded={isMobileNavOpen}
        aria-label="Toggle campaign navigation drawer"
      >
        <span style={{ fontSize: '14px', lineHeight: 1 }}>☰</span>
        <span>MENU</span>
      </button>

      <button
        type="button"
        style={buttonStyle(currentPage === 'home' && !isMobileNavOpen)}
        onClick={() => handleGo('home')}
      >
        <span style={{ fontSize: '13px', lineHeight: 1 }}>◈</span>
        <span>HOME</span>
      </button>

      <button
        type="button"
        style={buttonStyle(isCharActive && !isMobileNavOpen)}
        onClick={() => handleGo(charTarget)}
      >
        <span style={{ fontSize: '13px', lineHeight: 1 }}>{isGm ? '★' : '👤'}</span>
        <span>{charLabel}</span>
      </button>

      <button
        type="button"
        style={buttonStyle(currentPage === 'map' && !isMobileNavOpen)}
        onClick={() => handleGo('map')}
      >
        <span style={{ fontSize: '13px', lineHeight: 1 }}>⌖</span>
        <span>MAP</span>
      </button>
    </nav>
  );
};
