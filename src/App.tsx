import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage/LandingPage';
import { HomePage } from './pages/HomePage/HomePage';
import { CharacterCreatorPage } from './pages/CharacterCreatorPage/CharacterCreatorPage';
import { NightCityMapPage } from './pages/NightCityMapPage/NightCityMapPage';
import { InventoryManagerPage } from './pages/InventoryManagerPage/InventoryManagerPage';
import { WeaponStashPage } from './pages/WeaponStashPage/WeaponStashPage';
import { MarketplacePage } from './pages/MarketplacePage/MarketplacePage';
import { FactionsPage } from './pages/FactionsPage/FactionsPage';
import { Scanlines } from './components/atoms/Scanlines/Scanlines';
import { Vignette } from './components/atoms/Vignette/Vignette';

export type PageRoute = 'home' | 'character-creator' | 'map' | 'inventory' | 'weapon-stash' | 'marketplace' | 'factions';

const AppRouter: React.FC = () => {
  const { user, isLoading } = useAuth();

  const [currentPage, setCurrentPage] = useState<PageRoute>(() => {
    if (window.location.hash === '#character-creator') return 'character-creator';
    if (window.location.hash === '#map') return 'map';
    if (window.location.hash === '#inventory') return 'inventory';
    if (window.location.hash === '#weapon-stash') return 'weapon-stash';
    if (window.location.hash === '#marketplace') return 'marketplace';
    if (window.location.hash === '#factions') return 'factions';
    return 'home';
  });

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#character-creator') {
        setCurrentPage('character-creator');
      } else if (window.location.hash === '#map') {
        setCurrentPage('map');
      } else if (window.location.hash === '#inventory') {
        setCurrentPage('inventory');
      } else if (window.location.hash === '#weapon-stash') {
        setCurrentPage('weapon-stash');
      } else if (window.location.hash === '#marketplace') {
        setCurrentPage('marketplace');
      } else if (window.location.hash === '#factions') {
        setCurrentPage('factions');
      } else {
        setCurrentPage('home');
      }
    };

    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const navigateTo = (page: PageRoute) => {
    setCurrentPage(page);
    if (page === 'character-creator') {
      window.location.hash = '#character-creator';
    } else if (page === 'map') {
      window.location.hash = '#map';
    } else if (page === 'inventory') {
      window.location.hash = '#inventory';
    } else if (page === 'weapon-stash') {
      window.location.hash = '#weapon-stash';
    } else if (page === 'marketplace') {
      window.location.hash = '#marketplace';
    } else if (page === 'factions') {
      window.location.hash = '#factions';
    } else {
      window.location.hash = '#home';
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenericNavigate = (targetId: string) => {
    if (targetId === 'factions') {
      navigateTo('factions');
    } else if (targetId === 'character' || targetId === 'character-creator') {
      navigateTo('character-creator');
    } else if (targetId === 'map') {
      navigateTo('map');
    } else if (targetId === 'inventory') {
      navigateTo('inventory');
    } else if (targetId === 'weapons' || targetId === 'weapon-stash') {
      navigateTo('weapon-stash');
    } else if (targetId === 'marketplace') {
      navigateTo('marketplace');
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
        <LandingPage onAuthenticated={() => navigateTo('home')} />
      </>
    );
  }

  // Once authenticated, render dashboard pages
  return (
    <div className="app-container">
      {/* CRT Scanlines & Vignette Cyberpunk Atmosphere */}
      <Scanlines />
      <Vignette />

      {/* Page Routing */}
      {currentPage === 'factions' ? (
        <FactionsPage
          onNavigate={handleGenericNavigate}
        />
      ) : currentPage === 'character-creator' ? (
        <CharacterCreatorPage
          onNavigateHome={() => navigateTo('home')}
          onNavigateMap={() => navigateTo('map')}
          onNavigateTab={handleGenericNavigate}
        />
      ) : currentPage === 'map' ? (
        <NightCityMapPage
          onNavigateHome={() => navigateTo('home')}
          onNavigateCharacterCreator={() => navigateTo('character-creator')}
          onNavigateTab={handleGenericNavigate}
        />
      ) : currentPage === 'inventory' ? (
        <InventoryManagerPage
          onNavigate={handleGenericNavigate}
        />
      ) : currentPage === 'weapon-stash' ? (
        <WeaponStashPage
          onNavigate={handleGenericNavigate}
        />
      ) : currentPage === 'marketplace' ? (
        <MarketplacePage
          onNavigate={handleGenericNavigate}
        />
      ) : (
        <HomePage
          onNavigateFactions={() => navigateTo('factions')}
          onNavigateCharacterCreator={() => navigateTo('character-creator')}
          onNavigateMap={() => navigateTo('map')}
          onNavigateInventory={() => navigateTo('inventory')}
          onNavigateWeaponStash={() => navigateTo('weapon-stash')}
          onNavigateMarketplace={() => navigateTo('marketplace')}
        />
      )}
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppRouter />
    </AuthProvider>
  );
};

export default App;
