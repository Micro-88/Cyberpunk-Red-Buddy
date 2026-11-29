import React, { useState } from 'react';
import { DashboardTemplate } from '../../components/templates/DashboardTemplate/DashboardTemplate';
import { HeaderBar } from '../../components/organisms/HeaderBar/HeaderBar';
import { SidebarNav } from '../../components/organisms/SidebarNav/SidebarNav';
import { HeroBanner } from '../../components/organisms/HeroBanner/HeroBanner';
import { QuickAccessPanel } from '../../components/organisms/QuickAccessPanel/QuickAccessPanel';
import { LatestUpdatesPanel } from '../../components/organisms/LatestUpdatesPanel/LatestUpdatesPanel';
import { BottomBar } from '../../components/organisms/BottomBar/BottomBar';
import { CyberModal } from '../../components/organisms/CyberModal/CyberModal';

import { navigationItems } from '../../data/navigationData';
import { quickAccessItems } from '../../data/quickAccessData';
import { updatesItems } from '../../data/updatesData';
import { modalDatabase } from '../../data/modalData';
import { useCyberAudio } from '../../hooks/useCyberAudio';
import {
  NavItemData,
  QuickAccessItemData,
  UpdateItemData
} from '../../types/cyberpunk';

interface HomePageProps {
  onNavigateCharacterCreator?: () => void;
  onNavigateMap?: () => void;
  onNavigateInventory?: () => void;
  onNavigateWeaponStash?: () => void;
  onNavigateMarketplace?: () => void;
  onNavigateFactions?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ 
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
  const handleUpdateSelect = (item: UpdateItemData, index: number) => {
    const updateDescriptions = [
      (
        <div>
          <p style={{ color: 'var(--red-bright)', marginBottom: '8px' }}>RELEASED: {item.date}</p>
          <p>
            Comprehensive manual on Netrunning interface capabilities, cyberdeck slot optimization,
            Black ICE encounters, virus injection protocols, and meat-space security breaches.
          </p>
          <div style={{ marginTop: '12px', padding: '10px', background: 'rgba(255, 0, 60, 0.08)', border: '1px solid var(--red-border)' }}>
            <strong>TACTICAL NOTE:</strong> Always keep an Armor program slotted when probing unmapped Arasaka architectures.
          </div>
        </div>
      ),
      (
        <div>
          <p style={{ color: 'var(--red-bright)', marginBottom: '8px' }}>RELEASED: {item.date}</p>
          <p>
            Upgraded high-resolution sector telemetry, gang territory overlays, security heatmaps, and travel times across Night City and the Combat Zones.
          </p>
        </div>
      ),
      (
        <div>
          <p style={{ color: 'var(--red-bright)', marginBottom: '8px' }}>RELEASED: {item.date}</p>
          <p>
            Intel Dossier on Morgan Blackhand's splinter cells. Known operants, high-threat weapons loadouts,
            and contracts across Heywood and the Combat Zones.
          </p>
        </div>
      ),
      (
        <div>
          <p style={{ color: 'var(--red-bright)', marginBottom: '8px' }}>RELEASED: {item.date}</p>
          <p>
            Updated official errata for automatic fire range DVs, critical injury treatment rolls,
            suppressive fire modifiers, and armor ablation calculations.
          </p>
        </div>
      ),
      (
        <div>
          <p style={{ color: 'var(--red-bright)', marginBottom: '8px' }}>RELEASED: {item.date}</p>
          <p>
            Gamemaster tactical guide for running multi-stage corporate heists, counter-surveillance grids,
            Trauma Team response timers, and extraction contingency planning.
          </p>
        </div>
      )
    ];

    openModal(
      `${item.title} [${item.date}]`,
      updateDescriptions[index] || <p>{item.title}</p>
    );
  };

  return (
    <>
      <DashboardTemplate
        header={
          <HeaderBar
            onLogoClick={handleLogoClick}
            onCrewClick={handleCrewClick}
            onHover={playHoverSfx}
            sfxEnabled={sfxEnabled}
            onToggleAudio={toggleAudio}
          />
        }
        sidebarLeft={
          <SidebarNav
            items={navigationItems}
            activeId={activeNavId}
            onSelect={handleNavSelect}
            onHover={playHoverSfx}
          />
        }
        centerContent={
          <>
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
          </>
        }
        footer={<BottomBar />}
      />

      <CyberModal
        isOpen={modalState.isOpen}
        title={modalState.title}
        onClose={closeModal}
        onHover={playHoverSfx}
      >
        {modalState.content}
      </CyberModal>
    </>
  );
};
