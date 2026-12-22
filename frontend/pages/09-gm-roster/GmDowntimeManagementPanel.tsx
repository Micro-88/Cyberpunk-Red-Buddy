import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CampaignCharacterRecord,
  CampaignMemberRecord,
} from '../../types/campaign';
import {
  CharacterDowntimeStateRecord,
  DowntimeActivityHistoryRecord,
  FixerDeferredPaymentRecord,
  GmDowntimeNotificationRecord,
  RoleAbilitySubmissionRecord,
} from '../../types/downtime';
import { getEffectiveRoleAndRank } from '../../utils/downtimeRules';
import {
  fetchCampaignHealingStates,
  gmApplyNaturalHealingDaysRpc,
  CharacterHealingStateRecord,
} from '../../../backend/campaigns/campaignOperationsService';
import {
  fetchGmDowntimeManagementBundle,
  gmBulkSetAllDowntimeStatusRpc,
  gmDismissDowntimeNotificationRpc,
  gmReviewDowntimeSubmissionRpc,
  gmSetDowntimeStatusRpc,
} from '../../../backend/campaigns/downtimeService';

interface GmDowntimeManagementPanelProps {
  campaignId: string;
  campaignName: string;
  members: CampaignMemberRecord[];
  eligiblePcs: CampaignCharacterRecord[];
  onRefreshParentActiveDowntime?: () => Promise<void>;
  onHover?: () => void;
  onClickSfx?: () => void;
}

type SubView = 'roster' | 'submissions' | 'history' | 'deferred';

