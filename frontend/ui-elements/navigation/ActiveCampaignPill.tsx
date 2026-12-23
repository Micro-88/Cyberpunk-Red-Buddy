import React from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';

interface ActiveCampaignPillProps {
  onHover?: () => void;
  onClickSfx?: () => void;
  compact?: boolean;
  isInGlobalNavbar?: boolean;
}

export const ActiveCampaignPill: React.FC<ActiveCampaignPillProps> = ({
  onHover,
  onClickSfx,
  compact = false,
  isInGlobalNavbar = false,
}) => {
  const { activeCampaign, activeRole, exitCampaign } = useCampaign();

  if (!activeCampaign || !isInGlobalNavbar) return null;

  const isGm = activeRole === 'gm';

  if (compact) {
    return (
      <div
        className="global-nav-campaign-pill"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'rgba(12, 12, 20, 0.9)',
          border: `1px solid ${isGm ? 'var(--red-tint-border-strong)' : 'rgba(0, 240, 255, 0.45)'}`,
          padding: '4px 10px',
          fontFamily: 'var(--font-mono)',
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', maxWidth: '170px', minWidth: 0 }}>
          <span
            style={{
              fontSize: '9px',
              letterSpacing: '1px',
              color: isGm ? 'var(--red-neon)' : '#00f0ff',
              fontWeight: 800,
            }}
          >
            {isGm ? '★ GM // ACTIVE GAME' : '◈ PLAYER // ACTIVE GAME'}
          </span>
          <span
            style={{
              fontSize: '12px',
              color: '#ffffff',
              fontWeight: 700,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={activeCampaign.name}
          >
            {activeCampaign.name}
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            onClickSfx?.();
            exitCampaign();
          }}
          onMouseEnter={onHover}
          title="Return to Campaign Dashboard"
          style={{
            background: 'var(--red-tint-sm)',
            border: '1px solid var(--red-tint-border-strong)',
            color: 'var(--accent-label)',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            fontWeight: 700,
            padding: '4px 8px',
            cursor: 'pointer',
            letterSpacing: '0.8px',
            whiteSpace: 'nowrap',
          }}
        >
          CAMPAIGNS
        </button>
      </div>
    );
  }

  return (
    <div
      style={{
        background: 'rgba(12, 12, 20, 0.92)',
        border: `1px solid ${isGm ? 'var(--red-tint-border-strong)' : 'rgba(0, 240, 255, 0.45)'}`,
        padding: '10px 12px',
        fontFamily: 'var(--font-mono)',
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        boxShadow: isGm
          ? '0 0 12px var(--red-glow-soft)'
          : '0 0 12px rgba(0, 240, 255, 0.12)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
        <span
          style={{
            fontSize: '10px',
            color: '#8f8fa8',
            letterSpacing: '1px',
          }}
        >
          ACTIVE CAMPAIGN
        </span>
        <span
          style={{
            fontSize: '10px',
            fontWeight: 800,
            letterSpacing: '1px',
            padding: '2px 6px',
            background: isGm ? 'var(--red-tint-md)' : 'rgba(0, 240, 255, 0.14)',
            border: `1px solid ${isGm ? 'var(--red-neon)' : '#00f0ff'}`,
            color: isGm ? 'var(--accent-highlight)' : '#00f0ff',
          }}
        >
          {isGm ? 'GAME MASTER' : 'PLAYER'}
        </span>
      </div>

      <div
        style={{
          fontSize: '13.5px',
          fontWeight: 700,
          color: '#ffffff',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
        title={activeCampaign.name}
      >
        {activeCampaign.name}
      </div>

      <button
        type="button"
        onClick={() => {
          onClickSfx?.();
          exitCampaign();
        }}
        onMouseEnter={onHover}
        style={{
          width: '100%',
          background: 'var(--red-tint-sm)',
          border: '1px solid var(--red-tint-border)',
          color: 'var(--accent-label)',
          fontFamily: 'var(--font-mono)',
          fontSize: '11.5px',
          fontWeight: 700,
          padding: '6px 8px',
          cursor: 'pointer',
          letterSpacing: '1px',
          textAlign: 'center',
        }}
      >
        ⇄ SWITCH CAMPAIGN
      </button>
    </div>
  );
};
