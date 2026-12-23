import React from 'react';
import { SkillEntry, StatKey } from '../../types/character';

interface SkillRowProps {
  skill: SkillEntry;
  statValue: number;
  maxAllowedLevel?: number;
  allowUncapped?: boolean;
  description?: string;
  readOnly?: boolean;
  onLevelChange: (newLevel: number) => void;
  onOpenAddSubSkill?: (skill: SkillEntry) => void;
  onDeleteSkill?: (skillId: string) => void;
  onHover?: () => void;
}

export const SkillRow: React.FC<SkillRowProps> = ({
  skill,
  statValue,
  maxAllowedLevel,
  allowUncapped = false,
  description,
  readOnly = false,
  onLevelChange,
  onOpenAddSubSkill,
  onDeleteSkill,
  onHover
}) => {
  const baseValue = skill.level + statValue;

  return (
    <div
      onMouseEnter={onHover}
      title={description}
      style={{
        padding: '6px 8px',
        borderBottom: '1px solid var(--red-tint-sm)',
        transition: 'background 0.15s ease'
      }}
      onMouseOver={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = 'var(--red-tint-sm)';
      }}
      onMouseOut={(e) => {
        (e.currentTarget as HTMLDivElement).style.background = 'transparent';
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 50px 48px 52px',
          alignItems: 'center',
          fontSize: '15px',
        }}
      >
      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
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
        <span style={{ color: '#ffffff', fontWeight: skill.level > 0 ? 600 : 400, overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {skill.name}
        </span>
        <span style={{ color: 'var(--red-bright)', fontSize: '11.5px', opacity: 0.9, flexShrink: 0 }}>
          ({skill.stat}){skill.isDoubleCost && <span style={{ color: '#ffcc00', marginLeft: '3px', fontWeight: 'bold' }}>x2</span>}
        </span>

        {/* "+" button for expandable base skills */}
        {!readOnly && skill.canAddSubSkill && onOpenAddSubSkill && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenAddSubSkill(skill);
            }}
            title={`Add additional ${skill.name} specialty`}
            style={{
              background: 'var(--red-tint-md)',
              border: '1px solid var(--red-neon)',
              color: 'var(--red-neon)',
              fontSize: '11px',
              fontWeight: 800,
              padding: '0 5px',
              borderRadius: '2px',
              cursor: 'pointer',
              marginLeft: 'auto',
              flexShrink: 0,
              lineHeight: '16px'
            }}
          >
            +
          </button>
        )}

        {/* "✕" delete button for custom added sub-skills */}
        {!readOnly && skill.isCustom && onDeleteSkill && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDeleteSkill(skill.id);
            }}
            title="Remove custom skill"
            style={{
              background: 'var(--red-tint-sm)',
              border: '1px solid var(--red-tint-border)',
              color: 'var(--accent-highlight)',
              fontSize: '10px',
              fontWeight: 700,
              padding: '0 4px',
              borderRadius: '2px',
              cursor: 'pointer',
              marginLeft: 'auto',
              flexShrink: 0,
              lineHeight: '16px'
            }}
          >
            ✕
          </button>
        )}
      </div>

      {/* LVL Input */}
      <div style={{ textAlign: 'center' }}>
        <input
          type="number"
          min={0}
          max={maxAllowedLevel !== undefined ? maxAllowedLevel : allowUncapped ? undefined : 10}
          value={skill.level}
          readOnly={readOnly}
          onChange={(e) => {
            const val = parseInt(e.target.value, 10);
            const targetVal = isNaN(val) ? 0 : val;
            const capped =
              maxAllowedLevel !== undefined
                ? Math.min(maxAllowedLevel, targetVal)
                : allowUncapped
                ? targetVal
                : Math.min(10, targetVal);
            onLevelChange(Math.max(0, capped));
          }}
          style={{
            width: allowUncapped ? '44px' : '36px',
            background: '#09090e',
            border: '1px solid ' + (skill.level > 0 ? 'var(--red-neon)' : 'var(--red-tint-border)'),
            color: '#ffffff',
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            fontWeight: 700,
            textAlign: 'center',
            padding: '2px 0',
            borderRadius: '2px',
            outline: 'none',
            opacity: readOnly ? 0.75 : 1,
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
          textShadow: '0 0 5px var(--red-tint-border-strong)'
        }}
      >
        {baseValue}
      </div>
      </div>
      {description && (
        <div
          style={{
            marginTop: '2px',
            paddingLeft: '12px',
            fontFamily: 'var(--font-body)',
            fontSize: '12.5px',
            color: 'rgba(255, 255, 255, 0.56)',
            lineHeight: 1.3,
          }}
        >
          {description}
        </div>
      )}
    </div>
  );
};
