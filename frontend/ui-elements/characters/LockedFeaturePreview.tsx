import React from 'react';
import {
  LOCKED_FEATURE_COPY,
  LOCKED_FEATURE_TITLES,
  LockedFeatureKey,
} from '../../utils/playerOnboarding';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';

interface LockedFeaturePreviewProps {
  feature: LockedFeatureKey;
  onNavigate: (routeId: string) => void;
  onHover?: () => void;
  onClickSfx?: () => void;
}

export const LockedFeaturePreview: React.FC<LockedFeaturePreviewProps> = ({
  feature,
  onNavigate,
  onHover,
  onClickSfx,
}) => {
  const { setEditingCharacter } = useCampaign();
  const title = LOCKED_FEATURE_TITLES[feature];

  const previewHighlights: Record<LockedFeatureKey, string[]> = {
    'character-sheet': [
      'Full printable & interactive Cyberpunk RED Character Sheet',
      'Core 10 Stats, Derived HP/Armor/Humanity & Skill Totals',
      'Background Lifepaths, Friends, Enemies & Role Notes',
    ],
    inventory: [
      'Manage carried gear, armor, consumables, and Eurodollars (eb)',
      'Auto-sync equipment purchases directly from the Night City Marketplace',
      'Track encumbrance weights and equipped armor SP values',
    ],
    cybernetics: [
      'Install & manage cyberware across 12 Cyberpunk RED body architectures',
      'Live Humanity Loss tracking, Empathy penalties & Cyberpsychosis alerts',
      'Store removed cyberware in inventory or sell for 50% eb refund',
    ],
    weapons: [
      'Equip firearms & melee weapons, track ammo, ROF, and critical damage',
      'Customize attachments and view combat range DV breakdowns',
      'Automatically sync weapons purchased from the Marketplace',
    ],
  };

  return (
    <div
      style={{
        minHeight: '380px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '38px 26px',
        gap: '16px',
        background: 'linear-gradient(145deg, rgba(14, 14, 24, 0.94) 0%, rgba(8, 8, 14, 0.98) 100%)',
        border: '1.5px dashed var(--red-tint-border-strong)',
        boxShadow: 'inset 0 0 30px var(--red-tint-sm)',
        clipPath: 'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))',
      }}
    >
      <div
        style={{
          width: '58px',
          height: '58px',
          borderRadius: '50%',
          border: '2px solid rgba(255, 183, 0, 0.7)',
          background: 'rgba(255, 183, 0, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '26px',
        }}
      >
        🔒
      </div>

      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '11.5px',
          letterSpacing: '2px',
          color: '#ffb700',
          fontWeight: 800,
          textTransform: 'uppercase',
        }}
      >
        CHARACTER FEATURE LOCKED // PREVIEW MODE
      </span>

      <h2
        style={{
          fontFamily: 'var(--font-display)',
          fontSize: '24px',
          fontWeight: 900,
          color: '#ffffff',
          margin: 0,
          letterSpacing: '1.5px',
          textTransform: 'uppercase',
        }}
      >
        {title}
      </h2>

      <p
        style={{
          fontFamily: 'var(--font-body)',
          fontSize: '17px',
          color: '#d8d8ec',
          maxWidth: '560px',
          lineHeight: 1.55,
          margin: 0,
        }}
      >
        {LOCKED_FEATURE_COPY}
      </p>

      <div
        style={{
          width: '100%',
          maxWidth: '520px',
          background: 'rgba(6, 6, 12, 0.85)',
          border: '1px solid rgba(0, 240, 255, 0.25)',
          padding: '12px 16px',
          textAlign: 'left',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '10.5px',
            color: '#00f0ff',
            letterSpacing: '1.2px',
            fontWeight: 800,
          }}
        >
          UNLOCKED ONCE YOUR FIRST EDGERUNNER IS CREATED:
        </span>
        {previewHighlights[feature].map((line, i) => (
          <div
            key={i}
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '14.5px',
              color: '#b8b8cb',
              display: 'flex',
              gap: '8px',
            }}
          >
            <span style={{ color: 'var(--red-bright)' }}>▸</span>
            <span>{line}</span>
          </div>
        ))}
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '6px' }}>
        <button
          type="button"
          onClick={() => {
            onClickSfx?.();
            setEditingCharacter(null);
            onNavigate('character-creator');
          }}
          onMouseEnter={onHover}
          style={{
            background: 'linear-gradient(135deg, var(--red-neon) 0%, #990022 100%)',
            border: '1.5px solid var(--accent-highlight)',
            color: '#ffffff',
            fontFamily: 'var(--font-display)',
            fontSize: '14px',
            fontWeight: 800,
            padding: '11px 22px',
            cursor: 'pointer',
            letterSpacing: '1.3px',
            boxShadow: '0 0 16px var(--red-tint-border)',
          }}
        >
          + CREATE YOUR CHARACTER &rarr;
        </button>

        <button
          type="button"
          onClick={() => {
            onClickSfx?.();
            onNavigate('marketplace');
          }}
          onMouseEnter={onHover}
          style={{
            background: 'rgba(0, 240, 255, 0.1)',
            border: '1px solid #00f0ff',
            color: '#00f0ff',
            fontFamily: 'var(--font-mono)',
            fontSize: '12.5px',
            fontWeight: 700,
            padding: '11px 16px',
            cursor: 'pointer',
          }}
        >
          BROWSE MARKETPLACE
        </button>

        <button
          type="button"
          onClick={() => {
            onClickSfx?.();
            onNavigate('getting-started');
          }}
          onMouseEnter={onHover}
          style={{
            background: 'transparent',
            border: '1px solid rgba(255, 255, 255, 0.25)',
            color: '#d8d8ec',
            fontFamily: 'var(--font-mono)',
            fontSize: '12.5px',
            padding: '11px 16px',
            cursor: 'pointer',
          }}
        >
          GETTING STARTED
        </button>
      </div>
    </div>
  );
};
