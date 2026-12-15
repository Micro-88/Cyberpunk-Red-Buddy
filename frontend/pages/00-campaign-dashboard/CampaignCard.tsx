import React, { useState } from 'react';
import { CampaignSummary } from '../../types/campaign';
import { CAMPAIGN_EDITION_CONFIG } from '../../utils/campaignEdition';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';

interface CampaignCardProps {
  campaign: CampaignSummary;
  onEnter: (campaign: CampaignSummary) => void;
  onHover?: () => void;
  onClickSfx?: () => void;
}

function formatDateLabel(isoString: string | null): string | null {
  if (!isoString) return null;
  const parsed = Date.parse(isoString);
  if (Number.isNaN(parsed)) return null;
  return new Date(parsed).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).toUpperCase();
}

export const CampaignCard: React.FC<CampaignCardProps> = ({
  campaign,
  onEnter,
  onHover,
  onClickSfx,
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const isGm = campaign.role === 'gm';
  const createdLabel = formatDateLabel(campaign.createdAt);

  const handleCopyInvite = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!campaign.joinCode) return;
    onClickSfx?.();
    try {
      await navigator.clipboard.writeText(campaign.joinCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <article
      onMouseEnter={() => {
        setIsHovered(true);
        onHover?.();
      }}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'relative',
        background: isHovered
          ? 'linear-gradient(160deg, rgba(22, 10, 16, 0.96) 0%, rgba(10, 10, 16, 0.98) 100%)'
          : 'rgba(11, 11, 17, 0.92)',
        border: `1.5px solid ${
          isHovered
            ? isGm
              ? '#ff1f44'
              : '#00f0ff'
            : isGm
            ? 'rgba(216, 17, 36, 0.55)'
            : 'rgba(0, 240, 255, 0.35)'
        }`,
        boxShadow: isHovered
          ? isGm
            ? '0 0 26px rgba(255, 0, 60, 0.3), inset 0 0 22px rgba(255, 0, 60, 0.08)'
            : '0 0 24px rgba(0, 240, 255, 0.2), inset 0 0 20px rgba(0, 240, 255, 0.06)'
          : '0 0 14px rgba(0, 0, 0, 0.65)',
        clipPath:
          'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))',
        padding: '22px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '16px',
        transition: 'all 0.2s ease',
      }}
    >
      <CyberCorner position="tl" />
      <CyberCorner position="br" />

      {/* Top Metadata Row: Role Badge + Date */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                fontWeight: 800,
                letterSpacing: '1.5px',
                padding: '4px 10px',
                background: isGm ? 'rgba(255, 0, 60, 0.2)' : 'rgba(0, 240, 255, 0.14)',
                border: `1px solid ${isGm ? 'var(--red-neon)' : '#00f0ff'}`,
                color: isGm ? '#ff4d6d' : '#00f0ff',
                boxShadow: isGm
                  ? '0 0 10px rgba(255, 0, 60, 0.25)'
                  : '0 0 10px rgba(0, 240, 255, 0.2)',
              }}
            >
              {isGm ? '★ GAME MASTER' : '◈ PLAYER'}
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10.5px',
                fontWeight: 800,
                padding: '3px 8px',
                background:
                  campaign.edition === 'cyberpunk_edgerunners_2070s'
                    ? 'rgba(252, 238, 9, 0.14)'
                    : 'rgba(255, 255, 255, 0.06)',
                border: `1px solid ${
                  campaign.edition === 'cyberpunk_edgerunners_2070s'
                    ? '#fcee09'
                    : 'rgba(255,255,255,0.22)'
                }`,
                color:
                  campaign.edition === 'cyberpunk_edgerunners_2070s'
                    ? '#fcee09'
                    : '#d0d0e4',
              }}
            >
              {CAMPAIGN_EDITION_CONFIG[campaign.edition].shortLabel}
            </span>
          </div>

          {createdLabel && (
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                color: '#8f8fa8',
                letterSpacing: '1px',
              }}
            >
              EST. {createdLabel}
            </span>
          )}
        </div>

        {/* Campaign Title */}
        <h3
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '21px',
            fontWeight: 800,
            color: '#ffffff',
            letterSpacing: '1.2px',
            margin: 0,
            textTransform: 'uppercase',
            lineHeight: 1.25,
            wordBreak: 'break-word',
          }}
        >
          {campaign.name}
        </h3>

        {/* Campaign Description */}
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: '16px',
            color: campaign.description ? '#c8c8dc' : '#7b7b94',
            fontStyle: campaign.description ? 'normal' : 'italic',
            lineHeight: 1.55,
            margin: 0,
            minHeight: '48px',
          }}
        >
          {campaign.description || 'No campaign dossier or mission briefing recorded.'}
        </p>
      </div>

      {/* Bottom Meta + Actions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {/* GM Info & Optional Invite Code */}
        <div
          style={{
            borderTop: '1px solid rgba(255, 0, 60, 0.22)',
            paddingTop: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {(campaign.gmName || isGm) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
                color: '#a8a8c2',
              }}
            >
              <span>GAME MASTER:</span>
              <span style={{ color: '#ffffff', fontWeight: 700 }}>
                {campaign.gmName || 'YOU'}
              </span>
            </div>
          )}

          {isGm && campaign.joinCode && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '8px',
                background: 'rgba(5, 5, 9, 0.85)',
                border: '1px solid rgba(255, 0, 60, 0.3)',
                padding: '6px 10px',
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden' }}>
                <span style={{ color: '#8a8aa3', fontSize: '11px' }}>INVITE:</span>
                <span style={{ color: '#00f0ff', fontWeight: 700, letterSpacing: '1px', userSelect: 'text' }}>
                  {campaign.joinCode}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                style={{
                  background: copiedCode ? 'rgba(0, 240, 255, 0.2)' : 'rgba(255, 0, 60, 0.15)',
                  border: `1px solid ${copiedCode ? '#00f0ff' : 'rgba(255, 0, 60, 0.45)'}`,
                  color: copiedCode ? '#00f0ff' : '#ff6685',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '3px 8px',
                  cursor: 'pointer',
                  letterSpacing: '0.8px',
                  flexShrink: 0,
                }}
              >
                {copiedCode ? 'COPIED ✓' : 'COPY'}
              </button>
            </div>
          )}
        </div>

        {/* Enter Game CTA */}
        <button
          type="button"
          onClick={() => {
            onClickSfx?.();
            onEnter(campaign);
          }}
          style={{
            width: '100%',
            padding: '13px 16px',
            background: isGm
              ? 'linear-gradient(135deg, var(--red-neon) 0%, #9b0024 100%)'
              : 'linear-gradient(135deg, rgba(0, 240, 255, 0.22) 0%, rgba(0, 120, 150, 0.35) 100%)',
            border: `1.5px solid ${isGm ? '#ff3366' : '#00f0ff'}`,
            color: '#ffffff',
            fontFamily: 'var(--font-display)',
            fontSize: '15px',
            fontWeight: 800,
            letterSpacing: '2px',
            textTransform: 'uppercase',
            cursor: 'pointer',
            boxShadow: isGm
              ? '0 0 16px rgba(255, 0, 60, 0.35)'
              : '0 0 14px rgba(0, 240, 255, 0.25)',
            transition: 'all 0.2s ease',
          }}
        >
          ENTER GAME &rarr;
        </button>
      </div>
    </article>
  );
};
