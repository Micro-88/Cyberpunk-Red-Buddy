import React, { useEffect, useState } from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { fetchCharacterProgression } from '../../../backend/campaigns/characterProgressionService';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { UserCrewBadge } from '../../ui-elements/navigation/UserCrewBadge';
import { UserProfileMenu } from '../../ui-elements/navigation/UserProfileMenu';
import { CampaignCrewModal } from '../../ui-elements/navigation/CampaignCrewModal';
import { LockedFeaturePreview } from '../../ui-elements/characters/LockedFeaturePreview';
import { CharacterHealthHealingPanel } from '../../ui-elements/characters/CharacterHealthHealingPanel';
import { FoundryExportModal } from '../../ui-elements/modals/FoundryExportModal';
import { evaluateCharacterCyberneticEffects } from '../../utils/cyberneticEffectProcessor';
import { StatKey } from '../../types/character';

interface CharacterOverviewPageProps {
  onNavigate: (routeId: string) => void;
}

const STAT_KEYS: StatKey[] = [
  'INT',
  'REF',
  'DEX',
  'TECH',
  'COOL',
  'WILL',
  'LUCK',
  'MOVE',
  'BODY',
  'EMP',
];

export const CharacterOverviewPage: React.FC<CharacterOverviewPageProps> = ({
  onNavigate,
}) => {
  const {
    activeCampaign,
    activeEdition,
    activeRole,
    playerCharacters,
    isLoadingPlayerCharacters,
    viewedCharacterId,
    setViewedCharacterId,
    activeCharacter,
    isLoadingActiveCharacter,
    setActiveCharacterById,
    isUpdatingActiveCharacter,
    refreshActiveCharacter,
    refreshPlayerCharacters,
    setEditingCharacter,
    setRequestedSubmenuCharacterId,
  } = useCampaign();
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);
  const [isFoundryExportOpen, setIsFoundryExportOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const viewedChar =
    (viewedCharacterId
      ? playerCharacters.find((c) => c.id === viewedCharacterId)
      : null) ||
    activeCharacter ||
    playerCharacters[0] ||
    null;

  const isViewedActive = Boolean(viewedChar && activeCharacter?.id === viewedChar.id);
  const [progressionBalance, setProgressionBalance] = useState<{
    characterId: string;
    availableIp?: number;
    error?: string;
    loading: boolean;
  } | null>(null);

  useEffect(() => {
    let isCurrent = true;
    if (!activeCampaign || !viewedChar) {
      setProgressionBalance(null);
      return () => {
        isCurrent = false;
      };
    }

    setProgressionBalance({ characterId: viewedChar.id, loading: true });
    void fetchCharacterProgression(activeCampaign.id, viewedChar.id).then((result) => {
      if (!isCurrent) return;
      setProgressionBalance({
        characterId: viewedChar.id,
        availableIp: result.progression?.availableIp,
        error: result.error,
        loading: false,
      });
    });

    return () => {
      isCurrent = false;
    };
  }, [activeCampaign?.id, viewedChar?.id]);

  const viewedCharacterBalance =
    progressionBalance?.characterId === viewedChar?.id ? progressionBalance : null;

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const handleSetAsActive = async () => {
    if (!viewedChar) return;
    const res = await setActiveCharacterById(viewedChar.id);
    if (res.success) {
      playModalSfx();
      showToast(`✓ ${viewedChar.characterName.toUpperCase()} IS NOW YOUR ACTIVE CHARACTER`);
    } else if (res.error) {
      showToast(`⚠ ${res.error}`);
    }
  };

  const handleOpenManagementTool = async (
    targetRoute: 'inventory' | 'cybernetics' | 'weapon-stash'
  ) => {
    if (!viewedChar) return;
    playClickSfx();
    // Explicitly activate this character when clicking its direct Manage button from Overview,
    // OR switch requested target cleanly:
    if (!isViewedActive) {
      const res = await setActiveCharacterById(viewedChar.id);
      if (!res.success) {
        setRequestedSubmenuCharacterId(viewedChar.id);
      }
    }
    onNavigate(targetRoute);
  };

  const renderContent = () => {
    if (!viewedChar) {
      return (
        <LockedFeaturePreview
          feature="character-sheet"
          onNavigate={onNavigate}
          onHover={playHoverSfx}
          onClickSfx={playClickSfx}
        />
      );
    }

    const data = viewedChar.characterData;
    const effects = evaluateCharacterCyberneticEffects(data);
    const installed = effects.installed;
    const armor = effects.armorSummary;
    const weapons = Array.isArray(data?.weapons) ? data.weapons : [];
    const items = Array.isArray(data?.inventory?.gear) ? data.inventory.gear : [];
    const topSkills = [...(data?.skills || [])]
      .filter((s) => (s.level || 0) > 0)
      .sort((a, b) => (b.level || 0) - (a.level || 0))
      .slice(0, 8);
    const cash = data?.inventory?.cash ?? 0;
    const portraitUrl = data?.profile?.portraitUrl;
    const initials = viewedChar.characterName.trim().slice(0, 2).toUpperCase() || 'PC';

    return (
      <>
        {toastMsg && (
          <div
            style={{
              background: toastMsg.startsWith('⚠')
                ? 'var(--red-tint-md)'
                : 'rgba(0, 255, 136, 0.14)',
              border: `1.5px solid ${toastMsg.startsWith('⚠') ? 'var(--red-neon)' : '#00ff88'}`,
              color: toastMsg.startsWith('⚠') ? 'var(--accent-label)' : '#00ff88',
              fontFamily: 'var(--font-mono)',
              fontSize: '12.5px',
              fontWeight: 700,
              padding: '10px 14px',
            }}
          >
            {toastMsg}
          </div>
        )}

        {/* Character Selector Bar (lets player inspect other characters without activating them) */}
        {playerCharacters.length > 1 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              background: 'rgba(12, 12, 20, 0.9)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              padding: '8px 12px',
              fontFamily: 'var(--font-mono)',
            }}
          >
            <span style={{ fontSize: '11px', color: '#9b9bb5' }}>
              VIEWING CHARACTER (DOES NOT CHANGE ACTIVE):
            </span>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {playerCharacters.map((c) => {
                const isSelected = c.id === viewedChar.id;
                const isAct = activeCharacter?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      setViewedCharacterId(c.id);
                    }}
                    style={{
                      background: isSelected
                        ? 'rgba(0, 240, 255, 0.16)'
                        : 'rgba(255, 255, 255, 0.04)',
                      border: `1px solid ${
                        isSelected ? '#00f0ff' : isAct ? '#00ff88' : 'rgba(255,255,255,0.2)'
                      }`,
                      color: isSelected ? '#ffffff' : '#c8c8dc',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      fontWeight: isSelected ? 800 : 500,
                      padding: '4px 9px',
                      cursor: 'pointer',
                    }}
                  >
                    {c.characterName} {isAct ? '●' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Identity & Active Status Header Card */}
        <div
          style={{
            background: isViewedActive
              ? 'linear-gradient(120deg, rgba(0, 255, 136, 0.09) 0%, rgba(12, 13, 22, 0.96) 65%)'
              : 'linear-gradient(120deg, var(--red-tint-sm) 0%, rgba(12, 13, 22, 0.96) 65%)',
            border: `1.5px solid ${isViewedActive ? '#00ff88' : 'rgba(0, 240, 255, 0.4)'}`,
            padding: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '16px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              {portraitUrl ? (
                <img
                  src={portraitUrl}
                  alt={viewedChar.characterName}
                  style={{
                    width: '82px',
                    height: '82px',
                    objectFit: 'cover',
                    border: `2px solid ${isViewedActive ? '#00ff88' : '#00f0ff'}`,
                    boxShadow: '0 0 14px rgba(0, 240, 255, 0.25)',
                  }}
                />
              ) : (
                <div
                  style={{
                    width: '82px',
                    height: '82px',
                    background: 'var(--red-tint-sm)',
                    border: `2px solid ${isViewedActive ? '#00ff88' : 'var(--red-neon)'}`,
                    color: '#ffffff',
                    fontFamily: 'var(--font-display)',
                    fontSize: '26px',
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {initials}
                </div>
              )}

              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10.5px',
                      fontWeight: 900,
                      padding: '2px 8px',
                      background: isViewedActive
                        ? 'rgba(0, 255, 136, 0.18)'
                        : 'rgba(255, 183, 0, 0.12)',
                      border: `1px solid ${isViewedActive ? '#00ff88' : '#ffb700'}`,
                      color: isViewedActive ? '#00ff88' : '#ffd27d',
                    }}
                  >
                    {isViewedActive
                      ? '● CURRENTLY ACTIVE CHARACTER'
                      : '○ INACTIVE (VIEWING ONLY)'}
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      color: '#00f0ff',
                    }}
                  >
                    {data?.profile?.role || 'Edgerunner'}
                    {data?.profile?.roleAbility
                      ? ` // ${data.profile.roleAbility}`
                      : ''}
                  </span>
                </div>

                <h2
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '26px',
                    fontWeight: 900,
                    color: '#ffffff',
                    margin: '6px 0 2px 0',
                    letterSpacing: '1.3px',
                  }}
                >
                  {viewedChar.characterName}
                </h2>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9b9bb5' }}>
                  Handle: <strong style={{ color: '#e2e2f2' }}>{data?.profile?.handle || '—'}</strong> •{' '}
                  Cash: <strong style={{ color: '#ffb700' }}>{cash.toLocaleString()} eb</strong>
                </div>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {!isViewedActive && (
                <button
                  type="button"
                  disabled={isUpdatingActiveCharacter}
                  onClick={handleSetAsActive}
                  onMouseEnter={playHoverSfx}
                  style={{
                    background: 'rgba(0, 255, 136, 0.18)',
                    border: '1.5px solid #00ff88',
                    color: '#00ff88',
                    fontFamily: 'var(--font-display)',
                    fontSize: '12.5px',
                    fontWeight: 800,
                    padding: '9px 16px',
                    cursor: isUpdatingActiveCharacter ? 'not-allowed' : 'pointer',
                    letterSpacing: '1px',
                  }}
                >
                  {isUpdatingActiveCharacter ? 'ACTIVATING...' : '● SET AS ACTIVE'}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  playClickSfx();
                  setEditingCharacter(viewedChar);
                  onNavigate('character-creator');
                }}
                onMouseEnter={playHoverSfx}
                style={{
                  background: 'rgba(255, 183, 0, 0.14)',
                  border: '1px solid #ffb700',
                  color: '#ffd27d',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '9px 14px',
                  cursor: 'pointer',
                }}
              >
                ✎ EDIT CHARACTER
              </button>

              <button
                type="button"
                disabled={!viewedChar || viewedCharacterBalance?.loading}
                onClick={() => {
                  if (!viewedChar) return;
                  playClickSfx();
                  setViewedCharacterId(viewedChar.id);
                  onNavigate('character-progression');
                }}
                onMouseEnter={playHoverSfx}
                aria-label={`Open Improvement Point progression for ${viewedChar.characterName}`}
                style={{
                  background:
                    viewedCharacterBalance?.availableIp && viewedCharacterBalance.availableIp > 0
                      ? 'rgba(0, 255, 136, 0.15)'
                      : 'rgba(255, 255, 255, 0.05)',
                  border: `1px solid ${
                    viewedCharacterBalance?.availableIp && viewedCharacterBalance.availableIp > 0
                      ? '#00ff88'
                      : 'rgba(255, 255, 255, 0.25)'
                  }`,
                  color:
                    viewedCharacterBalance?.availableIp && viewedCharacterBalance.availableIp > 0
                      ? '#00ff88'
                      : '#c8c8dc',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '9px 14px',
                  cursor: viewedCharacterBalance?.loading ? 'wait' : 'pointer',
                }}
              >
                {viewedCharacterBalance?.loading
                  ? 'LOADING IP...'
                  : viewedCharacterBalance?.error
                  ? 'IP BALANCE UNAVAILABLE →'
                  : `UNUSED IMPROVEMENT POINTS: ${viewedCharacterBalance?.availableIp ?? '—'} IP →`}
              </button>

              <button
                type="button"
                onClick={() => {
                  playClickSfx();
                  setViewedCharacterId(viewedChar.id);
                  onNavigate('character-sheet');
                }}
                onMouseEnter={playHoverSfx}
                style={{
                  background: 'rgba(0, 240, 255, 0.14)',
                  border: '1px solid #00f0ff',
                  color: '#00f0ff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 800,
                  padding: '9px 14px',
                  cursor: 'pointer',
                }}
              >
                📄 VIEW CHARACTER SHEET
              </button>

              <button
                type="button"
                disabled={isLoadingPlayerCharacters || isLoadingActiveCharacter || !viewedChar}
                onClick={() => {
                  playModalSfx();
                  setIsFoundryExportOpen(true);
                }}
                onMouseEnter={playHoverSfx}
                style={{
                  background: 'var(--red-tint-sm)',
                  border: '1.5px solid var(--red-neon)',
                  color: 'var(--red-bright)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 800,
                  padding: '9px 14px',
                  cursor:
                    isLoadingPlayerCharacters || isLoadingActiveCharacter || !viewedChar
                      ? 'wait'
                      : 'pointer',
                }}
              >
                {isLoadingPlayerCharacters || isLoadingActiveCharacter
                  ? 'LOADING CHARACTER...'
                  : '⬇ FOUNDRY VTT EXPORT'}
              </button>
            </div>
          </div>

          {/* Direct Management Navigation Bar */}
          <div
            style={{
              display: 'flex',
              gap: '8px',
              flexWrap: 'wrap',
              paddingTop: '12px',
              borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            }}
          >
            <button
              type="button"
              onClick={() => void handleOpenManagementTool('inventory')}
              style={{
                background: 'var(--red-tint-sm)',
                border: '1px solid var(--red-neon)',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '7px 13px',
                cursor: 'pointer',
              }}
            >
              🎒 {isViewedActive ? 'MANAGE INVENTORY' : 'ACTIVATE & MANAGE INVENTORY'}
            </button>
            <button
              type="button"
              onClick={() => void handleOpenManagementTool('cybernetics')}
              style={{
                background: 'var(--red-tint-sm)',
                border: '1px solid var(--red-neon)',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '7px 13px',
                cursor: 'pointer',
              }}
            >
              🦾 {isViewedActive ? 'MANAGE CYBERNETICS' : 'ACTIVATE & MANAGE CYBERNETICS'}
            </button>
            <button
              type="button"
              onClick={() => void handleOpenManagementTool('weapon-stash')}
              style={{
                background: 'var(--red-tint-sm)',
                border: '1px solid var(--red-neon)',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '7px 13px',
                cursor: 'pointer',
              }}
            >
              ⚔ {isViewedActive ? 'MANAGE WEAPONS' : 'ACTIVATE & MANAGE WEAPONS'}
            </button>
          </div>
        </div>

        {/* Derived Combat Telemetry */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
            gap: '10px',
            fontFamily: 'var(--font-mono)',
          }}
        >
          <div style={{ background: 'rgba(12, 13, 22, 0.94)', border: '1px solid rgba(0, 255, 136, 0.35)', padding: '11px' }}>
            <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>HIT POINTS</div>
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#00ff88' }}>
              {data?.stats?.currentHp ?? 0} / {data?.stats?.maxHp ?? 0}
            </div>
            <div style={{ fontSize: '10px', color: '#8f8fa8' }}>
              SW Threshold: {data?.stats?.seriouslyWounded ?? 0}
            </div>
          </div>

          <div style={{ background: 'rgba(12, 13, 22, 0.94)', border: '1px solid var(--red-tint-border)', padding: '11px' }}>
            <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>HUMANITY</div>
            <div
              style={{
                fontSize: '18px',
                fontWeight: 900,
                color: effects.humanitySummary.cyberpsychosisRisk ? 'var(--accent-highlight)' : '#00f0ff',
              }}
            >
              {effects.humanitySummary.currentHumanity} / {effects.humanitySummary.effectiveMaxHumanity}
            </div>
            <div style={{ fontSize: '10px', color: 'var(--accent-label)' }}>
              HL -{effects.humanitySummary.totalHumanityLoss} ({installed.length} installed)
            </div>
          </div>

          <div style={{ background: 'rgba(12, 13, 22, 0.94)', border: '1px solid rgba(0, 240, 255, 0.35)', padding: '11px' }}>
            <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>EFFECTIVE ARMOR</div>
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#00f0ff' }}>
              SP {armor.effectiveBodySp} / {armor.effectiveHeadSp}
            </div>
            <div style={{ fontSize: '10px', color: '#8f8fa8' }}>
              Body / Head (Non-Stacking)
            </div>
          </div>

          <div style={{ background: 'rgba(12, 13, 22, 0.94)', border: '1px solid rgba(255, 183, 0, 0.35)', padding: '11px' }}>
            <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>DEATH SAVE &amp; EUROBUCKS</div>
            <div style={{ fontSize: '18px', fontWeight: 900, color: '#ffb700' }}>
              DS {data?.stats?.deathSave ?? 0} • {cash.toLocaleString()} eb
            </div>
            <div style={{ fontSize: '10px', color: '#8f8fa8' }}>
              Weapons: {weapons.length} • Gear: {items.length}
            </div>
          </div>
        </div>

        {/* Health, Natural Healing & Critical Injuries */}
        {activeCampaign && viewedChar && (
          <CharacterHealthHealingPanel
            campaignId={activeCampaign.id}
            character={viewedChar}
            isGm={activeRole === 'gm'}
            onUpdated={async () => {
              await Promise.all([refreshPlayerCharacters(), refreshActiveCharacter()]);
            }}
          />
        )}

        {/* Core 10 Stats */}
        <div
          style={{
            background: 'rgba(10, 10, 16, 0.94)',
            border: '1px solid var(--red-tint-strong)',
            padding: '14px 16px',
          }}
        >
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: '#ffffff', margin: '0 0 10px 0', letterSpacing: '1px' }}>
            CORE ATTRIBUTES
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(85px, 1fr))', gap: '8px' }}>
            {STAT_KEYS.map((stat) => {
              const baseVal = data?.stats?.[stat] ?? 0;
              const delta = effects.attributeModifiers[stat]?.delta ?? 0;
              const effVal = Math.max(0, baseVal + delta);
              return (
                <div
                  key={stat}
                  style={{
                    background: 'rgba(6, 7, 12, 0.92)',
                    border: '1px solid rgba(0, 240, 255, 0.25)',
                    padding: '8px',
                    textAlign: 'center',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  <div style={{ fontSize: '10px', color: 'var(--red-bright)', fontWeight: 800 }}>
                    {stat}
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: 900, color: '#ffffff', marginTop: '2px' }}>
                    {effVal}
                    {delta !== 0 && (
                      <span style={{ fontSize: '11px', color: delta > 0 ? '#00ff88' : 'var(--accent-label)' }}>
                        {' '}
                        ({delta > 0 ? `+${delta}` : delta})
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3-Column Loadout & Skills Summary */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '12px',
          }}
        >
          {/* Weapons */}
          <div style={{ background: 'rgba(10, 10, 16, 0.94)', border: '1px solid var(--red-tint-strong)', padding: '14px' }}>
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: 'var(--red-bright)', margin: '0 0 8px 0' }}>
              WEAPONS ({weapons.length})
            </h4>
            {weapons.length === 0 ? (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#8f8fa8' }}>
                No weapons carried yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
                {weapons.slice(0, 5).map((w) => (
                  <div key={w.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '3px' }}>
                    <span style={{ color: '#ffffff' }}>{w.name}</span>
                    <span style={{ color: 'var(--accent-label)', fontWeight: 700 }}>{w.dmg}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cyberware */}
          <div style={{ background: 'rgba(10, 10, 16, 0.94)', border: '1px solid rgba(0, 240, 255, 0.3)', padding: '14px' }}>
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#00f0ff', margin: '0 0 8px 0' }}>
              INSTALLED CYBERWARE ({installed.length})
            </h4>
            {installed.length === 0 ? (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#8f8fa8' }}>
                No chrome installed yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
                {installed.slice(0, 5).map((imp) => (
                  <div key={imp.slotId} style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', borderBottom: '1px solid rgba(255,255,255,0.06)', paddingBottom: '3px' }}>
                    <span style={{ color: '#ffffff' }}>{imp.name}</span>
                    <span style={{ color: imp.armorSp > 0 ? '#00f0ff' : 'var(--accent-label)' }}>
                      {imp.armorSp > 0 ? `SP${imp.armorSp}` : `-${imp.humanityLoss}HL`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Inventory & Skills Preview */}
          <div style={{ background: 'rgba(10, 10, 16, 0.94)', border: '1px solid rgba(255, 183, 0, 0.3)', padding: '14px' }}>
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffb700', margin: '0 0 8px 0' }}>
              GEAR ({items.length}) &amp; TOP SKILLS
            </h4>
            {items.length > 0 && (
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#d0d0e4', marginBottom: '8px' }}>
                Gear: {items.slice(0, 4).map((it) => `${it.item}${(it.qty ?? 1) > 1 ? ` x${it.qty ?? 1}` : ''}`).join(', ')}
                {items.length > 4 ? ` (+${items.length - 4} more)` : ''}
              </div>
            )}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {topSkills.length === 0 ? (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#8f8fa8' }}>
                  No trained skills recorded.
                </span>
              ) : (
                topSkills.map((sk) => (
                  <span
                    key={sk.name}
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10.5px',
                      background: 'rgba(255, 255, 255, 0.05)',
                      border: '1px solid rgba(255, 255, 255, 0.14)',
                      color: '#e2e2f2',
                      padding: '2px 7px',
                    }}
                  >
                    {sk.name}: <strong style={{ color: '#00ff88' }}>+{sk.level}</strong>
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="cyber-mobile-page-shell" style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        className="cyber-mobile-page-frame"
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.96)',
          boxShadow: '0 0 25px var(--red-tint-md), inset 0 0 35px var(--red-tint-xs)',
          padding: '16px 22px 20px 22px',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            borderBottom: '1.5px solid var(--red-border)',
            paddingBottom: '12px',
            marginBottom: '16px',
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '26px',
                fontWeight: 900,
                color: '#00f0ff',
                letterSpacing: '2px',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              CHARACTER OVERVIEW
            </h1>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                color: 'var(--red-bright)',
                letterSpacing: '1.3px',
                display: 'block',
                marginTop: '2px',
              }}
            >
              CAMPAIGN: {activeCampaign?.name.toUpperCase() || 'NONE'} // {viewedChar ? viewedChar.characterName.toUpperCase() : 'NO CHARACTER'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <UserCrewBadge
              onClick={() => {
                playModalSfx();
                setIsCrewModalOpen(true);
              }}
              onHover={playHoverSfx}
            />
            <UserProfileMenu onHover={playHoverSfx} onClickSfx={playClickSfx} />
          </div>
        </header>

        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="character-overview"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
            {renderContent()}
          </section>
        </main>
      </div>

      <CampaignCrewModal
        isOpen={isCrewModalOpen}
        onClose={() => setIsCrewModalOpen(false)}
        onHover={playHoverSfx}
      />

      {activeCampaign && (
        <FoundryExportModal
          isOpen={isFoundryExportOpen}
          campaignId={activeCampaign.id}
          campaignName={activeCampaign.name}
          campaignEdition={activeEdition}
          characterId={viewedChar?.id ?? null}
          characterName={viewedChar?.characterName ?? ''}
          isParentLoading={isLoadingPlayerCharacters || isLoadingActiveCharacter}
          onClose={() => setIsFoundryExportOpen(false)}
          onHover={playHoverSfx}
          onClickSfx={playClickSfx}
        />
      )}
    </div>
  );
};
