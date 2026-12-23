import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { UserCrewBadge } from '../../ui-elements/navigation/UserCrewBadge';
import { UserProfileMenu } from '../../ui-elements/navigation/UserProfileMenu';
import { CampaignCrewModal } from '../../ui-elements/navigation/CampaignCrewModal';
import { FoundryExportModal } from '../../ui-elements/modals/FoundryExportModal';
import { ProgressBar } from './ProgressBar';
import { MethodSelectionScreen } from './MethodSelectionScreen';
import { CreatorNavigationPanel } from './CreatorNavigationPanel';
import { PersistentCharacterOverview } from './PersistentCharacterOverview';
import { IdentityRoleSection } from './sections/IdentityRoleSection';
import { CoreStatsSection } from './sections/CoreStatsSection';
import { SkillsSection } from './sections/SkillsSection';
import { LifepathSection } from './sections/LifepathSection';
import { ReviewSaveSection } from './sections/ReviewSaveSection';
import { CYBERPUNK_ROLES, DEFAULT_CHARACTER, calculateDerivedStats } from './characterRulesData';
import {
  CreationMethod,
  CreatorSectionId,
  applyEdgerunnerTemplate,
  applyRecommendedManualStats,
  applyStatRecomputeWithoutCyberware,
  applyStreetratTemplate,
  evaluateCreatorValidation,
  rerollStatsSectionOnly,
  resetSkillsToZeroPreserveCustom,
  rollSkillsSectionOnly,
} from './characterCreatorUtils';
import { CompleteCharacter, SkillEntry, StatKey } from '../../types/character';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  createCampaignCharacterRpc,
  updateCampaignCharacterSheet,
} from '../../../backend/campaigns/campaignCharacterService';

interface CharacterCreatorPageProps {
  onNavigateHome: () => void;
  onNavigateMap?: () => void;
  onNavigateTab?: (targetId: string) => void;
}

interface CreatorDraftPayload {
  method: CreationMethod;
  section: CreatorSectionId;
  character: CompleteCharacter;
  updatedAt: string;
}

const DRAFT_STORAGE_PREFIX = 'cpr_hybrid_creator_draft_';

function createManualBaselineCharacter(): CompleteCharacter {
  const base = JSON.parse(JSON.stringify(DEFAULT_CHARACTER)) as CompleteCharacter;
  const baselineStats = calculateDerivedStats({
    INT: 2,
    REF: 2,
    DEX: 2,
    TECH: 2,
    COOL: 2,
    WILL: 2,
    LUCK: 2,
    MOVE: 2,
    BODY: 2,
    EMP: 2,
  });
  return {
    ...base,
    stats: {
      ...base.stats,
      ...baselineStats,
      criticalInjuries: 'None',
      addictions: 'None',
    },
    inventory: {
      ...base.inventory,
      cash: 1000,
    },
  };
}

