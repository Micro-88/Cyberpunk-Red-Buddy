import React, { useState } from 'react';
import { HeaderBar } from '../../ui-elements/navigation/HeaderBar';
import { SidebarNav } from '../../ui-elements/navigation/SidebarNav';
import { BottomBar } from '../../ui-elements/navigation/BottomBar';
import { CyberModal } from '../../ui-elements/modals/CyberModal';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { navigationItems } from '../../ui-elements/navigation/navigationData';

import { HeroBanner } from './HeroBanner';
import { QuickAccessPanel } from './QuickAccess/QuickAccessPanel';
import { quickAccessItems } from './QuickAccess/quickAccessData';
import { LatestUpdatesPanel } from './LatestUpdates/LatestUpdatesPanel';
import { updatesItems } from './LatestUpdates/updatesData';
import { modalDatabase } from './KnowledgeModals/modalData';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { NavItemData, QuickAccessItemData, UpdateItemData } from '../../types/cyberpunk';

import './GeneralInformationPage.css';

interface GeneralInformationPageProps {
  onNavigateCharacterCreator?: () => void;
  onNavigateMap?: () => void;
  onNavigateInventory?: () => void;
  onNavigateWeaponStash?: () => void;
  onNavigateMarketplace?: () => void;
  onNavigateFactions?: () => void;
}

