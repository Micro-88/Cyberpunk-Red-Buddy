import React, { useState } from 'react';
import { CompleteCharacter } from '../../../types/character';
import {
  CORE_STAT_ORDER,
  CreationMethod,
  CreatorSectionId,
  CreatorValidationReport,
  STARTING_SKILL_BUDGET,
} from '../characterCreatorUtils';

interface ReviewSaveSectionProps {
  character: CompleteCharacter;
  creationMethod: CreationMethod;
  validation: CreatorValidationReport;
  campaignName: string;
  targetTypeLabel: string;
  isEditingExisting: boolean;
  isUncappedNpc?: boolean;
  isSaving: boolean;
  onJumpSection: (section: CreatorSectionId) => void;
  onConfirmSave: () => Promise<void>;
  onBack: () => void;
  onHover?: () => void;
}

export const ReviewSaveSection: React.FC<ReviewSaveSectionProps> = ({
  character,
  creationMethod,
  validation,
  campaignName,
  targetTypeLabel,
  isEditingExisting,
  isUncappedNpc = false,
  isSaving,
  onJumpSection,
  onConfirmSave,
  onBack,
  onHover,
}) => {
  const [confirmOpen, setConfirmOpen] = useState(false);

  const trainedSkills = character.skills
    .filter((s) => s.level > 0)
    .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));

  const hasBlockingErrors = validation.blockingErrors.length > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontFamily: 'var(--font-mono)' }}>
      {/* Section Header */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid var(--red-border)',
          padding: '14px 16px',
        }}
      >
        <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.3px', fontWeight: 700 }}>
          SECTION 05 // FINAL VERIFICATION &amp; COMMIT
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
          REVIEW &amp; SAVE
        </h2>
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14.5px', color: 'rgba(255,255,255,0.72)' }}>
          Inspect your {targetTypeLabel} dossier below. Jump back to adjust any section, then confirm to save into{' '}
          <strong style={{ color: '#ffffff' }}>{campaignName}</strong>.
        </p>
      </div>

      {/* Validation Status Report */}
      {(validation.blockingErrors.length > 0 || validation.warnings.length > 0) && (
        <div
          style={{
            background: hasBlockingErrors ? 'var(--red-tint-sm)' : 'rgba(255, 183, 0, 0.1)',
            border: `1.5px solid ${hasBlockingErrors ? 'var(--red-neon)' : '#ffb700'}`,
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          {validation.blockingErrors.length > 0 && (
            <div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: 'var(--accent-label)', marginBottom: '4px' }}>
                ⛔ REQUIRED ITEMS BEFORE SAVING:
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12px', color: '#ffffff' }}>
                {validation.blockingErrors.map((err, i) => (
                  <li key={i}>{err}</li>
                ))}
              </ul>
            </div>
          )}

          {validation.warnings.length > 0 && (
            <div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#ffb700', marginBottom: '4px' }}>
                ⚠ ADVISORY CHECKS:
              </div>
              <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '11.5px', color: 'rgba(255,255,255,0.85)' }}>
                {validation.warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* 1. Identity & Role + 3. Role Ability */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '14px' }}>
        <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid var(--red-tint-strong)', padding: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff' }}>
              1. IDENTITY &amp; ROLE
            </h3>
            <button
              type="button"
              onClick={() => onJumpSection('identity_role')}
              style={{ background: 'transparent', border: '1px solid var(--cyan)', color: 'var(--cyan)', fontSize: '10.5px', padding: '2px 8px', cursor: 'pointer' }}
            >
              EDIT
            </button>
          </div>
          <div style={{ fontSize: '12.5px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div>
              <span style={{ color: 'rgba(255,255,255,0.55)' }}>Name: </span>
              <strong style={{ color: character.profile.name.trim() ? '#fff' : 'var(--accent-highlight)' }}>
                {character.profile.name.trim() || 'MISSING'}
              </strong>
            </div>
            <div>
              <span style={{ color: 'rgba(255,255,255,0.55)' }}>Handle: </span>
              <span>{character.profile.handle.trim() || '—'}</span>
            </div>
            <div>
              <span style={{ color: 'rgba(255,255,255,0.55)' }}>Role: </span>
              <strong style={{ color: '#00f0ff' }}>{character.profile.role || 'MISSING'}</strong>
            </div>
            <div>
              <span style={{ color: 'rgba(255,255,255,0.55)' }}>Method: </span>
              <span>{isEditingExisting ? 'Updated Sheet' : creationMethod.toUpperCase()}</span>
            </div>
          </div>
        </div>

        <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid var(--red-tint-strong)', padding: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff' }}>
              3. ROLE ABILITY &amp; 5. DERIVED STATS
            </h3>
            <button
              type="button"
              onClick={() => onJumpSection('core_stats')}
              style={{ background: 'transparent', border: '1px solid var(--cyan)', color: 'var(--cyan)', fontSize: '10.5px', padding: '2px 8px', cursor: 'pointer' }}
            >
              EDIT STATS
            </button>
          </div>
          <div style={{ fontSize: '12.5px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <div>
              <span style={{ color: 'rgba(255,255,255,0.55)' }}>Role Ability: </span>
              <strong style={{ color: '#ffb700' }}>
                {character.profile.roleAbility || '—'} (Rank {character.profile.roleAbilityRank})
              </strong>
            </div>
            <div>
              <span style={{ color: 'rgba(255,255,255,0.55)' }}>Hit Points: </span>
              <strong>{character.stats.maxHp}</strong>
              <span style={{ color: 'rgba(255,255,255,0.55)', marginLeft: '10px' }}>Seriously Wounded: </span>
              <strong>{character.stats.seriouslyWounded}</strong>
            </div>
            <div>
              <span style={{ color: 'rgba(255,255,255,0.55)' }}>Death Save: </span>
              <strong>{character.stats.deathSave}</strong>
              <span style={{ color: 'rgba(255,255,255,0.55)', marginLeft: '10px' }}>Base Humanity: </span>
              <strong>{character.stats.maxHumanity}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Core Statistics */}
      <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid var(--red-tint-strong)', padding: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff' }}>
            2. CORE STATISTICS ({validation.statPointsSpent} PTS)
          </h3>
          <button
            type="button"
            onClick={() => onJumpSection('core_stats')}
            style={{ background: 'transparent', border: '1px solid var(--cyan)', color: 'var(--cyan)', fontSize: '10.5px', padding: '2px 8px', cursor: 'pointer' }}
          >
            EDIT
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(75px, 1fr))', gap: '6px', textAlign: 'center' }}>
          {CORE_STAT_ORDER.map((k) => (
            <div key={k} style={{ background: '#07080e', border: '1px solid rgba(255,255,255,0.12)', padding: '6px 4px' }}>
              <div style={{ fontSize: '10px', color: 'var(--red-bright)' }}>{k}</div>
              <div style={{ fontSize: '16px', fontWeight: 900, color: '#ffffff' }}>{character.stats[k]}</div>
            </div>
          ))}
        </div>
      </div>

      {/* 4. Skills */}
      <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid var(--red-tint-strong)', padding: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff' }}>
            {isUncappedNpc
              ? `4. TRAINED SKILLS (${validation.skillPointsSpent} PTS · UNCAPPED NPC · ${trainedSkills.length} SKILLS)`
              : `4. TRAINED SKILLS (${validation.skillPointsSpent} / ${STARTING_SKILL_BUDGET} PTS · ${trainedSkills.length} SKILLS)`}
          </h3>
          <button
            type="button"
            onClick={() => onJumpSection('skills')}
            style={{ background: 'transparent', border: '1px solid var(--cyan)', color: 'var(--cyan)', fontSize: '10.5px', padding: '2px 8px', cursor: 'pointer' }}
          >
            EDIT
          </button>
        </div>

        {trainedSkills.length === 0 ? (
          <div style={{ fontSize: '12px', color: '#ffb700' }}>No skills trained above rank 0 yet.</div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '6px', maxHeight: '220px', overflowY: 'auto' }}>
            {trainedSkills.map((sk) => {
              const statVal = character.stats[sk.stat] || 0;
              return (
                <div
                  key={sk.id}
                  style={{
                    background: '#07080e',
                    border: '1px solid rgba(255,255,255,0.1)',
                    padding: '5px 8px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '11.5px',
                  }}
                >
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '150px' }}>
                    {sk.name}
                  </span>
                  <span style={{ color: 'var(--cyan)', fontWeight: 700 }}>
                    +{sk.level} <span style={{ color: 'var(--accent-label)' }}>(B{sk.level + statVal})</span>
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 6. Lifepath Profile */}
      <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid var(--red-tint-strong)', padding: '14px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff' }}>
            6. LIFEPATH BACKGROUND ({validation.lifepathFilledCount} / {validation.lifepathTotalCount})
          </h3>
          <button
            type="button"
            onClick={() => onJumpSection('lifepath')}
            style={{ background: 'transparent', border: '1px solid var(--cyan)', color: 'var(--cyan)', fontSize: '10.5px', padding: '2px 8px', cursor: 'pointer' }}
          >
            EDIT
          </button>
        </div>

        <div style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: 'rgba(255,255,255,0.82)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '8px' }}>
          <div><strong>Origin:</strong> {character.lifepath.culturalOrigins || '—'}</div>
          <div><strong>Personality:</strong> {character.lifepath.personality || '—'}</div>
          <div><strong>Style:</strong> {character.lifepath.clothingStyle || '—'}</div>
          <div><strong>Family:</strong> {character.lifepath.familyBackground || '—'}</div>
          <div><strong>Value Most:</strong> {character.lifepath.valueMost || '—'}</div>
          <div><strong>Life Goal:</strong> {character.lifepath.lifeGoals || '—'}</div>
        </div>
        {(character.lifepath.friends.length > 0 ||
          character.lifepath.enemies.length > 0 ||
          character.lifepath.tragicLoveAffairs.length > 0) && (
          <div style={{ marginTop: '8px', fontSize: '11.5px', color: 'var(--cyan)' }}>
            Connections: {character.lifepath.friends.length} Friend(s) ·{' '}
            {character.lifepath.enemies.length} Enemy(ies) ·{' '}
            {character.lifepath.tragicLoveAffairs.length} Romance(s)
          </div>
        )}
      </div>

      {/* Separation Architecture Note */}
      <div
        style={{
          background: 'rgba(0, 240, 255, 0.06)',
          border: '1px solid rgba(0, 240, 255, 0.25)',
          padding: '10px 14px',
          fontSize: '11.5px',
          color: 'rgba(255,255,255,0.78)',
        }}
      >
        <strong style={{ color: '#00f0ff' }}>SEPARATED SYSTEMS:</strong> Inventory items (Eurobucks:{' '}
        {character.inventory.cash.toLocaleString()} eb), Weapons ({character.weapons.length}), and Cyberware are preserved on the character record and managed via{' '}
        <strong>Inventory Manager</strong>, <strong>Weapon Stash</strong>, and <strong>Cybernetics</strong> after saving.
      </div>

      {/* Confirmation Gate + Save Footer */}
      {confirmOpen && !hasBlockingErrors && (
        <div
          style={{
            background: 'rgba(0, 255, 136, 0.1)',
            border: '1.5px solid #00ff88',
            padding: '14px 16px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div style={{ fontSize: '12.5px', color: '#ffffff' }}>
            <strong style={{ color: '#00ff88' }}>FINAL CONFIRMATION:</strong> Save{' '}
            <strong>{character.profile.name.trim()}</strong> ({targetTypeLabel}) to{' '}
            <strong>{campaignName}</strong>? Creating a character will not change your currently active character.
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => setConfirmOpen(false)}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.3)',
                color: '#ffffff',
                padding: '8px 14px',
                cursor: 'pointer',
              }}
            >
              CANCEL
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void onConfirmSave()}
              style={{
                background: '#00ff88',
                border: 'none',
                color: '#05070c',
                fontFamily: 'var(--font-display)',
                fontSize: '13px',
                fontWeight: 900,
                padding: '8px 18px',
                cursor: isSaving ? 'not-allowed' : 'pointer',
              }}
            >
              {isSaving ? 'SAVING TO CAMPAIGN...' : isEditingExisting ? '✓ CONFIRM UPDATE' : '✓ CONFIRM & SAVE CHARACTER'}
            </button>
          </div>
        </div>
      )}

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
          &larr; LIFEPATH
        </button>

        {!confirmOpen && (
          <button
            type="button"
            disabled={isSaving || hasBlockingErrors}
            onClick={() => setConfirmOpen(true)}
            onMouseEnter={onHover}
            style={{
              background: hasBlockingErrors ? 'rgba(100, 100, 120, 0.35)' : 'var(--red-neon)',
              border: `1px solid ${hasBlockingErrors ? 'rgba(255,255,255,0.2)' : 'var(--accent-highlight)'}`,
              color: '#ffffff',
              fontFamily: 'var(--font-display)',
              fontSize: '13.5px',
              fontWeight: 800,
              letterSpacing: '1px',
              padding: '11px 22px',
              cursor: hasBlockingErrors ? 'not-allowed' : 'pointer',
            }}
          >
            {hasBlockingErrors
              ? 'FIX REQUIRED ITEMS TO SAVE'
              : isEditingExisting
              ? `REVIEW COMPLETE — UPDATE ${targetTypeLabel.toUpperCase()}`
              : `REVIEW COMPLETE — SAVE ${targetTypeLabel.toUpperCase()}`}
          </button>
        )}
      </div>
    </div>
  );
};
