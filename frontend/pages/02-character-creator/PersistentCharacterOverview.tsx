import React from 'react';
import { CompleteCharacter } from '../../types/character';
import {
  CORE_STAT_ORDER,
  CreationMethod,
  CreatorSectionId,
  CreatorValidationReport,
  MANUAL_STAT_BUDGET,
  STARTING_SKILL_BUDGET,
} from './characterCreatorUtils';

interface PersistentCharacterOverviewProps {
  character: CompleteCharacter;
  creationMethod: CreationMethod;
  validation: CreatorValidationReport;
  isEditingExisting: boolean;
  isCollapsedMobile: boolean;
  onToggleCollapseMobile: () => void;
  onJumpSection: (section: CreatorSectionId) => void;
}

export const PersistentCharacterOverview: React.FC<PersistentCharacterOverviewProps> = ({
  character,
  creationMethod,
  validation,
  isEditingExisting,
  isCollapsedMobile,
  onToggleCollapseMobile,
  onJumpSection,
}) => {
  const { profile, stats, lifepath } = character;
  const allocatedSkillsCount = character.skills.filter((s) => s.level > 0).length;

  return (
    <aside className="creator-overview-col">
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.95)',
          border: '1px solid rgba(0, 240, 255, 0.38)',
          padding: '12px',
          fontFamily: 'var(--font-mono)',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          position: 'sticky',
          top: '12px',
        }}
      >
        {/* Header / Mobile Drawer Toggle */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '8px',
            borderBottom: '1px solid rgba(0, 240, 255, 0.2)',
            paddingBottom: '8px',
          }}
        >
          <div>
            <div style={{ fontSize: '9.5px', color: '#00f0ff', letterSpacing: '1.2px', fontWeight: 700 }}>
              LIVE OVERVIEW // {isEditingExisting ? 'EDIT' : creationMethod.toUpperCase()}
            </div>
            <div style={{ fontSize: '12px', color: '#ffffff', fontWeight: 800 }}>
              {validation.progressPercent}% COMPLETE
            </div>
          </div>

          <button
            type="button"
            className="creator-overview-toggle-btn"
            onClick={onToggleCollapseMobile}
            style={{
              background: 'rgba(0, 240, 255, 0.12)',
              border: '1px solid rgba(0, 240, 255, 0.45)',
              color: '#00f0ff',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 700,
              padding: '4px 10px',
              cursor: 'pointer',
            }}
          >
            {isCollapsedMobile ? '▼ SHOW SUMMARY' : '▲ HIDE SUMMARY'}
          </button>
        </div>

        <div className={isCollapsedMobile ? 'creator-overview-body is-collapsed' : 'creator-overview-body'}>
          {/* Identity Summary */}
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <div
              style={{
                width: '56px',
                height: '64px',
                border: `1px solid ${profile.portraitUrl ? '#00f0ff' : 'var(--red-tint-border)'}`,
                background: '#050508',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                flexShrink: 0,
              }}
            >
              {profile.portraitUrl ? (
                <img
                  src={profile.portraitUrl}
                  alt={profile.name || 'Portrait'}
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              ) : (
                <span style={{ fontSize: '20px', color: 'var(--red-tint-border-strong)' }}>👤</span>
              )}
            </div>

            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '15px',
                  fontWeight: 800,
                  color: profile.name.trim() ? '#ffffff' : '#ffb700',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {profile.name.trim() || 'Unnamed Operative'}
              </div>
              <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.62)' }}>
                {profile.handle.trim() ? `"${profile.handle.trim()}"` : 'No street handle'}
              </div>
              <div style={{ fontSize: '11.5px', color: profile.role ? '#00f0ff' : '#ffb700', fontWeight: 700, marginTop: '2px' }}>
                {profile.role || 'Role Unselected'}
                {profile.roleAbility ? ` · ${profile.roleAbility} ${profile.roleAbilityRank}` : ''}
              </div>
            </div>
          </div>

          {/* Core Stats Compact Grid */}
          <div
            onClick={() => onJumpSection('core_stats')}
            style={{
              cursor: 'pointer',
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              padding: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', marginBottom: '6px' }}>
              <span style={{ color: 'var(--red-bright)', fontWeight: 700 }}>CORE STATS</span>
              <span style={{ color: validation.sectionStatus.core_stats === 'complete' ? '#00ff88' : '#ffb700' }}>
                {validation.statPointsSpent}
                {creationMethod === 'manual' && !isEditingExisting ? ` / ${MANUAL_STAT_BUDGET}` : ' pts'}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '4px', textAlign: 'center' }}>
              {CORE_STAT_ORDER.map((k) => {
                const v = stats[k] || 0;
                return (
                  <div
                    key={k}
                    style={{
                      background: '#06070c',
                      border: `1px solid ${v >= 2 ? 'var(--red-tint-md)' : 'rgba(255, 183, 0, 0.35)'}`,
                      padding: '3px 2px',
                    }}
                  >
                    <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.55)' }}>{k}</div>
                    <div style={{ fontSize: '12px', fontWeight: 800, color: v >= 2 ? '#ffffff' : '#ffb700' }}>
                      {v}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Derived Combat Vitals */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '6px', textAlign: 'center' }}>
            <div style={{ background: '#07080e', border: '1px solid var(--red-tint-md)', padding: '6px 4px' }}>
              <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.55)' }}>MAX HP</div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#ffffff' }}>{stats.maxHp || '—'}</div>
            </div>
            <div style={{ background: '#07080e', border: '1px solid var(--red-tint-md)', padding: '6px 4px' }}>
              <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.55)' }}>SER. WOUNDED</div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#ffb700' }}>{stats.seriouslyWounded || '—'}</div>
            </div>
            <div style={{ background: '#07080e', border: '1px solid var(--red-tint-md)', padding: '6px 4px' }}>
              <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.55)' }}>DEATH SAVE</div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: 'var(--accent-label)' }}>{stats.deathSave || '—'}</div>
            </div>
          </div>

          {/* Skill Allocation Progress */}
          <div
            onClick={() => onJumpSection('skills')}
            style={{
              cursor: 'pointer',
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              padding: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', marginBottom: '4px' }}>
              <span style={{ color: 'var(--red-bright)', fontWeight: 700 }}>SKILLS ({allocatedSkillsCount} active)</span>
              <span
                style={{
                  fontWeight: 800,
                  color:
                    validation.skillPointsSpent === STARTING_SKILL_BUDGET
                      ? '#00ff88'
                      : validation.skillPointsSpent > STARTING_SKILL_BUDGET
                      ? 'var(--accent-highlight)'
                      : '#ffb700',
                }}
              >
                {validation.skillPointsSpent} / {STARTING_SKILL_BUDGET}
              </span>
            </div>
            <div style={{ height: '6px', background: 'rgba(255,255,255,0.08)', width: '100%' }}>
              <div
                style={{
                  height: '100%',
                  width: `${Math.min(100, Math.round((validation.skillPointsSpent / STARTING_SKILL_BUDGET) * 100))}%`,
                  background:
                    validation.skillPointsSpent === STARTING_SKILL_BUDGET
                      ? '#00ff88'
                      : validation.skillPointsSpent > STARTING_SKILL_BUDGET
                      ? 'var(--red-neon)'
                      : '#00f0ff',
                  transition: 'width 0.2s ease',
                }}
              />
            </div>
          </div>

          {/* Lifepath Summary */}
          <div
            onClick={() => onJumpSection('lifepath')}
            style={{
              cursor: 'pointer',
              background: 'rgba(255, 255, 255, 0.02)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              padding: '8px',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px' }}>
              <span style={{ color: 'var(--red-bright)', fontWeight: 700 }}>LIFEPATH</span>
              <span
                style={{
                  fontWeight: 800,
                  color: validation.lifepathFilledCount === validation.lifepathTotalCount ? '#00ff88' : '#ffb700',
                }}
              >
                {validation.lifepathFilledCount} / {validation.lifepathTotalCount}
              </span>
            </div>
            <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.68)' }}>
              {lifepath.culturalOrigins ? `Origin: ${lifepath.culturalOrigins}` : 'Origin not set yet'}
            </div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.55)', display: 'flex', gap: '8px' }}>
              <span>Friends: {lifepath.friends.length}</span>
              <span>Enemies: {lifepath.enemies.length}</span>
              <span>Romance: {lifepath.tragicLoveAffairs.length}</span>
            </div>
          </div>

          {/* Attention / Ready Footer */}
          {validation.blockingErrors.length > 0 ? (
            <div
              onClick={() => onJumpSection('review_save')}
              style={{
                cursor: 'pointer',
                background: 'var(--red-tint-sm)',
                border: '1px solid var(--red-neon)',
                padding: '7px 9px',
                fontSize: '10.5px',
                color: 'var(--accent-label)',
                fontWeight: 700,
              }}
            >
              ⚠ {validation.blockingErrors.length} required item(s) missing before save.
            </div>
          ) : (
            <div
              onClick={() => onJumpSection('review_save')}
              style={{
                cursor: 'pointer',
                background: 'rgba(0, 255, 136, 0.1)',
                border: '1px solid rgba(0, 255, 136, 0.45)',
                padding: '7px 9px',
                fontSize: '10.5px',
                color: '#00ff88',
                fontWeight: 700,
              }}
            >
              ✓ Ready for Review &amp; Save{validation.warnings.length > 0 ? ` (${validation.warnings.length} advisory note)` : ''}.
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
