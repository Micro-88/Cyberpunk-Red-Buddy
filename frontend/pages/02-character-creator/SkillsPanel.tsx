import React, { useState } from 'react';
import { SkillEntry, CoreStats, StatKey } from '../../types/character';
import { SkillRow } from './SkillRow';
import { SUB_SKILL_PRESETS } from './characterRulesData';

interface SkillsPanelProps {
  skills: SkillEntry[];
  stats: CoreStats;
  onSkillChange: (skillId: string, newLevel: number) => void;
  onSkillAdd?: (newSkill: SkillEntry) => void;
  onSkillDelete?: (skillId: string) => void;
  onHover?: () => void;
}

export const SkillsPanel: React.FC<SkillsPanelProps> = ({
  skills,
  stats,
  onSkillChange,
  onSkillAdd,
  onSkillDelete,
  onHover
}) => {
  const [filterText, setFilterText] = useState('');
  const [subSkillDialog, setSubSkillDialog] = useState<SkillEntry | null>(null);
  const [customName, setCustomName] = useState<string>('');
  const [chosenStat, setChosenStat] = useState<StatKey>('INT');
  const [initialLevel, setInitialLevel] = useState<number>(2);

  const targetSkillPoints = 86; // Standard starting skill package in CP RED

  // Calculate total skill points spent
  const totalSkillPoints = skills.reduce((sum, s) => sum + s.level * (s.isDoubleCost ? 2 : 1), 0);

  const handleOpenAddDialog = (baseSkill: SkillEntry) => {
    setSubSkillDialog(baseSkill);
    setChosenStat(baseSkill.stat);
    setCustomName('');
    const multiplier = baseSkill.isDoubleCost ? 2 : 1;
    const remaining = Math.max(0, targetSkillPoints - totalSkillPoints);
    const maxInitial = Math.min(10, Math.floor(remaining / multiplier));
    setInitialLevel(Math.min(2, maxInitial));
  };

  const handleConfirmAddSubSkill = () => {
    if (!subSkillDialog || !customName.trim()) return;

    let basePrefix = 'Specialty';
    if (subSkillDialog.subSkillType === 'language' || subSkillDialog.name.includes('Language')) {
      basePrefix = 'Language';
    } else if (subSkillDialog.subSkillType === 'local_expert' || subSkillDialog.name.includes('Local Expert')) {
      basePrefix = 'Local Expert';
    } else if (subSkillDialog.subSkillType === 'science' || subSkillDialog.name.includes('Science')) {
      basePrefix = 'Science';
    } else if (subSkillDialog.subSkillType === 'play_instrument' || subSkillDialog.name.includes('Play Instrument')) {
      basePrefix = 'Play Instrument';
    }

    const cleanName = customName.trim();
    const finalName = `${basePrefix} (${cleanName})`;
    const uniqueId = `sub_${subSkillDialog.id}_${Date.now()}`;

    const multiplier = subSkillDialog.isDoubleCost ? 2 : 1;
    const remaining = Math.max(0, targetSkillPoints - totalSkillPoints);
    const maxAllowed = Math.min(10, Math.floor(remaining / multiplier));
    const safeLevel = Math.max(0, Math.min(maxAllowed, initialLevel));

    const newSkill: SkillEntry = {
      id: uniqueId,
      name: finalName,
      stat: chosenStat,
      level: safeLevel,
      category: subSkillDialog.category,
      isDoubleCost: subSkillDialog.isDoubleCost,
      isCustom: true
    };

    onSkillAdd?.(newSkill);
    setSubSkillDialog(null);
  };

  // Safe level change that strictly prevents exceeding 86 points
  const handleSafeSkillChange = (skillId: string, requestedLevel: number) => {
    const targetSkill = skills.find(s => s.id === skillId);
    if (!targetSkill) return;

    const multiplier = targetSkill.isDoubleCost ? 2 : 1;
    const currentPointsWithoutSkill = totalSkillPoints - (targetSkill.level * multiplier);
    const maxAllowedLevel = Math.min(10, Math.max(0, Math.floor((targetSkillPoints - currentPointsWithoutSkill) / multiplier)));
    const safeLevel = Math.max(0, Math.min(maxAllowedLevel, requestedLevel));

    onSkillChange(skillId, safeLevel);
  };

  // Group skills by category
  const categories = Array.from(new Set(skills.map(s => s.category)));

  const filteredSkills = filterText.trim()
    ? skills.filter(s => s.name.toLowerCase().includes(filterText.toLowerCase()) || s.stat.toLowerCase().includes(filterText.toLowerCase()))
    : skills;

  return (
    <div
      style={{
        border: '1px solid var(--red-border)',
        background: 'rgba(10, 10, 15, 0.92)',
        padding: '14px 16px',
        position: 'relative',
        boxShadow: '0 0 15px var(--red-tint-sm)',
        clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
      }}
    >
      {/* Header & Filter */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
          marginBottom: '12px',
          paddingBottom: '8px',
          borderBottom: '1px solid var(--red-tint-md)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: 'var(--red-neon)', fontSize: '15px' }}>🎯</span>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '16px',
              fontWeight: 800,
              letterSpacing: '1.5px',
              color: '#ffffff',
              textTransform: 'uppercase',
              margin: 0
            }}
          >
            SKILLS
          </h2>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '12.5px',
              fontWeight: 700,
              color: totalSkillPoints >= targetSkillPoints ? '#00ff66' : 'var(--red-bright)',
              background: totalSkillPoints >= targetSkillPoints ? 'rgba(0, 255, 102, 0.12)' : 'var(--red-tint-sm)',
              padding: '3px 10px',
              border: '1px solid ' + (totalSkillPoints >= targetSkillPoints ? 'rgba(0, 255, 102, 0.4)' : 'var(--red-tint-border)'),
              borderRadius: '2px'
            }}
          >
            PTS: {totalSkillPoints} / {targetSkillPoints} {totalSkillPoints >= targetSkillPoints ? '(LIMIT REACHED)' : `(${targetSkillPoints - totalSkillPoints} REMAINING)`}
          </span>
        </div>

        {/* Search / Filter box */}
        <input
          type="text"
          placeholder="Filter skills..."
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          style={{
            background: '#07070b',
            border: '1px solid var(--red-tint-border)',
            color: '#ffffff',
            fontFamily: 'var(--font-mono)',
            fontSize: '12.5px',
            padding: '5px 10px',
            borderRadius: '2px',
            outline: 'none',
            width: '150px'
          }}
        />
      </div>

      {/* Multi-column Category Skill Layout */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
          gap: '12px'
        }}
      >
        {categories.map((cat) => {
          const catSkills = filteredSkills.filter(s => s.category === cat);
          if (catSkills.length === 0) return null;

          return (
            <div
              key={cat}
              style={{
                border: '1px solid var(--red-tint-strong)',
                background: '#07070a',
                padding: '6px',
                clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)'
              }}
            >
              {/* Category Subheader */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 44px 44px 48px',
                  alignItems: 'center',
                  padding: '4px 6px',
                  background: 'var(--red-tint-md)',
                  borderBottom: '1px solid var(--red-border)',
                  marginBottom: '2px'
                }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '13.5px',
                    fontWeight: 700,
                    letterSpacing: '1px',
                    color: '#ffffff',
                    textTransform: 'uppercase'
                  }}
                >
                  {cat}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)', textAlign: 'center' }}>
                  LVL
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)', textAlign: 'center' }}>
                  STAT
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)', textAlign: 'center' }}>
                  BASE
                </span>
              </div>

              {/* Skill rows */}
              <div>
                {catSkills.map((skill) => {
                  const multiplier = skill.isDoubleCost ? 2 : 1;
                  const pointsWithout = totalSkillPoints - (skill.level * multiplier);
                  const maxAllowedForSkill = Math.min(10, Math.max(0, Math.floor((targetSkillPoints - pointsWithout) / multiplier)));

                  return (
                    <SkillRow
                      key={skill.id}
                      skill={skill}
                      statValue={stats[skill.stat] || 0}
                      maxAllowedLevel={maxAllowedForSkill}
                      onLevelChange={(newLevel) => handleSafeSkillChange(skill.id, newLevel)}
                      onOpenAddSubSkill={handleOpenAddDialog}
                      onDeleteSkill={onSkillDelete}
                      onHover={onHover}
                    />
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Sub-Skill Creation Modal */}
      {subSkillDialog && (
        <div
          className="cyber-modal-backdrop"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.85)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px'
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
              boxShadow: '0 0 30px var(--red-tint-border)',
              clipPath: 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))',
              position: 'relative'
            }}
          >
            {/* Modal Title */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid var(--red-tint-strong)', paddingBottom: '8px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: 'var(--red-neon)', fontSize: '18px' }}>⚡</span>
                <h3 style={{ fontFamily: 'var(--font-display)', color: '#ffffff', fontSize: '16px', margin: 0, letterSpacing: '1px' }}>
                  ADD {subSkillDialog.name.toUpperCase()} SPECIALTY
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSubSkillDialog(null)}
                style={{ background: 'none', border: 'none', color: 'var(--red-bright)', fontSize: '16px', cursor: 'pointer', fontFamily: 'monospace' }}
              >
                ✕
              </button>
            </div>

            {/* Presets Grid */}
            {subSkillDialog.subSkillType && SUB_SKILL_PRESETS[subSkillDialog.subSkillType] && (
              <div style={{ marginBottom: '14px' }}>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)', marginBottom: '6px' }}>
                  Quick Presets:
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {SUB_SKILL_PRESETS[subSkillDialog.subSkillType].map(preset => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setCustomName(preset)}
                      style={{
                        background: customName === preset ? 'var(--red-tint-strong)' : 'var(--red-tint-sm)',
                        border: '1px solid ' + (customName === preset ? 'var(--red-neon)' : 'var(--red-tint-md)'),
                        color: customName === preset ? '#ffffff' : 'rgba(255, 255, 255, 0.8)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11.5px',
                        padding: '3px 8px',
                        cursor: 'pointer',
                        borderRadius: '2px',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Name Input */}
            <div style={{ marginBottom: '14px' }}>
              <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--red-bright)', marginBottom: '4px' }}>
                Specialty Name (e.g. Japanese, Watson, Chemistry, Guitar):
              </label>
              <input
                type="text"
                value={customName}
                onChange={(e) => setCustomName(e.target.value)}
                placeholder="Enter custom specialty name..."
                style={{
                  width: '100%',
                  background: '#060609',
                  border: '1px solid var(--red-tint-border-strong)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '14px',
                  padding: '8px 10px',
                  borderRadius: '2px',
                  outline: 'none'
                }}
              />
            </div>

            {/* Stat and Level Selection */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--red-bright)', marginBottom: '4px' }}>
                  Governing STAT:
                </label>
                <select
                  value={chosenStat}
                  onChange={(e) => setChosenStat(e.target.value as StatKey)}
                  style={{
                    width: '100%',
                    background: '#060609',
                    border: '1px solid var(--red-tint-border-strong)',
                    color: '#ffffff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '14px',
                    padding: '8px',
                    borderRadius: '2px',
                    outline: 'none',
                    cursor: 'pointer'
                  }}
                >
                  {(['INT', 'REF', 'DEX', 'TECH', 'COOL', 'WILL', 'LUCK', 'MOVE', 'BODY', 'EMP'] as StatKey[]).map(st => (
                    <option key={st} value={st}>
                      {st} (Current: {stats[st] || 0})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                {(() => {
                  const mult = subSkillDialog?.isDoubleCost ? 2 : 1;
                  const ptsLeft = Math.max(0, targetSkillPoints - totalSkillPoints);
                  const maxAllowedSub = Math.min(10, Math.floor(ptsLeft / mult));

                  return (
                    <>
                      <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--red-bright)', marginBottom: '4px' }}>
                        Starting Level (0 - {maxAllowedSub}):
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={maxAllowedSub}
                        value={initialLevel}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10);
                          const safe = isNaN(val) ? 0 : Math.max(0, Math.min(maxAllowedSub, val));
                          setInitialLevel(safe);
                        }}
                        style={{
                          width: '100%',
                          background: '#060609',
                          border: '1px solid var(--red-tint-border-strong)',
                          color: '#ffffff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '14px',
                          fontWeight: 700,
                          textAlign: 'center',
                          padding: '8px',
                          borderRadius: '2px',
                          outline: 'none'
                        }}
                      />
                    </>
                  );
                })()}
              </div>
            </div>

            {/* Dynamic Preview */}
            <div
              style={{
                background: 'var(--red-tint-sm)',
                border: '1px solid var(--red-tint-md)',
                padding: '10px 14px',
                marginBottom: '16px',
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}
            >
              <div>
                <span style={{ color: 'rgba(255,255,255,0.6)', display: 'block', fontSize: '11px' }}>PREVIEW</span>
                <span style={{ color: '#ffffff', fontWeight: 600 }}>
                  {subSkillDialog.name.split('(')[0].trim()} ({customName.trim() || '...'})
                </span>
              </div>
              <div style={{ textAlign: 'right' }}>
                <span style={{ color: 'var(--red-bright)', fontSize: '11px', display: 'block' }}>CALCULATED BASE</span>
                <span style={{ color: 'var(--red-neon)', fontWeight: 800, fontSize: '16px' }}>
                  {initialLevel + (stats[chosenStat] || 0)}
                </span>
              </div>
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setSubSkillDialog(null)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  padding: '6px 14px',
                  cursor: 'pointer'
                }}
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
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 700,
                  padding: '6px 16px',
                  cursor: customName.trim() ? 'pointer' : 'not-allowed',
                  boxShadow: customName.trim() ? '0 0 10px var(--red-neon)' : 'none'
                }}
              >
                + ADD SKILL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
