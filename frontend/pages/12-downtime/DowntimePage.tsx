import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { campaignQueryKeys } from '../../../backend/campaigns/campaignQueryKeys';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { UserCrewBadge } from '../../ui-elements/navigation/UserCrewBadge';
import { UserProfileMenu } from '../../ui-elements/navigation/UserProfileMenu';
import { CampaignCrewModal } from '../../ui-elements/navigation/CampaignCrewModal';
import { evaluateCharacterCyberneticEffects } from '../../utils/cyberneticEffectProcessor';
import {
  HUSTLE_ROLE_TABLES,
  getHustleRankBand,
  normalizeHustleRoleKey,
} from '../../data/hustleChartData';
import {
  THERAPY_OPTIONS,
  getEffectiveRoleAndRank,
} from '../../utils/downtimeRules';
import {
  CharacterDowntimeStateRecord,
  DowntimeActivityHistoryRecord,
  FixerDeferredPaymentRecord,
  FixerGigBonusRecord,
  FixerSuperLuxuryLockRecord,
  HustleExecutionResult,
  RoleAbilitySubmissionRecord,
  TherapyExecutionResult,
  TherapyType,
} from '../../types/downtime';
import { CampaignMarketplaceItem } from '../../types/campaign';
import { fetchCampaignMarketplaceItems } from '../../../backend/campaigns/marketplaceService';
import {
  createDefaultDowntimeState,
  enterCyberneticsDowntimeRpc,
  fetchCharacterDowntimeBundle,
  finishOrCancelCyberneticsDowntimeRpc,
  performDowntimeHustleRpc,
  performDowntimeTherapyRpc,
  reviseDowntimeRoleSubmissionRpc,
  submitDowntimeRoleAbilityRpc,
} from '../../../backend/campaigns/downtimeService';
import { FixerMarketplacePanel } from './FixerMarketplacePanel';
import { fetchCharacterTraumaTeamSubscription } from '../../../backend/campaigns/traumaTeamService';
import { CharacterTraumaTeamSubscription } from '../../types/traumaTeam';
import { computeCyclesRemaining, evaluateExecCompanySponsorship } from '../../utils/traumaTeamRules';

interface DowntimePageProps {
  onNavigate: (routeId: string) => void;
}

type DowntimeSectionTab = 'hub' | 'hustle' | 'role_ability' | 'therapy' | 'history';

