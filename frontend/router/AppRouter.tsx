import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../backend/auth/AuthContext';
import { useCampaign } from '../../backend/campaigns/CampaignContext';
import { Scanlines } from '../ui-elements/cyber-decorations/Scanlines';
import { Vignette } from '../ui-elements/cyber-decorations/Vignette';
import { GlobalAuthenticatedNavbar } from '../ui-elements/navigation/GlobalAuthenticatedNavbar';
import { CharacterBreadcrumbs } from '../ui-elements/navigation/CharacterBreadcrumbs';
import { MobileNavProvider } from '../ui-elements/navigation/MobileNavContext';
import { MobileNavDrawer } from '../ui-elements/navigation/MobileNavDrawer';
import { MobileQuickBar } from '../ui-elements/navigation/MobileQuickBar';
import { CampaignTourOverlay } from '../ui-elements/tour/CampaignTourOverlay';

const LandingPage = React.lazy(() =>
  import('../pages/00-landing-page/LandingPage').then((module) => ({ default: module.LandingPage }))
);
const CampaignDashboardPage = React.lazy(() =>
  import('../pages/00-campaign-dashboard/CampaignDashboardPage').then((module) => ({
    default: module.CampaignDashboardPage,
  }))
);
const GeneralInformationPage = React.lazy(() =>
  import('../pages/01-general-information/GeneralInformationPage').then((module) => ({
    default: module.GeneralInformationPage,
  }))
);
const NightCityDatabasePage = React.lazy(() =>
  import('../pages/01-general-information/NightCityDatabasePage').then((module) => ({
    default: module.NightCityDatabasePage,
  }))
);
const CharacterCreatorPage = React.lazy(() =>
  import('../pages/02-character-creator/CharacterCreatorPage').then((module) => ({
    default: module.CharacterCreatorPage,
  }))
);
const NightCityMapPage = React.lazy(() =>
  import('../pages/03-night-city-map/NightCityMapPage').then((module) => ({
    default: module.NightCityMapPage,
  }))
);
const FactionsPage = React.lazy(() =>
  import('../pages/04-factions/FactionsPage').then((module) => ({ default: module.FactionsPage }))
);
const InventoryManagerPage = React.lazy(() =>
  import('../pages/05-inventory-manager/InventoryManagerPage').then((module) => ({
    default: module.InventoryManagerPage,
  }))
);
const WeaponStashPage = React.lazy(() =>
  import('../pages/06-weapon-stash/WeaponStashPage').then((module) => ({
    default: module.WeaponStashPage,
  }))
);
const TwentyFourHourMarketPage = React.lazy(() =>
  import('../pages/07-marketplace/TwentyFourHourMarketPage').then((module) => ({
    default: module.TwentyFourHourMarketPage,
  }))
);
const MarketplacePage = React.lazy(() =>
  import('../pages/07-marketplace/MarketplacePage').then((module) => ({
    default: module.MarketplacePage,
  }))
);
const PlayerCharactersPage = React.lazy(() =>
  import('../pages/08-player-characters/PlayerCharactersPage').then((module) => ({
    default: module.PlayerCharactersPage,
  }))
);
const CharacterOverviewPage = React.lazy(() =>
  import('../pages/08-player-characters/CharacterOverviewPage').then((module) => ({
    default: module.CharacterOverviewPage,
  }))
);
const CharacterSheetPage = React.lazy(() =>
  import('../pages/08-player-characters/CharacterSheetPage').then((module) => ({
    default: module.CharacterSheetPage,
  }))
);
const CharacterProgressionPage = React.lazy(() =>
  import('../pages/08-player-characters/CharacterProgressionPage').then((module) => ({
    default: module.CharacterProgressionPage,
  }))
);
const GmRosterPage = React.lazy(() =>
  import('../pages/09-gm-roster/GmRosterPage').then((module) => ({ default: module.GmRosterPage }))
);
const CyberneticsPage = React.lazy(() =>
  import('../pages/10-cybernetics/CyberneticsPage').then((module) => ({
    default: module.CyberneticsPage,
  }))
);
const PlayerSettingsPage = React.lazy(() =>
  import('../pages/11-settings/PlayerSettingsPage').then((module) => ({
    default: module.PlayerSettingsPage,
  }))
);
const DowntimePage = React.lazy(() =>
  import('../pages/12-downtime/DowntimePage').then((module) => ({ default: module.DowntimePage }))
);
const TraumaTeamPage = React.lazy(() =>
  import('../pages/13-trauma-team/TraumaTeamPage').then((module) => ({
    default: module.TraumaTeamPage,
  }))
);
const VehiclesLifestylePage = React.lazy(() =>
  import('../pages/14-vehicles-lifestyle/VehiclesLifestylePage').then((module) => ({
    default: module.VehiclesLifestylePage,
  }))
);
const PlayerTradingPage = React.lazy(() =>
  import('../pages/15-player-trading/PlayerTradingPage').then((module) => ({
    default: module.PlayerTradingPage,
  }))
);

