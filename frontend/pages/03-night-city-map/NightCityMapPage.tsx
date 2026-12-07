import React from 'react';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { NavItem } from '../../ui-elements/navigation/NavItem';
import { ActiveCampaignPill } from '../../ui-elements/navigation/ActiveCampaignPill';
import { PlayerSidebar } from '../../ui-elements/navigation/PlayerSidebar';
import { GmSidebar } from '../../ui-elements/navigation/GmSidebar';
import { NightCityInteractiveMap } from './NightCityInteractiveMap';

import { getNavigationItemsForRole } from '../../ui-elements/navigation/navigationData';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { getAssetUrl } from '../../utils/assets';

interface NightCityMapPageProps {
  onNavigateHome: () => void;
  onNavigateCharacterCreator: () => void;
  onNavigateTab?: (targetId: string) => void;
}

export const NightCityMapPage: React.FC<NightCityMapPageProps> = ({
  onNavigateHome,
  onNavigateCharacterCreator,
  onNavigateTab
}) => {
  const { playClickSfx, playHoverSfx } = useCyberAudio();
  const { activeRole } = useCampaign();
  const roleNavItems = getNavigationItemsForRole(activeRole);

  const handleNavSelect = (item: any) => {
    playClickSfx();
    if (item.id === 'map') return;
    if (item.id === 'character') {
      onNavigateCharacterCreator();
      return;
    }
    if (onNavigateTab) {
      onNavigateTab(item.id);
    } else {
      onNavigateHome();
    }
  };

  return (
    <div style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.95)',
          boxShadow: '0 0 25px rgba(255, 0, 60, 0.15), inset 0 0 35px rgba(255, 0, 60, 0.04)',
          padding: '16px 22px 14px 22px'
        }}
      >
        {/* Corner Accents */}
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Top Header */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            borderBottom: '1px solid var(--red-border)',
            paddingBottom: '12px',
            marginBottom: '16px'
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '28px',
                fontWeight: 900,
                color: 'var(--red-neon)',
                letterSpacing: '2px',
                textTransform: 'uppercase',
                margin: 0,
                textShadow: '0 0 10px rgba(255, 0, 60, 0.65)'
              }}
            >
              NIGHT CITY TACTICAL MAP
            </h1>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12.5px',
                color: 'var(--red-bright)',
                letterSpacing: '1.5px',
                display: 'block',
                marginTop: '2px'
              }}
            >
              LIVE HIGH-RES SATELLITE &amp; TACTICAL CARTOGRAPHY // TIME OF THE RED &amp; 2077
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <button
              type="button"
              onClick={onNavigateHome}
              onMouseEnter={playHoverSfx}
              style={{
                background: 'transparent',
                border: '1px solid var(--red-border)',
                color: 'var(--red-bright)',
                fontFamily: 'var(--font-display)',
                fontSize: '12.5px',
                fontWeight: 700,
                padding: '8px 16px',
                cursor: 'pointer'
              }}
            >
              &larr; MAIN TERMINAL
            </button>
            <button
              type="button"
              onClick={onNavigateCharacterCreator}
              onMouseEnter={playHoverSfx}
              style={{
                background: 'rgba(255, 0, 60, 0.15)',
                border: '1px solid var(--red-border)',
                color: '#ffffff',
                fontFamily: 'var(--font-display)',
                fontSize: '12.5px',
                fontWeight: 700,
                padding: '8px 16px',
                cursor: 'pointer'
              }}
            >
              CHARACTER CREATOR &rarr;
            </button>
          </div>
        </header>

        {/* 2-Column Layout */}
        <main className="cyber-page-layout">
          {/* Left Sidebar */}
          {activeRole === 'player' ? (
            <PlayerSidebar
              activeId="map"
              onNavigate={(targetId) => {
                if (onNavigateTab) {
                  onNavigateTab(targetId);
                } else {
                  onNavigateHome();
                }
              }}
              onHover={playHoverSfx}
              onClickSfx={playClickSfx}
            />
          ) : activeRole === 'gm' ? (
            <GmSidebar
              activeId="map"
              onNavigate={(targetId) => {
                if (onNavigateTab) {
                  onNavigateTab(targetId);
                } else {
                  onNavigateHome();
                }
              }}
              onHover={playHoverSfx}
              onClickSfx={playClickSfx}
            />
          ) : (
            <aside style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* Logo */}
              <div
                onClick={onNavigateHome}
                onMouseEnter={playHoverSfx}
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
                    isActive={item.id === 'map'}
                    onClick={() => handleNavSelect(item)}
                    onHover={playHoverSfx}
                  />
                ))}
              </nav>

              {/* Active Campaign Switcher */}
              <ActiveCampaignPill onHover={playHoverSfx} onClickSfx={playClickSfx} />

              {/* Skyline container */}
              <div
                style={{
                  border: '1px solid var(--red-border)',
                  position: 'relative',
                  background: '#060608',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.8), 0 0 10px rgba(255, 0, 60, 0.15)'
                }}
              >
                <img
                  src={getAssetUrl('/images/skyline.jpg')}
                  alt="Night City Skyline"
                  style={{
                    width: '100%',
                    height: '320px',
                    objectFit: 'cover',
                    objectPosition: 'center',
                    display: 'block',
                    filter: 'contrast(1.1) brightness(0.95)'
                  }}
                />

                <div
                  style={{
                    position: 'absolute',
                    bottom: '36px',
                    left: '14px',
                    right: '14px',
                    pointerEvents: 'none'
                  }}
                >
                  <div
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '24px',
                      fontWeight: 900,
                      color: 'var(--red-neon)',
                      letterSpacing: '2.5px',
                      lineHeight: '1.1',
                      textTransform: 'uppercase',
                      textShadow: '0 0 12px rgba(255, 0, 60, 0.9), 2px 2px 0px #000000',
                      transform: 'rotate(-4deg)'
                    }}
                  >
                    NIGHT
                    <br />
                    CITY
                    <br />
                    SURVEILLANCE
                  </div>
                </div>

                <div
                  style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    padding: '6px 10px',
                    background: 'rgba(3, 3, 5, 0.9)',
                    borderTop: '1px solid rgba(255, 0, 60, 0.4)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '9.5px',
                    color: 'var(--red-bright)',
                    letterSpacing: '1px'
                  }}
                >
                  <span>&gt;&gt;&gt; SAT-FEED ACTIVE</span>
                  <span>GPS // ON</span>
                </div>
              </div>
            </aside>
          )}

          {/* Right Main Map Area */}
          <section
            style={{
              border: '1.5px solid var(--red-border)',
              background: '#040407',
              boxShadow: '0 0 20px rgba(255, 0, 60, 0.15)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              minWidth: 0,
            }}
          >
            <NightCityInteractiveMap
              onHover={playHoverSfx}
              onClickSFX={playClickSfx}
            />

            {/* Bottom Status Bar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 14px',
                borderTop: '1px solid var(--red-border)',
                background: 'rgba(10, 10, 15, 0.95)',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                color: 'var(--red-bright)',
                letterSpacing: '1px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>CYBERPUNK RED</span>
                <span>//</span>
                <span>NIGHT CITY ATLAS</span>
                <span>//</span>
                <span style={{ color: '#00f0ff' }}>MAPGENIE 4K TILE FEED</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span style={{ color: '#00ff66' }}>● ONLINE</span>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
