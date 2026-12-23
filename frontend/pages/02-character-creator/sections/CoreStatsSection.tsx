import React from 'react';
import { CoreStats, StatKey } from '../../../types/character';
import { DerivedStatBox } from '../DerivedStatBox';
import {
  CORE_STAT_ORDER,
  CreationMethod,
  MANUAL_STAT_BUDGET,
  STAT_METADATA,
  computeStatPointsSpent,
} from '../characterCreatorUtils';

interface CoreStatsSectionProps {
  stats: CoreStats;
  roleName: string;
  creationMethod: CreationMethod;
  isEditingExisting: boolean;
  isUncappedNpc?: boolean;
  lastStatRoll?: number | null;
  onChangeStat: (key: StatKey, value: number) => void;
  onApplyRecommendedStats: () => void;
  onRerollStatsTable?: () => void;
  onBack: () => void;
  onContinue: () => void;
  onHover?: () => void;
}

export const CoreStatsSection: React.FC<CoreStatsSectionProps> = ({
  stats,
  roleName,
  creationMethod,
  isEditingExisting,
  isUncappedNpc = false,
  lastStatRoll,
  onChangeStat,
  onApplyRecommendedStats,
  onRerollStatsTable,
  onBack,
  onContinue,
  onHover,
}) => {
  const totalSpent = computeStatPointsSpent(stats);
  const remaining = MANUAL_STAT_BUDGET - totalSpent;
  const isManualNew = creationMethod === 'manual' && !isEditingExisting && !isUncappedNpc;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontFamily: 'var(--font-mono)' }}>
      {/* Section Header */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid var(--red-border)',
          padding: '14px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.3px', fontWeight: 700 }}>
            SECTION 02 // ATTRIBUTE ALLOCATION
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
            CORE STATISTICS
          </h2>
          <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14.5px', color: 'rgba(255,255,255,0.72)' }}>
            {isUncappedNpc
              ? 'GM Boss / NPC Uncapped Mode: set any attribute value freely (no 62-point cap or 2–10 limit). Derived combat vitals scale automatically.'
              : 'Configure all ten Cyberpunk RED attributes (valid range 2–10). Derived combat vitals recalculate immediately.'}
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div
            style={{
              background: isUncappedNpc
                ? 'rgba(0, 240, 255, 0.1)'
                : isManualNew && totalSpent > MANUAL_STAT_BUDGET
                ? 'var(--red-tint-md)'
                : 'rgba(255, 255, 255, 0.05)',
              border: `1px solid ${
                isUncappedNpc
                  ? '#00f0ff'
                  : totalSpent === MANUAL_STAT_BUDGET
                  ? '#00ff88'
                  : isManualNew && totalSpent > MANUAL_STAT_BUDGET
                  ? 'var(--red-neon)'
                  : '#ffb700'
              }`,
              padding: '6px 12px',
              fontSize: '12px',
              fontWeight: 800,
              color:
                isUncappedNpc
                  ? '#00f0ff'
                  : totalSpent === MANUAL_STAT_BUDGET
                  ? '#00ff88'
                  : isManualNew && totalSpent > MANUAL_STAT_BUDGET
                  ? 'var(--accent-label)'
                  : '#ffb700',
            }}
          >
            {isUncappedNpc ? `★ UNCAPPED NPC: ${totalSpent} PTS` : `ALLOCATED: ${totalSpent}${isManualNew ? ` / ${MANUAL_STAT_BUDGET} (${remaining >= 0 ? `${remaining} LEFT` : `${Math.abs(remaining)} OVER`})` : ' PTS'}`}
          </div>

          {!isEditingExisting && (creationMethod === 'streetrat' || creationMethod === 'edgerunner') && onRerollStatsTable && (
            <button
              type="button"
              onClick={onRerollStatsTable}
              onMouseEnter={onHover}
              style={{
                background: 'rgba(0, 240, 255, 0.12)',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '7px 11px',
                cursor: 'pointer',
              }}
            >
              🎲 REROLL 1d10 STAT TABLE{lastStatRoll ? ` (${lastStatRoll}/10)` : ''}
            </button>
          )}

          <button
            type="button"
            onClick={onApplyRecommendedStats}
            onMouseEnter={onHover}
            style={{
              background: 'var(--red-tint-sm)',
              border: '1px solid var(--red-border)',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              fontWeight: 700,
              padding: '7px 11px',
              cursor: 'pointer',
            }}
          >
            APPLY {roleName ? roleName.toUpperCase() : 'ROLE'} PRESET (62)
          </button>
        </div>
      </div>

      {/* 10 Core Attributes Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
          gap: '10px',
        }}
      >
        {CORE_STAT_ORDER.map((statKey) => {
          const meta = STAT_METADATA[statKey];
          const val = Number(stats[statKey]) || 0;
          const minBound = isUncappedNpc ? 0 : meta.min;
          const maxBound = isUncappedNpc ? undefined : meta.max;
          const isValid = isUncappedNpc ? val >= 0 : val >= meta.min && val <= meta.max;

          return (
            <div
              key={statKey}
              onMouseEnter={onHover}
              style={{
                background: 'rgba(10, 11, 18, 0.94)',
                border: `1px solid ${isValid ? 'var(--red-tint-border)' : '#ffb700'}`,
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '8px',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 900, color: 'var(--red-bright)' }}>
                    {statKey}
                  </span>
                  <span style={{ fontSize: '10px', color: isUncappedNpc ? '#00f0ff' : 'rgba(255,255,255,0.5)' }}>
                    {isUncappedNpc ? 'UNCAPPED' : `RANGE ${meta.min}–${meta.max}`}
                  </span>
                </div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: '#ffffff', marginTop: '1px' }}>
                  {meta.fullName}
                </div>
                <p style={{ margin: '4px 0 0', fontFamily: 'var(--font-body)', fontSize: '12.5px', color: 'rgba(255,255,255,0.64)', lineHeight: 1.35 }}>
                  {meta.description}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', paddingTop: '6px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                <button
                  type="button"
                  disabled={val <= minBound}
                  onClick={() => onChangeStat(statKey, Math.max(minBound, val - 1))}
                  style={{
                    width: '30px',
                    height: '30px',
                    background: 'var(--red-tint-sm)',
                    border: '1px solid var(--red-border)',
                    color: val <= minBound ? 'rgba(255,255,255,0.25)' : '#ffffff',
                    fontWeight: 800,
                    cursor: val <= minBound ? 'not-allowed' : 'pointer',
                  }}
                >
                  -
                </button>

                <input
                  type="number"
                  min={minBound}
                  max={maxBound}
                  value={val}
                  onChange={(e) => {
                    const parsed = parseInt(e.target.value, 10);
                    if (isNaN(parsed)) return;
                    const clamped =
                      maxBound !== undefined
                        ? Math.max(minBound, Math.min(maxBound, parsed))
                        : Math.max(minBound, parsed);
                    onChangeStat(statKey, clamped);
                  }}
                  style={{
                    width: isUncappedNpc ? '64px' : '54px',
                    background: '#06070b',
                    border: `1px solid ${isValid ? 'rgba(255, 255, 255, 0.25)' : '#ffb700'}`,
                    color: isValid ? '#ffffff' : '#ffb700',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '18px',
                    fontWeight: 900,
                    textAlign: 'center',
                    padding: '3px',
                  }}
                />

                <button
                  type="button"
                  disabled={maxBound !== undefined && val >= maxBound}
                  onClick={() => {
                    const nextVal = Math.max(minBound, val + 1);
                    onChangeStat(statKey, maxBound !== undefined ? Math.min(maxBound, nextVal) : nextVal);
                  }}
                  style={{
                    width: '30px',
                    height: '30px',
                    background: 'var(--red-tint-sm)',
                    border: '1px solid var(--red-border)',
                    color: maxBound !== undefined && val >= maxBound ? 'rgba(255,255,255,0.25)' : '#ffffff',
                    fontWeight: 800,
                    cursor: maxBound !== undefined && val >= maxBound ? 'not-allowed' : 'pointer',
                  }}
                >
                  +
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Derived Statistics Panel */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid rgba(0, 240, 255, 0.35)',
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '15px', color: '#00f0ff', letterSpacing: '1px' }}>
            DERIVED COMBAT VITALS
          </h3>
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.6)' }}>
            Cyberware-related Humanity &amp; Armor adjustments are handled separately in Cybernetics.
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
          <DerivedStatBox
            label="Hit Points (HP)"
            value={stats.maxHp || 0}
            sublabel="10 + 5 × ceil((BODY + WILL) / 2)"
            onHover={onHover}
          />
          <DerivedStatBox
            label="Seriously Wounded"
            value={stats.seriouslyWounded || 0}
            sublabel="ceil(Max HP / 2)"
            onHover={onHover}
          />
          <DerivedStatBox
            label="Death Save"
            value={stats.deathSave || 0}
            sublabel="Equal to BODY"
            onHover={onHover}
          />
          <DerivedStatBox
            label="Starting Base Humanity"
            value={(Number(stats.EMP) || 0) * 10}
            sublabel="EMP × 10 (Before Cyberware)"
            onHover={onHover}
          />
        </div>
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
          &larr; IDENTITY &amp; ROLE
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
          CONTINUE TO SKILLS &rarr;
        </button>
      </div>
    </div>
  );
};