export const GeneralInformationPage: React.FC<GeneralInformationPageProps> = ({ 
  onNavigateCharacterCreator, 
  onNavigateMap,
  onNavigateInventory,
  onNavigateWeaponStash,
  onNavigateMarketplace,
  onNavigateFactions
}) => {
  const [activeNavId, setActiveNavId] = useState<string>('general');
  const [modalState, setModalState] = useState<{
    isOpen: boolean;
    title: string;
    content: React.ReactNode;
  }>({
    isOpen: false,
    title: '',
    content: null
  });

  const { sfxEnabled, toggleAudio, playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const openModal = (title: string, content: React.ReactNode) => {
    playModalSfx();
    setModalState({
      isOpen: true,
      title,
      content
    });
  };

  const closeModal = () => {
    playClickSfx();
    setModalState(prev => ({ ...prev, isOpen: false }));
  };

  // Nav item click
  const handleNavSelect = (item: NavItemData) => {
    setActiveNavId(item.id);
    playClickSfx();
    if (item.id === 'factions') {
      onNavigateFactions?.();
      return;
    }
    if (item.id === 'character') {
      onNavigateCharacterCreator?.();
      return;
    }
    if (item.id === 'map') {
      onNavigateMap?.();
      return;
    }
    if (item.id === 'inventory') {
      onNavigateInventory?.();
      return;
    }
    if (item.id === 'weapons') {
      onNavigateWeaponStash?.();
      return;
    }
    if (item.id === 'marketplace') {
      onNavigateMarketplace?.();
      return;
    }
    const key = item.modalKey || item.id;
    if (modalDatabase[key]) {
      openModal(modalDatabase[key].title, modalDatabase[key].content);
    } else {
      openModal(
        `${item.label} // ACCESSING DATABASE`,
        <p>Telemetry, tactical archives, and operational rules for {item.label}.</p>
      );
    }
  };

  // Logo click
  const handleLogoClick = () => {
    if (modalDatabase.about) {
      openModal(modalDatabase.about.title, modalDatabase.about.content);
    }
  };

  // Crew profile click
  const handleCrewClick = () => {
    if (modalDatabase.crew) {
      openModal(modalDatabase.crew.title, modalDatabase.crew.content);
    }
  };

  // Hero click
  const handleHeroClick = () => {
    if (modalDatabase.hero) {
      openModal(modalDatabase.hero.title, modalDatabase.hero.content);
    }
  };

  // Quick access item click
  const handleQuickAccessSelect = (item: QuickAccessItemData) => {
    const key = item.modalKey || item.id;
    if (modalDatabase[key]) {
      openModal(modalDatabase[key].title, modalDatabase[key].content);
    } else {
      openModal(
        `${item.title} // ARCHIVE`,
        <p>{item.description}</p>
      );
    }
  };

  // Updates item click
  const handleUpdateSelect = (item: UpdateItemData) => {
    openModal(
      `SYSTEM CHANGELOG // ${item.date}`,
      <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', color: '#eaeaf5', fontFamily: 'var(--font-body)' }}>
        <div
          style={{
            background: 'linear-gradient(90deg, rgba(255, 0, 60, 0.18) 0%, rgba(12, 12, 20, 0.95) 100%)',
            borderLeft: '5px solid var(--red-neon)',
            padding: '16px 20px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#00f0ff', letterSpacing: '1.5px', textTransform: 'uppercase' }}>
              DEPLOYMENT SUMMARY // POST-GITHUB LAUNCH
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', margin: '4px 0 0 0', color: '#ffffff', letterSpacing: '1px' }}>
              {item.title}
            </h2>
          </div>
          <span
            style={{
              background: 'var(--red-neon)',
              color: '#fff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              fontWeight: 900,
              padding: '4px 10px',
              clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)'
            }}
          >
            V1.5 LIVE BUILD
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          {/* Feature 1: Supabase Backend */}
          <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid rgba(0, 240, 255, 0.35)', padding: '16px', borderLeft: '3px solid #00f0ff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ fontSize: '18px' }}>🔐</span>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#00f0ff', margin: 0 }}>
                SUPABASE AUTH &amp; BACKEND
              </h4>
            </div>
            <p style={{ margin: 0, fontSize: '15px', color: '#c5c5dc', lineHeight: 1.55 }}>
              Integrated cloud authentication with Supabase GoTrue engine. Added cybernetic terminal Landing Page supporting operative registration, secure passcode hashing, session persistence, and instant guest bypass.
            </p>
          </div>

          {/* Feature 2: Factions & Gangs */}
          <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid rgba(255, 0, 60, 0.35)', padding: '16px', borderLeft: '3px solid var(--red-neon)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ fontSize: '18px' }}>🏢</span>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: 'var(--red-bright)', margin: 0 }}>
                FACTIONS &amp; MEGACORP DOSSIERS
              </h4>
            </div>
            <p style={{ margin: 0, fontSize: '15px', color: '#c5c5dc', lineHeight: 1.55 }}>
              Dedicated intel workstation with tabbed archives for 8 major Megacorporations (Arasaka, Militech, Kang Tao, Petrochem, etc.) and 10 Night City street gangs (Maelstrom, Valentinos, Tyger Claws, etc.), including threat levels and territories.
            </p>
          </div>

          {/* Feature 3: Inventory & Weapon Stash */}
          <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid rgba(255, 183, 0, 0.35)', padding: '16px', borderLeft: '3px solid #ffb700' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ fontSize: '18px' }}>🎒</span>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#ffb700', margin: 0 }}>
                INVENTORY &amp; WEAPONS WORKSTATION
              </h4>
            </div>
            <p style={{ margin: 0, fontSize: '15px', color: '#c5c5dc', lineHeight: 1.55 }}>
              Full equipment management suites based on official UI blueprints: tactical armor slots, carried gear encumbrance, weapon rate-of-fire (ROF), damage dice, attachment slots, and ammo counters.
            </p>
          </div>

          {/* Feature 4: Marketplace */}
          <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid rgba(0, 240, 255, 0.35)', padding: '16px', borderLeft: '3px solid #00f0ff' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ fontSize: '18px' }}>🛒</span>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#00f0ff', margin: 0 }}>
                NIGHT CITY MARKETPLACE
              </h4>
            </div>
            <p style={{ margin: 0, fontSize: '15px', color: '#c5c5dc', lineHeight: 1.55 }}>
              New street merchant catalog in the sidebar. Search and purchase weapons, armor, cyberware, and survival gear priced in Eurodollars (eb) directly into character inventory.
            </p>
          </div>

          {/* Feature 5: Rules & FNFF Combat */}
          <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid rgba(255, 0, 60, 0.35)', padding: '16px', borderLeft: '3px solid var(--red-neon)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ fontSize: '18px' }}>⚔️</span>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: 'var(--red-bright)', margin: 0 }}>
                FNFF COMBAT &amp; TABLETOP RULES
              </h4>
            </div>
            <p style={{ margin: 0, fontSize: '15px', color: '#c5c5dc', lineHeight: 1.55 }}>
              Interactive Friday Night Firefight mechanics: Range DV calculations, Action economy, Armor ablation rules, Critical injury table, and interactive D10 lifepath dice generators.
            </p>
          </div>

          {/* Feature 6: Responsive UI & 15-20px Fonts */}
          <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid rgba(255, 183, 0, 0.35)', padding: '16px', borderLeft: '3px solid #ffb700' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ fontSize: '18px' }}>🖥️</span>
              <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#ffb700', margin: 0 }}>
                RESPONSIVE UI &amp; ERGONOMIC FONTS
              </h4>
            </div>
            <p style={{ margin: 0, fontSize: '15px', color: '#c5c5dc', lineHeight: 1.55 }}>
              Full UI overhaul eliminating dead zones and tiny text: upgraded baseline typography to 15px–20px and introduced adaptive multi-monitor grids spanning 4K, 1440p, 1080p, and laptops.
            </p>
          </div>
        </div>

        <div
          style={{
            background: 'rgba(255, 0, 60, 0.08)',
            border: '1px solid rgba(255, 0, 60, 0.35)',
            padding: '12px 18px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px'
          }}
        >
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14.5px', color: '#e0e0f0' }}>
            All systems verified and synced with live backend. Ready for tabletop session play.
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13.5px', color: 'var(--red-bright)', fontWeight: 800 }}>
            STATUS: 100% OPERATIONAL
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="dashboard-outer-container">
      <div className="dashboard-cyber-frame">
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <HeaderBar
          onLogoClick={handleLogoClick}
          onCrewClick={handleCrewClick}
          onHover={playHoverSfx}
          sfxEnabled={sfxEnabled}
          onToggleAudio={toggleAudio}
        />

        <main className="dashboard-main-grid">
          <aside className="dashboard-sidebar-left">
            <SidebarNav
              items={navigationItems}
              activeId={activeNavId}
              onSelect={handleNavSelect}
              onHover={playHoverSfx}
            />
          </aside>

          <section className="dashboard-center-content">
            <HeroBanner onClick={handleHeroClick} onHover={playHoverSfx} />
            <div className="dashboard-middle-grid">
              <QuickAccessPanel
                items={quickAccessItems}
                onSelect={handleQuickAccessSelect}
                onHover={playHoverSfx}
              />
              <LatestUpdatesPanel
                items={updatesItems}
                onSelect={handleUpdateSelect}
                onHover={playHoverSfx}
              />
            </div>
          </section>
        </main>

        <BottomBar />
      </div>

      <CyberModal
        isOpen={modalState.isOpen}
        title={modalState.title}
        onClose={closeModal}
        onHover={playHoverSfx}
      >
        {modalState.content}
      </CyberModal>
    </div>
  );
};
