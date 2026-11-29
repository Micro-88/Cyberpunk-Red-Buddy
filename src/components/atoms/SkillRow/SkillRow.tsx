import React from 'react';
import { SkillEntry, StatKey } from '../../../types/character';

interface SkillRowProps {
  skill: SkillEntry;
  statValue: number;
  onLevelChange: (newLevel: number) => void;
  onHover?: () => void;
}

export const SkillRow: React.FC<SkillRowProps> = ({
  skill,
  statValue,
  onLevelChange,
  onHover
}) => {
  const baseValue = skill.level + statValue;

  return (
    <div
      onMouseEnter={onHover}
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 50px 48px 52px',
        alignItems: 'center',
        padding: '5px 8px',
        borderBottom: '1px solid rgba(255, 0, 60, 0.12)',
        fontSize: '13px',
        transition: 'background 0.15s ease'
      }}
      onMouseOver={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = 'rgba(255, 0, 60, 0.08)';
      }}
      onMouseOut={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = 'transparent';
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        <span
          style={{
            width: '6px',
            height: '6px',
            borderRadius: '50%',
            background: skill.level > 0 ? 'var(--red-neon)' : 'rgba(255, 255, 255, 0.25)',
            display: 'inline-block',
            flexShrink: 0,
            boxShadow: skill.level > 0 ? '0 0 5px var(--red-neon)' : 'none'
          }}
        />
        <span style={{ color: '#ffffff', fontWeight: skill.level > 0 ? 600 : 400 }}>
          {skill.name}
        </span>
        <span style={{ color: 'var(--red-bright)', fontSize: '11.5px', opacity: 0.9 }}>
          ({skill.stat}){skill.isDoubleCost && <span style={{ color: '#ffcc00', marginLeft: '3px', fontWeight: 'bold' }}>x2</span>}
        </span>
      </div>

      {/* LVL Input */}
      <div style={{ textAlign: 'center' }}>
        <input
          type="number"
          min={0}
          max={10}
          value={skill.level}
          onChange={(e) => {
            const val = parseInt(e.target.value, 10);
            onLevelChange(isNaN(val) ? 0 : Math.max(0, Math.min(10, val)));
          }}
          style={{
            width: '36px',
            background: '#09090e',
            border: '1px solid rgba(255, 0, 60, 0.4)',
            color: '#ffffff',
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            fontWeight: 700,
            textAlign: 'center',
            padding: '2px 0',
            borderRadius: '2px',
            outline: 'none'
          }}
        />
      </div>

      {/* STAT Display */}
      <div
        style={{
          textAlign: 'center',
          fontFamily: 'var(--font-mono)',
          fontSize: '13px',
          color: 'rgba(255, 255, 255, 0.75)'
        }}
      >
        {statValue}
      </div>

      {/* BASE Display */}
      <div
        style={{
          textAlign: 'center',
          fontFamily: 'var(--font-mono)',
          fontSize: '14px',
          fontWeight: 800,
          color: 'var(--red-neon)',
          textShadow: '0 0 5px rgba(255, 0, 60, 0.6)'
        }}
      >
        {baseValue}
      </div>
    </div>
  );
};
