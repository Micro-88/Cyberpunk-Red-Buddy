import React, { useState, useEffect } from 'react';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { NavItem } from '../../ui-elements/navigation/NavItem';
import { TabNavigation, TabKey } from './TabNavigation';
import { CharacterCreatorHeader } from './CharacterCreatorHeader';
import { CharacterProfilePanel } from './CharacterProfilePanel';
import { CoreStatsPanel } from './CoreStatsPanel';
import { SkillsPanel } from './SkillsPanel';
import { WeaponsArmorPanel } from './WeaponsArmorPanel';
import { LifepathPanel } from './LifepathPanel';
import { CyberwarePanel } from './CyberwarePanel';
import { InventoryDetailsPanel } from './InventoryDetailsPanel';

import { navigationItems } from '../../ui-elements/navigation/navigationData';
import { DEFAULT_CHARACTER, CYBERPUNK_ROLES, rollStreetratCharacter, rollEdgerunnerCharacter } from './characterRulesData';
import { CompleteCharacter, StatKey, SkillEntry } from '../../types/character';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { getAssetUrl } from '../../utils/assets';

interface CharacterCreatorPageProps {
  onNavigateHome: () => void;
  onNavigateMap?: () => void;
  onNavigateTab?: (targetId: string) => void;
}

const STORAGE_KEY = 'cyberpunk_red_character_draft';

export const CharacterCreatorPage: React.FC<CharacterCreatorPageProps> = ({
  onNavigateHome,
  onNavigateMap,
  onNavigateTab
}) => {
  const [character, setCharacter] = useState<CompleteCharacter>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return DEFAULT_CHARACTER;
  });

  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [isSavedRecently, setIsSavedRecently] = useState(false);

  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  // Save to localStorage
  const handleSaveDraft = () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(character));
      setIsSavedRecently(true);
      playModalSfx();
      setTimeout(() => setIsSavedRecently(false), 2500);
    } catch (e) {
      console.error('Failed to save character draft', e);
    }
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
      cyberware: result.cyberware,
      inventory: {
        ...prev.inventory,
        cash: result.cash
      }
    }));

    showToast(`🎲 STREETRAT TEMPLATE APPLIED // ${result.role.toUpperCase()} (Roll: ${result.roll}/10) // Stats, Skills, Cyberware & 500 eb Cash Loaded`);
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
      cyberware: result.cyberware,
      inventory: {
        ...prev.inventory,
        cash: result.cash
      }
    }));

    showToast(`⚡ EDGERUNNER BUILD APPLIED // ${result.role.toUpperCase()} (Roll: ${result.roll}/10) // Stats, Skills, Cyberware & 500 eb Cash Loaded`);
  };

  const handleResetCharacter = () => {
    if (window.confirm('Reset Character Creator to a blank sheet? All unsaved inputs and draft progress will be cleared.')) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch (e) {
        console.error('Failed to clear character draft', e);
      }
      setCharacter(DEFAULT_CHARACTER);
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
          onSaveDraft={handleSaveDraft}
          onReset={handleResetCharacter}
          progress={progress}
          onHover={playHoverSfx}
          isSaved={isSavedRecently}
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
              {navigationItems.map(item => (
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
