import React, { useMemo, useState } from 'react';
import { CampaignCharacterRecord } from '../../types/campaign';
import { evaluateCharacterCyberneticEffects } from '../../utils/cyberneticEffectProcessor';
import { TabNavigation, TabKey } from '../../pages/02-character-creator/TabNavigation';
import { CharacterProfilePanel } from '../../pages/02-character-creator/CharacterProfilePanel';
import { CoreStatsPanel } from '../../pages/02-character-creator/CoreStatsPanel';
import { SkillsPanel } from '../../pages/02-character-creator/SkillsPanel';
import { WeaponsArmorPanel } from '../../pages/02-character-creator/WeaponsArmorPanel';
import { LifepathPanel } from '../../pages/02-character-creator/LifepathPanel';
import { CyberwarePanel } from '../../pages/02-character-creator/CyberwarePanel';
import { InventoryDetailsPanel } from '../../pages/02-character-creator/InventoryDetailsPanel';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { CharacterHealthHealingPanel } from './CharacterHealthHealingPanel';
import { GmEurobuckPanel } from './GmEurobuckPanel';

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
  onRefreshRecord?: () => Promise<void> | void;
  onHover?: () => void;
  onClickSfx?: () => void;
}

const noop = () => {};

const ConnectionsSummaryBlock: React.FC<{
  friends: string[];
  romance: string[];
  enemies: { id?: string; who: string; whatCausedIt?: string }[];
}> = ({ friends, romance, enemies }) => {
  if (friends.length === 0 && romance.length === 0 && enemies.length === 0) {
    return null;
  }
  return (
    <div
      style={{
        border: '1px solid var(--red-border)',
        background: 'rgba(10, 10, 15, 0.92)',
        padding: '12px 14px',
        fontFamily: 'var(--font-mono)',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '12px',
      }}
    >
      <div>
        <div style={{ fontSize: '11px', color: '#00ff88', fontWeight: 800, marginBottom: '4px' }}>
          FRIENDS ({friends.length})
        </div>
        {friends.map((f, i) => (
          <div key={i} style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.82)' }}>• {f}</div>
        ))}
      </div>
      <div>
        <div style={{ fontSize: '11px', color: '#ff77aa', fontWeight: 800, marginBottom: '4px' }}>
          ROMANCE ({romance.length})
        </div>
        {romance.map((r, i) => (
          <div key={i} style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.82)' }}>• {r}</div>
        ))}
      </div>
      <div>
        <div style={{ fontSize: '11px', color: 'var(--accent-label)', fontWeight: 800, marginBottom: '4px' }}>
          ENEMIES ({enemies.length})
        </div>
        {enemies.map((en, i) => (
          <div key={en.id || i} style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.82)' }}>
            • <strong>{en.who}</strong>{en.whatCausedIt ? ` — ${en.whatCausedIt}` : ''}
          </div>
        ))}
      </div>
    </div>
  );
};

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
  onRefreshRecord,
  onHover,
  onClickSfx,
}) => {
  const { activeRole, refreshActiveCharacter, refreshPlayerCharacters } = useCampaign();
  const isGm = activeRole === 'gm';
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const character = record.characterData;
  const isNpc = record.characterType === 'npc';
  const cyberEffects = useMemo(() => evaluateCharacterCyberneticEffects(character), [character]);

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
              border: '1px solid var(--red-tint-border-strong)',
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
                  background: isNpc ? 'var(--red-tint-md)' : 'rgba(0, 240, 255, 0.14)',
                  border: `1px solid ${isNpc ? 'var(--red-neon)' : '#00f0ff'}`,
                  color: isNpc ? 'var(--accent-highlight)' : '#00f0ff',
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
                  background: 'var(--red-tint-md)',
                  border: '1.5px solid var(--red-neon)',
                  color: 'var(--accent-label)',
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
                  background: 'var(--red-tint-md)',
                  border: '1.5px solid var(--red-neon)',
                  color: 'var(--accent-label)',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '8px 16px',
                  cursor: isDeleting || isTransferring ? 'not-allowed' : 'pointer',
                  letterSpacing: '1px',
                }}
              >
                {isDeleting ? 'DELETING...' : isNpc ? '✕ DELETE NPC' : '✕ DELETE PC'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Live Cross-System Telemetry Strip (Derived, Weapons, Inventory, Cybernetics) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
          gap: '8px',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <div style={{ background: 'rgba(12, 13, 22, 0.92)', border: '1px solid var(--red-tint-strong)', padding: '8px 10px' }}>
          <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>HIT POINTS</div>
          <div style={{ fontSize: '15px', fontWeight: 900, color: '#ffffff' }}>
            {character.stats.currentHp} / {character.stats.maxHp}
          </div>
        </div>
        <div style={{ background: 'rgba(12, 13, 22, 0.92)', border: '1px solid var(--red-tint-strong)', padding: '8px 10px' }}>
          <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>HUMANITY (LIVE)</div>
          <div style={{ fontSize: '15px', fontWeight: 900, color: cyberEffects.humanitySummary.cyberpsychosisRisk ? 'var(--accent-highlight)' : '#00f0ff' }}>
            {cyberEffects.humanitySummary.currentHumanity} / {cyberEffects.humanitySummary.effectiveMaxHumanity}
          </div>
        </div>
        <div style={{ background: 'rgba(12, 13, 22, 0.92)', border: '1px solid rgba(0, 240, 255, 0.3)', padding: '8px 10px' }}>
          <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>ARMOR (BODY / HEAD)</div>
          <div style={{ fontSize: '15px', fontWeight: 900, color: '#00f0ff' }}>
            SP {cyberEffects.armorSummary.effectiveBodySp} / {cyberEffects.armorSummary.effectiveHeadSp}
          </div>
        </div>
        <div style={{ background: 'rgba(12, 13, 22, 0.92)', border: '1px solid rgba(255, 255, 255, 0.14)', padding: '8px 10px' }}>
          <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>WEAPON STASH</div>
          <div style={{ fontSize: '15px', fontWeight: 900, color: '#ffffff' }}>
            {character.weapons.length} WEAPON{character.weapons.length === 1 ? '' : 'S'}
          </div>
        </div>
        <div style={{ background: 'rgba(12, 13, 22, 0.92)', border: '1px solid rgba(255, 183, 0, 0.35)', padding: '8px 10px' }}>
          <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>INVENTORY // CASH</div>
          <div style={{ fontSize: '14px', fontWeight: 900, color: '#ffb700' }}>
            {character.inventory.gear.length} ITEMS // {character.inventory.cash.toLocaleString()} eb
          </div>
        </div>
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

      {activeTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <CharacterHealthHealingPanel
            campaignId={record.campaignId}
            character={record}
            isGm={isGm}
            onUpdated={async () => {
              await Promise.all([refreshActiveCharacter(), refreshPlayerCharacters()]);
            }}
          />
          {isGm && (
            <GmEurobuckPanel
              campaignId={record.campaignId}
              characters={[record]}
              defaultCharacterId={record.id}
              lockCharacterSelection
              onBalanceUpdated={async () => {
                await Promise.all([refreshActiveCharacter(), refreshPlayerCharacters()]);
              }}
            />
          )}
        </div>
      )}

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
            <ConnectionsSummaryBlock
              friends={character.lifepath.friends}
              romance={character.lifepath.tragicLoveAffairs}
              enemies={character.lifepath.enemies}
            />
            <CyberwarePanel cyberware={character.cyberware} onChangeCyberware={noop} onChangeFoundational={noop} />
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <LifepathPanel lifepath={character.lifepath} onChange={noop} />
            <ConnectionsSummaryBlock
              friends={character.lifepath.friends}
              romance={character.lifepath.tragicLoveAffairs}
              enemies={character.lifepath.enemies}
            />
          </div>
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