export const CharacterCreatorPage: React.FC<CharacterCreatorPageProps> = ({
  onNavigateHome,
  onNavigateTab,
}) => {
  const { user } = useAuth();
  const {
    activeCampaign,
    activeEdition,
    activeRole,
    editingCharacter,
    setEditingCharacter,
    activeCharacter,
    refreshActiveCharacter,
    refreshPlayerCharacters,
    setViewedCharacterId,
  } = useCampaign();

  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const isEditingExisting = Boolean(
    editingCharacter && editingCharacter.campaignId === activeCampaign?.id
  );
  const isEditingNpc = Boolean(isEditingExisting && editingCharacter?.characterType === 'npc');
  const isEditingPc = Boolean(isEditingExisting && editingCharacter?.characterType === 'pc');
  const isGmNpcCreate = !isEditingExisting && activeRole === 'gm';
  const isUncappedNpc = isGmNpcCreate || isEditingNpc;

  const draftKey =
    activeCampaign && user
      ? `${DRAFT_STORAGE_PREFIX}${activeCampaign.id}_${user.id}`
      : null;

  const readSavedDraft = (): CreatorDraftPayload | null => {
    if (!draftKey) return null;
    try {
      const raw = localStorage.getItem(draftKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CreatorDraftPayload;
      if (parsed && parsed.character && parsed.method) return parsed;
    } catch {
      // Ignore corrupt local draft cleanly
    }
    return null;
  };

  const [savedDraftInfo, setSavedDraftInfo] = useState<CreatorDraftPayload | null>(() =>
    isEditingExisting ? null : readSavedDraft()
  );

  const [hasChosenMethod, setHasChosenMethod] = useState<boolean>(isEditingExisting);
  const [creationMethod, setCreationMethod] = useState<CreationMethod>('manual');
  const [activeSection, setActiveSection] = useState<CreatorSectionId>('identity_role');
  const [character, setCharacter] = useState<CompleteCharacter>(() =>
    isEditingExisting && editingCharacter
      ? JSON.parse(JSON.stringify(editingCharacter.characterData))
      : JSON.parse(JSON.stringify(DEFAULT_CHARACTER))
  );

  const [lastStatRoll, setLastStatRoll] = useState<number | null>(null);
  const [isOverviewCollapsedMobile, setIsOverviewCollapsedMobile] = useState<boolean>(false);
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);
  const [creationIdempotencyKey, setCreationIdempotencyKey] = useState<string>(() =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `char_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
  );
  const saveInFlightRef = useRef<boolean>(false);

  const generateNewSubmissionKey = () =>
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `char_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;

  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [savedCharacterIdForExport, setSavedCharacterIdForExport] = useState<string | null>(
    isEditingExisting && editingCharacter ? editingCharacter.id : null
  );
  const [lastSavedSnapshotJson, setLastSavedSnapshotJson] = useState<string>(() =>
    isEditingExisting && editingCharacter
      ? JSON.stringify(editingCharacter.characterData)
      : ''
  );
  const [isFoundryExportOpen, setIsFoundryExportOpen] = useState(false);
  const redirectTimeoutRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 4500);
  };

  // Sync mode & sheet whenever editingCharacter or activeCampaign changes
  useEffect(() => {
    setSaveError(null);
    setSaveSuccessMsg(null);
    if (redirectTimeoutRef.current !== null) {
      window.clearTimeout(redirectTimeoutRef.current);
      redirectTimeoutRef.current = null;
    }
    if (editingCharacter && editingCharacter.campaignId === activeCampaign?.id) {
      setCharacter(JSON.parse(JSON.stringify(editingCharacter.characterData)));
      setCreationMethod('manual');
      setHasChosenMethod(true);
      setActiveSection('identity_role');
      setSavedDraftInfo(null);
      setSavedCharacterIdForExport(editingCharacter.id);
      setLastSavedSnapshotJson(JSON.stringify(editingCharacter.characterData));
    } else {
      setCharacter(JSON.parse(JSON.stringify(DEFAULT_CHARACTER)));
      setHasChosenMethod(false);
      setActiveSection('identity_role');
      setSavedDraftInfo(readSavedDraft());
      setSavedCharacterIdForExport(null);
      setLastSavedSnapshotJson('');
    }
  }, [editingCharacter?.id, activeCampaign?.id]);

  // Persist local draft when creating a new character (never interferes with DB records)
  useEffect(() => {
    if (!draftKey || isEditingExisting || !hasChosenMethod) return;
    try {
      const payload: CreatorDraftPayload = {
        method: creationMethod,
        section: activeSection,
        character,
        updatedAt: new Date().toISOString(),
      };
      localStorage.setItem(draftKey, JSON.stringify(payload));
      setSavedDraftInfo(payload);
    } catch {
      // Ignore storage quota issues
    }
  }, [draftKey, isEditingExisting, hasChosenMethod, creationMethod, activeSection, character]);

  // Recompute non-cyberware derived vitals cleanly when core stats update
  useEffect(() => {
    if (!hasChosenMethod) return;
    setCharacter((prev) => {
      const nextStats = applyStatRecomputeWithoutCyberware(prev);
      if (
        nextStats.maxHp === prev.stats.maxHp &&
        nextStats.seriouslyWounded === prev.stats.seriouslyWounded &&
        nextStats.deathSave === prev.stats.deathSave &&
        nextStats.maxHumanity === prev.stats.maxHumanity &&
        nextStats.currentHp === prev.stats.currentHp
      ) {
        return prev;
      }
      return {
        ...prev,
        stats: nextStats,
      };
    });
  }, [
    hasChosenMethod,
    character.stats.BODY,
    character.stats.WILL,
    character.stats.EMP,
    character.stats.LUCK,
  ]);

  const validation = useMemo(
    () =>
      evaluateCreatorValidation(character, creationMethod, {
        isEditingExisting,
        activeRole,
        isEditingPc,
      }),
    [character, creationMethod, isEditingExisting, activeRole, isEditingPc]
  );

  const returnTargetRoute = activeRole === 'gm' ? 'gm-roster' : 'player-characters';

  const handleSelectMethod = (method: CreationMethod, starterRole: string) => {
    playModalSfx();
    setSaveError(null);
    setSaveSuccessMsg(null);
    setCreationMethod(method);
    setActiveSection('identity_role');
    setCreationIdempotencyKey(generateNewSubmissionKey());

    if (method === 'streetrat') {
      const res = applyStreetratTemplate(DEFAULT_CHARACTER, starterRole);
      setCharacter(res.character);
      setLastStatRoll(res.roll);
      showToast(`🎲 STREETRAT INITIALIZED // ${res.role.toUpperCase()} (Stat Roll ${res.roll}/10)`);
    } else if (method === 'edgerunner') {
      const res = applyEdgerunnerTemplate(DEFAULT_CHARACTER, starterRole);
      setCharacter(res.character);
      setLastStatRoll(res.roll);
      showToast(`⚡ EDGERUNNER ROLLED // ${res.role.toUpperCase()} (Stat Roll ${res.roll}/10)`);
    } else {
      const matched =
        CYBERPUNK_ROLES.find((r) => r.name.toLowerCase() === starterRole.toLowerCase()) ||
        CYBERPUNK_ROLES[0];
      const manualBase = createManualBaselineCharacter();
      manualBase.profile.role = matched.name;
      manualBase.profile.roleAbility = matched.ability;
      manualBase.profile.roleAbilityRank = 4;
      setCharacter(manualBase);
      setLastStatRoll(null);
      showToast(`🛠 MANUAL CREATION READY // Configure every stat, skill, and backstory element.`);
    }

    setHasChosenMethod(true);
  };

  const handleResumeDraft = () => {
    if (!savedDraftInfo) return;
    playModalSfx();
    setCharacter(savedDraftInfo.character);
    setCreationMethod(savedDraftInfo.method);
    setActiveSection(savedDraftInfo.section || 'identity_role');
    setHasChosenMethod(true);
  };

  const handleDiscardDraft = () => {
    playClickSfx();
    if (draftKey) localStorage.removeItem(draftKey);
    setSavedDraftInfo(null);
  };

  const handleSyncRoleBuild = (roleName: string) => {
    playModalSfx();
    if (creationMethod === 'streetrat') {
      const res = applyStreetratTemplate(character, roleName);
      setCharacter(res.character);
      setLastStatRoll(res.roll);
      showToast(`🎲 APPLIED ${res.role.toUpperCase()} STREETRAT PACKAGE (Roll ${res.roll}/10)`);
    } else if (creationMethod === 'edgerunner') {
      const res = applyEdgerunnerTemplate(character, roleName);
      setCharacter(res.character);
      setLastStatRoll(res.roll);
      showToast(`⚡ ROLLED ${res.role.toUpperCase()} EDGERUNNER PACKAGE (Roll ${res.roll}/10)`);
    }
  };

  const handleRerollStatsOnly = () => {
    playModalSfx();
    const { stats, roll } = rerollStatsSectionOnly(character);
    setCharacter((prev) => ({ ...prev, stats }));
    setLastStatRoll(roll);
    showToast(`🎲 STAT TABLE REROLLED (${roll}/10) // Identity, Skills & Lifepath preserved.`);
  };

  const handleApplyRecommendedStats = () => {
    playClickSfx();
    const stats = applyRecommendedManualStats(character);
    setCharacter((prev) => ({ ...prev, stats }));
    showToast(`✓ APPLIED ${character.profile.role.toUpperCase() || 'ROLE'} 62-PT STAT TEMPLATE`);
  };

  const handleRerollSkillsOnly = (mode: 'streetrat' | 'edgerunner') => {
    playModalSfx();
    const nextSkills = rollSkillsSectionOnly(character, mode);
    setCharacter((prev) => ({ ...prev, skills: nextSkills }));
    showToast(
      mode === 'streetrat'
        ? `🎲 STREETRAT SKILL PACKAGE APPLIED (86 PTS) // Stats & Lifepath preserved.`
        : `⚡ EDGERUNNER SKILLS REROLLED (86 PTS) // Stats & Lifepath preserved.`
    );
  };

  const handleClearSkills = () => {
    playClickSfx();
    setCharacter((prev) => ({ ...prev, skills: resetSkillsToZeroPreserveCustom() }));
    showToast('↺ SKILL RANKS RESET TO 0');
  };

  const handleStatChange = (statKey: StatKey, value: number) => {
    setCharacter((prev) => ({
      ...prev,
      stats: {
        ...prev.stats,
        [statKey]: value,
      },
    }));
  };

  const handleSkillChange = (skillId: string, newLevel: number) => {
    setCharacter((prev) => ({
      ...prev,
      skills: prev.skills.map((s) => (s.id === skillId ? { ...s, level: newLevel } : s)),
    }));
  };

  const handleSkillAdd = (newSkill: SkillEntry) => {
    playClickSfx();
    setCharacter((prev) => ({ ...prev, skills: [...prev.skills, newSkill] }));
    showToast(`✓ SKILL ADDED // ${newSkill.name.toUpperCase()}`);
  };

  const handleSkillDelete = (skillId: string) => {
    playClickSfx();
    setCharacter((prev) => ({ ...prev, skills: prev.skills.filter((s) => s.id !== skillId) }));
  };

  const handleResetCharacter = () => {
    if (!window.confirm('Reset character inputs to defaults? Any unsaved changes will be cleared.')) {
      return;
    }
    playModalSfx();
    setSaveError(null);
    setSaveSuccessMsg(null);
    if (isEditingExisting && editingCharacter) {
      setCharacter(JSON.parse(JSON.stringify(editingCharacter.characterData)));
      showToast('↺ REVERTED TO LAST SAVED VERSION');
    } else if (creationMethod === 'manual') {
      setCharacter(createManualBaselineCharacter());
      setLastStatRoll(null);
      showToast('↺ RESET TO BLANK MANUAL SHEET');
    } else {
      handleSelectMethod(creationMethod, character.profile.role || 'Solo');
    }
  };

  const handleCancelEdit = () => {
    playClickSfx();
    setEditingCharacter(null);
    setCharacter(JSON.parse(JSON.stringify(DEFAULT_CHARACTER)));
    onNavigateTab?.(returnTargetRoute);
  };

  const handleConfirmSave = async () => {
    if (isSaving || saveInFlightRef.current) return;
    setSaveError(null);
    setSaveSuccessMsg(null);

    if (!activeCampaign) {
      setSaveError('No active campaign selected. Select a campaign first.');
      return;
    }
    if (!user || user.isGuest) {
      setSaveError('You must be signed in with a registered account to save to Supabase.');
      return;
    }
    if (validation.blockingErrors.length > 0) {
      setSaveError(validation.blockingErrors[0]);
      return;
    }

    saveInFlightRef.current = true;
    setIsSaving(true);
    try {
      const normalizedChar: CompleteCharacter = {
        ...character,
        profile: {
          ...character.profile,
          roleAbilityRank:
            !isEditingExisting && activeRole === 'player'
              ? 4
              : character.profile.roleAbilityRank,
        },
        lifepath: {
          ...character.lifepath,
          improvementPoints:
            !isEditingExisting && activeRole === 'player'
              ? 0
              : character.lifepath.improvementPoints,
        },
        lastModified: new Date().toISOString(),
      };

      if (isEditingExisting && editingCharacter) {
        const res = await updateCampaignCharacterSheet(
          activeCampaign.id,
          editingCharacter.id,
          normalizedChar
        );
        if (res.error) {
          setSaveError(res.error);
          return;
        }
        if (res.character && activeCharacter?.id === res.character.id) {
          await refreshActiveCharacter();
        }
        await refreshPlayerCharacters();
        if (res.character && activeRole === 'player') {
          setViewedCharacterId(res.character.id);
        }
        playModalSfx();
        setSavedCharacterIdForExport(res.character?.id || editingCharacter.id);
        setLastSavedSnapshotJson(JSON.stringify(normalizedChar));
        const typeLabel = editingCharacter.characterType === 'npc' ? 'NPC' : 'Player Character';
        setSaveSuccessMsg(`${typeLabel} "${normalizedChar.profile.name.trim()}" updated successfully.`);
        redirectTimeoutRef.current = window.setTimeout(() => {
          setEditingCharacter(null);
          onNavigateTab?.(activeRole === 'player' ? 'character-overview' : returnTargetRoute);
        }, 700);
      } else {
        const res = await createCampaignCharacterRpc(
          activeCampaign.id,
          normalizedChar,
          creationIdempotencyKey
        );
        if (res.error) {
          setSaveError(res.error);
          return;
        }
        setCreationIdempotencyKey(generateNewSubmissionKey());
        await refreshPlayerCharacters();
        if (res.characterId) {
          setSavedCharacterIdForExport(res.characterId);
          setLastSavedSnapshotJson(JSON.stringify(normalizedChar));
          if (activeRole === 'player') {
            setViewedCharacterId(res.characterId);
          }
        }
        if (draftKey) {
          localStorage.removeItem(draftKey);
          setSavedDraftInfo(null);
        }
        playModalSfx();
        setSaveSuccessMsg(
          isGmNpcCreate
            ? `NPC "${normalizedChar.profile.name.trim()}" created in ${activeCampaign.name}.`
            : `Player Character "${normalizedChar.profile.name.trim()}" created in ${activeCampaign.name}.`
        );
        redirectTimeoutRef.current = window.setTimeout(() => {
          setEditingCharacter(null);
          onNavigateTab?.(activeRole === 'player' ? 'character-overview' : returnTargetRoute);
        }, 700);
      }
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save character.');
    } finally {
      saveInFlightRef.current = false;
      setIsSaving(false);
    }
  };

  const targetTypeLabel = isEditingNpc || isGmNpcCreate ? 'NPC' : 'Player Character';

  return (
    <div className="cyber-mobile-page-shell" style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        className="cyber-mobile-page-frame"
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.96)',
          boxShadow: '0 0 28px var(--red-tint-md), inset 0 0 35px var(--red-tint-xs)',
          padding: '16px 22px 20px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Streamlined Creator Top Header */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '12px',
            borderBottom: '1.5px solid var(--red-border)',
            paddingBottom: '12px',
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '26px',
                fontWeight: 900,
                color: 'var(--red-neon)',
                letterSpacing: '2px',
                textTransform: 'uppercase',
                margin: 0,
                textShadow: '0 0 10px var(--red-tint-border-strong)',
              }}
            >
              CHARACTER CREATOR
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
              {isEditingNpc && editingCharacter
                ? `EDITING NPC (UNCAPPED) // ${editingCharacter.characterName.toUpperCase()}`
                : isEditingPc && editingCharacter
                ? `${activeRole === 'gm' ? 'GM EDITING PC' : 'EDITING PLAYER CHARACTER'} // ${editingCharacter.characterName.toUpperCase()}`
                : isGmNpcCreate
                ? `GM NPC ARCHITECT (UNCAPPED BOSS MODE) // ${activeCampaign?.name.toUpperCase() || 'NO CAMPAIGN'}`
                : `HYBRID GUIDED CREATOR // ${activeCampaign?.name.toUpperCase() || 'NO CAMPAIGN'}`}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            {hasChosenMethod && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9.5px', color: 'rgba(255,255,255,0.6)' }}>
                  CREATION PROGRESS
                </span>
                <ProgressBar progress={validation.progressPercent} />
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                playClickSfx();
                if (isEditingExisting) {
                  handleCancelEdit();
                } else {
                  onNavigateTab?.(returnTargetRoute);
                }
              }}
              onMouseEnter={playHoverSfx}
              style={{
                background: 'rgba(0, 240, 255, 0.1)',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '7px 12px',
                cursor: 'pointer',
              }}
            >
              {activeRole === 'gm' ? 'NPCs & PLAYERS' : 'PLAYER CHARACTERS'}
            </button>

            <button
              type="button"
              onClick={() => {
                playClickSfx();
                onNavigateHome();
              }}
              onMouseEnter={playHoverSfx}
              style={{
                background: 'transparent',
                border: '1px solid var(--red-border)',
                color: 'var(--red-bright)',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '7px 12px',
                cursor: 'pointer',
              }}
            >
              &larr; MAIN TERMINAL
            </button>

            <button
              type="button"
              disabled={!savedCharacterIdForExport || isSaving}
              onClick={() => {
                if (redirectTimeoutRef.current !== null) {
                  window.clearTimeout(redirectTimeoutRef.current);
                  redirectTimeoutRef.current = null;
                }
                playModalSfx();
                setIsFoundryExportOpen(true);
              }}
              onMouseEnter={playHoverSfx}
              title={
                savedCharacterIdForExport
                  ? 'Export saved character to Foundry VTT v12 (JSON)'
                  : 'Save character to Supabase first to enable Foundry VTT Export'
              }
              style={{
                background: savedCharacterIdForExport ? 'var(--red-tint-sm)' : 'rgba(255, 255, 255, 0.04)',
                border: `1px solid ${savedCharacterIdForExport ? 'var(--red-neon)' : 'rgba(255, 255, 255, 0.2)'}`,
                color: savedCharacterIdForExport ? 'var(--red-bright)' : '#8d8da0',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '7px 12px',
                cursor: !savedCharacterIdForExport || isSaving ? 'not-allowed' : 'pointer',
              }}
            >
              {savedCharacterIdForExport ? '⬇ FOUNDRY VTT EXPORT' : '⬇ FOUNDRY EXPORT (SAVE FIRST)'}
            </button>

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

        {/* Editing Banner */}
        {isEditingExisting && editingCharacter && (
          <div
            style={{
              background: isEditingPc && activeRole === 'gm' ? 'rgba(0, 240, 255, 0.08)' : 'rgba(255, 183, 0, 0.1)',
              border: `1px solid ${isEditingPc && activeRole === 'gm' ? '#00f0ff' : '#ffb700'}`,
              color: isEditingPc && activeRole === 'gm' ? '#8ff8ff' : '#ffd166',
              fontFamily: 'var(--font-mono)',
              fontSize: '12.5px',
              fontWeight: 700,
              padding: '9px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <span>
              {isEditingNpc
                ? `✎ EDITING EXISTING NPC: ${editingCharacter.characterName} (Saves update this record without duplicating)`
                : `✎ EDITING EXISTING CHARACTER: ${editingCharacter.characterName} (Inventory, Weapons & Cyberware preserved)`}
            </span>
            <button
              type="button"
              onClick={handleCancelEdit}
              style={{
                background: 'transparent',
                border: `1px solid ${isEditingPc && activeRole === 'gm' ? '#00f0ff' : '#ffb700'}`,
                color: isEditingPc && activeRole === 'gm' ? '#8ff8ff' : '#ffd166',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '4px 10px',
                cursor: 'pointer',
              }}
            >
              CANCEL EDIT
            </button>
          </div>
        )}

        {/* Notifications */}
        {saveError && (
          <div
            style={{
              background: 'var(--red-tint-md)',
              border: '1.5px solid var(--red-neon)',
              color: 'var(--accent-label)',
              fontFamily: 'var(--font-mono)',
              fontSize: '13px',
              fontWeight: 700,
              padding: '10px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span>⚠ {saveError}</span>
            <button
              type="button"
              onClick={() => setSaveError(null)}
              style={{ background: 'none', border: 'none', color: 'var(--accent-label)', cursor: 'pointer', fontWeight: 800 }}
            >
              ✕
            </button>
          </div>
        )}

        {saveSuccessMsg && (
          <div
            style={{
              background: 'rgba(0, 255, 136, 0.12)',
              border: '1.5px solid #00ff88',
              color: '#00ff88',
              fontFamily: 'var(--font-mono)',
              fontSize: '13px',
              fontWeight: 700,
              padding: '10px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <span>✓ {saveSuccessMsg} Redirecting to roster...</span>
            {onNavigateTab && (
              <button
                type="button"
                onClick={() => {
                  setEditingCharacter(null);
                  onNavigateTab(returnTargetRoute);
                }}
                style={{
                  background: '#00ff88',
                  border: 'none',
                  color: '#05070c',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  fontWeight: 800,
                  padding: '5px 12px',
                  cursor: 'pointer',
                }}
              >
                GO NOW &rarr;
              </button>
            )}
          </div>
        )}

        {toastMsg && (
          <div
            style={{
              background: 'rgba(0, 240, 255, 0.1)',
              border: '1px solid #00f0ff',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              fontWeight: 700,
              padding: '8px 12px',
            }}
          >
            {toastMsg}
          </div>
        )}

        {/* STAGE 1: INITIAL CREATION METHOD SELECTION vs STAGE 2: HYBRID CREATOR */}
        {!hasChosenMethod ? (
          <MethodSelectionScreen
            isGmNpcMode={isGmNpcCreate}
            campaignName={activeCampaign?.name || 'No Campaign'}
            hasSavedDraft={Boolean(savedDraftInfo)}
            savedDraftSummary={
              savedDraftInfo
                ? {
                    name: savedDraftInfo.character.profile.name,
                    role: savedDraftInfo.character.profile.role,
                    method: savedDraftInfo.method,
                  }
                : null
            }
            onResumeDraft={handleResumeDraft}
            onDiscardDraft={handleDiscardDraft}
            onSelectMethod={handleSelectMethod}
            onCancel={() => onNavigateHome()}
            onHover={playHoverSfx}
          />
        ) : (
          <div className="creator-hybrid-grid">
            {/* LEFT: CREATION NAVIGATION */}
            <CreatorNavigationPanel
              activeSection={activeSection}
              onSelectSection={(sec) => {
                playClickSfx();
                setActiveSection(sec);
              }}
              validation={validation}
              creationMethod={creationMethod}
              isEditingExisting={isEditingExisting}
              isSaving={isSaving}
              onSwitchMethodScreen={
                !isEditingExisting
                  ? () => {
                      playClickSfx();
                      setHasChosenMethod(false);
                    }
                  : undefined
              }
              onResetCharacter={handleResetCharacter}
              onHover={playHoverSfx}
            />

            {/* CENTER: ACTIVE CREATION SECTION */}
            <section style={{ minWidth: 0 }}>
              {activeSection === 'identity_role' && (
                <IdentityRoleSection
                  profile={character.profile}
                  creationMethod={creationMethod}
                  isEditingExisting={isEditingExisting}
                  isProgressionLocked={isEditingPc}
                  isRoleAbilityRankLocked={
                    isEditingPc || (!isEditingExisting && activeRole === 'player')
                  }
                  isUncappedNpc={isUncappedNpc}
                  startingCash={character.inventory.cash}
                  onChangeProfile={(up) =>
                    setCharacter((prev) => ({ ...prev, profile: { ...prev.profile, ...up } }))
                  }
                  onChangeStartingCash={(cash) =>
                    setCharacter((prev) => ({
                      ...prev,
                      inventory: { ...prev.inventory, cash },
                    }))
                  }
                  onSyncRoleBuild={handleSyncRoleBuild}
                  onContinue={() => {
                    playClickSfx();
                    setActiveSection('core_stats');
                  }}
                  onHover={playHoverSfx}
                />
              )}

              {activeSection === 'core_stats' && (
                <CoreStatsSection
                  stats={character.stats}
                  roleName={character.profile.role}
                  creationMethod={creationMethod}
                  isEditingExisting={isEditingExisting}
                  isUncappedNpc={isUncappedNpc}
                  lastStatRoll={lastStatRoll}
                  onChangeStat={handleStatChange}
                  onApplyRecommendedStats={handleApplyRecommendedStats}
                  onRerollStatsTable={handleRerollStatsOnly}
                  onBack={() => {
                    playClickSfx();
                    setActiveSection('identity_role');
                  }}
                  onContinue={() => {
                    playClickSfx();
                    setActiveSection('skills');
                  }}
                  onHover={playHoverSfx}
                />
              )}

              {activeSection === 'skills' && (
                <SkillsSection
                  skills={character.skills}
                  stats={character.stats}
                  roleName={character.profile.role}
                  creationMethod={creationMethod}
                  isEditingExisting={isEditingExisting}
                  isProgressionLocked={isEditingPc}
                  isUncappedNpc={isUncappedNpc}
                  onSkillChange={handleSkillChange}
                  onSkillAdd={handleSkillAdd}
                  onSkillDelete={handleSkillDelete}
                  onRerollSkills={handleRerollSkillsOnly}
                  onClearSkills={handleClearSkills}
                  onBack={() => {
                    playClickSfx();
                    setActiveSection('core_stats');
                  }}
                  onContinue={() => {
                    playClickSfx();
                    setActiveSection('lifepath');
                  }}
                  onHover={playHoverSfx}
                />
              )}

              {activeSection === 'lifepath' && (
                <LifepathSection
                  lifepath={character.lifepath}
                  roleName={character.profile.role}
                  isProgressionLocked={isEditingPc}
                  isIpEditable={isEditingNpc || isGmNpcCreate}
                  onChangeLifepath={(up) =>
                    setCharacter((prev) => ({
                      ...prev,
                      lifepath: { ...prev.lifepath, ...up },
                    }))
                  }
                  onBack={() => {
                    playClickSfx();
                    setActiveSection('skills');
                  }}
                  onContinue={() => {
                    playClickSfx();
                    setActiveSection('review_save');
                  }}
                  onHover={playHoverSfx}
                />
              )}

              {activeSection === 'review_save' && (
                <ReviewSaveSection
                  character={character}
                  creationMethod={creationMethod}
                  validation={validation}
                  campaignName={activeCampaign?.name || 'Current Campaign'}
                  targetTypeLabel={targetTypeLabel}
                  isEditingExisting={isEditingExisting}
                  isUncappedNpc={isUncappedNpc}
                  isSaving={isSaving}
                  onJumpSection={(sec) => {
                    playClickSfx();
                    setActiveSection(sec);
                  }}
                  onConfirmSave={handleConfirmSave}
                  onBack={() => {
                    playClickSfx();
                    setActiveSection('lifepath');
                  }}
                  onHover={playHoverSfx}
                />
              )}
            </section>

            {/* RIGHT: PERSISTENT CHARACTER OVERVIEW */}
            <PersistentCharacterOverview
              character={character}
              creationMethod={creationMethod}
              validation={validation}
              isEditingExisting={isEditingExisting}
              isCollapsedMobile={isOverviewCollapsedMobile}
              onToggleCollapseMobile={() => setIsOverviewCollapsedMobile((v) => !v)}
              onJumpSection={(sec) => {
                playClickSfx();
                setActiveSection(sec);
              }}
            />
          </div>
        )}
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
          characterId={savedCharacterIdForExport}
          characterName={character.profile.name || editingCharacter?.characterName || 'Character'}
          hasUnsavedChanges={Boolean(
            savedCharacterIdForExport &&
              lastSavedSnapshotJson &&
              JSON.stringify(character) !== lastSavedSnapshotJson
          )}
          isParentLoading={isSaving}
          onClose={() => setIsFoundryExportOpen(false)}
          onHover={playHoverSfx}
          onClickSfx={playClickSfx}
        />
      )}
    </div>
  );
};
