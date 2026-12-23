import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface MobileNavContextValue {
  isMobileNavOpen: boolean;
  hasCampaignDrawer: boolean;
  openMobileNav: () => void;
  closeMobileNav: () => void;
  toggleMobileNav: () => void;
}

const MobileNavContext = createContext<MobileNavContextValue>({
  isMobileNavOpen: false,
  hasCampaignDrawer: false,
  openMobileNav: () => {},
  closeMobileNav: () => {},
  toggleMobileNav: () => {},
});

interface MobileNavProviderProps {
  currentPage: string;
  hasCampaignDrawer: boolean;
  children: React.ReactNode;
}

export const MobileNavProvider: React.FC<MobileNavProviderProps> = ({
  currentPage,
  hasCampaignDrawer,
  children,
}) => {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);

  const openMobileNav = useCallback(() => {
    if (hasCampaignDrawer) setIsMobileNavOpen(true);
  }, [hasCampaignDrawer]);

  const closeMobileNav = useCallback(() => {
    setIsMobileNavOpen(false);
  }, []);

  const toggleMobileNav = useCallback(() => {
    if (!hasCampaignDrawer) return;
    setIsMobileNavOpen((prev) => !prev);
  }, [hasCampaignDrawer]);

  // Auto-close mobile drawer on route transitions or campaign exit
  useEffect(() => {
    setIsMobileNavOpen(false);
  }, [currentPage, hasCampaignDrawer]);

  // Lock background scroll while drawer is open and support Escape dismissal
  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (isMobileNavOpen) {
      document.body.classList.add('cyber-modal-open');
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setIsMobileNavOpen(false);
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => {
        document.body.classList.remove('cyber-modal-open');
        window.removeEventListener('keydown', onKeyDown);
      };
    }
    document.body.classList.remove('cyber-modal-open');
    return undefined;
  }, [isMobileNavOpen]);

  return (
    <MobileNavContext.Provider
      value={{
        isMobileNavOpen,
        hasCampaignDrawer,
        openMobileNav,
        closeMobileNav,
        toggleMobileNav,
      }}
    >
      {children}
    </MobileNavContext.Provider>
  );
};

export const useMobileNav = (): MobileNavContextValue => useContext(MobileNavContext);
