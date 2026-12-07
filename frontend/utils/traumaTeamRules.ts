import { CompleteCharacter } from '../types/character';
import {
  CampaignTraumaTeamPlan,
  CharacterTraumaTeamSubscription,
} from '../types/traumaTeam';

export const DOWNTIME_PERIODS_PER_MONTH = 4;

export const DEFAULT_TRAUMA_TEAM_PLANS: Array<{
  planKey: string;
  name: string;
  monthlyPriceEb: number;
  responseTime: string;
  benefitsText: string;
  summary: string;
  sortOrder: number;
}> = [
  {
    planKey: 'silver',
    name: 'Trauma Team Silver',
    monthlyPriceEb: 500,
    responseTime: '7 Minutes (CPR p.151)',
    benefitsText:
      '24/7 armed AV-4 medical evacuation & stabilization. Patient covers ammunition, replacement cyberware, and extraordinary hospital surgery costs if any.',
    summary: 'Standard street-ops coverage (Exec Rank 6+ receives Company Sponsored free).',
    sortOrder: 1,
  },
  {
    planKey: 'executive',
    name: 'Trauma Team Executive',
    monthlyPriceEb: 1000,
    responseTime: '3 Minutes Priority (CPR p.151)',
    benefitsText:
      'Priority armored AV-4 combat extraction, full ICU stabilization, trauma surgery & basic hospital recovery covered under corporate/executive retainer.',
    summary: 'Priority corporate coverage (Exec Rank 8+ receives Company Sponsored free).',
    sortOrder: 2,
  },
];

export interface ExecSponsorshipResult {
  eligible: boolean;
  role: string;
  rank: number;
  planKey: 'silver' | 'executive' | null;
  planName: string | null;
  label: string | null;
}

/**
 * Evaluates Exec Company-Sponsored Trauma Team eligibility:
 * - Exec Rank 6-7 -> Trauma Team Silver (Company Sponsored, 0 EB deduction)
 * - Exec Rank 8+  -> Trauma Team Executive (Company Sponsored, 0 EB deduction)
 * - Non-Execs or Exec Rank < 6 -> Not eligible
 */
export function evaluateExecCompanySponsorship(
  character: CompleteCharacter | null | undefined
): ExecSponsorshipResult {
  const rawRole = (character?.profile?.role || '').trim();
  const normRole = rawRole.toLowerCase();
  const rank = Math.max(0, Math.floor(Number(character?.profile?.roleAbilityRank ?? 0) || 0));

  if (normRole !== 'exec') {
    return {
      eligible: false,
      role: rawRole || 'Edgerunner',
      rank,
      planKey: null,
      planName: null,
      label: null,
    };
  }

  if (rank >= 8) {
    return {
      eligible: true,
      role: rawRole,
      rank,
      planKey: 'executive',
      planName: 'Trauma Team Executive',
      label: 'COMPANY SPONSORED – NO PERSONAL EB DEDUCTION',
    };
  }

  if (rank >= 6) {
    return {
      eligible: true,
      role: rawRole,
      rank,
      planKey: 'silver',
      planName: 'Trauma Team Silver',
      label: 'COMPANY SPONSORED – NO PERSONAL EB DEDUCTION',
    };
  }

  return {
    eligible: false,
    role: rawRole,
    rank,
    planKey: null,
    planName: null,
    label: null,
  };
}

export function computeCyclesRemaining(currentCycle: number, nextBillingCycle: number): number {
  return Math.max(0, Math.floor(nextBillingCycle) - Math.floor(currentCycle));
}

export function buildFallbackPlansForCampaign(campaignId: string): CampaignTraumaTeamPlan[] {
  return DEFAULT_TRAUMA_TEAM_PLANS.map((p) => ({
    id: `default-${p.planKey}`,
    campaignId,
    planKey: p.planKey,
    name: p.name,
    monthlyPriceEb: p.monthlyPriceEb,
    responseTime: p.responseTime,
    benefitsText: p.benefitsText,
    summary: p.summary,
    sortOrder: p.sortOrder,
    isActive: true,
  }));
}