export const DowntimePage: React.FC<DowntimePageProps> = ({ onNavigate }) => {
  const {
    activeCampaign,
    activeRole,
    activeCharacter,
    playerCharacters,
    isLoadingActiveCharacter,
    setActiveCharacterById,
    isUpdatingActiveCharacter,
    refreshActiveCharacter,
    activeDowntimeState,
    activeDowntimeStateError,
    isLoadingDowntimeState,
    refreshActiveDowntimeState,
  } = useCampaign();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DowntimeSectionTab>('hub');

  const [history, setHistory] = useState<DowntimeActivityHistoryRecord[]>([]);
  const [submissions, setSubmissions] = useState<RoleAbilitySubmissionRecord[]>([]);
  const [deferredPayments, setDeferredPayments] = useState<FixerDeferredPaymentRecord[]>([]);
  const [superLuxuryLock, setSuperLuxuryLock] = useState<FixerSuperLuxuryLockRecord | null>(null);
  const [gigBonuses, setGigBonuses] = useState<FixerGigBonusRecord[]>([]);
  const [catalogItems, setCatalogItems] = useState<CampaignMarketplaceItem[]>([]);
  const [traumaSub, setTraumaSub] = useState<CharacterTraumaTeamSubscription | null>(null);

  const [isLoadingBundle, setIsLoadingBundle] = useState(false);
  const [bundleError, setBundleError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Activity Result Receipts
  const [hustleResult, setHustleResult] = useState<HustleExecutionResult | null>(null);
  const [therapyResult, setTherapyResult] = useState<TherapyExecutionResult | null>(null);

  // Tech Maker / Medtech Medicine Submission State
  const [workDescription, setWorkDescription] = useState('');
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [revisingSubId, setRevisingSubId] = useState<string | null>(null);
  const [reviseWorkText, setReviseWorkText] = useState('');
  const [reviseNotesText, setReviseNotesText] = useState('');

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5500);
  };

  const isEligibleActivePc = Boolean(
    activeCampaign && activeCharacter && activeCharacter.characterType === 'pc'
  );

  const loadDowntimeBundle = useCallback(async (
    state: CharacterDowntimeStateRecord,
    stateError?: string
  ) => {
    if (!activeCampaign || !activeCharacter || activeCharacter.characterType !== 'pc') {
      setHistory([]);
      setSubmissions([]);
      setDeferredPayments([]);
      setSuperLuxuryLock(null);
      setGigBonuses([]);
      setTraumaSub(null);
      setIsLoadingBundle(false);
      return;
    }

    setIsLoadingBundle(true);
    setBundleError(null);
    try {
      const [bundleRes, mktRes, ttRes] = await Promise.all([
        fetchCharacterDowntimeBundle(activeCampaign.id, activeCharacter.id, state),
        fetchCampaignMarketplaceItems(activeCampaign.id),
        fetchCharacterTraumaTeamSubscription(activeCampaign.id, activeCharacter.id),
      ]);
      setBundleError(bundleRes.error || ttRes.error || stateError || null);
      setHistory(bundleRes.history);
      setSubmissions(bundleRes.submissions);
      setDeferredPayments(bundleRes.deferredPayments);
      setSuperLuxuryLock(bundleRes.superLuxuryLock);
      setGigBonuses(bundleRes.gigBonuses);
      setCatalogItems(mktRes.items || []);
      setTraumaSub(ttRes.subscription);
    } catch (err: unknown) {
      setBundleError(err instanceof Error ? err.message : 'Unable to load downtime telemetry.');
    } finally {
      setIsLoadingBundle(false);
    }
  }, [activeCampaign?.id, activeCharacter?.id, activeCharacter?.characterType]);

  useEffect(() => {
    setHustleResult(null);
    setTherapyResult(null);
    setRevisingSubId(null);
    if (isLoadingDowntimeState) return;
    void loadDowntimeBundle(
      activeDowntimeState ??
        createDefaultDowntimeState(activeCampaign?.id ?? '', activeCharacter?.id ?? ''),
      activeDowntimeStateError ?? undefined
    );
  }, [
    activeCampaign?.id,
    activeCharacter?.id,
    isLoadingDowntimeState,
    activeDowntimeStateError,
    loadDowntimeBundle,
  ]);

  const roleMeta = useMemo(
    () => getEffectiveRoleAndRank(activeCharacter?.characterData),
    [activeCharacter?.characterData]
  );

  const cyberEffects = useMemo(
    () =>
      activeCharacter
        ? evaluateCharacterCyberneticEffects(activeCharacter.characterData)
        : null,
    [activeCharacter]
  );

  const dtStatus = activeDowntimeState?.status ?? 'locked';
  const currentCycle = activeDowntimeState?.cycleNumber ?? 0;
  const currentDowntimeState =
    activeDowntimeState ??
    createDefaultDowntimeState(activeCampaign?.id ?? '', activeCharacter?.id ?? '');
  const isAvailable = dtStatus === 'available';
  const isCyberInstallMode = dtStatus === 'cybernetics_install';
  const currentCash = Math.max(0, Number(activeCharacter?.characterData.inventory?.cash ?? 0));

  const hustleRoleKey = normalizeHustleRoleKey(roleMeta.role);
  const hustleTable = hustleRoleKey ? HUSTLE_ROLE_TABLES[hustleRoleKey] : null;
  const rankBand = getHustleRankBand(roleMeta.rank);

  const handleCompleteSync = async () => {
    await Promise.all([
      refreshActiveCharacter(),
      refreshActiveDowntimeState(),
    ]);
    const refreshedDowntime = activeCampaign && activeCharacter
      ? queryClient.getQueryData<{
          state: CharacterDowntimeStateRecord;
          error?: string;
        }>(
          campaignQueryKeys.downtimeState(
            activeCampaign.id,
            activeCharacter.id,
            user?.id ?? ''
          )
        )
      : undefined;
    await loadDowntimeBundle(
      refreshedDowntime?.state ?? currentDowntimeState,
      refreshedDowntime?.error ?? activeDowntimeStateError ?? undefined
    );
  };

  const handleRollHustle = async () => {
    if (!activeCampaign || !activeCharacter || !isAvailable || isBusy) return;
    playModalSfx();
    setIsBusy(true);
    setBundleError(null);
    try {
      const res = await performDowntimeHustleRpc(activeCampaign.id, activeCharacter.id);
      if (!res.success) {
        showToast('error', res.error || 'Hustle failed.');
        return;
      }
      setHustleResult(res);
      await handleCompleteSync();
      showToast(
        'success',
        `Hustle Complete: Rolled ${res.roll} (+${res.payoutEb.toLocaleString()} eb). Downtime locked.`
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleSubmitRoleAbility = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCampaign || !activeCharacter || !isAvailable || isBusy) return;
    if (!workDescription.trim()) {
      showToast('error', 'Describe the work you want to perform before submitting.');
      return;
    }
    playModalSfx();
    setIsBusy(true);
    try {
      const res = await submitDowntimeRoleAbilityRpc({
        campaignId: activeCampaign.id,
        characterId: activeCharacter.id,
        workDescription,
        additionalNotes,
      });
      if (!res.success) {
        showToast('error', res.error || 'Submission failed.');
        return;
      }
      setWorkDescription('');
      setAdditionalNotes('');
      await handleCompleteSync();
      showToast('success', 'Request submitted to GM for review. Downtime locked.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleReviseSubmission = async (submissionId: string) => {
    if (!activeCampaign || isBusy) return;
    if (!reviseWorkText.trim()) {
      showToast('error', 'Please enter a revised description.');
      return;
    }
    playModalSfx();
    setIsBusy(true);
    try {
      const res = await reviseDowntimeRoleSubmissionRpc({
        campaignId: activeCampaign.id,
        submissionId,
        workDescription: reviseWorkText,
        additionalNotes: reviseNotesText,
      });
      if (!res.success) {
        showToast('error', res.error || 'Revision failed.');
        return;
      }
      setRevisingSubId(null);
      await loadDowntimeBundle(currentDowntimeState, activeDowntimeStateError ?? undefined);
      showToast('success', 'Revision submitted to GM (no additional downtime consumed).');
    } finally {
      setIsBusy(false);
    }
  };

  const handleEnterCyberInstall = async () => {
    if (!activeCampaign || !activeCharacter || isBusy) return;
    playModalSfx();
    if (isCyberInstallMode) {
      onNavigate('cybernetics');
      return;
    }
    if (!isAvailable) return;
    setIsBusy(true);
    try {
      const res = await enterCyberneticsDowntimeRpc(activeCampaign.id, activeCharacter.id);
      if (!res.success) {
        showToast('error', res.error || 'Unable to enter Cybernetics Installation Mode.');
        return;
      }
      await refreshActiveDowntimeState();
      onNavigate('cybernetics');
    } finally {
      setIsBusy(false);
    }
  };

  const handleFinishOrCancelCyberInstall = async (mode: 'finish' | 'cancel') => {
    if (!activeCampaign || !activeCharacter || !isCyberInstallMode || isBusy) return;
    playModalSfx();
    setIsBusy(true);
    try {
      const res = await finishOrCancelCyberneticsDowntimeRpc(
        activeCampaign.id,
        activeCharacter.id,
        mode
      );
      if (!res.success) {
        showToast('error', res.error || 'Unable to update installation mode.');
        return;
      }
      await handleCompleteSync();
      showToast(
        'success',
        mode === 'cancel'
          ? 'Cancelled Cybernetics Installation with 0 changes. Downtime restored to Available.'
          : 'Cybernetics Installation finished & Downtime locked.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handlePerformTherapy = async (therapyType: TherapyType) => {
    if (!activeCampaign || !activeCharacter || !isAvailable || isBusy) return;
    playModalSfx();
    setIsBusy(true);
    try {
      const res = await performDowntimeTherapyRpc(
        activeCampaign.id,
        activeCharacter.id,
        therapyType
      );
      if (!res.success) {
        showToast('error', res.error || 'Therapy session failed.');
        return;
      }
      setTherapyResult(res);
      await handleCompleteSync();
      showToast(
        'success',
        `Therapy Complete: Recovered +${res.appliedRecovery} Humanity (${res.humanityBefore} → ${res.humanityAfter}). Downtime locked.`
      );
    } finally {
      setIsBusy(false);
    }
  };

  const renderEligibilityGate = () => {
    const isActiveNpc = Boolean(activeCharacter && activeCharacter.characterType === 'npc');
    return (
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.96)',
          border: '1.5px solid #ffb700',
          padding: '26px',
          fontFamily: 'var(--font-mono)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ fontSize: '11px', color: '#ffb700', letterSpacing: '1.5px', fontWeight: 900 }}>
          ⏳ DOWNTIME ACCESS CONTROL // ACTIVE PC REQUIRED
        </div>
        <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff' }}>
          {isActiveNpc
            ? `ACTIVE CHARACTER "${activeCharacter?.characterName.toUpperCase()}" IS AN NPC`
            : 'NO ELIGIBLE PLAYER CHARACTER SELECTED'}
        </h2>
        <p style={{ margin: 0, color: '#d0d0e4', fontSize: '13.5px', lineHeight: 1.55, maxWidth: '720px' }}>
          {isActiveNpc
            ? 'NPCs cannot use Downtime. Convert this NPC into a Player Character in NPCs & Players, or select an eligible Player Character (PC) as your active character.'
            : 'Downtime belongs to each individual Player Character (PC). Select one of your eligible Player Characters as your Active Character first to unlock Downtime.'}
        </p>

        {playerCharacters.length > 0 && activeRole === 'player' && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
            {playerCharacters.map((pc) => (
              <button
                key={pc.id}
                type="button"
                disabled={isUpdatingActiveCharacter}
                onClick={() => void setActiveCharacterById(pc.id)}
                style={{
                  background: 'rgba(0, 255, 136, 0.14)',
                  border: '1px solid #00ff88',
                  color: '#00ff88',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 800,
                  padding: '8px 14px',
                  cursor: isUpdatingActiveCharacter ? 'not-allowed' : 'pointer',
                }}
              >
                ● SET ACTIVE: {pc.characterName.toUpperCase()} ({pc.characterData.profile.role || 'Edgerunner'})
              </button>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => onNavigate(activeRole === 'gm' ? 'gm-roster' : 'player-characters')}
            style={{
              background: 'var(--red-neon)',
              border: '1.5px solid var(--accent-highlight)',
              color: '#ffffff',
              fontFamily: 'var(--font-display)',
              fontSize: '13px',
              fontWeight: 800,
              padding: '9px 18px',
              cursor: 'pointer',
            }}
          >
            {activeRole === 'gm' ? 'OPEN NPCs & PLAYERS ROSTER →' : 'OPEN CHARACTERS ROSTER →'}
          </button>
          {activeRole === 'player' && playerCharacters.length === 0 && (
            <button
              type="button"
              onClick={() => onNavigate('character-creator')}
              style={{
                background: 'rgba(0, 240, 255, 0.14)',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '12.5px',
                fontWeight: 800,
                padding: '9px 16px',
                cursor: 'pointer',
              }}
            >
              + CREATE NEW CHARACTER
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderStatusPill = () => {
    if (dtStatus === 'available') {
      return {
        label: `AVAILABLE • CYCLE #${currentCycle}`,
        color: '#00ff88',
        bg: 'rgba(0, 255, 136, 0.14)',
        desc: 'You can perform 1 Downtime activity during this cycle.',
      };
    }
    if (dtStatus === 'cybernetics_install') {
      return {
        label: `CYBERNETICS INSTALLATION MODE • CYCLE #${currentCycle}`,
        color: '#00f0ff',
        bg: 'rgba(0, 240, 255, 0.14)',
        desc: 'Currently installing or modifying cybernetics. Other activities are disabled until finished or cancelled.',
      };
    }
    return {
      label: `LOCKED • CYCLE #${currentCycle}`,
      color: 'var(--accent-label)',
      bg: 'var(--red-tint-sm)',
      desc: 'Downtime is locked for this character until the GM unlocks it.',
    };
  };

  const pill = renderStatusPill();

  const renderRoleAbilitySection = () => {
    if (!activeCharacter) return null;
    if (roleMeta.normalizedRole === 'fixer') {
      return (
        <FixerMarketplacePanel
          campaignId={activeCampaign!.id}
          character={activeCharacter}
          catalogItems={catalogItems}
          currentCycle={currentCycle}
          isDowntimeAvailable={isAvailable}
          superLuxuryLock={superLuxuryLock}
          deferredPayments={deferredPayments}
          gigBonuses={gigBonuses}
          onCompleted={handleCompleteSync}
          onHover={playHoverSfx}
          onClickSfx={playClickSfx}
        />
      );
    }

    if (roleMeta.normalizedRole === 'tech' || roleMeta.normalizedRole === 'medtech') {
      const isTech = roleMeta.normalizedRole === 'tech';
      const abilityLabel = isTech ? 'Maker' : 'Medicine';

      return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <form
            onSubmit={handleSubmitRoleAbility}
            style={{
              background: 'rgba(10, 11, 18, 0.95)',
              border: '1.5px solid #00f0ff',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              fontFamily: 'var(--font-mono)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', borderBottom: '1px solid rgba(0, 240, 255, 0.25)', paddingBottom: '8px' }}>
              <div>
                <div style={{ fontSize: '10.5px', color: '#00f0ff', letterSpacing: '1.3px' }}>
                  ROLE ABILITY SUBMISSION // {roleMeta.role.toUpperCase()} — {abilityLabel.toUpperCase()}
                </div>
                <h3 style={{ margin: '2px 0 0', fontFamily: 'var(--font-display)', fontSize: '19px', color: '#fff' }}>
                  {isTech ? '🔧 TECH — MAKER WORK REQUEST' : '🩺 MEDTECH — MEDICINE WORK REQUEST'}
                </h3>
              </div>
              <div style={{ textAlign: 'right', fontSize: '12px' }}>
                <div style={{ color: '#9b9bb5' }}>{activeCharacter.characterName}</div>
                <strong style={{ color: '#00ff88' }}>
                  {abilityLabel} Rank {roleMeta.rank} (From Sheet)
                </strong>
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', color: '#00f0ff', marginBottom: '5px', fontWeight: 700 }}>
                {isTech
                  ? 'DESCRIPTION OF MAKER WORK (FABRICATION, UPGRADE, REPAIR, OR INVENTION) *'
                  : 'DESCRIPTION OF INTENDED MEDICAL WORK (SURGERY, THERAPY SUPPORT, OR PHARMACEUTICALS) *'}
              </label>
              <textarea
                rows={4}
                required
                disabled={!isAvailable || isBusy}
                value={workDescription}
                onChange={(e) => setWorkDescription(e.target.value)}
                placeholder={
                  isTech
                    ? 'Specify item/schematic, Tech expertise focus, materials, or target upgrade...'
                    : 'Specify patient, critical injury/procedure, pharmaceutical synthesis, or cryotank work...'
                }
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#050508',
                  border: '1px solid rgba(0, 240, 255, 0.4)',
                  color: '#fff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  padding: '9px 11px',
                }}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '11px', color: '#b8b8cb', marginBottom: '5px', fontWeight: 700 }}>
                ADDITIONAL NOTES (OPTIONAL)
              </label>
              <textarea
                rows={2}
                disabled={!isAvailable || isBusy}
                value={additionalNotes}
                onChange={(e) => setAdditionalNotes(e.target.value)}
                placeholder="Costs, rolls already discussed at table, timeline notes..."
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#050508',
                  border: '1px solid rgba(255, 255, 255, 0.2)',
                  color: '#fff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  padding: '8px 10px',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <span style={{ fontSize: '11px', color: '#9b9bb5' }}>
                Submitting consumes 1 Downtime cycle. Your GM will review, approve, reject, or request changes.
              </span>
              <button
                type="submit"
                disabled={!isAvailable || isBusy}
                style={{
                  background: isAvailable ? 'var(--red-neon)' : 'rgba(255,255,255,0.1)',
                  border: '1.5px solid var(--accent-highlight)',
                  color: '#fff',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 900,
                  padding: '9px 18px',
                  cursor: isAvailable && !isBusy ? 'pointer' : 'not-allowed',
                }}
              >
                {!isAvailable ? 'DOWNTIME LOCKED' : isBusy ? 'SUBMITTING...' : `SUBMIT ${abilityLabel.toUpperCase()} REQUEST`}
              </button>
            </div>
          </form>

          {/* Character Submissions & GM Responses */}
          <div
            style={{
              background: 'rgba(10, 11, 18, 0.94)',
              border: '1px solid rgba(255, 255, 255, 0.16)',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
              fontFamily: 'var(--font-mono)',
            }}
          >
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: '#ffffff', fontWeight: 800 }}>
              SUBMISSIONS &amp; GM RESPONSES ({submissions.length})
            </div>
            {submissions.length === 0 ? (
              <div style={{ color: '#9b9bb5', fontSize: '12px' }}>No {abilityLabel} requests submitted yet.</div>
            ) : (
              submissions.map((sub) => {
                const stColor =
                  sub.status === 'approved'
                    ? '#00ff88'
                    : sub.status === 'rejected'
                    ? 'var(--accent-highlight)'
                    : sub.status === 'changes_requested'
                    ? '#ffb700'
                    : '#00f0ff';
                const isRevising = revisingSubId === sub.id;
                return (
                  <div
                    key={sub.id}
                    style={{
                      background: 'rgba(6, 6, 10, 0.9)',
                      border: `1px solid ${stColor}`,
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '7px',
                      fontSize: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                      <strong style={{ color: '#fff' }}>
                        {sub.abilityName} Rank {sub.roleRank} • Cycle #{sub.cycleNumber}
                      </strong>
                      <span
                        style={{
                          padding: '2px 8px',
                          border: `1px solid ${stColor}`,
                          color: stColor,
                          fontWeight: 900,
                          fontSize: '10.5px',
                        }}
                      >
                        {sub.status.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                    <div style={{ color: '#e2e2f2', whiteSpace: 'pre-wrap' }}>{sub.workDescription}</div>
                    {sub.additionalNotes && (
                      <div style={{ color: '#9b9bb5', fontSize: '11px' }}>Notes: {sub.additionalNotes}</div>
                    )}
                    {sub.gmResponse && (
                      <div style={{ background: 'rgba(0,240,255,0.08)', borderLeft: `3px solid ${stColor}`, padding: '7px 10px', color: '#d8f9ff' }}>
                        <strong>GM Response:</strong> {sub.gmResponse}
                      </div>
                    )}

                    {sub.status === 'changes_requested' && !isRevising && (
                      <button
                        type="button"
                        onClick={() => {
                          setRevisingSubId(sub.id);
                          setReviseWorkText(sub.workDescription);
                          setReviseNotesText(sub.additionalNotes || '');
                        }}
                        style={{
                          alignSelf: 'flex-start',
                          background: 'rgba(255, 183, 0, 0.16)',
                          border: '1px solid #ffb700',
                          color: '#ffd27d',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11.5px',
                          fontWeight: 800,
                          padding: '5px 12px',
                          cursor: 'pointer',
                        }}
                      >
                        ✎ REVISE SUBMISSION (NO DOWNTIME COST)
                      </button>
                    )}

                    {isRevising && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', marginTop: '6px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.12)' }}>
                        <textarea
                          rows={3}
                          value={reviseWorkText}
                          onChange={(e) => setReviseWorkText(e.target.value)}
                          style={{ width: '100%', boxSizing: 'border-box', background: '#050508', border: '1px solid #ffb700', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12px', padding: '7px' }}
                        />
                        <input
                          type="text"
                          value={reviseNotesText}
                          onChange={(e) => setReviseNotesText(e.target.value)}
                          placeholder="Optional updated notes..."
                          style={{ width: '100%', boxSizing: 'border-box', background: '#050508', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12px', padding: '6px 8px' }}
                        />
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleReviseSubmission(sub.id)}
                            style={{ background: '#00ff88', border: 'none', color: '#05060a', fontWeight: 900, fontSize: '11.5px', padding: '6px 12px', cursor: 'pointer' }}
                          >
                            RESUBMIT REVISION
                          </button>
                          <button
                            type="button"
                            onClick={() => setRevisingSubId(null)}
                            style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.25)', color: '#b8b8cb', fontSize: '11.5px', padding: '6px 12px', cursor: 'pointer' }}
                          >
                            CANCEL
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      );
    }

    return (
      <div
        style={{
          background: 'rgba(12, 12, 20, 0.94)',
          border: '1.5px solid rgba(255, 183, 0, 0.45)',
          padding: '22px',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <div style={{ color: '#ffb700', fontWeight: 900, fontSize: '13px', marginBottom: '6px' }}>
          ROLE ABILITY DOWNTIME UNAVAILABLE FOR {roleMeta.role.toUpperCase()}
        </div>
        <p style={{ margin: 0, color: '#d0d0e4', fontSize: '13px', lineHeight: 1.55 }}>
          Special Role Ability Downtime workflows are dedicated to <strong>Tech (Maker)</strong>,{' '}
          <strong>Medtech (Medicine)</strong>, and <strong>Fixer (Sourcing Marketplace)</strong>.{' '}
          Your character ({roleMeta.role} Rank {roleMeta.rank}) can earn Eurobucks via{' '}
          <strong>Hustle</strong>, install chrome via <strong>Install Cybernetics</strong>, or recover Humanity with <strong>Therapy</strong>.
        </p>
      </div>
    );
  };

  return (
    <div style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box' }}>
      <div
        style={{
          border: '1.5px solid var(--red-border)',
          background: 'radial-gradient(circle at top right, var(--red-tint-sm), rgba(5, 5, 8, 0.97) 52%)',
          boxShadow: '0 0 28px rgba(0, 0, 0, 0.9)',
          position: 'relative',
          padding: '16px 22px 22px 22px',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '10px' }}>
          <UserCrewBadge onClick={() => setIsCrewModalOpen(true)} onHover={playHoverSfx} />
          <UserProfileMenu onHover={playHoverSfx} onClickSfx={playClickSfx} />
        </div>

        <PageTopHeader
          title="DOWNTIME TERMINAL"
          subtitle={`OPERATIVE DOWNTIME ACTIVITIES // ${activeCampaign?.name.toUpperCase() || 'NO CAMPAIGN'}`}
          characterName={activeCharacter?.characterName || ''}
          readOnlyName
          progress={100}
          onHover={playHoverSfx}
          actionRight={
            isEligibleActivePc ? (
              <div
                style={{
                  background: pill.bg,
                  border: `1.5px solid ${pill.color}`,
                  padding: '6px 13px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  fontWeight: 900,
                  color: pill.color,
                }}
              >
                {pill.label}
              </div>
            ) : undefined
          }
        />

        <main className="cyber-page-layout">
          <CyberSidebar activeId="downtime" onNavigate={onNavigate} onHover={playHoverSfx} />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
            {feedback && (
              <div
                style={{
                  background: feedback.type === 'error' ? 'var(--red-tint-md)' : 'rgba(0, 255, 136, 0.14)',
                  border: `1.5px solid ${feedback.type === 'error' ? 'var(--red-neon)' : '#00ff88'}`,
                  color: feedback.type === 'error' ? '#ff8da1' : '#00ff88',
                  padding: '10px 14px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                {feedback.type === 'error' ? '⚠ ' : '✓ '}
                {feedback.text}
              </div>
            )}

            {bundleError && (
              <div style={{ background: 'var(--red-tint-sm)', border: '1px solid var(--red-neon)', color: '#ff8da1', padding: '10px 14px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                ⚠ {bundleError}
              </div>
            )}

            {isLoadingActiveCharacter ? (
              <div style={{ padding: '48px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: '#00f0ff' }}>
                ⚡ SYNCING ACTIVE OPERATIVE TELEMETRY...
              </div>
            ) : !isEligibleActivePc ? (
              renderEligibilityGate()
            ) : (
              <>
                {/* Active Character Identity & Status Card */}
                <div
                  style={{
                    background: 'rgba(10, 11, 18, 0.95)',
                    border: `1.5px solid ${pill.color}`,
                    padding: '16px 18px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '14px',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '10.5px', color: '#00f0ff', letterSpacing: '1.3px', fontWeight: 800 }}>
                      ACTIVE PLAYER CHARACTER • {roleMeta.role.toUpperCase()} RANK {roleMeta.rank} ({roleMeta.roleAbility || 'Role Ability'})
                    </div>
                    <h2 style={{ margin: '3px 0', fontFamily: 'var(--font-display)', fontSize: '24px', color: '#ffffff' }}>
                      {activeCharacter?.characterName}
                    </h2>
                    <div style={{ fontSize: '12px', color: '#c8c8dc' }}>{pill.desc}</div>
                  </div>

                  <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <div style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,183,0,0.35)', padding: '8px 12px', textAlign: 'right' }}>
                      <div style={{ fontSize: '10px', color: '#b8b8cb' }}>EUROBUCKS</div>
                      <strong style={{ color: '#ffb700', fontSize: '15px' }}>{currentCash.toLocaleString()} eb</strong>
                    </div>
                    <div style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(0,240,255,0.35)', padding: '8px 12px', textAlign: 'right' }}>
                      <div style={{ fontSize: '10px', color: '#b8b8cb' }}>HUMANITY / MAX</div>
                      <strong style={{ color: cyberEffects?.humanitySummary.cyberpsychosisRisk ? 'var(--accent-highlight)' : '#00f0ff', fontSize: '15px' }}>
                        {cyberEffects?.humanitySummary.currentHumanity ?? 0} / {cyberEffects?.humanitySummary.effectiveMaxHumanity ?? 0}
                      </strong>
                    </div>
                  </div>
                </div>

                {/* Trauma Team Coverage & Billing Status Strip */}
                {(() => {
                  const execCheck = evaluateExecCompanySponsorship(activeCharacter?.characterData);
                  const isFailed = traumaSub?.status === 'payment_failed';
                  const isActiveTt = execCheck.eligible || traumaSub?.status === 'active';
                  if (!execCheck.eligible && !traumaSub) return null;
                  return (
                    <div
                      style={{
                        background: isFailed
                          ? 'var(--red-tint-sm)'
                          : execCheck.eligible
                          ? 'rgba(0, 240, 255, 0.08)'
                          : 'rgba(0, 255, 136, 0.08)',
                        border: `1px solid ${isFailed ? 'var(--red-neon)' : execCheck.eligible ? '#00f0ff' : isActiveTt ? '#00ff88' : '#ffb700'}`,
                        padding: '9px 14px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11.5px',
                      }}
                    >
                      <span style={{ color: isFailed ? '#ff96ab' : '#e6fff2' }}>
                        🚑 <strong>TRAUMA TEAM:</strong>{' '}
                        {execCheck.eligible
                          ? `${execCheck.planName} — COMPANY SPONSORED (NO PERSONAL EB DEDUCTION)`
                          : isFailed
                          ? traumaSub?.lastNotificationMessage || 'Monthly billing failed — coverage canceled due to insufficient EB.'
                          : traumaSub?.status === 'active'
                          ? `${traumaSub.planName} ACTIVE (${traumaSub.monthlyPriceSnapshot.toLocaleString()} eb/month • Next billing in ${computeCyclesRemaining(currentCycle, traumaSub.nextBillingCycle)} cycle(s))`
                          : `${traumaSub?.planName || 'Plan'} (${traumaSub?.status?.toUpperCase()})`}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigate('trauma-team')}
                        style={{
                          background: 'rgba(0, 240, 255, 0.14)',
                          border: '1px solid #00f0ff',
                          color: '#00f0ff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          padding: '4px 9px',
                          cursor: 'pointer',
                        }}
                      >
                        MANAGE TRAUMA TEAM →
                      </button>
                    </div>
                  );
                })()}

                {/* Section Navigation Tabs */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', borderBottom: '1px solid var(--red-tint-border)', paddingBottom: '6px' }}>
                  {[
                    { id: 'hub' as const, label: '◈ ACTIVITY HUB' },
                    { id: 'hustle' as const, label: '💵 HUSTLE' },
                    { id: 'role_ability' as const, label: '⚡ ROLE ABILITY' },
                    { id: 'therapy' as const, label: '🧠 THERAPY' },
                    { id: 'history' as const, label: `📜 HISTORY (${history.length})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        setActiveTab(tab.id);
                      }}
                      style={{
                        background: activeTab === tab.id ? 'var(--red-neon)' : 'rgba(12, 12, 20, 0.9)',
                        border: `1px solid ${activeTab === tab.id ? 'var(--accent-highlight)' : 'rgba(255,255,255,0.18)'}`,
                        color: '#fff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '12.5px',
                        fontWeight: 800,
                        padding: '8px 14px',
                        cursor: 'pointer',
                      }}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* HUB: 4 Main Activity Cards */}
                {activeTab === 'hub' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
                    {/* 1. Hustle */}
                    <div
                      style={{
                        background: 'rgba(12, 13, 22, 0.96)',
                        border: `1.5px solid ${isAvailable ? '#00ff88' : 'rgba(255,255,255,0.15)'}`,
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '12px',
                        opacity: isAvailable ? 1 : 0.65,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '26px', marginBottom: '6px' }}>💵</div>
                        <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: '18px', color: '#fff' }}>
                          HUSTLE
                        </h3>
                        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#c8c8dc', lineHeight: 1.5 }}>
                          Work a week of street contracts matched to your{' '}
                          <strong>{roleMeta.role}</strong> role (Rank {roleMeta.rank}, Band {rankBand}) using the official Hustle payout chart.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => setActiveTab('hustle')}
                        style={{
                          background: isAvailable ? 'rgba(0, 255, 136, 0.16)' : 'rgba(255,255,255,0.08)',
                          border: `1px solid ${isAvailable ? '#00ff88' : 'rgba(255,255,255,0.2)'}`,
                          color: isAvailable ? '#00ff88' : '#888',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12px',
                          fontWeight: 800,
                          padding: '9px',
                          cursor: isAvailable ? 'pointer' : 'not-allowed',
                        }}
                      >
                        {isCyberInstallMode
                          ? 'DISABLED (CYBER INSTALL MODE)'
                          : isAvailable
                          ? 'OPEN HUSTLE TERMINAL →'
                          : 'DOWNTIME LOCKED'}
                      </button>
                    </div>

                    {/* 2. Role Ability */}
                    <div
                      style={{
                        background: 'rgba(12, 13, 22, 0.96)',
                        border: `1.5px solid ${isAvailable ? '#ffe600' : 'rgba(255,255,255,0.15)'}`,
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '12px',
                        opacity: isAvailable ? 1 : 0.65,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '26px', marginBottom: '6px' }}>⚡</div>
                        <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: '18px', color: '#fff' }}>
                          ROLE ABILITY
                        </h3>
                        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#c8c8dc', lineHeight: 1.5 }}>
                          {roleMeta.normalizedRole === 'tech'
                            ? 'Tech — Maker: Submit fabrication, upgrade, repair, or invention work for GM review.'
                            : roleMeta.normalizedRole === 'medtech'
                            ? 'Medtech — Medicine: Submit surgical, clinical, or pharmaceutical work for GM review.'
                            : roleMeta.normalizedRole === 'fixer'
                            ? 'Fixer — Sourcing Marketplace: Access rank-tiered Night Market stock, Haggle bonuses & deferred credit.'
                            : `No specialized Downtime Role Ability workflow is configured for ${roleMeta.role}.`}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!isAvailable && roleMeta.normalizedRole !== 'tech' && roleMeta.normalizedRole !== 'medtech'}
                        onClick={() => setActiveTab('role_ability')}
                        style={{
                          background: isAvailable ? 'rgba(255, 230, 0, 0.14)' : 'rgba(255,255,255,0.08)',
                          border: `1px solid ${isAvailable ? '#ffe600' : 'rgba(255,255,255,0.2)'}`,
                          color: isAvailable ? '#ffe600' : '#b8b8cb',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12px',
                          fontWeight: 800,
                          padding: '9px',
                          cursor:
                            isAvailable || roleMeta.normalizedRole === 'tech' || roleMeta.normalizedRole === 'medtech'
                              ? 'pointer'
                              : 'not-allowed',
                        }}
                      >
                        {isCyberInstallMode
                          ? 'DISABLED (CYBER INSTALL MODE)'
                          : isAvailable
                          ? 'OPEN ROLE ABILITY →'
                          : roleMeta.normalizedRole === 'tech' || roleMeta.normalizedRole === 'medtech'
                          ? 'VIEW SUBMISSIONS / RESPONSES →'
                          : 'DOWNTIME LOCKED'}
                      </button>
                    </div>

                    {/* 3. Install Cybernetics */}
                    <div
                      style={{
                        background: 'rgba(12, 13, 22, 0.96)',
                        border: `1.5px solid ${isAvailable || isCyberInstallMode ? '#00f0ff' : 'rgba(255,255,255,0.15)'}`,
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '12px',
                        opacity: isAvailable || isCyberInstallMode ? 1 : 0.65,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '26px', marginBottom: '6px' }}>🦾</div>
                        <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: '18px', color: '#fff' }}>
                          INSTALL CYBERNETICS
                        </h3>
                        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#c8c8dc', lineHeight: 1.5 }}>
                          Enter Ripperdoc Cybernetics Installation Mode on the main Cybernetics HUD. Completing installations locks Downtime; exiting with 0 changes restores Available status.
                        </p>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <button
                          type="button"
                          disabled={(!isAvailable && !isCyberInstallMode) || isBusy}
                          onClick={() => void handleEnterCyberInstall()}
                          style={{
                            background: isAvailable || isCyberInstallMode ? 'rgba(0, 240, 255, 0.16)' : 'rgba(255,255,255,0.08)',
                            border: `1px solid ${isAvailable || isCyberInstallMode ? '#00f0ff' : 'rgba(255,255,255,0.2)'}`,
                            color: isAvailable || isCyberInstallMode ? '#00f0ff' : '#888',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '12px',
                            fontWeight: 800,
                            padding: '9px',
                            cursor: isAvailable || isCyberInstallMode ? 'pointer' : 'not-allowed',
                          }}
                        >
                          {isCyberInstallMode
                            ? 'OPEN CYBERNETICS HUD (ACTIVE) →'
                            : isAvailable
                            ? 'ENTER INSTALL MODE →'
                            : 'DOWNTIME LOCKED'}
                        </button>
                        {isCyberInstallMode && (
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {(activeDowntimeState?.installChangesCount ?? 0) === 0 && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleFinishOrCancelCyberInstall('cancel')}
                                style={{ flex: 1, background: 'rgba(255,183,0,0.14)', border: '1px solid #ffb700', color: '#ffd27d', fontFamily: 'var(--font-mono)', fontSize: '10.5px', padding: '6px', cursor: 'pointer' }}
                              >
                                CANCEL (0 CHANGES)
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleFinishOrCancelCyberInstall('finish')}
                              style={{ flex: 1, background: '#00ff88', border: 'none', color: '#05060a', fontFamily: 'var(--font-mono)', fontWeight: 900, fontSize: '10.5px', padding: '6px', cursor: 'pointer' }}
                            >
                              FINISH INSTALL ({activeDowntimeState?.installChangesCount ?? 0})
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 4. Therapy */}
                    <div
                      style={{
                        background: 'rgba(12, 13, 22, 0.96)',
                        border: `1.5px solid ${isAvailable ? 'var(--accent-label)' : 'rgba(255,255,255,0.15)'}`,
                        padding: '18px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '12px',
                        opacity: isAvailable ? 1 : 0.65,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '26px', marginBottom: '6px' }}>🧠</div>
                        <h3 style={{ margin: '0 0 6px', fontFamily: 'var(--font-display)', fontSize: '18px', color: '#fff' }}>
                          THERAPY
                        </h3>
                        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#c8c8dc', lineHeight: 1.5 }}>
                          Standard (500 eb, +2D6 Humanity) or Extreme (1,000 eb, +4D6 Humanity) psychological stabilization, capped at your valid Humanity maximum.
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => setActiveTab('therapy')}
                        style={{
                          background: isAvailable ? 'var(--red-tint-md)' : 'rgba(255,255,255,0.08)',
                          border: `1px solid ${isAvailable ? 'var(--accent-highlight)' : 'rgba(255,255,255,0.2)'}`,
                          color: isAvailable ? 'var(--accent-label)' : '#888',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12px',
                          fontWeight: 800,
                          padding: '9px',
                          cursor: isAvailable ? 'pointer' : 'not-allowed',
                        }}
                      >
                        {isCyberInstallMode
                          ? 'DISABLED (CYBER INSTALL MODE)'
                          : isAvailable
                          ? 'OPEN THERAPY CLINIC →'
                          : 'DOWNTIME LOCKED'}
                      </button>
                    </div>
                  </div>
                )}

                {/* HUSTLE VIEW */}
                {activeTab === 'hustle' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div
                      style={{
                        background: 'rgba(10, 11, 18, 0.96)',
                        border: '1.5px solid #00ff88',
                        padding: '18px',
                        fontFamily: 'var(--font-mono)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '10.5px', color: '#00ff88', letterSpacing: '1.5px' }}>
                          WORKBOOK TABLE: {hustleTable?.workbookLabel || roleMeta.role.toUpperCase()} • DICE: {hustleTable?.dice.formula || '1d6'}
                        </div>
                        <h3 style={{ margin: '3px 0', fontFamily: 'var(--font-display)', fontSize: '21px', color: '#fff' }}>
                          HUSTLE CONTRACT ROLL
                        </h3>
                        <div style={{ fontSize: '12px', color: '#c8c8dc' }}>
                          Role: <strong>{roleMeta.role}</strong> • Current Sheet Rank:{' '}
                          <strong style={{ color: '#00f0ff' }}>{roleMeta.rank}</strong> (Payout Column:{' '}
                          <strong style={{ color: '#ffb700' }}>Rank {rankBand}</strong>)
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!isAvailable || !hustleTable || isBusy}
                        onClick={() => void handleRollHustle()}
                        style={{
                          background: isAvailable ? '#00ff88' : 'rgba(255,255,255,0.1)',
                          border: 'none',
                          color: isAvailable ? '#05060a' : '#888',
                          fontFamily: 'var(--font-display)',
                          fontSize: '14px',
                          fontWeight: 900,
                          padding: '11px 22px',
                          cursor: isAvailable && !isBusy ? 'pointer' : 'not-allowed',
                          letterSpacing: '1px',
                        }}
                      >
                        {!isAvailable
                          ? 'DOWNTIME LOCKED'
                          : isBusy
                          ? 'ROLLING 1D6...'
                          : '🎲 ROLL HUSTLE (1D6)'}
                      </button>
                    </div>

                    {hustleResult && (
                      <div
                        style={{
                          background: 'linear-gradient(125deg, rgba(0, 255, 136, 0.14), rgba(10, 12, 20, 0.96))',
                          border: '2px solid #00ff88',
                          padding: '18px',
                          fontFamily: 'var(--font-mono)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        <div style={{ color: '#00ff88', fontWeight: 900, fontSize: '12px', letterSpacing: '1.2px' }}>
                          ✓ HUSTLE PAYOUT COMPLETED // RESULT RECEIPT
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontSize: '18px', fontFamily: 'var(--font-display)', fontWeight: 900, color: '#fff' }}>
                              {hustleResult.characterName} — {hustleResult.roleSnapshot} (Rank {hustleResult.rankSnapshot})
                            </div>
                            <div style={{ fontSize: '13px', color: '#00f0ff', marginTop: '3px' }}>
                              Roll ({hustleResult.diceFormula}): <strong>{hustleResult.roll}</strong> • Band: Rank {hustleResult.rankBand}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '10.5px', color: '#b8b8cb' }}>EARNED</div>
                            <div style={{ fontSize: '24px', fontWeight: 900, color: '#ffb700' }}>
                              +{hustleResult.payoutEb.toLocaleString()} eb
                            </div>
                          </div>
                        </div>
                        <div style={{ background: 'rgba(0,0,0,0.45)', borderLeft: '4px solid #00ff88', padding: '10px 12px', color: '#ffffff', fontSize: '14px' }}>
                          “{hustleResult.outcomeDescription}”
                        </div>
                        <div style={{ fontSize: '11.5px', color: '#b8b8cb' }}>
                          Wallet Updated: {hustleResult.previousCash.toLocaleString()} eb →{' '}
                          <strong style={{ color: '#00ff88' }}>{hustleResult.newCash.toLocaleString()} eb</strong>
                        </div>
                      </div>
                    )}

                    {/* Authoritative Excel Chart Reference Table */}
                    {hustleTable && (
                      <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid rgba(255,255,255,0.14)', padding: '14px', fontFamily: 'var(--font-mono)' }}>
                        <div style={{ fontSize: '12px', color: '#00f0ff', fontWeight: 800, marginBottom: '10px' }}>
                          AUTHORITATIVE HUSTLE CHART ({hustleTable.workbookLabel}) — YOUR RANK BAND HIGHLIGHTED
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '12px' }}>
                          {hustleTable.outcomes.map((o) => {
                            const isRolled = hustleResult?.roll === o.roll;
                            return (
                              <div
                                key={o.roll}
                                style={{
                                  display: 'grid',
                                  gridTemplateColumns: '48px 1fr 90px 90px 90px',
                                  gap: '8px',
                                  alignItems: 'center',
                                  padding: '7px 10px',
                                  background: isRolled ? 'rgba(0, 255, 136, 0.14)' : 'rgba(255,255,255,0.02)',
                                  border: `1px solid ${isRolled ? '#00ff88' : 'rgba(255,255,255,0.08)'}`,
                                }}
                              >
                                <strong style={{ color: '#00f0ff' }}>[{o.roll}]</strong>
                                <span style={{ color: '#e6e6f5' }}>{o.description}</span>
                                <span style={{ textAlign: 'right', color: rankBand === '1-4' ? '#ffb700' : '#777', fontWeight: rankBand === '1-4' ? 800 : 400 }}>
                                  {o.rank1To4} eb
                                </span>
                                <span style={{ textAlign: 'right', color: rankBand === '5-7' ? '#ffb700' : '#777', fontWeight: rankBand === '5-7' ? 800 : 400 }}>
                                  {o.rank5To7} eb
                                </span>
                                <span style={{ textAlign: 'right', color: rankBand === '8-10' ? '#ffb700' : '#777', fontWeight: rankBand === '8-10' ? 800 : 400 }}>
                                  {o.rank8To10} eb
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* ROLE ABILITY VIEW */}
                {activeTab === 'role_ability' && renderRoleAbilitySection()}

                {/* THERAPY VIEW */}
                {activeTab === 'therapy' && (() => {
                  const curHum = cyberEffects?.humanitySummary.currentHumanity ?? 0;
                  const effMax = cyberEffects?.humanitySummary.effectiveMaxHumanity ?? 0;
                  const baseMax = cyberEffects?.humanitySummary.baseMaxHumanity ?? 0;
                  const permRed = cyberEffects?.humanitySummary.maxHumanityReduction ?? 0;
                  const atMax = curHum >= effMax;

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', fontFamily: 'var(--font-mono)' }}>
                      <div style={{ background: 'rgba(10, 11, 18, 0.96)', border: '1.5px solid var(--accent-highlight)', padding: '16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        <div style={{ fontSize: '10.5px', color: 'var(--accent-label)', letterSpacing: '1.5px', fontWeight: 800 }}>
                          CYBERPUNK RED HUMANITY STABILIZATION CLINIC
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
                          <div style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.12)', padding: '9px' }}>
                            <div style={{ fontSize: '10px', color: '#9b9bb5' }}>CURRENT HUMANITY</div>
                            <strong style={{ fontSize: '18px', color: '#00f0ff' }}>{curHum}</strong>
                          </div>
                          <div style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.12)', padding: '9px' }}>
                            <div style={{ fontSize: '10px', color: '#9b9bb5' }}>EFFECTIVE MAX (CAP)</div>
                            <strong style={{ fontSize: '18px', color: '#00ff88' }}>{effMax}</strong>
                          </div>
                          <div style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.12)', padding: '9px' }}>
                            <div style={{ fontSize: '10px', color: '#9b9bb5' }}>PERMANENT CYBERWARE LOSS</div>
                            <strong style={{ fontSize: '18px', color: '#ffb700' }}>-{permRed} (Base {baseMax})</strong>
                          </div>
                        </div>
                        {atMax && (
                          <div style={{ color: '#00ff88', fontSize: '12px', marginTop: '4px' }}>
                            ✓ {activeCharacter?.characterName} is already at effective maximum Humanity ({curHum}/{effMax}). Therapy cannot exceed permanent cyberware limits.
                          </div>
                        )}
                      </div>

                      {therapyResult && (
                        <div style={{ background: 'rgba(0, 255, 136, 0.12)', border: '1.5px solid #00ff88', padding: '16px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <strong style={{ color: '#00ff88', fontSize: '14px' }}>
                            ✓ {therapyResult.therapyType.toUpperCase()} THERAPY COMPLETE — DOWNTIME LOCKED
                          </strong>
                          <div style={{ color: '#fff', fontSize: '13px' }}>
                            Dice ({therapyResult.diceFormula}): [{therapyResult.diceRolls.join(', ')}] ={' '}
                            <strong>{therapyResult.rolledRecovery}</strong> • Applied Recovery:{' '}
                            <strong style={{ color: '#00ff88' }}>+{therapyResult.appliedRecovery}</strong> Humanity
                          </div>
                          <div style={{ color: '#d0f7ff', fontSize: '12px' }}>
                            Humanity: {therapyResult.humanityBefore} →{' '}
                            <strong>{therapyResult.humanityAfter}</strong> / {therapyResult.effectiveMaxHumanity} •{' '}
                            Cash: {therapyResult.previousCash.toLocaleString()} eb →{' '}
                            <strong>{therapyResult.newCash.toLocaleString()} eb</strong>
                          </div>
                        </div>
                      )}

                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
                        {(['standard', 'extreme'] as const).map((key) => {
                          const opt = THERAPY_OPTIONS[key];
                          const canAfford = currentCash >= opt.costEb;
                          const canRun = isAvailable && !atMax && canAfford && !isBusy;
                          return (
                            <div
                              key={opt.id}
                              style={{
                                background: 'rgba(12, 13, 22, 0.96)',
                                border: '1.5px solid rgba(0, 240, 255, 0.4)',
                                padding: '18px',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '12px',
                              }}
                            >
                              <div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                                  <strong style={{ color: '#00f0ff', fontSize: '14px' }}>{opt.title}</strong>
                                  <span style={{ color: '#ffb700', fontWeight: 900 }}>{opt.costEb.toLocaleString()} eb</span>
                                </div>
                                <div style={{ fontSize: '12px', color: '#00ff88', marginBottom: '6px', fontWeight: 700 }}>
                                  Recovery: +{opt.diceFormula} Humanity (max {effMax})
                                </div>
                                <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#c8c8dc', lineHeight: 1.5 }}>
                                  {opt.summary}
                                </p>
                              </div>

                              <button
                                type="button"
                                disabled={!canRun}
                                onClick={() => void handlePerformTherapy(opt.id)}
                                style={{
                                  background: canRun ? 'var(--red-neon)' : 'rgba(255,255,255,0.08)',
                                  border: `1.5px solid ${canRun ? 'var(--accent-highlight)' : 'rgba(255,255,255,0.2)'}`,
                                  color: canRun ? '#fff' : '#888',
                                  fontFamily: 'var(--font-display)',
                                  fontSize: '12.5px',
                                  fontWeight: 900,
                                  padding: '10px',
                                  cursor: canRun ? 'pointer' : 'not-allowed',
                                }}
                              >
                                {!isAvailable
                                  ? 'DOWNTIME LOCKED'
                                  : atMax
                                  ? 'ALREADY AT MAX HUMANITY'
                                  : !canAfford
                                  ? `INSUFFICIENT EB (${opt.costEb} EB)`
                                  : isBusy
                                  ? 'TREATING...'
                                  : `BEGIN ${opt.id.toUpperCase()} THERAPY (-${opt.costEb} EB)`}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* HISTORY VIEW */}
                {activeTab === 'history' && (
                  <div
                    style={{
                      background: 'rgba(10, 11, 18, 0.95)',
                      border: '1px solid rgba(0, 240, 255, 0.35)',
                      padding: '16px',
                      fontFamily: 'var(--font-mono)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#00f0ff', fontWeight: 900 }}>
                      DOWNTIME AUDIT HISTORY — {activeCharacter?.characterName.toUpperCase()}
                    </div>
                    {isLoadingBundle ? (
                      <div style={{ color: '#00f0ff', padding: '16px' }}>Loading history...</div>
                    ) : history.length === 0 ? (
                      <div style={{ color: '#9b9bb5', fontSize: '12.5px' }}>
                        No Downtime activities completed yet for this character.
                      </div>
                    ) : (
                      history.map((h) => (
                        <div
                          key={h.id}
                          style={{
                            background: 'rgba(6, 6, 10, 0.9)',
                            border: '1px solid rgba(255, 255, 255, 0.12)',
                            padding: '10px 12px',
                            fontSize: '12px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                            <strong style={{ color: '#00f0ff' }}>
                              CYCLE #{h.cycleNumber} • {h.activityType.replace(/_/g, ' ').toUpperCase()} ({h.roleSnapshot} Rank {h.rankSnapshot})
                            </strong>
                            <span style={{ color: '#9b9bb5', fontSize: '11px' }}>
                              {new Date(h.completedAt).toLocaleString()}
                            </span>
                          </div>
                          <div style={{ color: '#fff' }}>{h.resultSummary}</div>
                          <div style={{ display: 'flex', gap: '14px', fontSize: '11px', color: '#b8b8cb' }}>
                            {h.ebDelta !== 0 && (
                              <span style={{ color: h.ebDelta > 0 ? '#00ff88' : '#ffb700' }}>
                                EB: {h.ebDelta > 0 ? `+${h.ebDelta.toLocaleString()}` : h.ebDelta.toLocaleString()} eb
                              </span>
                            )}
                            {h.humanityDelta !== 0 && (
                              <span style={{ color: '#00f0ff' }}>
                                Humanity: +{h.humanityDelta}
                              </span>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      </div>

      <CampaignCrewModal isOpen={isCrewModalOpen} onClose={() => setIsCrewModalOpen(false)} />
    </div>
  );
};
