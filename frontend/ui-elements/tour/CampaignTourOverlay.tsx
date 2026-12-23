import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  CampaignTourStep,
  GM_TOUR_STEPS,
  PLAYER_TOUR_STEPS,
} from '../../utils/campaignTourData';

interface CampaignTourOverlayProps {
  currentPage: string;
  onNavigate: (routeId: string) => void;
}

interface TargetRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export const CampaignTourOverlay: React.FC<CampaignTourOverlayProps> = ({
  currentPage,
  onNavigate,
}) => {
  const { user } = useAuth();
  const {
    activeCampaign,
    activeRole,
    tourProgress,
    isTourOpen,
    isTourLoading,
    isLoadingActiveCharacter,
    isLoadingPlayerCharacters,
    playerAccessState,
    setGmRosterInitialTab,
    advanceTourStep,
    skipAllTour,
  } = useCampaign();

  const steps: CampaignTourStep[] = useMemo(
    () => (activeRole === 'gm' ? GM_TOUR_STEPS : PLAYER_TOUR_STEPS),
    [activeRole]
  );

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);
  const [isBusy, setIsBusy] = useState<boolean>(false);

  // Sync step index cleanly when saved tour progress loads / resets
  useEffect(() => {
    if (!tourProgress) return;
    const bounded = Math.min(Math.max(0, tourProgress.currentStep), Math.max(0, steps.length - 1));
    setStepIndex(bounded);
  }, [tourProgress?.currentStep, tourProgress?.campaignId, steps.length]);

  const currentStep = steps[stepIndex] ?? steps[0];
  const isLockedForPlayer = Boolean(
    activeRole === 'player' &&
      currentStep?.requiresCharacterForPlayer &&
      !playerAccessState.hasCharacters
  );

  // Navigate to step's route if needed (strictly respecting Player lock restrictions!)
  useEffect(() => {
    if (!isTourOpen || !activeCampaign || !currentStep) return;
    if (activeRole === 'player' && currentStep.requiresCharacterForPlayer && !playerAccessState.hasCharacters) {
      return;
    }
    if (activeRole === 'gm' && currentStep.gmRosterTab) {
      setGmRosterInitialTab(currentStep.gmRosterTab);
    }
    if (currentStep.route && currentPage !== currentStep.route) {
      onNavigate(currentStep.route);
    }
  }, [
    activeCampaign?.id,
    activeRole,
    currentPage,
    currentStep,
    isTourOpen,
    onNavigate,
    playerAccessState.hasCharacters,
    setGmRosterInitialTab,
  ]);

  // Measure target spotlight element with retries across route transitions
  useLayoutEffect(() => {
    if (!isTourOpen || !currentStep) {
      setTargetRect(null);
      return;
    }

    let cancelled = false;
    const measure = () => {
      if (cancelled) return;
      const el =
        (document.querySelector(currentStep.targetSelector) as HTMLElement | null) ||
        (currentStep.fallbackSelector
          ? (document.querySelector(currentStep.fallbackSelector) as HTMLElement | null)
          : null);

      if (!el) {
        setTargetRect(null);
        return;
      }

      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) {
        setTargetRect(null);
        return;
      }

      if (rect.top < 20 || rect.bottom > window.innerHeight - 20) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
      }

      setTargetRect({
        top: Math.max(4, rect.top - 6),
        left: Math.max(4, rect.left - 6),
        width: Math.min(window.innerWidth - 8, rect.width + 12),
        height: Math.min(window.innerHeight - 8, rect.height + 12),
      });
    };

    measure();
    const t1 = setTimeout(measure, 120);
    const t2 = setTimeout(measure, 360);
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);

    return () => {
      cancelled = true;
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [isTourOpen, stepIndex, currentPage, currentStep]);

  if (
    !user ||
    user.isGuest ||
    !activeCampaign ||
    !activeRole ||
    !isTourOpen ||
    isTourLoading ||
    isLoadingActiveCharacter ||
    isLoadingPlayerCharacters ||
    !currentStep
  ) {
    return null;
  }

  const handleNext = async () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      const next = stepIndex + 1;
      await advanceTourStep(next, stepIndex, steps.length);
      if (next < steps.length) {
        setStepIndex(next);
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleSkipAll = async () => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await skipAllTour(stepIndex);
    } finally {
      setIsBusy(false);
    }
  };

  // Compute responsive tooltip position anchored near spotlight or centered on compact screens
  const cardStyle: React.CSSProperties = (() => {
    const isNarrow = typeof window !== 'undefined' && window.innerWidth < 760;
    if (!targetRect || isNarrow) {
      return {
        position: 'fixed',
        left: '50%',
        bottom: isNarrow ? 'calc(70px + var(--safe-bottom, 0px))' : '50%',
        transform: isNarrow ? 'translateX(-50%)' : 'translate(-50%, 50%)',
        width: 'min(440px, calc(100vw - 20px))',
        maxHeight: 'calc(100dvh - 100px)',
        overflowY: 'auto',
      };
    }

    const spaceBelow = window.innerHeight - (targetRect.top + targetRect.height);
    const spaceRight = window.innerWidth - (targetRect.left + targetRect.width);
    const preferRight = spaceRight >= 410 && targetRect.left < 360;

    if (preferRight) {
      return {
        position: 'fixed',
        top: `${Math.min(Math.max(16, targetRect.top), window.innerHeight - 280)}px`,
        left: `${Math.min(targetRect.left + targetRect.width + 16, window.innerWidth - 430)}px`,
        width: 'min(410px, calc(100vw - 24px))',
      };
    }

    if (spaceBelow >= 240) {
      return {
        position: 'fixed',
        top: `${targetRect.top + targetRect.height + 14}px`,
        left: `${Math.min(Math.max(16, targetRect.left), window.innerWidth - 440)}px`,
        width: 'min(420px, calc(100vw - 24px))',
      };
    }

    return {
      position: 'fixed',
      bottom: `${Math.max(16, window.innerHeight - targetRect.top + 14)}px`,
      left: `${Math.min(Math.max(16, targetRect.left), window.innerWidth - 440)}px`,
      width: 'min(420px, calc(100vw - 24px))',
    };
  })();

  const isLastStep = stepIndex >= steps.length - 1;
  const accent = activeRole === 'gm' ? 'var(--red-neon)' : '#00f0ff';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Campaign Tour: ${currentStep.title}`}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9990,
        pointerEvents: 'auto',
      }}
    >
      {/* Dimmed Backdrop / Spotlight Cutout */}
      {targetRect ? (
        <div
          style={{
            position: 'fixed',
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            border: `2px solid ${accent}`,
            boxShadow: `0 0 0 9999px rgba(4, 4, 10, 0.78), 0 0 22px ${accent}`,
            pointerEvents: 'none',
            transition: 'all 0.22s ease',
          }}
        />
      ) : (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(4, 4, 10, 0.8)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Explanatory Cyberpunk Popup */}
      <div
        style={{
          ...cardStyle,
          zIndex: 9992,
          background: 'rgba(9, 9, 16, 0.98)',
          border: `1.5px solid ${accent}`,
          boxShadow: '0 0 30px rgba(0, 0, 0, 0.85)',
          padding: '18px 20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          clipPath: 'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 0 100%)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 800,
              color: accent,
              letterSpacing: '1.2px',
            }}
          >
            {activeRole === 'gm' ? 'GM CAMPAIGN TOUR' : 'OPERATIVE TOUR'} // STEP {stepIndex + 1} OF{' '}
            {steps.length}
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#9c9cb4' }}>
            {Math.round(((stepIndex + 1) / steps.length) * 100)}%
          </span>
        </div>

        {/* Progress Bar */}
        <div style={{ width: '100%', height: '4px', background: 'rgba(255,255,255,0.12)' }}>
          <div
            style={{
              width: `${((stepIndex + 1) / steps.length) * 100}%`,
              height: '100%',
              background: accent,
              transition: 'width 0.2s ease',
            }}
          />
        </div>

        <h3
          style={{
            margin: '2px 0 0 0',
            fontFamily: 'var(--font-display)',
            fontSize: '20px',
            color: '#ffffff',
            letterSpacing: '0.8px',
          }}
        >
          {currentStep.title}
        </h3>

        {isLockedForPlayer && (
          <div
            style={{
              background: 'rgba(255, 183, 0, 0.14)',
              border: '1px solid rgba(255, 183, 0, 0.5)',
              color: '#ffd27d',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              padding: '6px 9px',
            }}
          >
            🔒 LOCKED UNTIL FIRST CHARACTER IS CREATED
          </div>
        )}

        <p
          style={{
            margin: 0,
            fontFamily: 'var(--font-body)',
            fontSize: '14.5px',
            lineHeight: 1.5,
            color: '#d4d4e6',
          }}
        >
          {isLockedForPlayer && currentStep.lockedDescription
            ? currentStep.lockedDescription
            : currentStep.description}
        </p>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            marginTop: '6px',
            flexWrap: 'wrap',
          }}
        >
          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleSkipAll()}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.28)',
              color: '#b8b8cb',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              fontWeight: 700,
              padding: '8px 13px',
              cursor: isBusy ? 'wait' : 'pointer',
            }}
          >
            SKIP ALL
          </button>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => void handleNext()}
            style={{
              background: activeRole === 'gm' ? 'var(--red-neon)' : '#00f0ff',
              border: `1px solid ${activeRole === 'gm' ? 'var(--accent-highlight)' : '#80f8ff'}`,
              color: activeRole === 'gm' ? '#ffffff' : '#05050a',
              fontFamily: 'var(--font-display)',
              fontSize: '13px',
              fontWeight: 900,
              letterSpacing: '1px',
              padding: '8px 18px',
              cursor: isBusy ? 'wait' : 'pointer',
            }}
          >
            {isLastStep ? 'FINISH TOUR ✓' : 'NEXT STEP →'}
          </button>
        </div>
      </div>
    </div>
  );
};
