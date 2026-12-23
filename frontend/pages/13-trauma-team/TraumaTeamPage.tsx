import React, { useCallback, useEffect, useState } from 'react';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { PlayerCharacterContextBar } from '../../ui-elements/characters/PlayerCharacterContextBar';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import {
  cancelTraumaTeamSubscriptionRpc,
  fetchTraumaTeamBundle,
  purchaseTraumaTeamSubscriptionRpc,
  saveCampaignTraumaTeamPlanRpc,
  syncExecTraumaTeamCoverageRpc,
} from '../../../backend/campaigns/traumaTeamService';
import { fetchAllCampaignCharactersForGm } from '../../../backend/campaigns/campaignCharacterService';
import { CampaignCharacterRecord } from '../../types/campaign';
import {
  CampaignTraumaTeamPlan,
  CharacterTraumaTeamSubscription,
  TraumaTeamNotificationRecord,
  TraumaTeamPlanInput,
} from '../../types/traumaTeam';
import {
  DOWNTIME_PERIODS_PER_MONTH,
  computeCyclesRemaining,
  evaluateExecCompanySponsorship,
} from '../../utils/traumaTeamRules';

interface TraumaTeamPageProps {
  onNavigate: (routeId: string) => void;
}

export const TraumaTeamPage: React.FC<TraumaTeamPageProps> = ({ onNavigate }) => {
  const {
    activeCampaign,
    activeRole,
    activeCharacter,
    refreshActiveCharacter,
    setActiveCharacterById,
  } = useCampaign();
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const isGm = activeRole === 'gm';

  const [plans, setPlans] = useState<CampaignTraumaTeamPlan[]>([]);
  const [subscription, setSubscription] = useState<CharacterTraumaTeamSubscription | null>(null);
  const [notifications, setNotifications] = useState<TraumaTeamNotificationRecord[]>([]);
  const [currentCycle, setCurrentCycle] = useState<number>(0);
  const [migrationPending, setMigrationPending] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isBusy, setIsBusy] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeMsg, setNoticeMsg] = useState<string | null>(null);

  // GM character switcher & plan editor state
  const [gmCharacters, setGmCharacters] = useState<CampaignCharacterRecord[]>([]);
  const [editingPlan, setEditingPlan] = useState<TraumaTeamPlanInput | null>(null);

  const loadData = useCallback(async () => {
    if (!activeCampaign?.id) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setErrorMsg(null);
    const charId = activeCharacter?.id || null;

    const [bundle, gmCharsRes] = await Promise.all([
      fetchTraumaTeamBundle(activeCampaign.id, charId),
      isGm
        ? fetchAllCampaignCharactersForGm(activeCampaign.id)
        : Promise.resolve({ characters: [] as CampaignCharacterRecord[] }),
    ]);

    setPlans(bundle.plans);
    setSubscription(bundle.subscription);
    setNotifications(bundle.notifications);
    setCurrentCycle(bundle.currentCycle);
    setMigrationPending(Boolean(bundle.migrationPending));
    if (bundle.error) setErrorMsg(bundle.error);
    if (isGm) setGmCharacters(gmCharsRes.characters || []);
    setIsLoading(false);
  }, [activeCampaign?.id, activeCharacter?.id, isGm]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Automatically sync Exec company-sponsored eligibility when inspecting an Exec PC
  useEffect(() => {
    if (!activeCampaign?.id || !activeCharacter?.id || migrationPending) return;
    const execInfo = evaluateExecCompanySponsorship(activeCharacter.characterData);
    if (
      execInfo.eligible &&
      (!subscription ||
        !subscription.isCompanySponsored ||
        subscription.planKey !== execInfo.planKey)
    ) {
      void syncExecTraumaTeamCoverageRpc(activeCampaign.id, activeCharacter.id).then((res) => {
        if (res.success) void loadData();
      });
    }
  }, [
    activeCampaign?.id,
    activeCharacter?.id,
    activeCharacter?.characterData?.profile?.role,
    activeCharacter?.characterData?.profile?.roleAbilityRank,
    migrationPending,
  ]);

  const execSponsorship = evaluateExecCompanySponsorship(activeCharacter?.characterData);
  const currentCash = Math.max(0, Number(activeCharacter?.characterData?.inventory?.cash ?? 0));

  const handleSubscribe = async (plan: CampaignTraumaTeamPlan) => {
    if (!activeCampaign?.id || !activeCharacter?.id || isBusy) return;
    playClickSfx();
    setErrorMsg(null);
    setNoticeMsg(null);
    setIsBusy(true);
    const res = await purchaseTraumaTeamSubscriptionRpc(
      activeCampaign.id,
      activeCharacter.id,
      plan.planKey
    );
    setIsBusy(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Could not activate Trauma Team coverage.');
      return;
    }
    playModalSfx();
    setNoticeMsg(`Activated ${plan.name} coverage for ${activeCharacter.characterName}.`);
    await Promise.all([refreshActiveCharacter(), loadData()]);
  };

  const handleCancelSubscription = async () => {
    if (!activeCampaign?.id || !activeCharacter?.id || isBusy) return;
    playClickSfx();
    setErrorMsg(null);
    setNoticeMsg(null);
    setIsBusy(true);
    const res = await cancelTraumaTeamSubscriptionRpc(activeCampaign.id, activeCharacter.id);
    setIsBusy(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Failed to cancel subscription.');
      return;
    }
    setNoticeMsg(`Canceled Trauma Team subscription for ${activeCharacter.characterName}.`);
    await loadData();
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCampaign?.id || !editingPlan || !isGm || isBusy) return;
    setErrorMsg(null);
    setIsBusy(true);
    const res = await saveCampaignTraumaTeamPlanRpc(activeCampaign.id, editingPlan);
    setIsBusy(false);
    if (!res.success) {
      setErrorMsg(res.error || 'Failed to save coverage plan.');
      return;
    }
    setEditingPlan(null);
    setNoticeMsg(`Saved Trauma Team plan "${editingPlan.name}".`);
    await loadData();
  };

  const activePlanDetails = subscription
    ? plans.find((p) => p.planKey === subscription.planKey) || null
    : execSponsorship.eligible && execSponsorship.planKey
    ? plans.find((p) => p.planKey === execSponsorship.planKey) || null
    : null;

  const effectiveStatus: string = execSponsorship.eligible
    ? 'company_sponsored'
    : subscription?.status || 'none';

  const statusColor =
    effectiveStatus === 'active'
      ? '#00ff88'
      : effectiveStatus === 'company_sponsored'
      ? '#00f0ff'
      : effectiveStatus === 'payment_failed'
      ? 'var(--accent-highlight)'
      : effectiveStatus === 'canceled'
      ? '#ffb700'
      : '#8e8ea8';

  const statusLabel =
    effectiveStatus === 'active'
      ? 'ACTIVE'
      : effectiveStatus === 'company_sponsored'
      ? 'COMPANY SPONSORED'
      : effectiveStatus === 'payment_failed'
      ? 'PAYMENT FAILED'
      : effectiveStatus === 'canceled'
      ? 'CANCELED'
      : 'NO COVERAGE';

  const cyclesUntilDue = subscription
    ? computeCyclesRemaining(currentCycle, subscription.nextBillingCycle)
    : DOWNTIME_PERIODS_PER_MONTH;

  return (
    <div className="cyber-mobile-page-shell" style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        className="cyber-mobile-page-frame"
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.96)',
          boxShadow: '0 0 25px var(--red-tint-md), inset 0 0 35px var(--red-tint-xs)',
          padding: '16px 22px 22px 22px',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <PageTopHeader
          title="TRAUMA TEAM"
          subtitle="BIOMEDICAL EXTRACTION & MONTHLY COVERAGE SUBSCRIPTIONS"
          characterName={activeCharacter?.characterName || ''}
          readOnlyName
          progress={100}
          onHover={playHoverSfx}
        />

        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="trauma-team"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
            <PlayerCharacterContextBar onNavigate={onNavigate} onActivated={loadData} />

            {/* GM Character Selector */}
            {isGm && (
              <div
                style={{
                  background: 'rgba(12, 12, 20, 0.94)',
                  border: '1px solid var(--red-tint-border)',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                }}
              >
                <span style={{ color: 'var(--accent-label)', fontWeight: 800 }}>★ GM INSPECT / MANAGE CHARACTER:</span>
                <select
                  value={activeCharacter?.id || ''}
                  onChange={(e) => {
                    const id = e.target.value || null;
                    void setActiveCharacterById(id).then(() => loadData());
                  }}
                  style={{
                    flex: '1 1 240px',
                    maxWidth: '440px',
                    background: '#050508',
                    border: '1px solid rgba(0, 240, 255, 0.45)',
                    color: '#ffffff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    padding: '6px 10px',
                  }}
                >
                  <option value="">-- Select Campaign Character --</option>
                  {gmCharacters.map((c) => (
                    <option key={c.id} value={c.id}>
                      [{c.characterType.toUpperCase()}] {c.characterName} ({c.characterData.profile.role || 'Edgerunner'} R{c.characterData.profile.roleAbilityRank ?? 4})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {migrationPending && (
              <div
                style={{
                  background: 'rgba(255, 183, 0, 0.12)',
                  border: '1px solid #ffb700',
                  color: '#ffd27d',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  padding: '9px 12px',
                }}
              >
                ⚠ Trauma Team SQL migration has not been applied on Supabase yet. Run{' '}
                <strong>supabase/migrations/20261222000000_baseline.sql</strong> in Supabase SQL Editor to enable persistent Trauma Team subscriptions and 4-Downtime recurring billing.
              </div>
            )}

            {noticeMsg && (
              <div style={{ background: 'rgba(0, 255, 136, 0.12)', border: '1px solid #00ff88', color: '#00ff88', fontFamily: 'var(--font-mono)', fontSize: '12.5px', fontWeight: 700, padding: '9px 12px' }}>
                ✓ {noticeMsg}
              </div>
            )}

            {errorMsg && (
              <div style={{ background: 'var(--red-tint-md)', border: '1px solid var(--red-neon)', color: '#ff8da1', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '9px 12px' }}>
                ⚠ {errorMsg}
              </div>
            )}

            {isLoading ? (
              <div style={{ padding: '36px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: '#00f0ff', border: '1px dashed rgba(0, 240, 255, 0.35)' }}>
                ⚡ SYNCING TRAUMA TEAM BIOMETRIC RECORDS...
              </div>
            ) : !activeCharacter ? (
              <div style={{ padding: '34px 20px', textAlign: 'center', background: 'rgba(10, 10, 16, 0.88)', border: '1.5px dashed var(--red-tint-border)', fontFamily: 'var(--font-mono)', color: '#c8c8dc' }}>
                Select an Active Character above to view or purchase individual Trauma Team coverage.
              </div>
            ) : (
              <>
                {/* Current Subscription Status Panel */}
                <div
                  style={{
                    background: 'linear-gradient(120deg, var(--red-tint-sm) 0%, rgba(10, 12, 20, 0.96) 60%)',
                    border: `1.5px solid ${statusColor}`,
                    padding: '18px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff', letterSpacing: '1.3px' }}>
                        PATIENT RECORD // {activeCharacter.characterName.toUpperCase()} ({activeCharacter.characterData.profile.role || 'Edgerunner'} Rank {activeCharacter.characterData.profile.roleAbilityRank ?? 4})
                      </div>
                      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '23px', color: '#ffffff', margin: '4px 0' }}>
                        {execSponsorship.eligible
                          ? execSponsorship.planName
                          : subscription?.planName || 'NO ACTIVE TRAUMA TEAM PLAN'}
                      </h2>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#ffb700' }}>
                        Personal Wallet: <strong>{currentCash.toLocaleString()} eb</strong> • Campaign Downtime Cycle:{' '}
                        <strong style={{ color: '#00f0ff' }}>#{currentCycle}</strong>
                      </div>
                    </div>

                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12px',
                        fontWeight: 900,
                        color: statusColor,
                        border: `1.5px solid ${statusColor}`,
                        background: 'rgba(0,0,0,0.45)',
                        padding: '5px 12px',
                        letterSpacing: '1px',
                      }}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  {execSponsorship.eligible && (
                    <div
                      style={{
                        background: 'rgba(0, 240, 255, 0.12)',
                        border: '1px solid #00f0ff',
                        color: '#d8f9ff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12.5px',
                        fontWeight: 800,
                        padding: '10px 14px',
                      }}
                    >
                      🏢 {execSponsorship.label} (Exec Rank {execSponsorship.rank} unlocks {execSponsorship.planName})
                    </div>
                  )}

                  {subscription?.lastNotificationMessage && (
                    <div
                      style={{
                        background:
                          effectiveStatus === 'payment_failed'
                            ? 'var(--red-tint-md)'
                            : 'rgba(255, 183, 0, 0.1)',
                        border: `1px solid ${effectiveStatus === 'payment_failed' ? 'var(--red-neon)' : '#ffb700'}`,
                        color: effectiveStatus === 'payment_failed' ? '#ff96ab' : '#ffd27d',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12px',
                        padding: '8px 12px',
                      }}
                    >
                      {subscription.lastNotificationMessage}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                    <div style={{ background: 'rgba(5,5,10,0.9)', border: '1px solid rgba(255,255,255,0.1)', padding: '9px 11px' }}>
                      <div style={{ color: '#8e8ea8', fontSize: '10px' }}>MONTHLY SUBSCRIPTION PRICE</div>
                      <div style={{ color: '#ffb700', fontWeight: 800, marginTop: '3px' }}>
                        {execSponsorship.eligible
                          ? '0 eb / month (Company Sponsored)'
                          : subscription
                          ? `${subscription.monthlyPriceSnapshot.toLocaleString()} eb / ${DOWNTIME_PERIODS_PER_MONTH} Downtime periods`
                          : '—'}
                      </div>
                    </div>

                    <div style={{ background: 'rgba(5,5,10,0.9)', border: '1px solid rgba(255,255,255,0.1)', padding: '9px 11px' }}>
                      <div style={{ color: '#8e8ea8', fontSize: '10px' }}>NEXT PAYMENT DUE</div>
                      <div style={{ color: '#00f0ff', fontWeight: 800, marginTop: '3px' }}>
                        {execSponsorship.eligible
                          ? 'Never (Corporate Retainer)'
                          : subscription && subscription.status === 'active'
                          ? `Cycle #${subscription.nextBillingCycle} (${cyclesUntilDue} period${cyclesUntilDue === 1 ? '' : 's'} left)`
                          : 'Not Scheduled'}
                      </div>
                    </div>

                    <div style={{ background: 'rgba(5,5,10,0.9)', border: '1px solid rgba(255,255,255,0.1)', padding: '9px 11px' }}>
                      <div style={{ color: '#8e8ea8', fontSize: '10px' }}>EXTRACTION RESPONSE</div>
                      <div style={{ color: '#ffffff', fontWeight: 700, marginTop: '3px' }}>
                        {activePlanDetails?.responseTime || 'Uninsured — Public Ambulance Only'}
                      </div>
                    </div>
                  </div>

                  {activePlanDetails && (
                    <div style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#e2e2f2', lineHeight: 1.5 }}>
                      <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00ff88', display: 'block', marginBottom: '3px' }}>
                        COVERAGE BENEFITS:
                      </strong>
                      {activePlanDetails.benefitsText}
                    </div>
                  )}

                  {!execSponsorship.eligible && subscription?.status === 'active' && (
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleCancelSubscription()}
                        style={{
                          background: 'var(--red-tint-sm)',
                          border: '1px solid var(--red-neon)',
                          color: 'var(--accent-label)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11.5px',
                          fontWeight: 800,
                          padding: '7px 14px',
                          cursor: isBusy ? 'wait' : 'pointer',
                        }}
                      >
                        CANCEL SUBSCRIPTION
                      </button>
                    </div>
                  )}
                </div>

                {/* Available Coverage Plans */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: '#ffffff', margin: 0 }}>
                      AVAILABLE TRAUMA TEAM COVERAGE PLANS (1 MONTH = {DOWNTIME_PERIODS_PER_MONTH} DOWNTIME PERIODS)
                    </h3>
                    {isGm && !migrationPending && (
                      <button
                        type="button"
                        onClick={() =>
                          setEditingPlan({
                            planKey: `custom_${Date.now()}`,
                            name: 'Trauma Team Custom Tier',
                            monthlyPriceEb: 500,
                            responseTime: '5 Minutes',
                            benefitsText: '',
                            summary: 'GM-configured campaign plan.',
                            sortOrder: plans.length + 1,
                            isActive: true,
                          })
                        }
                        style={{
                          background: 'rgba(0, 240, 255, 0.14)',
                          border: '1px solid #00f0ff',
                          color: '#00f0ff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '6px 11px',
                          cursor: 'pointer',
                        }}
                      >
                        + ADD / CONFIGURE PLAN
                      </button>
                    )}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '12px' }}>
                    {plans.filter((p) => p.isActive || isGm).map((plan) => {
                      const isCurrentPlan =
                        (execSponsorship.eligible && execSponsorship.planKey === plan.planKey) ||
                        (subscription?.status === 'active' && subscription.planKey === plan.planKey);
                      const canAfford = currentCash >= plan.monthlyPriceEb;

                      return (
                        <div
                          key={plan.id}
                          style={{
                            background: 'rgba(10, 10, 18, 0.94)',
                            border: `1.5px solid ${isCurrentPlan ? '#00ff88' : 'var(--red-tint-border)'}`,
                            padding: '14px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '10px',
                            opacity: plan.isActive ? 1 : 0.6,
                          }}
                        >
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#ffffff' }}>
                                {plan.name}
                              </strong>
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 900, color: '#ffb700' }}>
                                {plan.monthlyPriceEb.toLocaleString()} eb/mo
                              </span>
                            </div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff' }}>
                              Response: {plan.responseTime || 'Standard'}
                            </div>
                            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#d0d0e4', margin: 0, lineHeight: 1.45 }}>
                              {plan.benefitsText}
                            </p>
                          </div>

                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                            {!execSponsorship.eligible && (
                              <button
                                type="button"
                                disabled={isBusy || migrationPending || isCurrentPlan || !canAfford || !plan.isActive}
                                onClick={() => void handleSubscribe(plan)}
                                style={{
                                  flex: 1,
                                  background: isCurrentPlan
                                    ? 'rgba(0, 255, 136, 0.16)'
                                    : !canAfford || !plan.isActive
                                    ? 'rgba(100,100,120,0.25)'
                                    : 'var(--red-neon)',
                                  border: `1px solid ${isCurrentPlan ? '#00ff88' : 'var(--accent-highlight)'}`,
                                  color: '#ffffff',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '11.5px',
                                  fontWeight: 800,
                                  padding: '8px 10px',
                                  cursor: isBusy || isCurrentPlan || !canAfford ? 'not-allowed' : 'pointer',
                                }}
                              >
                                {isCurrentPlan
                                  ? '✓ CURRENT PLAN'
                                  : !canAfford
                                  ? `NEED ${plan.monthlyPriceEb.toLocaleString()} EB`
                                  : subscription?.status === 'active'
                                  ? `SWITCH TO ${plan.name.toUpperCase()}`
                                  : subscription?.status === 'canceled' || subscription?.status === 'payment_failed'
                                  ? `RE-SUBSCRIBE (${plan.monthlyPriceEb.toLocaleString()} EB)`
                                  : `PURCHASE COVERAGE (${plan.monthlyPriceEb.toLocaleString()} EB)`}
                              </button>
                            )}

                            {isGm && !migrationPending && (
                              <button
                                type="button"
                                onClick={() =>
                                  setEditingPlan({
                                    id: plan.id,
                                    planKey: plan.planKey,
                                    name: plan.name,
                                    monthlyPriceEb: plan.monthlyPriceEb,
                                    responseTime: plan.responseTime,
                                    benefitsText: plan.benefitsText,
                                    summary: plan.summary,
                                    sortOrder: plan.sortOrder,
                                    isActive: plan.isActive,
                                  })
                                }
                                style={{
                                  background: 'rgba(255, 183, 0, 0.14)',
                                  border: '1px solid #ffb700',
                                  color: '#ffd27d',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '11px',
                                  fontWeight: 800,
                                  padding: '8px 10px',
                                  cursor: 'pointer',
                                }}
                              >
                                ✎ EDIT
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Billing Log / Notifications */}
                {notifications.length > 0 && (
                  <div style={{ background: 'rgba(10, 10, 18, 0.94)', border: '1px solid rgba(255, 183, 0, 0.35)', padding: '14px' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: '#ffb700', margin: '0 0 8px 0' }}>
                      SUBSCRIPTION ALERTS &amp; BILLING HISTORY
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {notifications.map((n) => (
                        <div
                          key={n.id}
                          style={{
                            background: 'rgba(6, 6, 12, 0.9)',
                            borderLeft: `3px solid ${n.notificationType === 'payment_failed' || n.notificationType === 'canceled' ? 'var(--red-neon)' : '#00ff88'}`,
                            padding: '7px 10px',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11.5px',
                            color: '#e2e2f2',
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: '10px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <span>{n.message}</span>
                          <span style={{ color: '#8e8ea8', fontSize: '10.5px' }}>Cycle #{n.cycleNumber}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </main>
      </div>

      {/* GM Plan Configuration Modal */}
      {isGm && editingPlan && (
        <div
          className="cyber-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 1400,
            background: 'rgba(4, 4, 8, 0.86)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <form
            className="cyber-modal-dialog"
            onSubmit={(e) => void handleSavePlan(e)}
            style={{
              width: 'min(100%, 540px)',
              overflowY: 'auto',
              background: '#0a0a12',
              border: '1.5px solid #00f0ff',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
              fontFamily: 'var(--font-mono)',
            }}
          >
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: '#00f0ff', margin: 0 }}>
              CONFIGURE TRAUMA TEAM PLAN
            </h3>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#a8a8be' }}>
              PLAN NAME *
              <input
                type="text"
                required
                value={editingPlan.name}
                onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })}
                style={{ width: '100%', boxSizing: 'border-box', background: '#050508', border: '1px solid rgba(0,240,255,0.4)', color: '#fff', padding: '7px 10px' }}
              />
            </label>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#a8a8be' }}>
                MONTHLY COST (EB)
                <input
                  type="number"
                  min={0}
                  value={editingPlan.monthlyPriceEb}
                  onChange={(e) => setEditingPlan({ ...editingPlan, monthlyPriceEb: Math.max(0, Number(e.target.value) || 0) })}
                  style={{ width: '100%', boxSizing: 'border-box', background: '#050508', border: '1px solid rgba(0,240,255,0.4)', color: '#ffb700', padding: '7px 10px' }}
                />
              </label>
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#a8a8be' }}>
                RESPONSE TIME
                <input
                  type="text"
                  value={editingPlan.responseTime}
                  onChange={(e) => setEditingPlan({ ...editingPlan, responseTime: e.target.value })}
                  style={{ width: '100%', boxSizing: 'border-box', background: '#050508', border: '1px solid rgba(0,240,255,0.4)', color: '#fff', padding: '7px 10px' }}
                />
              </label>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#a8a8be' }}>
              COVERAGE BENEFITS DESCRIPTION
              <textarea
                rows={3}
                value={editingPlan.benefitsText}
                onChange={(e) => setEditingPlan({ ...editingPlan, benefitsText: e.target.value })}
                style={{ width: '100%', boxSizing: 'border-box', background: '#050508', border: '1px solid rgba(0,240,255,0.4)', color: '#fff', padding: '7px 10px' }}
              />
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#00ff88', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={editingPlan.isActive}
                onChange={(e) => setEditingPlan({ ...editingPlan, isActive: e.target.checked })}
              />
              <span>Plan active &amp; available for character subscription</span>
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.3)', color: '#d0d0e4', padding: '8px 14px', cursor: 'pointer' }}
              >
                CANCEL
              </button>
              <button
                type="submit"
                disabled={isBusy}
                style={{ background: '#00f0ff', border: 'none', color: '#050508', fontWeight: 900, padding: '8px 16px', cursor: isBusy ? 'wait' : 'pointer' }}
              >
                {isBusy ? 'SAVING...' : 'SAVE PLAN'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
