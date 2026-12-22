import React, { useCallback, useEffect, useState } from 'react';
import { CampaignCharacterRecord } from '../../types/campaign';
import {
  CharacterCriticalInjuryRecord,
  CharacterHealingStateRecord,
  fetchCharacterHealthBundle,
  gmApplyNaturalHealingDaysRpc,
  gmUpdateCharacterHealingStateRpc,
  gmUpsertCriticalInjuryRpc,
} from '../../../backend/campaigns/campaignOperationsService';

interface CharacterHealthHealingPanelProps {
  campaignId: string;
  character: CampaignCharacterRecord;
  isGm: boolean;
  onUpdated?: () => Promise<void> | void;
}

const COMMON_CRITICAL_INJURIES = [
  'Broken Leg (-4 MOVE)',
  'Broken Arm (Cannot use 2-handed)',
  'Broken Ribs (-2 MOVE/Evasion)',
  'Collapsed Lung (-2 MOVE)',
  'Crushed Fingers (-4 DEX actions)',
  'Damaged Eye (-2 Perception/Ranged)',
  'Damaged Ear (-2 Perception)',
  'Foreign Object (-2 to all actions)',
  'Torn Muscle (-2 Melee)',
  'Brain Injury (-2 INT/COOL/WILL)',
];

const inputStyle: React.CSSProperties = {
  background: '#050509',
  border: '1px solid var(--red-tint-border)',
  color: '#ffffff',
  fontFamily: 'var(--font-mono)',
  fontSize: '12px',
  padding: '6px 8px',
};