const RouteLoadingFallback: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    style={{
      minHeight: '40vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: 'var(--red-bright)',
      fontFamily: 'var(--font-mono)',
      fontSize: '13px',
      letterSpacing: '2px',
      fontWeight: 700,
    }}
  >
    LOADING SUBSYSTEM...
  </div>
);

export type PageRoute =
  | 'home'
  | 'getting-started'
  | 'night-city-db'
  | 'character-creator'
  | 'character-overview'
  | 'character-sheet'
  | 'character-progression'
  | 'map'
  | 'inventory'
  | 'weapon-stash'
  | 'cybernetics'
  | 'marketplace'
  | 'factions'
  | 'player-characters'
  | 'gm-roster'
  | 'downtime'
  | 'trauma-team'
  | 'vehicles-lifestyle'
  | 'trading'
  | 'settings';

export const AppRouter: React.FC = () => {
  const { user, isLoading } = useAuth();
  const { activeCampaign, activeRole, activeEdition, setEditingCharacter } = useCampaign();
  const prevCampaignIdRef = useRef<string | null>(null);

  // Scope theme attribute strictly to active campaign and reset when leaving campaign or logging out
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (user && activeCampaign) {
      document.body.setAttribute('data-campaign-edition', activeEdition);
    } else {
      document.body.removeAttribute('data-campaign-edition');
    }
    return () => {
      document.body.removeAttribute('data-campaign-edition');
    };
  }, [activeCampaign?.id, activeEdition, user]);

  const [currentPage, setCurrentPage] = useState<PageRoute>(() => {
    if (window.location.hash === '#getting-started') return 'getting-started';
    if (window.location.hash === '#night-city-db') return 'night-city-db';
    if (window.location.hash === '#character-creator') return 'character-creator';
    if (window.location.hash === '#character-overview') return 'character-overview';
    if (window.location.hash === '#character-sheet') return 'character-sheet';
    if (window.location.hash === '#character-progression') return 'character-progression';
    if (window.location.hash === '#map') return 'map';
    if (window.location.hash === '#inventory') return 'inventory';
    if (window.location.hash === '#weapon-stash') return 'weapon-stash';
    if (window.location.hash === '#cybernetics') return 'cybernetics';
    if (window.location.hash === '#marketplace') return 'marketplace';
    if (window.location.hash === '#factions') return 'factions';
    if (window.location.hash === '#player-characters') return 'player-characters';
    if (window.location.hash === '#gm-roster') return 'gm-roster';
    if (window.location.hash === '#downtime') return 'downtime';
    if (window.location.hash === '#trauma-team') return 'trauma-team';
    if (window.location.hash === '#vehicles-lifestyle') return 'vehicles-lifestyle';
    if (window.location.hash === '#trading') return 'trading';
    if (window.location.hash === '#settings') return 'settings';
    return 'home';
  });

  // When switching/exiting campaigns, reset route back to 'home' so entering a new campaign starts cleanly
  useEffect(() => {
    const currentId = activeCampaign?.id ?? null;
    if (prevCampaignIdRef.current && !currentId) {
      setCurrentPage('home');
      window.location.hash = '#home';
    }
    prevCampaignIdRef.current = currentId;
  }, [activeCampaign?.id]);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#getting-started') {
        setCurrentPage('getting-started');
      } else if (window.location.hash === '#night-city-db') {
        setCurrentPage('night-city-db');
      } else if (window.location.hash === '#character-creator') {
        setCurrentPage('character-creator');
      } else if (window.location.hash === '#character-overview') {
        setCurrentPage('character-overview');
      } else if (window.location.hash === '#character-sheet') {
        setCurrentPage('character-sheet');
      } else if (window.location.hash === '#character-progression') {
        setCurrentPage('character-progression');
      } else if (window.location.hash === '#map') {
        setCurrentPage('map');
      } else if (window.location.hash === '#inventory') {
        setCurrentPage('inventory');
      } else if (window.location.hash === '#weapon-stash') {
        setCurrentPage('weapon-stash');
      } else if (window.location.hash === '#cybernetics') {
        setCurrentPage('cybernetics');
      } else if (window.location.hash === '#marketplace') {
        setCurrentPage('marketplace');
      } else if (window.location.hash === '#factions') {
        setCurrentPage('factions');
      } else if (window.location.hash === '#player-characters') {
        setCurrentPage('player-characters');
      } else if (window.location.hash === '#gm-roster') {
        setCurrentPage('gm-roster');
      } else if (window.location.hash === '#downtime') {
        setCurrentPage('downtime');
      } else if (window.location.hash === '#trauma-team') {
        setCurrentPage('trauma-team');
      } else if (window.location.hash === '#vehicles-lifestyle') {
        setCurrentPage('vehicles-lifestyle');
      } else if (window.location.hash === '#trading') {
        setCurrentPage('trading');
      } else if (window.location.hash === '#settings') {
        setCurrentPage('settings');
      } else {
        setCurrentPage('home');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (page: PageRoute) => {
    if (page === 'gm-roster' && activeCampaign && activeRole !== 'gm') {
      setCurrentPage('home');
      window.location.hash = '#home';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page === 'character-progression' && activeRole !== 'player') {
      setCurrentPage('home');
      window.location.hash = '#home';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (page !== 'character-creator') {
      setEditingCharacter(null);
    }
    setCurrentPage(page);
    window.location.hash = `#${page}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeCampaign && activeRole !== 'gm' && currentPage === 'gm-roster') {
      setCurrentPage('home');
      window.location.hash = '#home';
    }
  }, [activeCampaign?.id, activeRole, currentPage]);

  useEffect(() => {
    if (activeCampaign && activeRole !== 'player' && currentPage === 'character-progression') {
      setCurrentPage('home');
      window.location.hash = '#home';
    }
  }, [activeCampaign?.id, activeRole, currentPage]);

  const handleGenericNavigate = (targetId: string) => {
    if (targetId === 'getting-started') {
      navigateTo('getting-started');
    } else if (targetId === 'night-city-db') {
      navigateTo('night-city-db');
    } else if (targetId === 'factions') {
      navigateTo('factions');
    } else if (targetId === 'character' || targetId === 'character-creator') {
      navigateTo('character-creator');
    } else if (targetId === 'character-overview') {
      navigateTo('character-overview');
    } else if (targetId === 'character-sheet') {
      navigateTo('character-sheet');
    } else if (targetId === 'character-progression') {
      navigateTo('character-progression');
    } else if (targetId === 'map') {
      navigateTo('map');
    } else if (targetId === 'inventory') {
      navigateTo('inventory');
    } else if (targetId === 'weapons' || targetId === 'weapon-stash') {
      navigateTo('weapon-stash');
    } else if (targetId === 'cybernetics') {
      navigateTo('cybernetics');
    } else if (targetId === 'marketplace') {
      navigateTo('marketplace');
    } else if (targetId === 'player-characters') {
      navigateTo('player-characters');
    } else if (targetId === 'gm-roster') {
      navigateTo('gm-roster');
    } else if (targetId === 'downtime') {
      navigateTo('downtime');
    } else if (targetId === 'trauma-team') {
      navigateTo('trauma-team');
    } else if (targetId === 'vehicles-lifestyle' || targetId === 'vehicles') {
      navigateTo('vehicles-lifestyle');
    } else if (targetId === 'trading' || targetId === 'player-trading') {
      navigateTo('trading');
    } else if (targetId === 'settings') {
      navigateTo('settings');
    } else {
      navigateTo('home');
    }
  };

  // Loading state while checking authentication
  if (isLoading) {
    return (
      <div
        style={{
          minHeight: '100vh',
          width: '100%',
          backgroundColor: '#07070a',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--red-bright)',
          fontFamily: 'var(--font-mono)'
        }}
      >
        <div style={{ fontSize: '32px', marginBottom: '16px' }}>⚡</div>
        <div style={{ fontSize: '13px', letterSpacing: '2px', fontWeight: 700 }}>
          NETWATCH GATEWAY // VERIFYING NEURAL BIOMETRICS...
        </div>
      </div>
    );
  }

  // If unauthenticated, gate access with the Cyberpunk Landing Page
  if (!user) {
    return (
      <>
        <Scanlines />
        <Vignette />
        <React.Suspense fallback={<RouteLoadingFallback />}>
          <LandingPage onAuthenticated={() => navigateTo('home')} />
        </React.Suspense>
      </>
    );
  }

  // Stage 2: Authenticated users select or manage campaigns on the Campaign Dashboard
  if (!activeCampaign) {
    return (
      <div className="app-container">
        <Scanlines />
        <Vignette />
        <GlobalAuthenticatedNavbar onNavigate={handleGenericNavigate} />
        <React.Suspense fallback={<RouteLoadingFallback />}>
          <CampaignDashboardPage />
        </React.Suspense>
      </div>
    );
  }

  // Once a campaign is entered, render the existing campaign workspace pages
  return (
    <MobileNavProvider currentPage={currentPage} hasCampaignDrawer>
      <div className="app-container" data-campaign-edition={activeEdition}>
        {/* CRT Scanlines & Vignette Cyberpunk Atmosphere */}
        <Scanlines />
        <Vignette />
        <GlobalAuthenticatedNavbar onNavigate={handleGenericNavigate} />
        <CharacterBreadcrumbs
          currentPage={currentPage}
          onNavigate={handleGenericNavigate}
        />

        {/* Page Routing */}
        <React.Suspense fallback={<RouteLoadingFallback />}>
        {currentPage === 'factions' ? (
          <FactionsPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'night-city-db' ? (
          <NightCityDatabasePage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'character-creator' ? (
          <CharacterCreatorPage
            onNavigateHome={() => navigateTo('home')}
            onNavigateMap={() => navigateTo('map')}
            onNavigateTab={handleGenericNavigate}
          />
        ) : currentPage === 'character-overview' && activeRole === 'player' ? (
          <CharacterOverviewPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'character-sheet' && activeRole === 'player' ? (
          <CharacterSheetPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'character-progression' && activeRole === 'player' ? (
          <CharacterProgressionPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'map' ? (
          <NightCityMapPage
            onNavigateHome={() => navigateTo('home')}
            onNavigateCharacterCreator={() => navigateTo('character-creator')}
            onNavigateTab={handleGenericNavigate}
          />
        ) : currentPage === 'inventory' ? (
          <InventoryManagerPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'weapon-stash' ? (
          <WeaponStashPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'cybernetics' ? (
          <CyberneticsPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'marketplace' ? (
          activeEdition === 'cyberpunk_edgerunners_2070s' ? (
            <MarketplacePage onNavigate={handleGenericNavigate} />
          ) : (
            <TwentyFourHourMarketPage onNavigate={handleGenericNavigate} />
          )
        ) : currentPage === 'settings' ? (
          <PlayerSettingsPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'downtime' ? (
          <DowntimePage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'trauma-team' ? (
          <TraumaTeamPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'vehicles-lifestyle' ? (
          <VehiclesLifestylePage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'trading' ? (
          <PlayerTradingPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'player-characters' && activeRole === 'player' ? (
          <PlayerCharactersPage onNavigate={handleGenericNavigate} />
        ) : currentPage === 'gm-roster' && activeRole === 'gm' ? (
          <GmRosterPage onNavigate={handleGenericNavigate} />
        ) : (
          <GeneralInformationPage
            initialMode={currentPage === 'getting-started' ? 'getting-started' : 'home'}
            onNavigateTab={handleGenericNavigate}
            onNavigateFactions={() => navigateTo('factions')}
            onNavigateCharacterCreator={() => navigateTo('character-creator')}
            onNavigateMap={() => navigateTo('map')}
            onNavigateInventory={() => navigateTo('inventory')}
            onNavigateWeaponStash={() => navigateTo('weapon-stash')}
            onNavigateCybernetics={() => navigateTo('cybernetics')}
            onNavigateMarketplace={() => navigateTo('marketplace')}
            onNavigatePlayerCharacters={() => navigateTo('player-characters')}
            onNavigateGmRoster={() => navigateTo('gm-roster')}
            onNavigateDowntime={() => navigateTo('downtime')}
          />
        )}
      </React.Suspense>
      <MobileNavDrawer
        currentPage={currentPage}
        onNavigate={handleGenericNavigate}
      />
      <MobileQuickBar
        currentPage={currentPage}
        onNavigate={handleGenericNavigate}
      />
      <CampaignTourOverlay
        currentPage={currentPage}
        onNavigate={handleGenericNavigate}
      />
    </div>
    </MobileNavProvider>
  );
};
