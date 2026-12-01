import React, { useState, useEffect } from 'react';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { NavItem } from '../../ui-elements/navigation/NavItem';
import { ActiveCampaignPill } from '../../ui-elements/navigation/ActiveCampaignPill';
import { TabNavigation, TabKey } from './TabNavigation';
import { CharacterCreatorHeader } from './CharacterCreatorHeader';
import { CharacterProfilePanel } from './CharacterProfilePanel';
import { CoreStatsPanel } from './CoreStatsPanel';
import { SkillsPanel } from './SkillsPanel';
import { WeaponsArmorPanel } from './WeaponsArmorPanel';
import { LifepathPanel } from './LifepathPanel';
import { CyberwarePanel } from './CyberwarePanel';
import { InventoryDetailsPanel } from './InventoryDetailsPanel';

import { getNavigationItemsForRole } from '../../ui-elements/navigation/navigationData';
import { DEFAULT_CHARACTER, CYBERPUNK_ROLES, rollStreetratCharacter, rollEdgerunnerCharacter } from './characterRulesData';
import { CompleteCharacter, StatKey, SkillEntry } from '../../types/character';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { getAssetUrl } from '../../utils/assets';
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

export const CharacterCreatorPage: React.FC<CharacterCreatorPageProps> = ({
  onNavigateHome,
  onNavigateMap,
  onNavigateTab
}) => {
  const { user } = useAuth();
  const {
    activeCampaign,
    activeRole,
    editingCharacter,
    setEditingCharacter,
    activeCharacter,
    refreshActiveCharacter,
  } = useCampaign();
  const roleNavItems = getNavigationItemsForRole(activeRole);

  const isEditingExisting = Boolean(
    editingCharacter && editingCharacter.campaignId === activeCampaign?.id
  );
  const isEditingNpc = Boolean(isEditingExisting && editingCharacter?.characterType === 'npc');
  const isEditingPc = Boolean(isEditingExisting && editingCharacter?.characterType === 'pc');

  const [character, setCharacter] = useState<CompleteCharacter>(() =>
    editingCharacter && editingCharacter.campaignId === activeCampaign?.id
      ? editingCharacter.characterData
      : DEFAULT_CHARACTER
  );

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [isSavedRecently, setIsSavedRecently] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);

  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  // Keep form synced when switching into/out of character edit mode or switching campaigns
  useEffect(() => {
    setSaveError(null);
    setSaveSuccessMsg(null);
    setIsSavedRecently(false);
    if (editingCharacter && editingCharacter.campaignId === activeCampaign?.id) {
      setCharacter(editingCharacter.characterData);
    } else {
      setCharacter(DEFAULT_CHARACTER);
    }
  }, [editingCharacter?.id, activeCampaign?.id]);

  // Save character to Supabase (creates new PC/NPC or updates an edited PC/NPC directly in Supabase)
  const handleSaveCharacter = async () => {
    if (isSaving) return;
    setSaveError(null);
    setSaveSuccessMsg(null);

    if (!activeCampaign) {
      setSaveError('No active campaign selected. Select a campaign before saving.');
      return;
    }
    if (!user || user.isGuest) {
      setSaveError('You must be signed in with a registered operative account to save to Supabase.');
      return;
    }
    if (!character.profile.name.trim()) {
      setSaveError('Character Name is required. Enter a name in the top bar before saving.');
      return;
    }

    setIsSaving(true);
    try {
      if (editingCharacter && editingCharacter.campaignId === activeCampaign.id) {
        const res = await updateCampaignCharacterSheet(activeCampaign.id, editingCharacter.id, character);
        if (res.error) {
          setSaveError(res.error);
        } else {
          if (res.character) {
            setEditingCharacter(res.character);
            if (activeCharacter?.id === res.character.id) {
              await refreshActiveCharacter();
            }
          }
          setIsSavedRecently(true);
          const typeLabel = editingCharacter.characterType === 'npc' ? 'NPC' : 'Player Character';
          setSaveSuccessMsg(`${typeLabel} "${character.profile.name.trim()}" updated in ${activeCampaign.name}.`);
          playModalSfx();
          setTimeout(() => setIsSavedRecently(false), 3000);
        }
      } else {
        const res = await createCampaignCharacterRpc(activeCampaign.id, character);
        if (res.error) {
          setSaveError(res.error);
        } else {
          setIsSavedRecently(true);
          setSaveSuccessMsg(
            activeRole === 'gm'
              ? `NPC "${character.profile.name.trim()}" saved to ${activeCampaign.name}.`
              : `Player Character "${character.profile.name.trim()}" saved to ${activeCampaign.name}.`
          );
          playModalSfx();
          setTimeout(() => setIsSavedRecently(false), 3000);
        }
      }
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save character to Supabase.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancelEditCharacter = () => {
    playClickSfx();
    const returnTab = activeRole === 'gm' ? 'gm-roster' : 'player-characters';
    setEditingCharacter(null);
    setCharacter(DEFAULT_CHARACTER);
    onNavigateTab?.(returnTab);
  };

  // Auto-recalculate derived stats when BODY or WILL or EMP changes
  useEffect(() => {
    const body = character.stats.BODY || 0;
    const will = character.stats.WILL || 0;
    const emp = character.stats.EMP || 0;

    if (body === 0 && will === 0 && emp === 0) {
      return;
    }

    // HP = 10 + 5 * ceil((BODY + WILL)/2)
    const avgBodyWill = Math.ceil((body + will) / 2);
    const calculatedMaxHp = 10 + 5 * avgBodyWill;
    const calculatedSeriouslyWounded = Math.ceil(calculatedMaxHp / 2);
    const calculatedHumanity = emp * 10;

    setCharacter(prev => ({
      ...prev,
      stats: {
        ...prev.stats,
        maxHp: calculatedMaxHp,
        currentHp: prev.stats.currentHp === 0 ? calculatedMaxHp : Math.min(prev.stats.currentHp, calculatedMaxHp),
        seriouslyWounded: calculatedSeriouslyWounded,
        deathSave: body,
        maxHumanity: calculatedHumanity,
        humanity: prev.stats.humanity === 0 ? calculatedHumanity : Math.min(prev.stats.humanity, calculatedHumanity)
      }
    }));
  }, [character.stats.BODY, character.stats.WILL, character.stats.EMP]);

  // Calculate creation progress
  const calculateProgress = (): number => {
    let score = 0;
    if (character.profile.name.trim()) score += 15;
    if (character.profile.role) score += 15;
    const statsFilled = Object.values(character.stats).filter(v => typeof v === 'number' && v >= 2).length;
    if (statsFilled >= 10) score += 25;
    const skillsPoints = character.skills.reduce((sum, s) => sum + s.level, 0);
    if (skillsPoints >= 20) score += 20;
    if (character.lifepath.culturalOrigins && character.lifepath.personality) score += 15;
    if (character.weapons.length > 0 && character.inventory.gear.length > 0) score += 10;
    return Math.min(100, score);
  };

  const progress = calculateProgress();

  // Nav selection
  const handleNavSelect = (item: any) => {
    playClickSfx();
    if (item.id === 'character') {
      // already on character creator
      return;
    }
    if (item.id === 'map') {
      if (onNavigateMap) onNavigateMap();
      return;
    }
    if (onNavigateTab) {
      onNavigateTab(item.id);
    } else {
      onNavigateHome();
    }
  };

  // Stat changes
  const handleStatChange = (statKey: StatKey, value: number) => {
    setCharacter(prev => ({
      ...prev,
      stats: {
        ...prev.stats,
        [statKey]: value
      }
    }));
  };

  // Apply Role Template stats
  const handleApplyRoleTemplate = () => {
    const role = CYBERPUNK_ROLES.find(r => r.name.toLowerCase() === character.profile.role.toLowerCase());
    if (role) {
      playClickSfx();
      setCharacter(prev => ({
        ...prev,
        stats: {
          ...prev.stats,
          ...role.statsTemplate
        }
      }));
    }
  };

  // Skill changes
  const handleSkillChange = (skillId: string, newLevel: number) => {
    setCharacter(prev => ({
      ...prev,
      skills: prev.skills.map(s => (s.id === skillId ? { ...s, level: newLevel } : s))
    }));
  };

  // Add custom sub-skill (Language, Local Expert, Science, Play Instrument)
  const handleSkillAdd = (newSkill: SkillEntry) => {
    playClickSfx();
    setCharacter(prev => ({
      ...prev,
      skills: [...prev.skills, newSkill]
    }));
    showToast(`✓ SKILL ADDED // ${newSkill.name.toUpperCase()} (LVL ${newSkill.level})`);
  };

  // Remove custom skill
  const handleSkillDelete = (skillId: string) => {
    playClickSfx();
    setCharacter(prev => ({
      ...prev,
      skills: prev.skills.filter(s => s.id !== skillId)
    }));
    showToast('REMOVED CUSTOM SKILL');
  };

  // Quick Character Builders: Streetrat & Edgerunner
  const [quickBuildToast, setQuickBuildToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setQuickBuildToast(msg);
    setTimeout(() => setQuickBuildToast(null), 4500);
  };

  const handleQuickBuildStreetrat = () => {
    playModalSfx();
    const targetRole = character.profile.role || 'Solo';
    const result = rollStreetratCharacter(targetRole, character.lifepath.culturalOrigins);

    setCharacter(prev => ({
      ...prev,
      profile: {
        ...prev.profile,
        role: result.role,
        roleAbility: result.roleAbility,
        roleAbilityRank: result.roleAbilityRank
      },
      stats: {
        ...prev.stats,
        ...result.stats
      },
      skills: result.skills,
      weapons: result.weapons,
      armor: result.armor,
      cyberware: result.cyberware,
      inventory: {
        ...prev.inventory,
        gear: result.gear,
        ammo: result.ammo,
        cash: result.cash,
        fashion: result.fashion,
        housingLocation: '',
        housingRent: '',
        lifestyle: ''
      }
    }));

    showToast(`🎲 STREETRAT TEMPLATE APPLIED // ${result.role.toUpperCase()} (Roll: ${result.roll}/10) // Stats, Skills, Weapons, Armor, Gear, Cyberware & 500 eb Cash Loaded`);
  };

  const handleQuickBuildEdgerunner = () => {
    playModalSfx();
    const targetRole = character.profile.role || 'Solo';
    const result = rollEdgerunnerCharacter(targetRole, character.lifepath.culturalOrigins);

    setCharacter(prev => ({
      ...prev,
      profile: {
        ...prev.profile,
        role: result.role,
        roleAbility: result.roleAbility,
        roleAbilityRank: result.roleAbilityRank
      },
      stats: {
        ...prev.stats,
        ...result.stats
      },
      skills: result.skills,
      weapons: result.weapons,
      armor: result.armor,
      cyberware: result.cyberware,
      inventory: {
        ...prev.inventory,
        gear: result.gear,
        ammo: result.ammo,
        cash: result.cash,
        fashion: result.fashion,
        housingLocation: '',
        housingRent: '',
        lifestyle: ''
      }
    }));

    showToast(`⚡ EDGERUNNER BUILD APPLIED // ${result.role.toUpperCase()} (Roll: ${result.roll}/10) // Stats, Skills, Weapons, Armor, Gear, Cyberware & 500 eb Cash Loaded`);
  };

  const handleResetCharacter = () => {
    if (window.confirm('Reset Character Creator to a blank sheet? All unsaved inputs will be cleared.')) {
      setCharacter(DEFAULT_CHARACTER);
      setSaveError(null);
      setSaveSuccessMsg(null);
      playModalSfx();
      showToast('🔄 CHARACTER SHEET RESET TO BLANK DEFAULTS');
    }
  };

  // Weapon actions
  const handleAddWeapon = (weapon: any) => {
    setCharacter(prev => ({ ...prev, weapons: [...prev.weapons, weapon] }));
    playClickSfx();
  };

  const handleRemoveWeapon = (weaponId: string) => {
    setCharacter(prev => ({ ...prev, weapons: prev.weapons.filter(w => w.id !== weaponId) }));
  };

  const handleUpdateWeapon = (weaponId: string, updated: any) => {
    setCharacter(prev => ({
      ...prev,
      weapons: prev.weapons.map(w => (w.id === weaponId ? { ...w, ...updated } : w))
    }));
  };

  return (
    <div style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.96)',
          boxShadow: '0 0 30px rgba(255, 0, 60, 0.18), inset 0 0 35px rgba(255, 0, 60, 0.04)',
          padding: '16px 22px 14px 22px'
        }}
      >
        {/* Corner Accents */}
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Top Header Bar */}
        <CharacterCreatorHeader
          characterName={character.profile.name}
          onNameChange={(name) => setCharacter(prev => ({ ...prev, profile: { ...prev.profile, name } }))}
          onSaveDraft={handleSaveCharacter}
          onReset={handleResetCharacter}
          onCancelEdit={isEditingExisting ? handleCancelEditCharacter : undefined}
          progress={progress}
          onHover={playHoverSfx}
          isSaved={isSavedRecently}
          isSaving={isSaving}
          saveLabel={
            isEditingNpc
              ? 'UPDATE NPC'
              : isEditingPc
              ? 'UPDATE CHARACTER'
              : activeRole === 'gm'
              ? 'SAVE NPC'
              : 'SAVE CHARACTER'
          }
          savedLabel={
            isEditingNpc
              ? 'NPC UPDATED!'
              : isEditingPc
              ? 'CHARACTER UPDATED!'
              : 'SAVED TO CAMPAIGN!'
          }
          subtitle={
            isEditingNpc && editingCharacter
              ? `EDITING CAMPAIGN NPC // ${editingCharacter.characterName.toUpperCase()}`
              : isEditingPc && editingCharacter
              ? `${activeRole === 'gm' ? 'GM EDITING PLAYER CHARACTER' : 'EDITING PLAYER CHARACTER'} // ${editingCharacter.characterName.toUpperCase()}`
              : activeRole === 'gm'
              ? `CAMPAIGN NPC CREATOR // ${activeCampaign?.name.toUpperCase() || 'NO CAMPAIGN'}`
              : `PLAYER CHARACTER CREATOR // ${activeCampaign?.name.toUpperCase() || 'NO CAMPAIGN'}`
          }
        />

        {/* Main 2-Column Creator Layout: Left Sidebar Nav + Right Character Dashboard */}
        <main className="cyber-page-layout">
          {/* Left Sidebar */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Logo */}
            <div
              onClick={onNavigateHome}
              onMouseEnter={playHoverSfx}
              style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', marginBottom: '4px' }}
            >
              <img
                src={getAssetUrl('/images/logo.png')}
                alt="CYBERPUNK RED"
                style={{
                  height: '56px',
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 0 10px rgba(255, 0, 60, 0.7))',
                  transition: 'filter 0.2s ease'
                }}
              />
            </div>

            {/* Nav Items */}
            <nav style={{ display: 'flex', flexDirection: 'column', gap: '9px' }}>
              {roleNavItems.map(item => (
                <NavItem
                  key={item.id}
                  id={item.id}
                  label={item.label}
                  icon={item.icon}
                  isActive={item.id === 'character'}
                  onClick={() => handleNavSelect(item)}
                  onHover={playHoverSfx}
                />
              ))}
            </nav>

            {/* Sidebar Art Box with Stencil Graffiti */}
            <div
              style={{
                border: '1px solid var(--red-border)',
                position: 'relative',
                background: '#060608',
                overflow: 'hidden',
                display: 'flex',
                flexDirection: 'column',
                boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.8), 0 0 10px rgba(255, 0, 60, 0.15)'
              }}
            >
              <img
                src={getAssetUrl('/images/skyline.jpg')}
                alt="Night City Skyline"
                style={{
                  width: '100%',
                  height: '340px',
                  objectFit: 'cover',
                  objectPosition: 'center',
                  display: 'block',
                  filter: 'contrast(1.1) brightness(0.95)'
                }}
              />

              {/* Stencil "NEVER FADE AWAY" Graffiti Overlay */}
              <div
                style={{
                  position: 'absolute',
                  bottom: '36px',
                  left: '14px',
                  right: '14px',
                  pointerEvents: 'none'
                }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '26px',
                    fontWeight: 900,
                    color: 'var(--red-neon)',
                    letterSpacing: '3px',
                    lineHeight: '1.1',
                    textTransform: 'uppercase',
                    textShadow: '0 0 12px rgba(255, 0, 60, 0.9), 2px 2px 0px #000000',
                    transform: 'rotate(-4deg)'
                  }}
                >
                  NEVER
                  <br />
                  FADE
                  <br />
                  AWAY
                </div>
              </div>

              {/* Status bar */}
              <div
                style={{
                  position: 'absolute',
                  bottom: 0,
                  left: 0,
                  right: 0,
                  padding: '6px 10px',
                  background: 'rgba(3, 3, 5, 0.9)',
                  borderTop: '1px solid rgba(255, 0, 60, 0.4)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '9.5px',
                  color: 'var(--red-bright)',
                  letterSpacing: '1px'
                }}
              >
                <span>&gt;&gt;&gt; SYSTEM ONLINE</span>
                <span>NC-2077</span>
              </div>
            </div>

            {/* Active Campaign Switcher */}
            <ActiveCampaignPill onHover={playHoverSfx} onClickSfx={playClickSfx} />

            {/* Quick Action Buttons */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              <button
                type="button"
                onClick={onNavigateHome}
                onMouseEnter={playHoverSfx}
                style={{
                  background: 'transparent',
                  border: '1px solid var(--red-border)',
                  color: 'var(--red-bright)',
                  fontFamily: 'var(--font-display)',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '6px',
                  cursor: 'pointer'
                }}
              >
                &larr; MAIN TERMINAL
              </button>
              <button
                type="button"
                onClick={handleResetCharacter}
                onMouseEnter={playHoverSfx}
                style={{
                  background: 'rgba(255, 0, 60, 0.1)',
                  border: '1px solid rgba(216, 17, 36, 0.5)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-display)',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '6px',
                  cursor: 'pointer'
                }}
              >
                RESET SHEET
              </button>
            </div>
          </aside>

          {/* Right Area: Tabs + Selected View */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Editing Character Banner (NPC or Player Character) */}
            {isEditingExisting && editingCharacter && (
              <div
                style={{
                  background: isEditingPc && activeRole === 'gm' ? 'rgba(0, 240, 255, 0.1)' : 'rgba(255, 183, 0, 0.12)',
                  border: `1.5px solid ${isEditingPc && activeRole === 'gm' ? '#00f0ff' : '#ffb700'}`,
                  color: isEditingPc && activeRole === 'gm' ? '#8ff8ff' : '#ffd166',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  padding: '10px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <span>
                  {isEditingNpc
                    ? `✎ EDITING CAMPAIGN NPC: ${editingCharacter.characterName}`
                    : activeRole === 'gm'
                    ? `✎ GM EDITING PLAYER CHARACTER: ${editingCharacter.characterName} (UPDATES PLAYER SHEET DIRECTLY)`
                    : `✎ EDITING PLAYER CHARACTER: ${editingCharacter.characterName}`}
                </span>
                <button
                  type="button"
                  onClick={handleCancelEditCharacter}
                  style={{
                    background: 'transparent',
                    border: `1px solid ${isEditingPc && activeRole === 'gm' ? '#00f0ff' : '#ffb700'}`,
                    color: isEditingPc && activeRole === 'gm' ? '#8ff8ff' : '#ffd166',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    cursor: 'pointer',
                  }}
                >
                  {activeRole === 'gm' ? 'CANCEL & RETURN TO NPCs & PLAYERS' : 'CANCEL & RETURN TO CHARACTERS'}
                </button>
              </div>
            )}

            {/* Save Error / Success Feedback */}
            {saveError && (
              <div
                style={{
                  background: 'rgba(255, 0, 60, 0.16)',
                  border: '1.5px solid #ff003c',
                  color: '#ff6685',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '14px',
                  fontWeight: 700,
                  padding: '10px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <span>⚠ {saveError}</span>
                <button
                  type="button"
                  onClick={() => setSaveError(null)}
                  style={{ background: 'none', border: 'none', color: '#ff6685', cursor: 'pointer', fontWeight: 800 }}
                >
                  ✕
                </button>
              </div>
            )}

            {saveSuccessMsg && (
              <div
                style={{
                  background: 'rgba(0, 240, 255, 0.12)',
                  border: '1.5px solid #00f0ff',
                  color: '#00f0ff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '14px',
                  fontWeight: 700,
                  padding: '10px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <span>✓ {saveSuccessMsg}</span>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateTab(activeRole === 'gm' ? 'gm-roster' : 'player-characters')
                    }
                    style={{
                      background: 'rgba(0, 240, 255, 0.18)',
                      border: '1px solid #00f0ff',
                      color: '#ffffff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      fontWeight: 700,
                      padding: '5px 12px',
                      cursor: 'pointer',
                    }}
                  >
                    {activeRole === 'gm' ? 'VIEW NPCs & PLAYERS →' : 'VIEW PLAYER CHARACTERS →'}
                  </button>
                )}
              </div>
            )}

            {/* Quick Build Toast Notification */}
            {quickBuildToast && (
              <div
                style={{
                  background: 'rgba(255, 0, 60, 0.15)',
                  border: '1.5px solid var(--red-neon)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  fontWeight: 700,
                  padding: '8px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  boxShadow: '0 0 15px rgba(255, 0, 60, 0.4)'
                }}
              >
                <span style={{ color: 'var(--red-neon)', fontSize: '16px' }}>⚡</span>
                <span>{quickBuildToast}</span>
              </div>
            )}

            {/* Tab Navigation */}
            <TabNavigation
              activeTab={activeTab}
              onTabChange={(tab) => {
                playClickSfx();
                setActiveTab(tab);
              }}
              onHover={playHoverSfx}
            />

            {/* OVERVIEW TAB: Displays all panels matching Character Creator.png */}
            {activeTab === 'overview' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Top Row: Character Profile + Core Stats */}
                <div className="character-creator-grid">
                  <CharacterProfilePanel
                    profile={character.profile}
                    onChange={(up) => setCharacter(prev => ({ ...prev, profile: { ...prev.profile, ...up } }))}
                    onQuickBuildStreetrat={handleQuickBuildStreetrat}
                    onQuickBuildEdgerunner={handleQuickBuildEdgerunner}
                    onHover={playHoverSfx}
                  />
                  <CoreStatsPanel
                    stats={character.stats}
                    onChangeStat={handleStatChange}
                    onChangeField={(field, val) => setCharacter(prev => ({ ...prev, stats: { ...prev.stats, [field]: val } }))}
                    onApplyRoleTemplate={handleApplyRoleTemplate}
                    onHover={playHoverSfx}
                  />
                </div>

                {/* Second Row: Skills Panel */}
                <SkillsPanel
                  skills={character.skills}
                  stats={character.stats}
                  onSkillChange={handleSkillChange}
                  onSkillAdd={handleSkillAdd}
                  onSkillDelete={handleSkillDelete}
                  onHover={playHoverSfx}
                />

                {/* Third Row: Weapons & Armor */}
                <WeaponsArmorPanel
                  weapons={character.weapons}
                  armor={character.armor}
                  onAddWeapon={handleAddWeapon}
                  onRemoveWeapon={handleRemoveWeapon}
                  onUpdateWeapon={handleUpdateWeapon}
                  onUpdateArmor={(slot, val) => setCharacter(prev => ({ ...prev, armor: { ...prev.armor, [slot]: val } }))}
                  onHover={playHoverSfx}
                />

                {/* Fourth Row: Lifepath & Reputation */}
                <LifepathPanel
                  lifepath={character.lifepath}
                  onChange={(up) => setCharacter(prev => ({ ...prev, lifepath: { ...prev.lifepath, ...up } }))}
                  onHover={playHoverSfx}
                />

                {/* Fifth Row: Cyberware with Biometric Skeleton */}
                <CyberwarePanel
                  cyberware={character.cyberware}
                  onChangeCyberware={(newCyberware) => setCharacter(prev => ({ ...prev, cyberware: newCyberware }))}
                  onChangeFoundational={(k, up) => setCharacter(prev => ({
                    ...prev,
                    cyberware: {
                      ...prev.cyberware,
                      [k]: { ...(prev.cyberware[k] as any), ...up }
                    }
                  }))}
                  onHover={playHoverSfx}
                />

                {/* Bottom Row: Inventory & Personal Details */}
                <InventoryDetailsPanel
                  inventory={character.inventory}
                  onChange={(up) => setCharacter(prev => ({ ...prev, inventory: { ...prev.inventory, ...up } }))}
                  onHover={playHoverSfx}
                />
              </div>
            )}

            {/* STATS & SKILLS TAB */}
            {activeTab === 'stats_skills' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <CoreStatsPanel
                  stats={character.stats}
                  onChangeStat={handleStatChange}
                  onChangeField={(field, val) => setCharacter(prev => ({ ...prev, stats: { ...prev.stats, [field]: val } }))}
                  onApplyRoleTemplate={handleApplyRoleTemplate}
                  onHover={playHoverSfx}
                />
                <SkillsPanel
                  skills={character.skills}
                  stats={character.stats}
                  onSkillChange={handleSkillChange}
                  onSkillAdd={handleSkillAdd}
                  onSkillDelete={handleSkillDelete}
                  onHover={playHoverSfx}
                />
              </div>
            )}

            {/* LIFEPATH TAB */}
            {activeTab === 'lifepath' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <LifepathPanel
                  lifepath={character.lifepath}
                  onChange={(up) => setCharacter(prev => ({ ...prev, lifepath: { ...prev.lifepath, ...up } }))}
                  onHover={playHoverSfx}
                />
              </div>
            )}

            {/* GEAR & COMBAT TAB */}
            {activeTab === 'gear_combat' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <WeaponsArmorPanel
                  weapons={character.weapons}
                  armor={character.armor}
                  onAddWeapon={handleAddWeapon}
                  onRemoveWeapon={handleRemoveWeapon}
                  onUpdateWeapon={handleUpdateWeapon}
                  onUpdateArmor={(slot, val) => setCharacter(prev => ({ ...prev, armor: { ...prev.armor, [slot]: val } }))}
                  onHover={playHoverSfx}
                />
                <InventoryDetailsPanel
                  inventory={character.inventory}
                  onChange={(up) => setCharacter(prev => ({ ...prev, inventory: { ...prev.inventory, ...up } }))}
                  onHover={playHoverSfx}
                />
              </div>
            )}

            {/* CYBERWARE TAB */}
            {activeTab === 'cyberware' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <CyberwarePanel
                  cyberware={character.cyberware}
                  onChangeCyberware={(newCyberware) => setCharacter(prev => ({ ...prev, cyberware: newCyberware }))}
                  onChangeFoundational={(k, up) => setCharacter(prev => ({
                    ...prev,
                    cyberware: {
                      ...prev.cyberware,
                      [k]: { ...(prev.cyberware[k] as any), ...up }
                    }
                  }))}
                  onHover={playHoverSfx}
                />
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};
