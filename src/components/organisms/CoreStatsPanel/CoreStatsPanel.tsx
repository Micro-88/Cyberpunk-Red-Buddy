import React from 'react';
import { CoreStats, StatKey } from '../../../types/character';
import { StatBox } from '../../atoms/StatBox/StatBox';
import { DerivedStatBox } from '../../atoms/DerivedStatBox/DerivedStatBox';

interface CoreStatsPanelProps {
  stats: CoreStats;
  onChangeStat: (statKey: StatKey, value: number) => void;
  onChangeField: (field: keyof CoreStats, value: any) => void;
  onApplyRoleTemplate?: () => void;
  onHover?: () => void;
}

const STAT_ORDER: StatKey[] = ['INT', 'REF', 'DEX', 'TECH', 'COOL', 'WILL', 'LUCK', 'MOVE', 'BODY', 'EMP'];

export const CoreStatsPanel: React.FC<CoreStatsPanelProps> = ({
  stats,
  onChangeStat,
  onChangeField,
  onApplyRoleTemplate,
  onHover
}) => {
  // Total points spent across 10 stats
  const totalSpent = STAT_ORDER.reduce((acc, k) => acc + (stats[k] || 0), 0);
  const targetPoints = 62; // Standard complete package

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
      {/* Header with Points Spent */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '12px',
          paddingBottom: '8px',
          borderBottom: '1px solid rgba(255, 0, 60, 0.25)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: 'var(--red-neon)', fontSize: '15px' }}>⚡</span>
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
            CORE STATS
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '12.5px',
              fontWeight: 700,
              color: totalSpent > targetPoints ? '#ff3366' : 'var(--red-bright)',
              background: 'rgba(255, 0, 60, 0.12)',
              padding: '3px 10px',
              border: '1px solid rgba(255, 0, 60, 0.35)',
              borderRadius: '2px'
            }}
          >
            POINTS: {totalSpent} / {targetPoints}
          </span>
          {onApplyRoleTemplate && (
            <button
              type="button"
              onClick={onApplyRoleTemplate}
              onMouseEnter={onHover}
              style={{
                background: 'transparent',
                border: '1px solid var(--red-border)',
                color: 'var(--red-bright)',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '4px 8px',
                cursor: 'pointer'
              }}
            >
              APPLY ROLE TEMPLATE
            </button>
          )}
        </div>
      </div>

      {/* 10 Core Stats Grid (2 rows of 5) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, 1fr)',
          gap: '8px',
          marginBottom: '14px'
        }}
      >
        {STAT_ORDER.map((key) => (
          <StatBox
            key={key}
            stat={key}
            value={stats[key] || 0}
            onChange={(val) => onChangeStat(key, val)}
            onHover={onHover}
          />
        ))}
      </div>

      {/* Derived Stats Row */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '10px',
          marginBottom: '12px'
        }}
      >
        <DerivedStatBox
          label="Humanity"
          value={stats.humanity}
          max={stats.maxHumanity}
          sublabel={`EMP ${stats.EMP} x 10`}
          badge={stats.humanity <= 20 ? 'CYBERPSYCHOSIS RISK' : undefined}
          onHover={onHover}
        />
        <DerivedStatBox
          label="Hit Points"
          value={stats.currentHp}
          max={stats.maxHp}
          sublabel="10 + 5 x avg(BODY, WILL)"
          badge={stats.currentHp <= stats.seriouslyWounded ? 'WOUNDED (-2)' : undefined}
          onHover={onHover}
        />
        <DerivedStatBox
          label="Seriously Wounded"
          value={stats.seriouslyWounded}
          sublabel="Half Max HP"
          onHover={onHover}
        />
        <DerivedStatBox
          label="Death Save"
          value={stats.deathSave}
          sublabel="Equal to BODY"
          onHover={onHover}
        />
      </div>

      {/* Secondary Status Dropdowns */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
        <div>
          <label style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'rgba(255, 255, 255, 0.7)', display: 'block', marginBottom: '4px' }}>
            Critical Injuries
          </label>
          <select
            value={stats.criticalInjuries}
            onChange={(e) => onChangeField('criticalInjuries', e.target.value)}
            style={{
              width: '100%',
              background: '#07070b',
              border: '1px solid rgba(255, 0, 60, 0.4)',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '13.5px',
              padding: '6px 8px',
              borderRadius: '2px',
              outline: 'none'
            }}
          >
            <option value="None">None</option>
            <option value="Brain Injury (-2 INT/COOL/WILL)">Brain Injury (-2 INT/COOL/WILL)</option>
            <option value="Damaged Eye (-2 Perception/Ranged)">Damaged Eye (-2 Perception/Ranged)</option>
            <option value="Broken Arm (Cannot use 2-handed)">Broken Arm (Cannot use 2-handed)</option>
            <option value="Broken Leg (-4 MOVE)">Broken Leg (-4 MOVE)</option>
            <option value="Crushed Fingers (-4 DEX actions)">Crushed Fingers (-4 DEX actions)</option>
            <option value="Foreign Object (-2 to all actions)">Foreign Object (-2 to all actions)</option>
          </select>
        </div>

        <div>
          <label style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'rgba(255, 255, 255, 0.7)', display: 'block', marginBottom: '4px' }}>
            Addictions
          </label>
          <select
            value={stats.addictions}
            onChange={(e) => onChangeField('addictions', e.target.value)}
            style={{
              width: '100%',
              background: '#07070b',
              border: '1px solid rgba(255, 0, 60, 0.4)',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '13.5px',
              padding: '6px 8px',
              borderRadius: '2px',
              outline: 'none'
            }}
          >
            <option value="None">None</option>
            <option value="Black Lace (Secondary + Euphoria)">Black Lace (Secondary + Euphoria)</option>
            <option value="Blue Glass (Sensory Dissociation)">Blue Glass (Sensory Dissociation)</option>
            <option value="Smash (Alcohol Synthetic Boost)">Smash (Alcohol Synthetic Boost)</option>
            <option value="Synthcoke (+1 REF / Addiction DV 15)">Synthcoke (+1 REF / Addiction DV 15)</option>
          </select>
        </div>
      </div>
    </div>
  );
};
