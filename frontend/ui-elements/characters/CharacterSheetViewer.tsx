import React, { useState } from 'react';
import { CampaignCharacterRecord } from '../../types/campaign';
import { TabNavigation, TabKey } from '../../pages/02-character-creator/TabNavigation';
import { CharacterProfilePanel } from '../../pages/02-character-creator/CharacterProfilePanel';
import { CoreStatsPanel } from '../../pages/02-character-creator/CoreStatsPanel';
import { SkillsPanel } from '../../pages/02-character-creator/SkillsPanel';
import { WeaponsArmorPanel } from '../../pages/02-character-creator/WeaponsArmorPanel';
import { LifepathPanel } from '../../pages/02-character-creator/LifepathPanel';
import { CyberwarePanel } from '../../pages/02-character-creator/CyberwarePanel';
import { InventoryDetailsPanel } from '../../pages/02-character-creator/InventoryDetailsPanel';

interface CharacterSheetViewerProps {
  record: CampaignCharacterRecord;
  ownerLabel?: string;
  onBack: () => void;
  backLabel?: string;
  onEdit?: (record: CampaignCharacterRecord) => void;
  editLabel?: string;
  onDelete?: (record: CampaignCharacterRecord) => void;
  isDeleting?: boolean;
  onGiveToPlayer?: (record: CampaignCharacterRecord) => void;
  onTakeFromPlayer?: (record: CampaignCharacterRecord) => void;
  isTransferring?: boolean;
  isActiveCharacter?: boolean;
  onSetActive?: (record: CampaignCharacterRecord) => void;
  onClearActive?: () => void;
  isSettingActive?: boolean;
  onHover?: () => void;
  onClickSfx?: () => void;
}

const noop = () => {};