/**
 * Pure simulation helper mirroring PostgreSQL Trauma Team Downtime billing logic.
 * - One Cyberpunk Month = 4 Downtime periods.
 * - Never charges Exec Company Sponsored characters.
 * - Idempotent: never bills a cycle that <= lastBilledCycle.
 * - Cancels subscription & creates notification if funds are insufficient.
 */
export function simulateTraumaTeamBillingForCycle(params: {
  subscription: CharacterTraumaTeamSubscription;
  character: CompleteCharacter;
  currentCashEb: number;
  newCycleNumber: number;
}): {
  billed: boolean;
  canceledForInsufficientFunds: boolean;
  companySponsored: boolean;
  deductedEb: number;
  newCashEb: number;
  nextSubscription: CharacterTraumaTeamSubscription;
  notificationMessage: string | null;
} {
  const { subscription, character, currentCashEb, newCycleNumber } = params;
  const execCheck = evaluateExecCompanySponsorship(character);

  // Company-sponsored Execs never pay personal EB
  if (execCheck.eligible || subscription.isCompanySponsored || subscription.status === 'company_sponsored') {
    if (execCheck.eligible) {
      return {
        billed: false,
        canceledForInsufficientFunds: false,
        companySponsored: true,
        deductedEb: 0,
        newCashEb: currentCashEb,
        nextSubscription: {
          ...subscription,
          planKey: execCheck.planKey || subscription.planKey,
          planName: execCheck.planName || subscription.planName,
          status: 'company_sponsored',
          isCompanySponsored: true,
          monthlyPriceSnapshot: 0,
          sponsoredReason: `Exec Rank ${execCheck.rank}`,
        },
        notificationMessage: null,
      };
    }
  }

  // Only active paid subscriptions are eligible for billing
  if (subscription.status !== 'active') {
    return {
      billed: false,
      canceledForInsufficientFunds: false,
      companySponsored: false,
      deductedEb: 0,
      newCashEb: currentCashEb,
      nextSubscription: subscription,
      notificationMessage: null,
    };
  }

  // Idempotency: prevent duplicate billing if same cycle is processed again
  if (
    subscription.lastBilledCycle !== null &&
    newCycleNumber <= subscription.lastBilledCycle
  ) {
    return {
      billed: false,
      canceledForInsufficientFunds: false,
      companySponsored: false,
      deductedEb: 0,
      newCashEb: currentCashEb,
      nextSubscription: subscription,
      notificationMessage: null,
    };
  }

  // Not yet due (4 Downtime periods per month)
  if (newCycleNumber < subscription.nextBillingCycle) {
    return {
      billed: false,
      canceledForInsufficientFunds: false,
      companySponsored: false,
      deductedEb: 0,
      newCashEb: currentCashEb,
      nextSubscription: subscription,
      notificationMessage: null,
    };
  }

  const price = Math.max(0, Math.round(subscription.monthlyPriceSnapshot));

  if (currentCashEb < price) {
    const msg = `Trauma Team ${subscription.planName} payment failed at Downtime Cycle #${newCycleNumber} (${price.toLocaleString()} eb due, ${currentCashEb.toLocaleString()} eb available). Subscription canceled.`;
    return {
      billed: false,
      canceledForInsufficientFunds: true,
      companySponsored: false,
      deductedEb: 0,
      newCashEb: currentCashEb,
      nextSubscription: {
        ...subscription,
        status: 'payment_failed',
        lastBilledCycle: newCycleNumber,
        lastBillingResult: 'payment_failed',
        lastNotificationMessage: msg,
      },
      notificationMessage: msg,
    };
  }

  const nextDue = newCycleNumber + DOWNTIME_PERIODS_PER_MONTH;
  return {
    billed: true,
    canceledForInsufficientFunds: false,
    companySponsored: false,
    deductedEb: price,
    newCashEb: currentCashEb - price,
    nextSubscription: {
      ...subscription,
      lastBilledCycle: newCycleNumber,
      nextBillingCycle: nextDue,
      lastBillingResult: 'paid',
      lastNotificationMessage: `Paid ${price.toLocaleString()} eb for ${subscription.planName}. Next payment due Cycle #${nextDue}.`,
    },
    notificationMessage: null,
  };
}