export const CharacterHealthHealingPanel: React.FC<CharacterHealthHealingPanelProps> = ({
  campaignId,
  character,
  isGm,
  onUpdated,
}) => {
  const [healingState, setHealingState] = useState<CharacterHealingStateRecord | null>(null);
  const [injuries, setInjuries] = useState<CharacterCriticalInjuryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // GM Controls state
  const currentHp = Math.max(0, Number(character.characterData?.stats?.currentHp ?? 0));
  const maxHp = Math.max(1, Number(character.characterData?.stats?.maxHp ?? 40));
  const bodyStat = Math.max(0, Number(character.characterData?.stats?.BODY ?? 0));
  const legacyInjuryText = String(character.characterData?.stats?.criticalInjuries ?? '').trim();

  const [hpInput, setHpInput] = useState(String(currentHp));
  const [restDaysInput, setRestDaysInput] = useState('0');
  const [overrideReason, setOverrideReason] = useState('');
  const [advanceTotalDays, setAdvanceTotalDays] = useState('3');
  const [advanceNonRestDays, setAdvanceNonRestDays] = useState('0');
  const [advancePushed, setAdvancePushed] = useState(false);

  // Add Critical Injury form
  const [showAddInjury, setShowAddInjury] = useState(false);
  const [newInjuryName, setNewInjuryName] = useState('');
  const [newSeverity, setNewSeverity] = useState('Major');
  const [newTreatmentStatus, setNewTreatmentStatus] = useState('Untreated');
  const [newRequiredTreatment, setNewRequiredTreatment] = useState('Paramedic DV13 / Surgery');
  const [newInjuryNotes, setNewInjuryNotes] = useState('');

  const loadHealthData = useCallback(async () => {
    if (!campaignId || !character.id) return;
    setIsLoading(true);
    setError(null);
    const res = await fetchCharacterHealthBundle(campaignId, character.id);
    if (res.error) setError(res.error);
    setHealingState(res.healingState);
    setInjuries(res.injuries);
    if (res.healingState) {
      setRestDaysInput(String(res.healingState.accumulatedRestDays));
    }
    setIsLoading(false);
  }, [campaignId, character.id]);

  useEffect(() => {
    setHpInput(String(currentHp));
  }, [currentHp, character.id]);

  useEffect(() => {
    void loadHealthData();
  }, [loadHealthData]);

  const remainingHp = Math.max(0, maxHp - currentHp);
  const isStabilized = healingState?.isStabilized ?? currentHp >= maxHp;
  const pushedSelf = healingState?.pushedSelf ?? false;
  const accumulatedRestDays = healingState?.accumulatedRestDays ?? 0;
  const totalHpRecovered = healingState?.totalHpRecovered ?? 0;

  let eligibilityLabel = 'ELIGIBLE FOR NATURAL HEALING';
  let eligibilityColor = '#00ff88';
  let eligibilityDetail = `Recovers +${bodyStat} HP (BODY ${bodyStat}) per full day of resting & light activity.`;
  if (remainingHp === 0) {
    eligibilityLabel = 'AT MAXIMUM HP';
    eligibilityColor = '#00f0ff';
    eligibilityDetail = 'Character is at full Hit Points.';
  } else if (pushedSelf || !isStabilized) {
    eligibilityLabel = 'NOT ELIGIBLE — STABILIZATION REQUIRED';
    eligibilityColor = 'var(--accent-highlight)';
    eligibilityDetail = pushedSelf
      ? 'Character pushed themselves instead of resting and must be stabilized again before natural healing resumes.'
      : 'Character must be stabilized (First Aid / Paramedic / Medtech) before natural HP recovery can begin.';
  }

  const runAction = async (fn: () => Promise<{ success: boolean; error?: string }>, okMsg: string) => {
    setIsBusy(true);
    setError(null);
    setFeedback(null);
    const res = await fn();
    setIsBusy(false);
    if (!res.success) {
      setError(res.error || 'Operation failed.');
      return;
    }
    setFeedback(okMsg);
    await loadHealthData();
    await onUpdated?.();
  };

  return (
    <div
      style={{
        background: 'rgba(10, 10, 16, 0.94)',
        border: '1px solid rgba(0, 255, 136, 0.35)',
        padding: '14px 16px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
        fontFamily: 'var(--font-mono)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: '#00ff88', margin: 0, letterSpacing: '1px' }}>
            HEALTH, NATURAL HEALING &amp; CRITICAL INJURIES
          </h3>
          <div style={{ fontSize: '11px', color: '#9b9bb5', marginTop: '2px' }}>
            Cyberpunk RED Rules: Natural healing restores BODY HP/day while stabilized and resting. HP recovery never removes Critical Injuries automatically.
          </div>
        </div>
        <span
          style={{
            padding: '4px 9px',
            fontSize: '10.5px',
            fontWeight: 800,
            color: isStabilized && !pushedSelf ? '#00ff88' : 'var(--accent-label)',
            background: isStabilized && !pushedSelf ? 'rgba(0, 255, 136, 0.12)' : 'var(--red-tint-md)',
            border: `1px solid ${isStabilized && !pushedSelf ? '#00ff88' : 'var(--accent-highlight)'}`,
          }}
        >
          {isStabilized && !pushedSelf ? '✓ STABILIZED' : '⚠ UNSTABILIZED'}
        </span>
      </div>

      {error && (
        <div role="alert" style={{ padding: '8px 10px', border: '1px solid var(--accent-highlight)', color: '#ff8ea2', fontSize: '12px' }}>
          {error}
        </div>
      )}
      {feedback && (
        <div role="status" style={{ padding: '8px 10px', border: '1px solid #00ff88', color: '#8effc4', fontSize: '12px' }}>
          {feedback}
        </div>
      )}

      {/* Eligibility Banner */}
      <div
        style={{
          padding: '8px 12px',
          borderLeft: `3px solid ${eligibilityColor}`,
          background: 'rgba(255, 255, 255, 0.03)',
          fontSize: '11.5px',
        }}
      >
        <strong style={{ color: eligibilityColor }}>{eligibilityLabel}</strong>
        <div style={{ color: '#d0d0de', marginTop: '2px' }}>{eligibilityDetail}</div>
      </div>

      {/* Telemetry Summary Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: '8px' }}>
        <div style={{ background: 'rgba(6, 7, 12, 0.9)', border: '1px solid rgba(255,255,255,0.12)', padding: '8px 10px' }}>
          <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>CURRENT / MAX HP</div>
          <div style={{ fontSize: '16px', fontWeight: 900, color: '#00ff88' }}>
            {currentHp} / {maxHp}
          </div>
        </div>
        <div style={{ background: 'rgba(6, 7, 12, 0.9)', border: '1px solid rgba(255,255,255,0.12)', padding: '8px 10px' }}>
          <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>REMAINING TO HEAL</div>
          <div style={{ fontSize: '16px', fontWeight: 900, color: remainingHp > 0 ? '#ffb700' : '#00f0ff' }}>
            {remainingHp} HP
          </div>
        </div>
        <div style={{ background: 'rgba(6, 7, 12, 0.9)', border: '1px solid rgba(255,255,255,0.12)', padding: '8px 10px' }}>
          <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>BODY STAT (RATE)</div>
          <div style={{ fontSize: '16px', fontWeight: 900, color: '#00f0ff' }}>
            {bodyStat} ({bodyStat} HP/day)
          </div>
        </div>
        <div style={{ background: 'rgba(6, 7, 12, 0.9)', border: '1px solid rgba(255,255,255,0.12)', padding: '8px 10px' }}>
          <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>ELIGIBLE REST DAYS</div>
          <div style={{ fontSize: '16px', fontWeight: 900, color: '#ffffff' }}>
            {isLoading ? '...' : accumulatedRestDays} day{accumulatedRestDays === 1 ? '' : 's'}
          </div>
        </div>
        <div style={{ background: 'rgba(6, 7, 12, 0.9)', border: '1px solid rgba(255,255,255,0.12)', padding: '8px 10px' }}>
          <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>TOTAL HP RECOVERED</div>
          <div style={{ fontSize: '16px', fontWeight: 900, color: '#00ff88' }}>
            +{isLoading ? '...' : totalHpRecovered} HP
          </div>
        </div>
      </div>

      {healingState?.lastHealingSummary && (
        <div style={{ fontSize: '11px', color: '#a5a5b8' }}>
          Latest Note: {healingState.lastHealingSummary}
        </div>
      )}

      {/* GM-Only Manual Healing & Rest Controls */}
      {isGm && (
        <div
          style={{
            border: '1px solid rgba(255, 183, 0, 0.45)',
            background: 'rgba(255, 183, 0, 0.05)',
            padding: '10px 12px',
            display: 'grid',
            gap: '10px',
          }}
        >
          <strong style={{ color: '#ffd166', fontSize: '11.5px' }}>
            GM HEALING &amp; OVERRIDE CONTROLS
          </strong>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#d5d5e2' }}>
              HP
              <input
                type="number"
                min={0}
                max={maxHp}
                value={hpInput}
                onChange={(e) => setHpInput(e.target.value)}
                style={{ ...inputStyle, width: '70px' }}
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#d5d5e2' }}>
              Rest Days
              <input
                type="number"
                min={0}
                value={restDaysInput}
                onChange={(e) => setRestDaysInput(e.target.value)}
                style={{ ...inputStyle, width: '64px' }}
              />
            </label>
            <input
              type="text"
              value={overrideReason}
              onChange={(e) => setOverrideReason(e.target.value)}
              placeholder="Override / adjustment reason..."
              style={{ ...inputStyle, flex: '1 1 160px' }}
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                void runAction(
                  () =>
                    gmUpdateCharacterHealingStateRpc({
                      campaignId,
                      characterId: character.id,
                      currentHp: Math.min(maxHp, Math.max(0, Number(hpInput) || 0)),
                      accumulatedRestDays: Math.max(0, Number(restDaysInput) || 0),
                      overrideReason,
                    }),
                  'Saved manual HP & healing override.'
                )
              }
              style={{
                background: '#ffb700',
                color: '#05060a',
                border: 'none',
                fontWeight: 800,
                fontSize: '11px',
                padding: '7px 11px',
                cursor: 'pointer',
              }}
            >
              APPLY OVERRIDE
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                void runAction(
                  () =>
                    gmUpdateCharacterHealingStateRpc({
                      campaignId,
                      characterId: character.id,
                      isStabilized: !isStabilized,
                      pushedSelf: isStabilized ? false : undefined,
                      overrideReason: !isStabilized ? 'GM marked stabilized' : 'GM marked unstabilized',
                    }),
                  !isStabilized ? 'Character marked Stabilized.' : 'Character marked Unstabilized.'
                )
              }
              style={{
                background: isStabilized ? 'var(--red-tint-md)' : 'rgba(0,255,136,0.16)',
                border: `1px solid ${isStabilized ? 'var(--accent-highlight)' : '#00ff88'}`,
                color: isStabilized ? '#ff8ea2' : '#00ff88',
                fontWeight: 700,
                fontSize: '11px',
                padding: '6px 10px',
                cursor: 'pointer',
              }}
            >
              {isStabilized ? 'MARK UNSTABILIZED' : '✓ MARK STABILIZED'}
            </button>
          </div>

          {/* Apply Days of Rest & Light Activity */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', borderTop: '1px solid rgba(255,183,0,0.2)', paddingTop: '8px' }}>
            <span style={{ fontSize: '11px', color: '#00f0ff', fontWeight: 700 }}>NATURAL HEAL DAYS:</span>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#ccc' }}>
              Total Days
              <input
                type="number"
                min={1}
                max={30}
                value={advanceTotalDays}
                onChange={(e) => setAdvanceTotalDays(e.target.value)}
                style={{ ...inputStyle, width: '56px' }}
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#ccc' }}>
              Non-Rest Days
              <input
                type="number"
                min={0}
                max={30}
                value={advanceNonRestDays}
                onChange={(e) => setAdvanceNonRestDays(e.target.value)}
                style={{ ...inputStyle, width: '56px' }}
              />
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '11px', color: '#ff8ea2' }}>
              <input
                type="checkbox"
                checked={advancePushed}
                onChange={(e) => setAdvancePushed(e.target.checked)}
              />
              Pushed Self (No heal, requires re-stabilization)
            </label>
            <button
              type="button"
              disabled={isBusy}
              onClick={() =>
                void runAction(
                  () =>
                    gmApplyNaturalHealingDaysRpc({
                      campaignId,
                      characterIds: [character.id],
                      totalDays: Math.max(1, Number(advanceTotalDays) || 1),
                      nonRestDaysByChar: {
                        [character.id]: Math.max(0, Number(advanceNonRestDays) || 0),
                      },
                      pushedCharIds: advancePushed ? [character.id] : [],
                      reason: 'GM single-character healing update',
                    }),
                  'Processed natural healing days.'
                )
              }
              style={{
                background: '#00ff88',
                color: '#05060a',
                border: 'none',
                fontWeight: 800,
                fontSize: '11px',
                padding: '6px 11px',
                cursor: 'pointer',
              }}
            >
              APPLY REST HEALING
            </button>
          </div>
        </div>
      )}

      {/* Critical Injuries Section (Separate from HP Recovery!) */}
      <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: '10px', display: 'grid', gap: '8px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <strong style={{ color: 'var(--accent-label)', fontSize: '12px' }}>
            CRITICAL INJURIES ({injuries.filter((i) => !i.isResolved).length} ACTIVE)
          </strong>
          {isGm && (
            <button
              type="button"
              onClick={() => setShowAddInjury((v) => !v)}
              style={{
                background: 'var(--red-tint-sm)',
                border: '1px solid var(--accent-highlight)',
                color: '#ffffff',
                fontSize: '11px',
                fontWeight: 700,
                padding: '4px 9px',
                cursor: 'pointer',
              }}
            >
              {showAddInjury ? 'CLOSE FORM' : '+ ADD CRITICAL INJURY'}
            </button>
          )}
        </div>

        {legacyInjuryText && legacyInjuryText.toLowerCase() !== 'none' && injuries.length === 0 && (
          <div style={{ fontSize: '11.5px', color: '#ffb700' }}>
            Sheet Injury Note: {legacyInjuryText}
          </div>
        )}

        {isGm && showAddInjury && (
          <div
            style={{
              background: 'var(--red-tint-xs)',
              border: '1px solid var(--red-tint-border)',
              padding: '10px',
              display: 'grid',
              gap: '8px',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '8px' }}>
              <div>
                <input
                  list="cpr-critical-injury-presets"
                  value={newInjuryName}
                  onChange={(e) => setNewInjuryName(e.target.value)}
                  placeholder="Injury name (e.g. Broken Arm)..."
                  style={{ ...inputStyle, width: '100%', boxSizing: 'border-box' }}
                />
                <datalist id="cpr-critical-injury-presets">
                  {COMMON_CRITICAL_INJURIES.map((ci) => (
                    <option key={ci} value={ci} />
                  ))}
                </datalist>
              </div>
              <select value={newSeverity} onChange={(e) => setNewSeverity(e.target.value)} style={inputStyle}>
                <option value="Minor">Severity: Minor</option>
                <option value="Major">Severity: Major</option>
                <option value="Severe / Dismembered">Severity: Severe / Dismembered</option>
              </select>
              <select value={newTreatmentStatus} onChange={(e) => setNewTreatmentStatus(e.target.value)} style={inputStyle}>
                <option value="Untreated">Treatment: Untreated</option>
                <option value="Quick Fix (First Aid/Paramedic)">Treatment: Quick Fix</option>
                <option value="Treated (Surgery / Medtech)">Treatment: Full Surgery / Treated</option>
              </select>
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                value={newRequiredTreatment}
                onChange={(e) => setNewRequiredTreatment(e.target.value)}
                placeholder="Required treatment (e.g. Paramedic DV15 or Surgery)"
                style={{ ...inputStyle, flex: '1 1 200px' }}
              />
              <input
                value={newInjuryNotes}
                onChange={(e) => setNewInjuryNotes(e.target.value)}
                placeholder="Notes..."
                style={{ ...inputStyle, flex: '1 1 160px' }}
              />
              <button
                type="button"
                disabled={isBusy || !newInjuryName.trim()}
                onClick={() =>
                  void runAction(async () => {
                    const r = await gmUpsertCriticalInjuryRpc({
                      campaignId,
                      characterId: character.id,
                      injuryName: newInjuryName,
                      severity: newSeverity,
                      treatmentStatus: newTreatmentStatus,
                      requiredTreatment: newRequiredTreatment,
                      recoveryStatus: 'Active',
                      isResolved: false,
                      notes: newInjuryNotes,
                    });
                    if (r.success) {
                      setNewInjuryName('');
                      setNewInjuryNotes('');
                      setShowAddInjury(false);
                    }
                    return r;
                  }, `Recorded Critical Injury "${newInjuryName}".`)
                }
                style={{
                  background: 'var(--red-neon)',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 800,
                  fontSize: '11px',
                  padding: '6px 12px',
                  cursor: 'pointer',
                }}
              >
                RECORD INJURY
              </button>
            </div>
          </div>
        )}

        {injuries.length === 0 ? (
          <div style={{ fontSize: '11.5px', color: '#8f8fa0' }}>No tracked Critical Injuries.</div>
        ) : (
          <div style={{ display: 'grid', gap: '6px' }}>
            {injuries.map((inj) => (
              <div
                key={inj.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '8px',
                  padding: '8px 10px',
                  background: inj.isResolved ? 'rgba(0, 255, 136, 0.04)' : 'var(--red-tint-sm)',
                  border: `1px solid ${inj.isResolved ? 'rgba(0,255,136,0.28)' : 'var(--red-tint-border)'}`,
                  fontSize: '11.5px',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, color: inj.isResolved ? '#9be8bd' : '#ffffff' }}>
                    {inj.injuryName}{' '}
                    <span style={{ color: '#ffb700', fontSize: '10.5px' }}>[{inj.severity}]</span>
                    {inj.isResolved && (
                      <span style={{ color: '#00ff88', fontSize: '10.5px', marginLeft: '6px' }}>✓ RESOLVED</span>
                    )}
                  </div>
                  <div style={{ color: '#b8b8c8', fontSize: '10.5px', marginTop: '2px' }}>
                    Treatment: {inj.treatmentStatus} // Req: {inj.requiredTreatment} // Status: {inj.recoveryStatus}
                  </div>
                  {inj.notes && <div style={{ color: '#9999ad', fontSize: '10.5px' }}>{inj.notes}</div>}
                </div>

                {isGm && (
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {!inj.isResolved && inj.treatmentStatus === 'Untreated' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void runAction(
                            () =>
                              gmUpsertCriticalInjuryRpc({
                                campaignId,
                                characterId: character.id,
                                injuryId: inj.id,
                                treatmentStatus: 'Quick Fix Treated',
                                recoveryStatus: 'Stabilized / Recovering',
                                isResolved: false,
                              }),
                            `Marked "${inj.injuryName}" as treated.`
                          )
                        }
                        style={{
                          background: 'rgba(0, 240, 255, 0.14)',
                          border: '1px solid #00f0ff',
                          color: '#00f0ff',
                          fontSize: '10px',
                          fontWeight: 700,
                          padding: '4px 8px',
                          cursor: 'pointer',
                        }}
                      >
                        MARK TREATED
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void runAction(
                          () =>
                            gmUpsertCriticalInjuryRpc({
                              campaignId,
                              characterId: character.id,
                              injuryId: inj.id,
                              recoveryStatus: inj.isResolved ? 'Active' : 'Resolved',
                              isResolved: !inj.isResolved,
                            }),
                          inj.isResolved
                            ? `Reopened injury "${inj.injuryName}".`
                            : `Resolved injury "${inj.injuryName}".`
                        )
                      }
                      style={{
                        background: inj.isResolved ? 'rgba(255,183,0,0.14)' : 'rgba(0,255,136,0.16)',
                        border: `1px solid ${inj.isResolved ? '#ffb700' : '#00ff88'}`,
                        color: inj.isResolved ? '#ffb700' : '#00ff88',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '4px 8px',
                        cursor: 'pointer',
                      }}
                    >
                      {inj.isResolved ? 'REOPEN' : '✓ RESOLVE INJURY'}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
