import React, { useMemo, useState } from 'react';
import { CoreStats, SkillEntry, StatKey } from '../../../types/character';
import { SUB_SKILL_PRESETS } from '../characterRulesData';
import { SkillRow } from '../SkillRow';
import {
  CreationMethod,
  SKILL_DESCRIPTIONS,
  STARTING_SKILL_BUDGET,
  computeSkillPointsSpent,
} from '../characterCreatorUtils';

interface SkillsSectionProps {
  skills: SkillEntry[];
  stats: CoreStats;
  roleName: string;
  creationMethod: CreationMethod;
  isEditingExisting: boolean;
  isProgressionLocked?: boolean;
  isUncappedNpc?: boolean;
  onSkillChange: (skillId: string, newLevel: number) => void;
  onSkillAdd: (newSkill: SkillEntry) => void;
  onSkillDelete: (skillId: string) => void;
  onRerollSkills?: (mode: 'streetrat' | 'edgerunner') => void;
  onClearSkills?: () => void;
  onBack: () => void;
  onContinue: () => void;
  onHover?: () => void;
}

export const SkillsSection: React.FC<SkillsSectionProps> = ({
  skills,
  stats,
  roleName,
  creationMethod,
  isEditingExisting,
  isProgressionLocked = false,
  isUncappedNpc = false,
  onSkillChange,
  onSkillAdd,
  onSkillDelete,
  onRerollSkills,
  onClearSkills,
  onBack,
  onContinue,
  onHover,
}) => {
  const [searchText, setSearchText] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [allocatedOnly, setAllocatedOnly] = useState(false);
  const [collapsedCats, setCollapsedCats] = useState<Record<string, boolean>>({});

  // Custom specialty modal state
  const [subSkillDialog, setSubSkillDialog] = useState<SkillEntry | null>(null);
  const [customName, setCustomName] = useState('');
  const [chosenStat, setChosenStat] = useState<StatKey>('INT');
  const [initialLevel, setInitialLevel] = useState<number>(2);

  const totalSkillPoints = computeSkillPointsSpent(skills);
  const remainingPoints = STARTING_SKILL_BUDGET - totalSkillPoints;

  const categories = useMemo(
    () => Array.from(new Set(skills.map((s) => s.category))),
    [skills]
  );

  const filteredSkills = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return skills.filter((s) => {
      if (selectedCategory !== 'ALL' && s.category !== selectedCategory) return false;
      if (allocatedOnly && s.level <= 0) return false;
      if (!q) return true;
      const desc = (SKILL_DESCRIPTIONS[s.id] || '').toLowerCase();
      return (
        s.name.toLowerCase().includes(q) ||
        s.stat.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        desc.includes(q)
      );
    });
  }, [skills, searchText, selectedCategory, allocatedOnly]);

  const toggleCategoryCollapse = (cat: string) => {
    setCollapsedCats((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const setAllCategoriesExpanded = (expand: boolean) => {
    const next: Record<string, boolean> = {};
    categories.forEach((c) => {
      next[c] = !expand;
    });
    setCollapsedCats(next);
  };

  const handleSafeSkillChange = (skillId: string, requestedLevel: number) => {
    const targetSkill = skills.find((s) => s.id === skillId);
    if (!targetSkill) return;

    if (isUncappedNpc) {
      onSkillChange(skillId, Math.max(0, requestedLevel));
      return;
    }

    const multiplier = targetSkill.isDoubleCost ? 2 : 1;
    const pointsWithout = totalSkillPoints - targetSkill.level * multiplier;
    const maxAllowed = Math.min(
      10,
      Math.max(0, Math.floor((STARTING_SKILL_BUDGET - pointsWithout) / multiplier))
    );
    const safeLevel = Math.max(0, Math.min(maxAllowed, requestedLevel));
    onSkillChange(skillId, safeLevel);
  };

  const handleOpenAddDialog = (baseSkill: SkillEntry) => {
    setSubSkillDialog(baseSkill);
    setChosenStat(baseSkill.stat);
    setCustomName('');
    if (isUncappedNpc) {
      setInitialLevel(2);
      return;
    }
    const multiplier = baseSkill.isDoubleCost ? 2 : 1;
    const maxInitial = Math.min(10, Math.max(0, Math.floor(remainingPoints / multiplier)));
    setInitialLevel(Math.min(2, maxInitial));
  };

  const handleConfirmAddSubSkill = () => {
    if (!subSkillDialog || !customName.trim()) return;

    let basePrefix = 'Specialty';
    if (subSkillDialog.subSkillType === 'language' || subSkillDialog.name.includes('Language')) {
      basePrefix = 'Language';
    } else if (
      subSkillDialog.subSkillType === 'local_expert' ||
      subSkillDialog.name.includes('Local Expert')
    ) {
      basePrefix = 'Local Expert';
    } else if (subSkillDialog.subSkillType === 'science' || subSkillDialog.name.includes('Science')) {
      basePrefix = 'Science';
    } else if (
      subSkillDialog.subSkillType === 'play_instrument' ||
      subSkillDialog.name.includes('Play Instrument')
    ) {
      basePrefix = 'Play Instrument';
    }

    const multiplier = subSkillDialog.isDoubleCost ? 2 : 1;
    const maxAllowed = isUncappedNpc
      ? Number.MAX_SAFE_INTEGER
      : Math.min(10, Math.max(0, Math.floor(remainingPoints / multiplier)));
    const safeLevel = Math.max(0, Math.min(maxAllowed, initialLevel));

    onSkillAdd({
      id: `sub_${subSkillDialog.id}_${Date.now()}`,
      name: `${basePrefix} (${customName.trim()})`,
      stat: chosenStat,
      level: safeLevel,
      category: subSkillDialog.category,
      isDoubleCost: subSkillDialog.isDoubleCost,
      isCustom: true,
    });
    setSubSkillDialog(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontFamily: 'var(--font-mono)' }}>
      {/* Header + Point Budget + Method Actions */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid var(--red-border)',
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.3px', fontWeight: 700 }}>
              SECTION 03 // COMPETENCY ALLOCATION
            </div>
            <h2
              style={{
                margin: '3px 0 4px',
                fontFamily: 'var(--font-display)',
                fontSize: '19px',
                color: '#ffffff',
                letterSpacing: '1.2px',
              }}
            >
              SKILLS
            </h2>
            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14.5px', color: 'rgba(255,255,255,0.72)' }}>
              {isProgressionLocked
                ? 'Skill ranks are managed in Character Progression for saved Player Characters.'
                : isUncappedNpc
                ? 'GM Boss / NPC Uncapped Mode: assign any skill rank with no 86-point budget or Rank 10 limit.'
                : <>Allocate starting skill ranks (86-point budget; skills marked <strong style={{ color: '#ffcc00' }}>x2</strong> cost 2 points per rank).</>}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {!isProgressionLocked && (
              isUncappedNpc ? (
                <div
                  style={{
                    padding: '6px 12px',
                    border: '1px solid #00f0ff',
                    background: 'rgba(0, 240, 255, 0.1)',
                    color: '#00f0ff',
                    fontSize: '12px',
                    fontWeight: 800,
                  }}
                >
                  ★ UNCAPPED NPC SKILLS: {totalSkillPoints} PTS SPENT
                </div>
              ) : (
                <div
                  style={{
                    padding: '6px 12px',
                    border: `1px solid ${
                      totalSkillPoints === STARTING_SKILL_BUDGET
                        ? '#00ff88'
                        : totalSkillPoints > STARTING_SKILL_BUDGET
                        ? 'var(--red-neon)'
                        : '#ffb700'
                    }`,
                    background:
                      totalSkillPoints === STARTING_SKILL_BUDGET
                        ? 'rgba(0, 255, 136, 0.12)'
                        : 'var(--red-tint-sm)',
                    color:
                      totalSkillPoints === STARTING_SKILL_BUDGET
                        ? '#00ff88'
                        : totalSkillPoints > STARTING_SKILL_BUDGET
                        ? 'var(--accent-label)'
                        : '#ffb700',
                    fontSize: '12px',
                    fontWeight: 800,
                  }}
                >
                  PTS: {totalSkillPoints} / {STARTING_SKILL_BUDGET} (
                  {remainingPoints >= 0 ? `${remainingPoints} LEFT` : `${Math.abs(remainingPoints)} OVER`})
                </div>
              )
            )}

            {!isProgressionLocked && !isEditingExisting && creationMethod === 'streetrat' && onRerollSkills && (
              <button
                type="button"
                onClick={() => onRerollSkills('streetrat')}
                onMouseEnter={onHover}
                style={{
                  background: 'var(--red-tint-sm)',
                  border: '1px solid var(--red-border)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '7px 10px',
                  cursor: 'pointer',
                }}
              >
                🎲 APPLY {roleName ? roleName.toUpperCase() : 'ROLE'} SKILL PACKAGE
              </button>
            )}

            {!isProgressionLocked && !isEditingExisting && creationMethod === 'edgerunner' && onRerollSkills && (
              <button
                type="button"
                onClick={() => onRerollSkills('edgerunner')}
                onMouseEnter={onHover}
                style={{
                  background: 'rgba(0, 240, 255, 0.12)',
                  border: '1px solid #00f0ff',
                  color: '#00f0ff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  fontWeight: 700,
                  padding: '7px 10px',
                  cursor: 'pointer',
                }}
              >
                ⚡ REROLL EDGERUNNER SKILLS
              </button>
            )}

            {!isProgressionLocked && onClearSkills && (
              <button
                type="button"
                onClick={onClearSkills}
                onMouseEnter={onHover}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255,255,255,0.22)',
                  color: 'rgba(255,255,255,0.72)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  padding: '7px 10px',
                  cursor: 'pointer',
                }}
              >
                ↺ CLEAR SKILLS
              </button>
            )}
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        <div
          className="cyber-skill-row-grid"
          style={{
            paddingTop: '10px',
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search skill, stat (REF, INT), or effect..."
            style={{
              background: '#07070c',
              border: '1px solid var(--red-tint-border)',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12.5px',
              padding: '7px 10px',
              outline: 'none',
            }}
          />

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            style={{
              background: '#07070c',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              padding: '7px 10px',
            }}
          >
            <option value="ALL">ALL CATEGORIES ({categories.length})</option>
            {categories.map((cat) => (
              <option key={cat} value={cat}>
                {cat.toUpperCase()}
              </option>
            ))}
          </select>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '11.5px',
              color: allocatedOnly ? '#00ff88' : 'rgba(255,255,255,0.75)',
              cursor: 'pointer',
              padding: '6px 10px',
              border: `1px solid ${allocatedOnly ? '#00ff88' : 'rgba(255,255,255,0.18)'}`,
              background: allocatedOnly ? 'rgba(0, 255, 136, 0.1)' : 'transparent',
              whiteSpace: 'nowrap',
            }}
          >
            <input
              type="checkbox"
              checked={allocatedOnly}
              onChange={(e) => setAllocatedOnly(e.target.checked)}
              style={{ accentColor: '#00ff88' }}
            />
            <span>RANK &gt; 0 ONLY</span>
          </label>

          <button
            type="button"
            onClick={() => setAllCategoriesExpanded(true)}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#d0d0e0',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              padding: '7px 9px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            EXPAND ALL
          </button>

          <button
            type="button"
            onClick={() => setAllCategoriesExpanded(false)}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.2)',
              color: '#d0d0e0',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              padding: '7px 9px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            COLLAPSE ALL
          </button>
        </div>
      </div>

      {/* Collapsible Category Accordions */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {categories.map((cat) => {
          const catSkills = filteredSkills.filter((s) => s.category === cat);
          if (catSkills.length === 0) return null;

          const isCollapsed = Boolean(collapsedCats[cat]) && !searchText.trim();
          const catPoints = catSkills.reduce(
            (sum, s) => sum + s.level * (s.isDoubleCost ? 2 : 1),
            0
          );
          const activeCount = catSkills.filter((s) => s.level > 0).length;

          return (
            <div
              key={cat}
              style={{
                background: 'rgba(10, 11, 18, 0.94)',
                border: `1px solid ${activeCount > 0 ? 'var(--red-tint-border)' : 'rgba(255, 255, 255, 0.15)'}`,
              }}
            >
              {/* Accordion Header */}
              <button
                type="button"
                onClick={() => toggleCategoryCollapse(cat)}
                onMouseEnter={onHover}
                style={{
                  width: '100%',
                  background: 'var(--red-tint-sm)',
                  border: 'none',
                  borderBottom: isCollapsed ? 'none' : '1px solid var(--red-tint-strong)',
                  padding: '9px 12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  color: '#ffffff',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ color: 'var(--red-bright)', fontWeight: 900, width: '14px' }}>
                    {isCollapsed ? '▸' : '▾'}
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '14.5px',
                      fontWeight: 800,
                      letterSpacing: '1px',
                      textTransform: 'uppercase',
                    }}
                  >
                    {cat} SKILLS
                  </span>
                  <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)', fontFamily: 'var(--font-mono)' }}>
                    ({catSkills.length} listed{activeCount > 0 ? ` · ${activeCount} trained` : ''})
                  </span>
                </div>

                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    color: catPoints > 0 ? '#00ff88' : 'rgba(255,255,255,0.5)',
                  }}
                >
                  {catPoints} PTS SPENT
                </span>
              </button>

              {!isCollapsed && (
                <div style={{ padding: '4px 8px 8px' }}>
                  <div
                    className="cyber-skill-item-grid"
                    style={{
                      padding: '4px 8px',
                      fontSize: '10.5px',
                      color: 'var(--red-bright)',
                      fontWeight: 700,
                      borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                    }}
                  >
                    <span>SKILL &amp; DESCRIPTION</span>
                    <span style={{ textAlign: 'center' }}>RANK</span>
                    <span style={{ textAlign: 'center' }}>STAT</span>
                    <span style={{ textAlign: 'center' }}>BASE</span>
                  </div>

                  {catSkills.map((skill) => {
                    const multiplier = skill.isDoubleCost ? 2 : 1;
                    const pointsWithout = totalSkillPoints - skill.level * multiplier;
                    const maxAllowed = isUncappedNpc
                      ? undefined
                      : Math.min(
                          10,
                          Math.max(0, Math.floor((STARTING_SKILL_BUDGET - pointsWithout) / multiplier))
                        );

                    return (
                      <SkillRow
                        key={skill.id}
                        skill={skill}
                        statValue={stats[skill.stat] || 0}
                        maxAllowedLevel={maxAllowed}
                        allowUncapped={isUncappedNpc}
                        description={
                          SKILL_DESCRIPTIONS[skill.id] ||
                          (skill.isCustom ? 'Custom character specialty skill.' : undefined)
                        }
                        readOnly={isProgressionLocked}
                        onLevelChange={(lvl) => handleSafeSkillChange(skill.id, lvl)}
                        onOpenAddSubSkill={isProgressionLocked ? undefined : handleOpenAddDialog}
                        onDeleteSkill={isProgressionLocked ? undefined : onSkillDelete}
                        onHover={onHover}
                      />
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}

        {filteredSkills.length === 0 && (
          <div
            style={{
              padding: '28px',
              textAlign: 'center',
              background: 'rgba(10, 11, 18, 0.9)',
              border: '1px dashed rgba(255,255,255,0.2)',
              color: 'rgba(255,255,255,0.65)',
              fontSize: '13px',
            }}
          >
            No skills match your search/filter criteria.
          </div>
        )}
      </div>

      {/* Section Nav Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={onBack}
          onMouseEnter={onHover}
          style={{
            background: 'transparent',
            border: '1px solid rgba(255,255,255,0.28)',
            color: '#d0d0e0',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            fontWeight: 700,
            padding: '10px 16px',
            cursor: 'pointer',
          }}
        >
          &larr; CORE STATISTICS
        </button>

        <button
          type="button"
          onClick={onContinue}
          onMouseEnter={onHover}
          style={{
            background: 'var(--red-neon)',
            border: '1px solid var(--accent-highlight)',
            color: '#ffffff',
            fontFamily: 'var(--font-display)',
            fontSize: '13px',
            fontWeight: 800,
            letterSpacing: '1px',
            padding: '10px 20px',
            cursor: 'pointer',
          }}
        >
          CONTINUE TO LIFEPATH &rarr;
        </button>
      </div>

      {/* Add Sub-Skill Specialty Modal */}
      {subSkillDialog && (
        <div
          className="cyber-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
          onClick={() => setSubSkillDialog(null)}
        >
          <div
            className="cyber-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: '#0d0d14',
              border: '2px solid var(--red-neon)',
              padding: '20px',
              maxWidth: '480px',
              width: '100%',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '12px',
                borderBottom: '1px solid var(--red-tint-strong)',
                paddingBottom: '8px',
              }}
            >
              <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', color: '#ffffff', fontSize: '16px' }}>
                ADD {subSkillDialog.name.toUpperCase()} SPECIALTY
              </h3>
              <button
                type="button"
                onClick={() => setSubSkillDialog(null)}
                style={{ background: 'none', border: 'none', color: 'var(--red-bright)', fontSize: '16px', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            {subSkillDialog.subSkillType && SUB_SKILL_PRESETS[subSkillDialog.subSkillType] && (
              <div style={{ marginBottom: '12px' }}>
                <div style={{ fontSize: '11.5px', color: 'var(--red-bright)', marginBottom: '6px' }}>Quick Presets:</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {SUB_SKILL_PRESETS[subSkillDialog.subSkillType].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCustomName(preset)}
                      style={{
                        background: customName === preset ? 'var(--red-tint-strong)' : 'rgba(255,255,255,0.05)',
                        border: `1px solid ${customName === preset ? 'var(--red-neon)' : 'rgba(255,255,255,0.2)'}`,
                        color: '#ffffff',
                        fontSize: '11.5px',
                        padding: '3px 8px',
                        cursor: 'pointer',
                      }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '12px', color: 'var(--red-bright)', marginBottom: '4px' }}>
                Specialty Name:
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="e.g. Japanese, Watson, Chemistry, Guitar"
                style={{
                  width: '100%',
                  background: '#060609',
                  border: '1px solid var(--red-tint-border-strong)',
                  color: '#ffffff',
                  padding: '8px',
                  boxSizing: 'border-box',
                }}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11.5px', color: 'var(--red-bright)', marginBottom: '4px' }}>
                  Governing Stat:
                </label>
                <select
                  value={chosenStat}
                  onChange={(e) => setChosenStat(e.target.value as StatKey)}
                  style={{ width: '100%', background: '#060609', border: '1px solid var(--red-tint-border-strong)', color: '#ffffff', padding: '7px' }}
                >
                  {(['INT', 'REF', 'DEX', 'TECH', 'COOL', 'WILL', 'LUCK', 'MOVE', 'BODY', 'EMP'] as StatKey[]).map(
                    (st) => (
                      <option key={st} value={st}>
                        {st} ({stats[st] || 0})
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11.5px', color: 'var(--red-bright)', marginBottom: '4px' }}>
                  Starting Rank:
                </label>
                <input
                  type="number"
                  min={0}
                  max={isUncappedNpc ? undefined : 10}
                  value={initialLevel}
                  onChange={(e) => {
                    const v = parseInt(e.target.value, 10);
                    if (isUncappedNpc) {
                      setInitialLevel(isNaN(v) ? 0 : Math.max(0, v));
                      return;
                    }
                    const mult = subSkillDialog.isDoubleCost ? 2 : 1;
                    const maxSub = Math.min(10, Math.max(0, Math.floor(remainingPoints / mult)));
                    setInitialLevel(isNaN(v) ? 0 : Math.max(0, Math.min(maxSub, v)));
                  }}
                  style={{ width: '100%', background: '#060609', border: '1px solid var(--red-tint-border-strong)', color: '#ffffff', padding: '7px', textAlign: 'center', boxSizing: 'border-box' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
              <button
                type="button"
                onClick={() => setSubSkillDialog(null)}
                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.28)', color: '#fff', padding: '7px 14px', cursor: 'pointer' }}
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={!customName.trim()}
                onClick={handleConfirmAddSubSkill}
                style={{
                  background: customName.trim() ? 'var(--red-neon)' : 'var(--red-tint-strong)',
                  border: 'none',
                  color: '#fff',
                  padding: '7px 14px',
                  fontWeight: 700,
                  cursor: customName.trim() ? 'pointer' : 'not-allowed',
                }}
              >
                + ADD SPECIALTY
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
