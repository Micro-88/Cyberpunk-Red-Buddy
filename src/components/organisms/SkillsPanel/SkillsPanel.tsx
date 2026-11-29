import React, { useState } from 'react';
import { SkillEntry, CoreStats } from '../../../types/character';
import { SkillRow } from '../../atoms/SkillRow/SkillRow';

interface SkillsPanelProps {
  skills: SkillEntry[];
  stats: CoreStats;
  onSkillChange: (skillId: string, newLevel: number) => void;
  onHover?: () => void;
}

export const SkillsPanel: React.FC<SkillsPanelProps> = ({
  skills,
  stats,
  onSkillChange,
  onHover
}) => {
  const [filterText, setFilterText] = useState('');

  // Group skills by category
  const categories = Array.from(new Set(skills.map(s => s.category)));

  // Calculate total skill points spent
  const totalSkillPoints = skills.reduce((sum, s) => sum + s.level * (s.isDoubleCost ? 2 : 1), 0);
  const targetSkillPoints = 86; // Standard starting skill package in CP RED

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
        boxShadow: '0 0 15px rgba(255, 0, 60, 0.1)',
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
          borderBottom: '1px solid rgba(255, 0, 60, 0.25)'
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
              color: totalSkillPoints > targetSkillPoints ? '#ff3366' : 'var(--red-bright)',
              background: 'rgba(255, 0, 60, 0.12)',
              padding: '3px 10px',
              border: '1px solid rgba(255, 0, 60, 0.35)',
              borderRadius: '2px'
            }}
          >
            PTS: {totalSkillPoints} / {targetSkillPoints}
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
            border: '1px solid rgba(255, 0, 60, 0.4)',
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
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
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
                border: '1px solid rgba(216, 17, 36, 0.3)',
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
                  background: 'rgba(255, 0, 60, 0.15)',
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
                {catSkills.map((skill) => (
                  <SkillRow
                    key={skill.id}
                    skill={skill}
                    statValue={stats[skill.stat] || 0}
                    onLevelChange={(newLevel) => onSkillChange(skill.id, newLevel)}
                    onHover={onHover}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
