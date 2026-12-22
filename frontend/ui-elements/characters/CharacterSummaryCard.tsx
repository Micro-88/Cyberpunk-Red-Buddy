import React, { useState } from 'react';
import { CampaignCharacterRecord } from '../../types/campaign';
import { CyberCorner } from '../cyber-decorations/CyberCorner';

interface CharacterSummaryCardProps {
  record: CampaignCharacterRecord;
  onView: (record: CampaignCharacterRecord) => void;
  onEdit?: (record: CampaignCharacterRecord) => void;
  onDelete?: (record: CampaignCharacterRecord) => void;
  isDeleting?: boolean;
  isActiveCharacter?: boolean;
  onSetActive?: (record: CampaignCharacterRecord) => void;
  onClearActive?: () => void;
  isSettingActive?: boolean;
  onHover?: () => void;
  onClickSfx?: () => void;
}

export const CharacterSummaryCard: React.FC<CharacterSummaryCardProps> = ({
  record,
  onView,
  onEdit,
  onDelete,
  isDeleting = false,
  isActiveCharacter = false,
  onSetActive,
  onClearActive,
  isSettingActive = false,
  onHover,
  onClickSfx,
}) => {
  const [isHovered, setIsHovered] = useState(false);

  const { characterData } = record;
  const isNpc = record.characterType === 'npc';
  const accentColor = isNpc ? 'var(--accent-highlight)' : '#00f0ff';

  const dateText = record.updatedAt || record.createdAt;
  const formattedDate = dateText
    ? new Date(dateText).toLocaleDateString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })
    : null;

  return (
    <article
      onMouseEnter={() => {
        setIsHovered(true);
        onHover?.();
      }}
      onMouseLeave={() => setIsHovered(false)}
      style={{
        position: 'relative',
        background: isActiveCharacter
          ? 'linear-gradient(160deg, rgba(0, 240, 255, 0.1) 0%, rgba(10, 14, 22, 0.96) 100%)'
          : isHovered
          ? 'rgba(16, 12, 20, 0.96)'
          : 'rgba(10, 10, 16, 0.92)',
        border: `1.5px solid ${
          isActiveCharacter
            ? '#00ff88'
            : isHovered
            ? accentColor
            : isNpc
            ? 'var(--red-tint-border-strong)'
            : 'rgba(0, 240, 255, 0.35)'
        }`,
        boxShadow: isActiveCharacter
          ? '0 0 22px rgba(0, 255, 136, 0.28), inset 0 0 18px rgba(0, 255, 136, 0.08)'
          : isHovered
          ? isNpc
            ? '0 0 22px var(--red-tint-md)'
            : '0 0 22px rgba(0, 240, 255, 0.2)'
          : '0 0 12px rgba(0, 0, 0, 0.5)',
        clipPath:
          'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))',
        padding: '18px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        gap: '14px',
        transition: 'all 0.2s ease',
      }}
    >
      <CyberCorner position="tl" />
      <CyberCorner position="br" />

      {/* Top Section: Portrait + Identity */}
      <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
        <div
          style={{
            width: '74px',
            height: '88px',
            border: `1.5px solid ${accentColor}`,
            background: '#050508',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          {characterData.profile.portraitUrl ? (
            <img
              src={characterData.profile.portraitUrl}
              alt={record.characterName}
              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
            />
          ) : (
            <svg viewBox="0 0 80 100" style={{ width: '48px', height: '64px' }}>
              <path
                d="M40 18 C30 18 24 25 24 35 C24 45 30 52 40 52 C50 52 56 45 56 35 C56 25 50 18 40 18 Z"
                fill={isNpc ? 'var(--red-tint-border-strong)' : 'rgba(0, 240, 255, 0.75)'}
              />
              <path
                d="M16 88 C16 66 26 58 40 58 C54 58 64 66 64 88 Z"
                fill={isNpc ? 'var(--red-tint-border-strong)' : 'rgba(0, 240, 255, 0.75)'}
              />
            </svg>
          )}
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10.5px',
                  fontWeight: 800,
                  padding: '2px 8px',
                  background: isNpc ? 'var(--red-tint-md)' : 'rgba(0, 240, 255, 0.14)',
                  border: `1px solid ${accentColor}`,
                  color: isNpc ? 'var(--accent-highlight)' : '#00f0ff',
                  letterSpacing: '1px',
                }}
              >
                {isNpc ? 'NPC' : 'PLAYER CHARACTER'}
              </span>
              {isActiveCharacter && (
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '10.5px',
                    fontWeight: 800,
                    padding: '2px 8px',
                    background: 'rgba(0, 255, 136, 0.18)',
                    border: '1px solid #00ff88',
                    color: '#00ff88',
                    letterSpacing: '1px',
                  }}
                >
                  ● ACTIVE
                </span>
              )}
            </div>
            {formattedDate && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#8f8fa8' }}>
                {formattedDate}
              </span>
            )}
          </div>

          <h3
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '18px',
              fontWeight: 800,
              color: '#ffffff',
              margin: '0 0 2px 0',
              letterSpacing: '1px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={record.characterName}
          >
            {record.characterName}
          </h3>

          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '12.5px',
              color: '#b8b8cb',
            }}
          >
            {characterData.profile.handle ? `Handle: ${characterData.profile.handle}` : 'No handle set'}
          </div>

          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '13px',
              color: accentColor,
              fontWeight: 700,
              marginTop: '4px',
            }}
          >
            {characterData.profile.role || 'Unassigned Role'}
            {characterData.profile.roleAbility
              ? ` • ${characterData.profile.roleAbility} (${characterData.profile.roleAbilityRank})`
              : ''}
          </div>
        </div>
      </div>

      {/* Existing Sheet Stats Summary */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '6px',
          background: 'rgba(5, 5, 9, 0.85)',
          border: '1px solid var(--red-tint-md)',
          padding: '8px',
          fontFamily: 'var(--font-mono)',
          textAlign: 'center',
        }}
      >
        <div>
          <div style={{ fontSize: '10px', color: '#8f8fa8' }}>HP</div>
          <div style={{ fontSize: '13px', color: '#ffffff', fontWeight: 700 }}>
            {characterData.stats.currentHp}/{characterData.stats.maxHp}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '10px', color: '#8f8fa8' }}>HUM</div>
          <div style={{ fontSize: '13px', color: '#ffffff', fontWeight: 700 }}>
            {characterData.stats.humanity}/{characterData.stats.maxHumanity}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '10px', color: '#8f8fa8' }}>REF/BOD</div>
          <div style={{ fontSize: '13px', color: '#ffffff', fontWeight: 700 }}>
            {characterData.stats.REF}/{characterData.stats.BODY}
          </div>
        </div>
        <div>
          <div style={{ fontSize: '10px', color: '#8f8fa8' }}>CASH</div>
          <div style={{ fontSize: '13px', color: '#ffb700', fontWeight: 700 }}>
            {characterData.inventory.cash} eb
          </div>
        </div>
      </div>

      {/* Notes excerpt if present */}
      {characterData.profile.notes && (
        <p
          style={{
            margin: 0,
            fontFamily: 'var(--font-body)',
            fontSize: '14.5px',
            color: '#b8b8cb',
            lineHeight: 1.4,
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {characterData.profile.notes}
        </p>
      )}

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={() => {
            onClickSfx?.();
            onView(record);
          }}
          style={{
            flex: 1,
            background: isNpc
              ? 'var(--red-tint-md)'
              : 'rgba(0, 240, 255, 0.14)',
            border: `1.5px solid ${accentColor}`,
            color: '#ffffff',
            fontFamily: 'var(--font-display)',
            fontSize: '13px',
            fontWeight: 800,
            padding: '9px 12px',
            cursor: 'pointer',
            letterSpacing: '1.2px',
          }}
        >
          VIEW SHEET &rarr;
        </button>

        {onSetActive && !isActiveCharacter && (
          <button
            type="button"
            disabled={isSettingActive}
            onClick={() => {
              onClickSfx?.();
              onSetActive(record);
            }}
            style={{
              background: 'rgba(0, 255, 136, 0.14)',
              border: '1.5px solid #00ff88',
              color: '#00ff88',
              fontFamily: 'var(--font-display)',
              fontSize: '12px',
              fontWeight: 800,
              padding: '9px 12px',
              cursor: isSettingActive ? 'not-allowed' : 'pointer',
              letterSpacing: '1px',
            }}
          >
            {isSettingActive ? '...' : 'SET ACTIVE'}
          </button>
        )}

        {isActiveCharacter && onClearActive && (
          <button
            type="button"
            disabled={isSettingActive}
            onClick={() => {
              onClickSfx?.();
              onClearActive();
            }}
            title="Clear active character"
            style={{
              background: 'rgba(0, 255, 136, 0.2)',
              border: '1.5px solid #00ff88',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              fontWeight: 800,
              padding: '9px 12px',
              cursor: isSettingActive ? 'not-allowed' : 'pointer',
              letterSpacing: '0.8px',
            }}
          >
            {isSettingActive ? '...' : '✓ ACTIVE (CLEAR)'}
          </button>
        )}

        {onEdit && (
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              onEdit(record);
            }}
            style={{
              background: 'rgba(255, 183, 0, 0.14)',
              border: '1.5px solid #ffb700',
              color: '#ffd166',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              fontWeight: 700,
              padding: '9px 12px',
              cursor: 'pointer',
              letterSpacing: '1px',
            }}
          >
            EDIT
          </button>
        )}

        {onDelete && (
          <button
            type="button"
            disabled={isDeleting}
            onClick={() => {
              onClickSfx?.();
              onDelete(record);
            }}
            style={{
              background: 'var(--red-tint-sm)',
              border: '1.5px solid var(--red-neon)',
              color: 'var(--accent-label)',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              fontWeight: 700,
              padding: '9px 12px',
              cursor: isDeleting ? 'not-allowed' : 'pointer',
              letterSpacing: '1px',
            }}
          >
            {isDeleting ? '...' : 'DELETE'}
          </button>
        )}
      </div>
    </article>
  );
};