export const GmDowntimeManagementPanel: React.FC<GmDowntimeManagementPanelProps> = ({
  campaignId,
  campaignName,
  members,
  eligiblePcs,
  onRefreshParentActiveDowntime,
  onHover,
  onClickSfx,
}) => {
  const [subView, setSubView] = useState<SubView>('roster');
  const [statesByCharId, setStatesByCharId] = useState<
    Record<string, CharacterDowntimeStateRecord>
  >({});
  const [healingByCharId, setHealingByCharId] = useState<
    Record<string, CharacterHealingStateRecord>
  >({});
  const [healingDaysInput, setHealingDaysInput] = useState('7');
  const [nonRestDaysMap, setNonRestDaysMap] = useState<Record<string, string>>({});
  const [pushedCharMap, setPushedCharMap] = useState<Record<string, boolean>>({});
  const [autoHealOnUnlock, setAutoHealOnUnlock] = useState(false);
  const [submissions, setSubmissions] = useState<RoleAbilitySubmissionRecord[]>([]);
  const [history, setHistory] = useState<DowntimeActivityHistoryRecord[]>([]);
  const [notifications, setNotifications] = useState<GmDowntimeNotificationRecord[]>([]);
  const [deferredPayments, setDeferredPayments] = useState<FixerDeferredPaymentRecord[]>([]);

  const [selectedPcIds, setSelectedPcIds] = useState<Record<string, boolean>>({});
  const [showDismissedNotifs, setShowDismissedNotifs] = useState(false);
  const [gmNoteDrafts, setGmNoteDrafts] = useState<Record<string, string>>({});
  const [subFilter, setSubFilter] = useState<'actionable' | 'all'>('actionable');
  const [historyCharFilter, setHistoryCharFilter] = useState<string>('all');

  const [isLoading, setIsLoading] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 5000);
  };

  const memberNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const m of members) {
      map[m.userId] = m.displayName || m.username || 'Player';
    }
    return map;
  }, [members]);

  const charNameById = useMemo(() => {
    const map: Record<string, string> = {};
    for (const pc of eligiblePcs) {
      map[pc.id] = pc.characterName;
    }
    return map;
  }, [eligiblePcs]);

  const loadData = useCallback(async () => {
    if (!campaignId) return;
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const [dtRes, healRes] = await Promise.all([
        fetchGmDowntimeManagementBundle(campaignId),
        fetchCampaignHealingStates(campaignId),
      ]);
      setStatesByCharId(dtRes.statesByCharacterId);
      setHealingByCharId(healRes.statesByCharId);
      setSubmissions(dtRes.submissions);
      setHistory(dtRes.history);
      setNotifications(dtRes.notifications);
      setDeferredPayments(dtRes.deferredPayments);
      if (dtRes.error) {
        setErrorMsg(dtRes.error);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to load GM Downtime data.');
    } finally {
      setIsLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedIdsList = useMemo(
    () => eligiblePcs.filter((c) => selectedPcIds[c.id]).map((c) => c.id),
    [eligiblePcs, selectedPcIds]
  );

  const activeNotifications = useMemo(
    () => notifications.filter((n) => !n.isDismissed),
    [notifications]
  );

  const pendingActionSubmissionsCount = useMemo(
    () =>
      submissions.filter(
        (s) => s.status === 'pending' || s.status === 'changes_requested'
      ).length,
    [submissions]
  );

  const handleToggleSelectAll = () => {
    onClickSfx?.();
    if (selectedIdsList.length === eligiblePcs.length) {
      setSelectedPcIds({});
    } else {
      const next: Record<string, boolean> = {};
      for (const pc of eligiblePcs) next[pc.id] = true;
      setSelectedPcIds(next);
    }
  };

  const handleSetIndividualStatus = async (
    pc: CampaignCharacterRecord,
    newStatus: 'available' | 'locked'
  ) => {
    if (isBusy) return;
    onClickSfx?.();
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const res = await gmSetDowntimeStatusRpc(campaignId, [pc.id], newStatus);
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to update character downtime status.');
        return;
      }
      await Promise.all([loadData(), onRefreshParentActiveDowntime?.()]);
      const debtInfo =
        res.settledDeferredCount && res.settledDeferredCount > 0
          ? ` (${res.settledDeferredCount} Fixer deferred payment(s) auto-settled: ${res.settledDeferredTotal?.toLocaleString()} eb)`
          : '';
      showToast(
        `✓ ${pc.characterName.toUpperCase()} Downtime set to ${newStatus.toUpperCase()}${debtInfo}`
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleSetSelectedStatus = async (newStatus: 'available' | 'locked') => {
    if (selectedIdsList.length === 0 || isBusy) return;
    const names = eligiblePcs
      .filter((c) => selectedPcIds[c.id])
      .map((c) => c.characterName)
      .join(', ');
    if (
      !window.confirm(
        `${newStatus === 'available' ? 'UNLOCK' : 'LOCK'} Downtime for ${
          selectedIdsList.length
        } selected PC(s) (${names}) in ${campaignName}?`
      )
    ) {
      return;
    }

    onClickSfx?.();
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const res = await gmSetDowntimeStatusRpc(campaignId, selectedIdsList, newStatus);
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to update selected PCs.');
        return;
      }
      if (newStatus === 'available' && autoHealOnUnlock) {
        const parsedDays = Math.max(0, Number(healingDaysInput) || 0);
        if (parsedDays > 0) {
          const nonRestParsed: Record<string, number> = {};
          for (const cid of selectedIdsList) {
            nonRestParsed[cid] = Math.max(0, Number(nonRestDaysMap[cid] ?? '0') || 0);
          }
          await gmApplyNaturalHealingDaysRpc({
            campaignId,
            characterIds: selectedIdsList,
            totalDays: parsedDays,
            nonRestDaysByChar: nonRestParsed,
            pushedCharIds: selectedIdsList.filter((id) => pushedCharMap[id]),
            reason: `Downtime cycle unlock (${parsedDays} day period)`,
          });
        }
      }
      await Promise.all([loadData(), onRefreshParentActiveDowntime?.()]);
      showToast(
        `✓ Updated ${res.affectedCount ?? selectedIdsList.length} selected PC(s) to ${newStatus.toUpperCase()}.`
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleBulkAllStatus = async (newStatus: 'available' | 'locked') => {
    if (eligiblePcs.length === 0 || isBusy) return;
    const actionLabel = newStatus === 'available' ? 'UNLOCK' : 'LOCK';
    if (
      !window.confirm(
        `${actionLabel} Downtime for ALL ${eligiblePcs.length} eligible Player Character(s) in "${campaignName}"?\n\nNPCs and characters from other campaigns will NOT be affected.${
          newStatus === 'available'
            ? '\nAdvancing to a new cycle will also settle any Rank 7-8 Fixer deferred payments due on the new cycle.'
            : ''
        }`
      )
    ) {
      return;
    }

    onClickSfx?.();
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const res = await gmBulkSetAllDowntimeStatusRpc(campaignId, newStatus);
      if (!res.success) {
        setErrorMsg(res.error || 'Bulk operation failed.');
        return;
      }
      if (newStatus === 'available' && autoHealOnUnlock) {
        const parsedDays = Math.max(0, Number(healingDaysInput) || 0);
        const allIds = eligiblePcs.map((pc) => pc.id);
        if (parsedDays > 0 && allIds.length > 0) {
          const nonRestParsed: Record<string, number> = {};
          for (const cid of allIds) {
            nonRestParsed[cid] = Math.max(0, Number(nonRestDaysMap[cid] ?? '0') || 0);
          }
          await gmApplyNaturalHealingDaysRpc({
            campaignId,
            characterIds: allIds,
            totalDays: parsedDays,
            nonRestDaysByChar: nonRestParsed,
            pushedCharIds: allIds.filter((id) => pushedCharMap[id]),
            reason: `Bulk Downtime cycle unlock (${parsedDays} day period)`,
          });
        }
      }
      await Promise.all([loadData(), onRefreshParentActiveDowntime?.()]);
      const debtInfo =
        res.settledDeferredCount && res.settledDeferredCount > 0
          ? ` • Auto-settled ${res.settledDeferredCount} deferred Fixer payment(s) (${res.settledDeferredTotal?.toLocaleString()} eb)`
          : '';
      showToast(
        `✓ BULK ${actionLabel}: Updated ${res.affectedCount ?? eligiblePcs.length} eligible PC(s)${debtInfo}.`
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleDismissNotification = async (notifId?: string | null) => {
    if (isBusy) return;
    onClickSfx?.();
    setIsBusy(true);
    try {
      const res = await gmDismissDowntimeNotificationRpc(campaignId, notifId ?? null);
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to dismiss notification.');
        return;
      }
      await loadData();
    } finally {
      setIsBusy(false);
    }
  };

  const handleReviewSubmission = async (
    sub: RoleAbilitySubmissionRecord,
    decision: 'approved' | 'rejected' | 'changes_requested'
  ) => {
    if (isBusy) return;
    const note = (gmNoteDrafts[sub.id] ?? '').trim();
    if (decision === 'changes_requested' && !note) {
      setErrorMsg('Provide an explanation in the GM response box when requesting changes.');
      return;
    }
    onClickSfx?.();
    setIsBusy(true);
    setErrorMsg(null);
    try {
      const res = await gmReviewDowntimeSubmissionRpc({
        campaignId,
        submissionId: sub.id,
        decision,
        gmResponse: note,
      });
      if (!res.success) {
        setErrorMsg(res.error || 'Failed to record GM review.');
        return;
      }
      await loadData();
      showToast(
        `✓ Marked ${charNameById[sub.characterId] || 'Character'}'s ${sub.abilityName} submission as ${decision
          .replace('_', ' ')
          .toUpperCase()}.`
      );
    } finally {
      setIsBusy(false);
    }
  };

  const filteredSubmissions = submissions.filter((s) =>
    subFilter === 'actionable'
      ? s.status === 'pending' || s.status === 'changes_requested'
      : true
  );

  const filteredHistory = history.filter((h) =>
    historyCharFilter === 'all' ? true : h.characterId === historyCharFilter
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontFamily: 'var(--font-mono)' }}>
      {/* Notifications Panel */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.96)',
          border: `1.5px solid ${activeNotifications.length > 0 ? '#ffb700' : 'rgba(255,255,255,0.16)'}`,
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <strong style={{ color: activeNotifications.length > 0 ? '#ffb700' : '#00ff88', fontSize: '13px' }}>
              🔔 GM DOWNTIME NOTIFICATIONS ({activeNotifications.length} ACTIVE)
            </strong>
            <span style={{ fontSize: '10.5px', color: '#9b9bb5' }}>
              Dismissing notifications hides alerts without deleting activity history or submissions.
            </span>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setShowDismissedNotifs((v) => !v)}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.25)',
                color: '#c8c8dc',
                fontSize: '11px',
                padding: '4px 9px',
                cursor: 'pointer',
              }}
            >
              {showDismissedNotifs ? 'Hide Dismissed' : `Show All (${notifications.length})`}
            </button>
            {activeNotifications.length > 0 && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleDismissNotification(null)}
                style={{
                  background: 'rgba(255, 183, 0, 0.14)',
                  border: '1px solid #ffb700',
                  color: '#ffd27d',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '4px 10px',
                  cursor: 'pointer',
                }}
              >
                DISMISS ALL ACTIVE
              </button>
            )}
          </div>
        </div>

        {(showDismissedNotifs ? notifications : activeNotifications).length === 0 ? (
          <div style={{ fontSize: '12px', color: '#9b9bb5' }}>
            No pending downtime notifications.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '220px', overflowY: 'auto' }}>
            {(showDismissedNotifs ? notifications : activeNotifications).map((n) => (
              <div
                key={n.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  flexWrap: 'wrap',
                  padding: '7px 10px',
                  background: n.isDismissed ? 'rgba(255,255,255,0.02)' : 'rgba(255, 183, 0, 0.08)',
                  border: `1px solid ${n.isDismissed ? 'rgba(255,255,255,0.1)' : 'rgba(255, 183, 0, 0.45)'}`,
                  opacity: n.isDismissed ? 0.6 : 1,
                  fontSize: '11.5px',
                }}
              >
                <div>
                  <span style={{ color: '#00f0ff', fontWeight: 800 }}>[{n.activityType.replace(/_/g, ' ').toUpperCase()}]</span>{' '}
                  <span style={{ color: '#fff' }}>{n.message}</span>
                  <span style={{ color: '#888', marginLeft: '8px', fontSize: '10px' }}>
                    {new Date(n.createdAt).toLocaleString()}
                  </span>
                </div>
                {!n.isDismissed && (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDismissNotification(n.id)}
                    style={{
                      background: 'transparent',
                      border: '1px solid rgba(255,255,255,0.28)',
                      color: '#fff',
                      fontSize: '10.5px',
                      padding: '3px 8px',
                      cursor: 'pointer',
                    }}
                  >
                    DISMISS
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {toastMsg && (
        <div style={{ background: 'rgba(0, 255, 136, 0.14)', border: '1.5px solid #00ff88', color: '#00ff88', padding: '10px 14px', fontSize: '12.5px', fontWeight: 800 }}>
          {toastMsg}
        </div>
      )}

      {errorMsg && (
        <div style={{ background: 'var(--red-tint-md)', border: '1.5px solid var(--red-neon)', color: '#ff8da1', padding: '10px 14px', fontSize: '12.5px', fontWeight: 700 }}>
          ⚠ {errorMsg}
        </div>
      )}

      {/* Sub-navigation Tabs inside GM Downtime */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { id: 'roster' as const, label: `PC ROSTER (${eligiblePcs.length})` },
            { id: 'submissions' as const, label: `MAKER / MEDICINE (${pendingActionSubmissionsCount} PENDING)` },
            { id: 'history' as const, label: `ACTIVITY LOG (${history.length})` },
            { id: 'deferred' as const, label: `DEFERRED FIXER DEBT (${deferredPayments.filter((d) => d.status === 'pending').length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                onClickSfx?.();
                setSubView(t.id);
              }}
              onMouseEnter={onHover}
              style={{
                background: subView === t.id ? '#00f0ff' : 'rgba(12, 12, 20, 0.9)',
                color: subView === t.id ? '#05060a' : '#00f0ff',
                border: '1px solid #00f0ff',
                fontFamily: 'var(--font-display)',
                fontSize: '12px',
                fontWeight: 900,
                padding: '7px 13px',
                cursor: 'pointer',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={isLoading || isBusy}
          style={{
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.22)',
            color: '#fff',
            fontSize: '11.5px',
            padding: '6px 11px',
            cursor: 'pointer',
          }}
        >
          ↻ REFRESH
        </button>
      </div>

      {/* SUBVIEW 1: ELIGIBLE PC ROSTER & UNLOCK/LOCK */}
      {subView === 'roster' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {/* Bulk & Selected Action Toolbar */}
          <div
            style={{
              background: 'rgba(12, 12, 20, 0.94)',
              border: '1px solid rgba(0, 240, 255, 0.35)',
              padding: '12px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '10px',
            }}
          >
            <div style={{ fontSize: '11.5px', color: '#d0d0e4' }}>
              Eligible Roster shows <strong>Player Characters (PCs) only</strong> ({eligiblePcs.length}).{' '}
              NPCs appear here automatically if converted into PCs.
            </div>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {selectedIdsList.length > 0 && (
                <>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleSetSelectedStatus('available')}
                    style={{ background: 'rgba(0, 255, 136, 0.16)', border: '1px solid #00ff88', color: '#00ff88', fontSize: '11.5px', fontWeight: 800, padding: '6px 11px', cursor: 'pointer' }}
                  >
                    UNLOCK SELECTED ({selectedIdsList.length})
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleSetSelectedStatus('locked')}
                    style={{ background: 'var(--red-tint-md)', border: '1px solid var(--accent-highlight)', color: '#ff8da1', fontSize: '11.5px', fontWeight: 800, padding: '6px 11px', cursor: 'pointer' }}
                  >
                    LOCK SELECTED ({selectedIdsList.length})
                  </button>
                </>
              )}

              <button
                type="button"
                disabled={isBusy || eligiblePcs.length === 0}
                onClick={() => void handleBulkAllStatus('available')}
                style={{ background: '#00ff88', border: 'none', color: '#05060a', fontFamily: 'var(--font-display)', fontSize: '11.5px', fontWeight: 900, padding: '7px 12px', cursor: 'pointer' }}
              >
                🔓 UNLOCK ALL ELIGIBLE PCs
              </button>
              <button
                type="button"
                disabled={isBusy || eligiblePcs.length === 0}
                onClick={() => void handleBulkAllStatus('locked')}
                style={{ background: 'var(--red-neon)', border: '1px solid var(--accent-highlight)', color: '#fff', fontFamily: 'var(--font-display)', fontSize: '11.5px', fontWeight: 900, padding: '7px 12px', cursor: 'pointer' }}
              >
                🔒 LOCK ALL ELIGIBLE PCs
              </button>
            </div>
          </div>

          {/* Integrated Downtime Natural Healing Processor */}
          <div
            style={{
              background: 'rgba(10, 14, 16, 0.96)',
              border: '1px solid rgba(0, 255, 136, 0.4)',
              padding: '10px 14px',
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ fontSize: '11.5px', color: '#c8f5dc' }}>
              <strong style={{ color: '#00ff88' }}>NATURAL HEALING PROCESSOR (CP:R):</strong>{' '}
              Restores BODY HP/day for stabilized PCs minus excluded non-resting days. Critical Injuries are never removed automatically.
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#ffffff' }}>
                Days Elapsed
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={healingDaysInput}
                  onChange={(e) => setHealingDaysInput(e.target.value)}
                  style={{ width: '56px', background: '#050508', border: '1px solid rgba(0,255,136,0.45)', color: '#fff', padding: '4px 6px', fontFamily: 'var(--font-mono)' }}
                />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#ffd166' }}>
                <input
                  type="checkbox"
                  checked={autoHealOnUnlock}
                  onChange={(e) => setAutoHealOnUnlock(e.target.checked)}
                />
                Auto-process when Unlocking Downtime
              </label>
              <button
                type="button"
                disabled={isBusy || eligiblePcs.length === 0}
                onClick={() => {
                  const targetIds = selectedIdsList.length > 0 ? selectedIdsList : eligiblePcs.map((p) => p.id);
                  const totalDays = Math.max(1, Number(healingDaysInput) || 1);
                  const nonRestParsed: Record<string, number> = {};
                  for (const cid of targetIds) {
                    nonRestParsed[cid] = Math.max(0, Number(nonRestDaysMap[cid] ?? '0') || 0);
                  }
                  onClickSfx?.();
                  setIsBusy(true);
                  setErrorMsg(null);
                  void gmApplyNaturalHealingDaysRpc({
                    campaignId,
                    characterIds: targetIds,
                    totalDays,
                    nonRestDaysByChar: nonRestParsed,
                    pushedCharIds: targetIds.filter((id) => pushedCharMap[id]),
                    reason: `GM Downtime natural healing (${totalDays} day period)`,
                  }).then(async (healRes) => {
                    setIsBusy(false);
                    if (!healRes.success) {
                      setErrorMsg(healRes.error || 'Natural healing batch failed.');
                      return;
                    }
                    await Promise.all([loadData(), onRefreshParentActiveDowntime?.()]);
                    showToast(
                      `✓ Processed natural healing across ${healRes.results?.length ?? targetIds.length} character(s).`
                    );
                  });
                }}
                style={{
                  background: 'rgba(0, 255, 136, 0.16)',
                  border: '1px solid #00ff88',
                  color: '#00ff88',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '6px 11px',
                  cursor: 'pointer',
                }}
              >
                ✚ PROCESS HEALING ({selectedIdsList.length > 0 ? `${selectedIdsList.length} SELECTED` : 'ALL PCs'})
              </button>
            </div>
          </div>

          {eligiblePcs.length === 0 ? (
            <div style={{ padding: '28px', border: '1px dashed rgba(255,255,255,0.2)', textAlign: 'center', color: '#9b9bb5' }}>
              No Player Characters (PCs) exist in this campaign yet. NPCs cannot use Downtime unless transferred to a player.
            </div>
          ) : (
            <div style={{ overflowX: 'auto', border: '1px solid rgba(255, 255, 255, 0.16)', background: 'rgba(8, 9, 14, 0.96)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                <thead>
                  <tr style={{ background: 'rgba(0, 240, 255, 0.08)', borderBottom: '1px solid rgba(0, 240, 255, 0.35)', textAlign: 'left', color: '#00f0ff' }}>
                    <th style={{ padding: '9px 10px' }}>
                      <input
                        type="checkbox"
                        checked={eligiblePcs.length > 0 && selectedIdsList.length === eligiblePcs.length}
                        onChange={handleToggleSelectAll}
                        aria-label="Select all PCs"
                      />
                    </th>
                    <th style={{ padding: '9px 10px' }}>CHARACTER</th>
                    <th style={{ padding: '9px 10px' }}>OWNER</th>
                    <th style={{ padding: '9px 10px' }}>ROLE / RANK</th>
                    <th style={{ padding: '9px 10px' }}>STATUS</th>
                    <th style={{ padding: '9px 10px' }}>LAST ACTIVITY</th>
                    <th style={{ padding: '9px 10px' }}>LAST UNLOCKED</th>
                    <th style={{ padding: '9px 10px', textAlign: 'right' }}>CONTROLS</th>
                  </tr>
                </thead>
                <tbody>
                  {eligiblePcs.map((pc) => {
                    const st = statesByCharId[pc.id];
                    const status = st?.status ?? 'locked';
                    const roleMeta = getEffectiveRoleAndRank(pc.characterData);
                    const pendingDebt = deferredPayments
                      .filter((d) => d.characterId === pc.id && d.status === 'pending')
                      .reduce((s, d) => s + d.remainingAmount, 0);
                    const statusColor =
                      status === 'available'
                        ? '#00ff88'
                        : status === 'cybernetics_install'
                        ? '#00f0ff'
                        : 'var(--accent-label)';

                    return (
                      <tr key={pc.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                        <td style={{ padding: '9px 10px' }}>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedPcIds[pc.id])}
                            onChange={(e) =>
                              setSelectedPcIds((prev) => ({
                                ...prev,
                                [pc.id]: e.target.checked,
                              }))
                            }
                          />
                        </td>
                        <td style={{ padding: '9px 10px' }}>
                          <strong style={{ color: '#fff' }}>{pc.characterName}</strong>
                          <div style={{ fontSize: '10.5px', color: '#ffb700' }}>
                            Cash: {(pc.characterData.inventory?.cash ?? 0).toLocaleString()} eb
                            {pendingDebt > 0 ? ` • Deferred: ${pendingDebt.toLocaleString()} eb` : ''}
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center', marginTop: '4px', fontSize: '10px', color: '#00ff88' }}>
                            <span>
                              HP {pc.characterData.stats?.currentHp ?? 0}/{pc.characterData.stats?.maxHp ?? 0}
                              {' • '}
                              {(healingByCharId[pc.id]?.isStabilized ?? ((pc.characterData.stats?.currentHp ?? 0) >= (pc.characterData.stats?.maxHp ?? 40))) ? 'Stabilized' : 'Unstabilized'}
                            </span>
                            <label style={{ color: '#c8c8dc' }} title="Strenuous / non-resting days to subtract">
                              Non-rest d:
                              <input
                                type="number"
                                min={0}
                                max={30}
                                value={nonRestDaysMap[pc.id] ?? '0'}
                                onChange={(e) => setNonRestDaysMap((prev) => ({ ...prev, [pc.id]: e.target.value }))}
                                style={{ width: '42px', marginLeft: '3px', background: '#050508', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '1px 4px', fontSize: '10px' }}
                              />
                            </label>
                            <label style={{ color: '#ff8ea2' }} title="Character pushed self instead of resting (0 heal, requires re-stabilization)">
                              <input
                                type="checkbox"
                                checked={Boolean(pushedCharMap[pc.id])}
                                onChange={(e) => setPushedCharMap((prev) => ({ ...prev, [pc.id]: e.target.checked }))}
                              />{' '}
                              Pushed
                            </label>
                          </div>
                        </td>
                        <td style={{ padding: '9px 10px', color: '#d0d0e4' }}>
                          {memberNameById[pc.ownerUserId] || 'GM / Unassigned'}
                        </td>
                        <td style={{ padding: '9px 10px', color: '#00f0ff' }}>
                          {roleMeta.role} (Rank {roleMeta.rank})
                        </td>
                        <td style={{ padding: '9px 10px' }}>
                          <span style={{ border: `1px solid ${statusColor}`, color: statusColor, padding: '2px 7px', fontSize: '10.5px', fontWeight: 900 }}>
                            {status.toUpperCase()} • C#{st?.cycleNumber ?? 0}
                          </span>
                        </td>
                        <td style={{ padding: '9px 10px', color: '#c8c8dc', maxWidth: '240px' }}>
                          {st?.lastActivitySummary || '—'}
                        </td>
                        <td style={{ padding: '9px 10px', color: '#9b9bb5', fontSize: '11px' }}>
                          {st?.lastUnlockedAt ? new Date(st.lastUnlockedAt).toLocaleString() : 'Never unlocked'}
                        </td>
                        <td style={{ padding: '9px 10px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {status !== 'available' ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSetIndividualStatus(pc, 'available')}
                              style={{ background: 'rgba(0, 255, 136, 0.16)', border: '1px solid #00ff88', color: '#00ff88', fontSize: '11px', fontWeight: 800, padding: '5px 10px', cursor: 'pointer' }}
                            >
                              UNLOCK
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleSetIndividualStatus(pc, 'locked')}
                              style={{ background: 'var(--red-tint-md)', border: '1px solid var(--accent-highlight)', color: '#ff8da1', fontSize: '11px', fontWeight: 800, padding: '5px 10px', cursor: 'pointer' }}
                            >
                              LOCK
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW 2: MAKER & MEDICINE SUBMISSIONS */}
      {subView === 'submissions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => setSubFilter('actionable')}
              style={{ background: subFilter === 'actionable' ? '#ffb700' : 'transparent', color: subFilter === 'actionable' ? '#05060a' : '#ffd27d', border: '1px solid #ffb700', padding: '5px 11px', fontSize: '11px', fontWeight: 800, cursor: 'pointer' }}
            >
              PENDING &amp; REVISIONS ({pendingActionSubmissionsCount})
            </button>
            <button
              type="button"
              onClick={() => setSubFilter('all')}
              style={{ background: subFilter === 'all' ? '#00f0ff' : 'transparent', color: subFilter === 'all' ? '#05060a' : '#00f0ff', border: '1px solid #00f0ff', padding: '5px 11px', fontSize: '11px', fontWeight: 800, cursor: 'pointer' }}
            >
              ALL SUBMISSIONS ({submissions.length})
            </button>
          </div>

          {filteredSubmissions.length === 0 ? (
            <div style={{ padding: '24px', border: '1px dashed rgba(255,255,255,0.2)', color: '#9b9bb5', textAlign: 'center' }}>
              No Maker or Medicine submissions matching filter.
            </div>
          ) : (
            filteredSubmissions.map((sub) => {
              const stColor =
                sub.status === 'approved'
                  ? '#00ff88'
                  : sub.status === 'rejected'
                  ? 'var(--accent-highlight)'
                  : sub.status === 'changes_requested'
                  ? '#ffb700'
                  : '#00f0ff';

              return (
                <div
                  key={sub.id}
                  style={{
                    background: 'rgba(10, 11, 18, 0.96)',
                    border: `1.5px solid ${stColor}`,
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <strong style={{ color: '#fff', fontSize: '14px' }}>
                        {charNameById[sub.characterId] || 'Character'} — {sub.roleName} ({sub.abilityName} Rank {sub.roleRank})
                      </strong>
                      <div style={{ fontSize: '11px', color: '#9b9bb5' }}>
                        Cycle #{sub.cycleNumber} • Submitted {new Date(sub.createdAt).toLocaleString()}
                      </div>
                    </div>
                    <span style={{ alignSelf: 'flex-start', border: `1px solid ${stColor}`, color: stColor, padding: '2px 8px', fontSize: '11px', fontWeight: 900 }}>
                      {sub.status.replace('_', ' ').toUpperCase()}
                    </span>
                  </div>

                  <div style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.1)', padding: '9px 11px', color: '#fff', whiteSpace: 'pre-wrap' }}>
                    {sub.workDescription}
                  </div>
                  {sub.additionalNotes && (
                    <div style={{ fontSize: '11.5px', color: '#c8c8dc' }}>
                      Player Notes: {sub.additionalNotes}
                    </div>
                  )}
                  {sub.gmResponse && (
                    <div style={{ fontSize: '11.5px', color: '#00f0ff' }}>
                      Last GM Response: {sub.gmResponse}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', paddingTop: '6px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                    <input
                      type="text"
                      value={gmNoteDrafts[sub.id] ?? ''}
                      onChange={(e) =>
                        setGmNoteDrafts((prev) => ({ ...prev, [sub.id]: e.target.value }))
                      }
                      placeholder="GM response / explanation (required when requesting changes)..."
                      style={{ width: '100%', boxSizing: 'border-box', background: '#050508', border: '1px solid rgba(0,240,255,0.35)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12px', padding: '7px 10px' }}
                    />
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleReviewSubmission(sub, 'approved')}
                        style={{ background: 'rgba(0, 255, 136, 0.16)', border: '1px solid #00ff88', color: '#00ff88', fontSize: '11px', fontWeight: 900, padding: '6px 12px', cursor: 'pointer' }}
                      >
                        ✓ APPROVE
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleReviewSubmission(sub, 'changes_requested')}
                        style={{ background: 'rgba(255, 183, 0, 0.16)', border: '1px solid #ffb700', color: '#ffd27d', fontSize: '11px', fontWeight: 900, padding: '6px 12px', cursor: 'pointer' }}
                      >
                        ✎ REQUEST CHANGES
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleReviewSubmission(sub, 'rejected')}
                        style={{ background: 'var(--red-tint-md)', border: '1px solid var(--accent-highlight)', color: '#ff8da1', fontSize: '11px', fontWeight: 900, padding: '6px 12px', cursor: 'pointer' }}
                      >
                        ✕ REJECT
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* SUBVIEW 3: CAMPAIGN ACTIVITY HISTORY */}
      {subView === 'history' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11.5px', color: '#00f0ff', fontWeight: 700 }}>FILTER CHARACTER:</span>
            <select
              value={historyCharFilter}
              onChange={(e) => setHistoryCharFilter(e.target.value)}
              style={{ background: '#050508', border: '1px solid rgba(0,240,255,0.4)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12px', padding: '6px 10px' }}
            >
              <option value="all">ALL PLAYER CHARACTERS</option>
              {eligiblePcs.map((pc) => (
                <option key={pc.id} value={pc.id}>
                  {pc.characterName}
                </option>
              ))}
            </select>
          </div>

          {filteredHistory.length === 0 ? (
            <div style={{ padding: '24px', border: '1px dashed rgba(255,255,255,0.2)', color: '#9b9bb5', textAlign: 'center' }}>
              No Downtime history recorded yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
              {filteredHistory.map((h) => (
                <div
                  key={h.id}
                  style={{
                    background: 'rgba(10, 11, 18, 0.94)',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    padding: '10px 12px',
                    fontSize: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                    <strong style={{ color: '#00f0ff' }}>
                      {charNameById[h.characterId] || 'Character'} • Cycle #{h.cycleNumber} •{' '}
                      {h.activityType.replace(/_/g, ' ').toUpperCase()} ({h.roleSnapshot} Rank {h.rankSnapshot})
                    </strong>
                    <span style={{ fontSize: '11px', color: '#9b9bb5' }}>
                      {new Date(h.completedAt).toLocaleString()}
                    </span>
                  </div>
                  <div style={{ color: '#fff', marginTop: '3px' }}>{h.resultSummary}</div>
                  {(h.ebDelta !== 0 || h.humanityDelta !== 0) && (
                    <div style={{ fontSize: '11px', marginTop: '4px', display: 'flex', gap: '12px' }}>
                      {h.ebDelta !== 0 && (
                        <span style={{ color: h.ebDelta > 0 ? '#00ff88' : '#ffb700' }}>
                          EB: {h.ebDelta > 0 ? `+${h.ebDelta.toLocaleString()}` : h.ebDelta.toLocaleString()} eb
                        </span>
                      )}
                      {h.humanityDelta !== 0 && (
                        <span style={{ color: '#00f0ff' }}>Humanity: +{h.humanityDelta}</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUBVIEW 4: FIXER DEFERRED PAYMENTS */}
      {subView === 'deferred' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {deferredPayments.length === 0 ? (
            <div style={{ padding: '24px', border: '1px dashed rgba(255,255,255,0.2)', color: '#9b9bb5', textAlign: 'center' }}>
              No Rank 7–8 Fixer deferred payments recorded in this campaign.
            </div>
          ) : (
            deferredPayments.map((d) => (
              <div
                key={d.id}
                style={{
                  background: 'rgba(10, 11, 18, 0.94)',
                  border: `1px solid ${d.status === 'paid' ? '#00ff88' : '#ffb700'}`,
                  padding: '10px 12px',
                  fontSize: '12px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                <div>
                  <strong style={{ color: '#fff' }}>
                    {charNameById[d.characterId] || 'Fixer'} — {d.quantity}x {d.itemName}
                  </strong>
                  <div style={{ fontSize: '11px', color: '#c8c8dc' }}>
                    Total: {d.totalAmount.toLocaleString()} eb • Upfront: {d.paidUpfront.toLocaleString()} eb •{' '}
                    Remaining: <strong style={{ color: '#ffb700' }}>{d.remainingAmount.toLocaleString()} eb</strong>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span style={{ color: d.status === 'paid' ? '#00ff88' : '#ffb700', fontWeight: 900 }}>
                    {d.status === 'paid'
                      ? `✓ SETTLED ON CYCLE #${d.settledCycle}`
                      : `⏳ PENDING (DUE AT CYCLE #${d.dueAtCycle})`}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