export const CharacterSheetViewer: React.FC<CharacterSheetViewerProps> = ({
  record,
  ownerLabel,
  onBack,
  backLabel = '← BACK',
  onEdit,
  editLabel,
  onDelete,
  isDeleting = false,
  onGiveToPlayer,
  onTakeFromPlayer,
  isTransferring = false,
  isActiveCharacter = false,
  onSetActive,
  onClearActive,
  isSettingActive = false,
  onHover,
  onClickSfx,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const character = record.characterData;
  const isNpc = record.characterType === 'npc';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Viewer Action & Status Header */}
      <div
        style={{
          background: 'rgba(12, 12, 20, 0.95)',
          border: `1.5px solid ${isNpc ? 'var(--red-neon)' : '#00f0ff'}`,
          padding: '14px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              onBack();
            }}
            onMouseEnter={onHover}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255, 0, 60, 0.5)',
              color: 'var(--red-bright)',
              fontFamily: 'var(--font-mono)',
              fontSize: '13px',
              fontWeight: 700,
              padding: '7px 14px',
              cursor: 'pointer',
            }}
          >
            {backLabel}
          </button>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '20px',
                  fontWeight: 900,
                  color: '#ffffff',
                  margin: 0,
                  letterSpacing: '1.2px',
                }}
              >
                {record.characterName}
              </h2>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '2px 8px',
                  background: isNpc ? 'rgba(255, 0, 60, 0.2)' : 'rgba(0, 240, 255, 0.14)',
                  border: `1px solid ${isNpc ? 'var(--red-neon)' : '#00f0ff'}`,
                  color: isNpc ? '#ff4d6d' : '#00f0ff',
                }}
              >
                {isNpc ? 'NPC SHEET' : onEdit ? 'PLAYER CHARACTER SHEET' : 'PC SHEET // READ-ONLY'}
              </span>
            </div>
            {ownerLabel && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9b9bb5', marginTop: '2px' }}>
                OWNER: {ownerLabel}
              </div>
            )}
          </div>
        </div>

        {/* Active / Edit / Transfer / Delete controls */}
        {(onSetActive || onClearActive || onEdit || onGiveToPlayer || onTakeFromPlayer || onDelete) && (
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {onSetActive && !isActiveCharacter && (
              <button
                type="button"
                disabled={isSettingActive || isTransferring}
                onClick={() => {
                  onClickSfx?.();
                  onSetActive(record);
                }}
                onMouseEnter={onHover}
                style={{
                  background: 'rgba(0, 255, 136, 0.16)',
                  border: '1.5px solid #00ff88',
                  color: '#00ff88',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '8px 16px',
                  cursor: isSettingActive || isTransferring ? 'not-allowed' : 'pointer',
                  letterSpacing: '1px',
                }}
              >
                {isSettingActive ? 'UPDATING...' : 'SET ACTIVE'}
              </button>
            )}
            {isActiveCharacter && onClearActive && (
              <button
                type="button"
                disabled={isSettingActive || isTransferring}
                onClick={() => {
                  onClickSfx?.();
                  onClearActive();
                }}
                onMouseEnter={onHover}
                style={{
                  background: 'rgba(0, 255, 136, 0.22)',
                  border: '1.5px solid #00ff88',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '8px 14px',
                  cursor: isSettingActive || isTransferring ? 'not-allowed' : 'pointer',
                  letterSpacing: '1px',
                }}
              >
                {isSettingActive ? 'UPDATING...' : '✓ ACTIVE (CLEAR)'}
              </button>
            )}
            {onEdit && (
              <button
                type="button"
                disabled={isTransferring}
                onClick={() => {
                  onClickSfx?.();
                  onEdit(record);
                }}
                onMouseEnter={onHover}
                style={{
                  background: 'rgba(255, 183, 0, 0.16)',
                  border: '1.5px solid #ffb700',
                  color: '#ffd166',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '8px 16px',
                  cursor: isTransferring ? 'not-allowed' : 'pointer',
                  letterSpacing: '1px',
                }}
              >
                {editLabel || (isNpc ? '✎ EDIT NPC' : '✎ EDIT CHARACTER')}
              </button>
            )}
            {isNpc && onGiveToPlayer && (
              <button
                type="button"
                disabled={isTransferring}
                onClick={() => {
                  onClickSfx?.();
                  onGiveToPlayer(record);
                }}
                onMouseEnter={onHover}
                style={{
                  background: 'rgba(0, 240, 255, 0.16)',
                  border: '1.5px solid #00f0ff',
                  color: '#00f0ff',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '8px 16px',
                  cursor: isTransferring ? 'not-allowed' : 'pointer',
                  letterSpacing: '1px',
                }}
              >
                {isTransferring ? 'TRANSFERRING...' : '⇄ GIVE CHARACTER TO PLAYER'}
              </button>
            )}
            {!isNpc && onTakeFromPlayer && (
              <button
                type="button"
                disabled={isTransferring}
                onClick={() => {
                  onClickSfx?.();
                  onTakeFromPlayer(record);
                }}
                onMouseEnter={onHover}
                style={{
                  background: 'rgba(255, 0, 60, 0.16)',
                  border: '1.5px solid var(--red-neon)',
                  color: '#ff6685',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '8px 16px',
                  cursor: isTransferring ? 'not-allowed' : 'pointer',
                  letterSpacing: '1px',
                }}
              >
                {isTransferring ? 'TRANSFERRING...' : '⇄ TAKE CHARACTER FROM PLAYER'}
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                disabled={isDeleting || isTransferring}
                onClick={() => {
                  onClickSfx?.();
                  onDelete(record);
                }}
                onMouseEnter={onHover}
                style={{
                  background: 'rgba(255, 0, 60, 0.15)',
                  border: '1.5px solid #ff003c',
                  color: '#ff6685',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '8px 16px',
                  cursor: isDeleting || isTransferring ? 'not-allowed' : 'pointer',
                  letterSpacing: '1px',
                }}
              >
                {isDeleting ? 'DELETING...' : '✕ DELETE NPC'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Interactive Tab Navigation */}
      <TabNavigation
        activeTab={activeTab}
        onTabChange={(tab) => {
          onClickSfx?.();
          setActiveTab(tab);
        }}
        onHover={onHover}
      />

      {/* Existing Character Creator Sheet Panels (Strictly Read-Only) */}
      <div className="cyber-readonly-sheet" aria-readonly="true">
        {activeTab === 'overview' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="character-creator-grid">
              <CharacterProfilePanel profile={character.profile} onChange={noop} />
              <CoreStatsPanel
                stats={character.stats}
                onChangeStat={noop}
                onChangeField={noop}
              />
            </div>
            <SkillsPanel
              skills={character.skills}
              stats={character.stats}
              onSkillChange={noop}
            />
            <WeaponsArmorPanel
              weapons={character.weapons}
              armor={character.armor}
              onAddWeapon={noop}
              onRemoveWeapon={noop}
              onUpdateWeapon={noop}
              onUpdateArmor={noop}
            />
            <LifepathPanel lifepath={character.lifepath} onChange={noop} />
            <CyberwarePanel
              cyberware={character.cyberware}
              onChangeCyberware={noop}
              onChangeFoundational={noop}
            />
            <InventoryDetailsPanel inventory={character.inventory} onChange={noop} />
          </div>
        )}

        {activeTab === 'stats_skills' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <CoreStatsPanel
              stats={character.stats}
              onChangeStat={noop}
              onChangeField={noop}
            />
            <SkillsPanel
              skills={character.skills}
              stats={character.stats}
              onSkillChange={noop}
            />
          </div>
        )}

        {activeTab === 'lifepath' && (
          <LifepathPanel lifepath={character.lifepath} onChange={noop} />
        )}

        {activeTab === 'gear_combat' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <WeaponsArmorPanel
              weapons={character.weapons}
              armor={character.armor}
              onAddWeapon={noop}
              onRemoveWeapon={noop}
              onUpdateWeapon={noop}
              onUpdateArmor={noop}
            />
            <InventoryDetailsPanel inventory={character.inventory} onChange={noop} />
          </div>
        )}

        {activeTab === 'cyberware' && (
          <CyberwarePanel
            cyberware={character.cyberware}
            onChangeCyberware={noop}
            onChangeFoundational={noop}
          />
        )}
      </div>
    </div>
  );
};
