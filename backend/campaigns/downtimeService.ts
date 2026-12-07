import { supabase, isSupabaseConfigured } from '../supabaseClient';
import {
  CharacterDowntimeStateRecord,
  DowntimeActivityHistoryRecord,
  DowntimeActivityType,
  DowntimeStatus,
  FixerCartLineInput,
  FixerCheckoutResult,
  FixerDeferredPaymentRecord,
  FixerGigBonusRecord,
  FixerSuperLuxuryLockRecord,
  GmDowntimeNotificationRecord,
  HustleExecutionResult,
  RoleAbilitySubmissionRecord,
  RoleSubmissionStatus,
  TherapyExecutionResult,
  TherapyType,
} from '../../frontend/types/downtime';

function formatDowntimeError(error: { code?: string; message?: string }): string {
  const msg = error.message || 'Downtime database operation failed.';
  const lower = msg.toLowerCase();
  if (
    error.code === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied')
  ) {
    return 'Permission denied by campaign Downtime security policy (RLS).';
  }
  if (
    lower.includes('could not find the table') ||
    lower.includes('could not find the function')
  ) {
    return 'Downtime Supabase tables/RPCs are not installed yet. Run backend/database/downtime_system_migration.sql in Supabase SQL Editor.';
  }
  return msg;
}

function mapDowntimeStateRow(
  row: Record<string, unknown>,
  fallbackCharacterId: string,
  fallbackCampaignId: string
): CharacterDowntimeStateRecord {
  const rawStatus = String(row.status ?? 'locked').trim().toLowerCase();
  const status: DowntimeStatus =
    rawStatus === 'available'
      ? 'available'
      : rawStatus === 'cybernetics_install'
      ? 'cybernetics_install'
      : 'locked';

  return {
    characterId: String(row.character_id ?? fallbackCharacterId),
    campaignId: String(row.campaign_id ?? fallbackCampaignId),
    status,
    cycleNumber: Number(row.cycle_number ?? 0),
    lastActivityType: typeof row.last_activity_type === 'string' ? row.last_activity_type : null,
    lastActivitySummary: typeof row.last_activity_summary === 'string' ? row.last_activity_summary : null,
    lastCompletedAt: typeof row.last_completed_at === 'string' ? row.last_completed_at : null,
    lastUnlockedAt: typeof row.last_unlocked_at === 'string' ? row.last_unlocked_at : null,
    lastUnlockedBy: typeof row.last_unlocked_by === 'string' ? row.last_unlocked_by : null,
    installChangesCount: Number(row.install_changes_count ?? 0),
    installStartedAt: typeof row.install_started_at === 'string' ? row.install_started_at : null,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

export function createDefaultDowntimeState(
  campaignId: string,
  characterId: string
): CharacterDowntimeStateRecord {
  return {
    characterId,
    campaignId,
    status: 'locked',
    cycleNumber: 0,
    lastActivityType: null,
    lastActivitySummary: null,
    lastCompletedAt: null,
    lastUnlockedAt: null,
    lastUnlockedBy: null,
    installChangesCount: 0,
    installStartedAt: null,
    updatedAt: null,
  };
}

function mapSubmissionRow(row: Record<string, unknown>): RoleAbilitySubmissionRecord {
  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    characterId: String(row.character_id ?? ''),
    ownerUserId: typeof row.owner_user_id === 'string' ? row.owner_user_id : null,
    roleName: row.role_name === 'Medtech' ? 'Medtech' : 'Tech',
    abilityName: row.ability_name === 'Medicine' ? 'Medicine' : 'Maker',
    roleRank: Number(row.role_rank ?? 1),
    cycleNumber: Number(row.cycle_number ?? 0),
    workDescription: String(row.work_description ?? ''),
    additionalNotes: String(row.additional_notes ?? ''),
    status: (String(row.status ?? 'pending') as RoleSubmissionStatus),
    gmResponse: String(row.gm_response ?? ''),
    reviewedBy: typeof row.reviewed_by === 'string' ? row.reviewed_by : null,
    reviewedAt: typeof row.reviewed_at === 'string' ? row.reviewed_at : null,
    revisionHistory: Array.isArray(row.revision_history) ? row.revision_history : [],
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  };
}

function mapHistoryRow(row: Record<string, unknown>): DowntimeActivityHistoryRecord {
  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    characterId: String(row.character_id ?? ''),
    actorUserId: typeof row.actor_user_id === 'string' ? row.actor_user_id : null,
    cycleNumber: Number(row.cycle_number ?? 0),
    activityType: (String(row.activity_type ?? 'hustle') as DowntimeActivityType),
    roleSnapshot: String(row.role_snapshot ?? ''),
    rankSnapshot: Number(row.rank_snapshot ?? 1),
    resultSummary: String(row.result_summary ?? ''),
    ebDelta: Number(row.eb_delta ?? 0),
    humanityDelta: Number(row.humanity_delta ?? 0),
    submissionId: typeof row.submission_id === 'string' ? row.submission_id : null,
    metadata:
      row.metadata && typeof row.metadata === 'object' && !Array.isArray(row.metadata)
        ? (row.metadata as Record<string, unknown>)
        : {},
    completedAt: String(row.completed_at ?? ''),
  };
}

export async function fetchCharacterDowntimeState(
  campaignId: string,
  characterId: string
): Promise<{ state: CharacterDowntimeStateRecord; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !campaignId || !characterId) {
    return { state: createDefaultDowntimeState(campaignId, characterId) };
  }

  const { data, error } = await supabase
    .from('character_downtime_states')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('character_id', characterId)
    .maybeSingle();

  if (error) {
    return {
      state: createDefaultDowntimeState(campaignId, characterId),
      error: formatDowntimeError(error),
    };
  }

  if (!data) {
    return { state: createDefaultDowntimeState(campaignId, characterId) };
  }

  return {
    state: mapDowntimeStateRow(data as Record<string, unknown>, characterId, campaignId),
  };
}

export async function fetchCampaignDowntimeStates(
  campaignId: string
): Promise<{ statesByCharacterId: Record<string, CharacterDowntimeStateRecord>; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !campaignId) {
    return { statesByCharacterId: {} };
  }

  const { data, error } = await supabase
    .from('character_downtime_states')
    .select('*')
    .eq('campaign_id', campaignId);

  if (error) {
    return { statesByCharacterId: {}, error: formatDowntimeError(error) };
  }

  const map: Record<string, CharacterDowntimeStateRecord> = {};
  for (const row of (data ?? []) as Record<string, unknown>[]) {
    const mapped = mapDowntimeStateRow(row, '', campaignId);
    if (mapped.characterId) map[mapped.characterId] = mapped;
  }
  return { statesByCharacterId: map };
}

export async function fetchCharacterDowntimeBundle(
  campaignId: string,
  characterId: string
): Promise<{
  state: CharacterDowntimeStateRecord;
  history: DowntimeActivityHistoryRecord[];
  submissions: RoleAbilitySubmissionRecord[];
  deferredPayments: FixerDeferredPaymentRecord[];
  superLuxuryLock: FixerSuperLuxuryLockRecord | null;
  gigBonuses: FixerGigBonusRecord[];
  error?: string;
}> {
  const empty = {
    state: createDefaultDowntimeState(campaignId, characterId),
    history: [],
    submissions: [],
    deferredPayments: [],
    superLuxuryLock: null,
    gigBonuses: [],
  };
  if (!isSupabaseConfigured || !supabase || !campaignId || !characterId) {
    return empty;
  }

  const [stateRes, histRes, subRes, defRes, luxRes, gigRes] = await Promise.all([
    fetchCharacterDowntimeState(campaignId, characterId),
    supabase
      .from('downtime_activity_history')
      .select('*')
      .eq('campaign_id', campaignId)
      .eq('character_id', characterId)
      .order('completed_at', { ascending: false })
      .limit(40),
    supabase
      .from('downtime_role_submissions')
      .select('*')
      .eq('campaign_id', campaignId)
      .eq('character_id', characterId)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('fixer_deferred_payments')
      .select('*')
      .eq('campaign_id', campaignId)
      .eq('character_id', characterId)
      .order('created_at', { ascending: false }),
    supabase
      .from('fixer_super_luxury_locks')
      .select('*')
      .eq('campaign_id', campaignId)
      .eq('character_id', characterId)
      .maybeSingle(),
    supabase
      .from('fixer_gig_bonuses')
      .select('*')
      .eq('campaign_id', campaignId)
      .eq('character_id', characterId)
      .order('created_at', { ascending: false }),
  ]);

  const firstErr =
    stateRes.error ||
    (histRes.error ? formatDowntimeError(histRes.error) : undefined) ||
    (subRes.error ? formatDowntimeError(subRes.error) : undefined);

  const luxRow = luxRes.data as Record<string, unknown> | null;
  const superLuxuryLock: FixerSuperLuxuryLockRecord | null = luxRow
    ? {
        characterId: String(luxRow.character_id ?? characterId),
        campaignId: String(luxRow.campaign_id ?? campaignId),
        lastPurchaseCycle: Number(luxRow.last_purchase_cycle ?? 0),
        unlockedAtCycle: Number(luxRow.unlocked_at_cycle ?? 0),
        itemName: String(luxRow.item_name ?? ''),
        purchasedAt: String(luxRow.purchased_at ?? ''),
      }
    : null;

  return {
    state: stateRes.state,
    history: ((histRes.data ?? []) as Record<string, unknown>[]).map(mapHistoryRow),
    submissions: ((subRes.data ?? []) as Record<string, unknown>[]).map(mapSubmissionRow),
    deferredPayments: ((defRes.data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: String(r.id ?? ''),
      campaignId: String(r.campaign_id ?? campaignId),
      characterId: String(r.character_id ?? characterId),
      itemId: typeof r.item_id === 'string' ? r.item_id : null,
      itemName: String(r.item_name ?? ''),
      quantity: Number(r.quantity ?? 1),
      totalAmount: Number(r.total_amount ?? 0),
      paidUpfront: Number(r.paid_upfront ?? 0),
      remainingAmount: Number(r.remaining_amount ?? 0),
      purchasedAtCycle: Number(r.purchased_at_cycle ?? 0),
      dueAtCycle: Number(r.due_at_cycle ?? 0),
      status: r.status === 'paid' ? 'paid' : 'pending',
      settledAt: typeof r.settled_at === 'string' ? r.settled_at : null,
      settledCycle: typeof r.settled_cycle === 'number' ? r.settled_cycle : null,
      createdAt: String(r.created_at ?? ''),
    })),
    superLuxuryLock,
    gigBonuses: ((gigRes.data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: String(r.id ?? ''),
      campaignId: String(r.campaign_id ?? campaignId),
      characterId: String(r.character_id ?? characterId),
      fixerRank: Number(r.fixer_rank ?? 1),
      bonusType: r.bonus_type === 'dangerous_gig_50' ? 'dangerous_gig_50' : 'gig_20',
      bonusPercent: Number(r.bonus_percent ?? 20),
      haggleRoll: Number(r.haggle_roll ?? 0),
      haggleTotal: Number(r.haggle_total ?? 0),
      targetDv: Number(r.target_dv ?? 17),
      status: (String(r.status ?? 'ready') as FixerGigBonusRecord['status']),
      cycleNumber: Number(r.cycle_number ?? 0),
      createdAt: String(r.created_at ?? ''),
    })),
    error: firstErr,
  };
}

export async function fetchGmDowntimeManagementBundle(campaignId: string): Promise<{
  statesByCharacterId: Record<string, CharacterDowntimeStateRecord>;
  submissions: RoleAbilitySubmissionRecord[];
  history: DowntimeActivityHistoryRecord[];
  notifications: GmDowntimeNotificationRecord[];
  deferredPayments: FixerDeferredPaymentRecord[];
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase || !campaignId) {
    return {
      statesByCharacterId: {},
      submissions: [],
      history: [],
      notifications: [],
      deferredPayments: [],
    };
  }

  const [statesRes, subRes, histRes, notifRes, defRes] = await Promise.all([
    fetchCampaignDowntimeStates(campaignId),
    supabase
      .from('downtime_role_submissions')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('created_at', { ascending: false })
      .limit(60),
    supabase
      .from('downtime_activity_history')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('completed_at', { ascending: false })
      .limit(100),
    supabase
      .from('gm_downtime_notifications')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('created_at', { ascending: false })
      .limit(80),
    supabase
      .from('fixer_deferred_payments')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('created_at', { ascending: false })
      .limit(80),
  ]);

  const firstErr =
    statesRes.error ||
    (subRes.error ? formatDowntimeError(subRes.error) : undefined) ||
    (histRes.error ? formatDowntimeError(histRes.error) : undefined) ||
    (notifRes.error ? formatDowntimeError(notifRes.error) : undefined);

  return {
    statesByCharacterId: statesRes.statesByCharacterId,
    submissions: ((subRes.data ?? []) as Record<string, unknown>[]).map(mapSubmissionRow),
    history: ((histRes.data ?? []) as Record<string, unknown>[]).map(mapHistoryRow),
    notifications: ((notifRes.data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: String(r.id ?? ''),
      campaignId: String(r.campaign_id ?? campaignId),
      characterId: String(r.character_id ?? ''),
      characterName: String(r.character_name ?? 'Operative'),
      activityType: String(r.activity_type ?? ''),
      message: String(r.message ?? ''),
      historyId: typeof r.history_id === 'string' ? r.history_id : null,
      submissionId: typeof r.submission_id === 'string' ? r.submission_id : null,
      isDismissed: Boolean(r.is_dismissed),
      dismissedBy: typeof r.dismissed_by === 'string' ? r.dismissed_by : null,
      dismissedAt: typeof r.dismissed_at === 'string' ? r.dismissed_at : null,
      createdAt: String(r.created_at ?? ''),
    })),
    deferredPayments: ((defRes.data ?? []) as Record<string, unknown>[]).map((r) => ({
      id: String(r.id ?? ''),
      campaignId: String(r.campaign_id ?? campaignId),
      characterId: String(r.character_id ?? ''),
      itemId: typeof r.item_id === 'string' ? r.item_id : null,
      itemName: String(r.item_name ?? ''),
      quantity: Number(r.quantity ?? 1),
      totalAmount: Number(r.total_amount ?? 0),
      paidUpfront: Number(r.paid_upfront ?? 0),
      remainingAmount: Number(r.remaining_amount ?? 0),
      purchasedAtCycle: Number(r.purchased_at_cycle ?? 0),
      dueAtCycle: Number(r.due_at_cycle ?? 0),
      status: r.status === 'paid' ? 'paid' : 'pending',
      settledAt: typeof r.settled_at === 'string' ? r.settled_at : null,
      settledCycle: typeof r.settled_cycle === 'number' ? r.settled_cycle : null,
      createdAt: String(r.created_at ?? ''),
    })),
    error: firstErr,
  };
}

export async function performDowntimeHustleRpc(
  campaignId: string,
  characterId: string
): Promise<HustleExecutionResult> {
  const fail = (error: string): HustleExecutionResult => ({
    success: false,
    characterId,
    characterName: '',
    roleSnapshot: '',
    rankSnapshot: 1,
    rankBand: '1-4',
    diceFormula: '1d6',
    roll: 1,
    outcomeDescription: '',
    payoutEb: 0,
    previousCash: 0,
    newCash: 0,
    historyId: '',
    error,
  });

  if (!isSupabaseConfigured || !supabase) return fail('Supabase client is not configured.');

  const { data, error } = await supabase.rpc('perform_downtime_hustle', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
  });

  if (error) return fail(formatDowntimeError(error));

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    characterId: String(rec.character_id ?? characterId),
    characterName: String(rec.character_name ?? ''),
    roleSnapshot: String(rec.role_snapshot ?? ''),
    rankSnapshot: Number(rec.rank_snapshot ?? 1),
    rankBand: (String(rec.rank_band ?? '1-4') as HustleExecutionResult['rankBand']),
    diceFormula: String(rec.dice_formula ?? '1d6'),
    roll: Number(rec.roll ?? 1),
    outcomeDescription: String(rec.outcome_description ?? ''),
    payoutEb: Number(rec.payout_eb ?? 0),
    previousCash: Number(rec.previous_cash ?? 0),
    newCash: Number(rec.new_cash ?? 0),
    historyId: String(rec.history_id ?? ''),
  };
}

export async function submitDowntimeRoleAbilityRpc(params: {
  campaignId: string;
  characterId: string;
  workDescription: string;
  additionalNotes?: string;
}): Promise<{ success: boolean; submissionId?: string; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('submit_downtime_role_ability', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_work_description: params.workDescription,
    p_additional_notes: params.additionalNotes ?? '',
  });

  if (error) return { success: false, error: formatDowntimeError(error) };

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    submissionId: typeof rec.submission_id === 'string' ? rec.submission_id : undefined,
  };
}

export async function reviseDowntimeRoleSubmissionRpc(params: {
  campaignId: string;
  submissionId: string;
  workDescription: string;
  additionalNotes?: string;
}): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { error } = await supabase.rpc('revise_downtime_role_submission', {
    p_campaign_id: params.campaignId,
    p_submission_id: params.submissionId,
    p_work_description: params.workDescription,
    p_additional_notes: params.additionalNotes ?? '',
  });

  if (error) return { success: false, error: formatDowntimeError(error) };
  return { success: true };
}

export async function gmReviewDowntimeSubmissionRpc(params: {
  campaignId: string;
  submissionId: string;
  decision: 'approved' | 'rejected' | 'changes_requested';
  gmResponse?: string;
}): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { error } = await supabase.rpc('gm_review_downtime_submission', {
    p_campaign_id: params.campaignId,
    p_submission_id: params.submissionId,
    p_decision: params.decision,
    p_gm_response: params.gmResponse ?? '',
  });

  if (error) return { success: false, error: formatDowntimeError(error) };
  return { success: true };
}

export async function checkoutFixerMarketplaceRpc(params: {
  campaignId: string;
  characterId: string;
  cart: FixerCartLineInput[];
  useHaggle: boolean;
  useDeferred: boolean;
}): Promise<FixerCheckoutResult> {
  const fail = (error: string): FixerCheckoutResult => ({
    success: false,
    characterId: params.characterId,
    characterName: '',
    fixerRank: 1,
    haggleAttempted: params.useHaggle,
    haggleResults: [],
    totalBaseCost: 0,
    finalCost: 0,
    paidUpfront: 0,
    deferredAmount: 0,
    previousCash: 0,
    newCash: 0,
    historyId: '',
    error,
  });

  if (!isSupabaseConfigured || !supabase) return fail('Supabase client is not configured.');

  const { data, error } = await supabase.rpc('checkout_fixer_marketplace', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_cart: params.cart,
    p_use_haggle: params.useHaggle,
    p_use_deferred: params.useDeferred,
  });

  if (error) return fail(formatDowntimeError(error));

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    characterId: String(rec.character_id ?? params.characterId),
    characterName: String(rec.character_name ?? ''),
    fixerRank: Number(rec.fixer_rank ?? 1),
    haggleAttempted: Boolean(rec.haggle_attempted),
    haggleResults: Array.isArray(rec.haggle_results)
      ? (rec.haggle_results as FixerCheckoutResult['haggleResults'])
      : [],
    totalBaseCost: Number(rec.total_base_cost ?? 0),
    finalCost: Number(rec.final_cost ?? 0),
    paidUpfront: Number(rec.paid_upfront ?? 0),
    deferredAmount: Number(rec.deferred_amount ?? 0),
    previousCash: Number(rec.previous_cash ?? 0),
    newCash: Number(rec.new_cash ?? 0),
    historyId: String(rec.history_id ?? ''),
  };
}

export async function performFixerGigHaggleRpc(
  campaignId: string,
  characterId: string
): Promise<{
  success: boolean;
  haggleSucceeded?: boolean;
  roll?: number;
  modifier?: number;
  total?: number;
  dv?: number;
  bonusPercent?: number;
  summary?: string;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('perform_fixer_gig_haggle', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
  });

  if (error) return { success: false, error: formatDowntimeError(error) };

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    haggleSucceeded: Boolean(rec.haggle_succeeded),
    roll: Number(rec.roll ?? 0),
    modifier: Number(rec.modifier ?? 0),
    total: Number(rec.total ?? 0),
    dv: Number(rec.dv ?? 17),
    bonusPercent: Number(rec.bonus_percent ?? 0),
    summary: typeof rec.summary === 'string' ? rec.summary : undefined,
  };
}

export async function enterCyberneticsDowntimeRpc(
  campaignId: string,
  characterId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { error } = await supabase.rpc('enter_cybernetics_downtime', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
  });

  if (error) return { success: false, error: formatDowntimeError(error) };
  return { success: true };
}

export async function finishOrCancelCyberneticsDowntimeRpc(
  campaignId: string,
  characterId: string,
  mode: 'finish' | 'cancel'
): Promise<{ success: boolean; status?: DowntimeStatus; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('finish_or_cancel_cybernetics_downtime', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
    p_mode: mode,
  });

  if (error) return { success: false, error: formatDowntimeError(error) };
  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    status: (String(rec.status ?? 'locked') as DowntimeStatus),
  };
}

export async function performDowntimeTherapyRpc(
  campaignId: string,
  characterId: string,
  therapyType: TherapyType
): Promise<TherapyExecutionResult> {
  const fail = (error: string): TherapyExecutionResult => ({
    success: false,
    characterId,
    characterName: '',
    therapyType,
    costEb: therapyType === 'extreme' ? 1000 : 500,
    diceFormula: therapyType === 'extreme' ? '4D6' : '2D6',
    diceRolls: [],
    rolledRecovery: 0,
    appliedRecovery: 0,
    humanityBefore: 0,
    humanityAfter: 0,
    effectiveMaxHumanity: 0,
    previousCash: 0,
    newCash: 0,
    historyId: '',
    error,
  });

  if (!isSupabaseConfigured || !supabase) return fail('Supabase client is not configured.');

  const { data, error } = await supabase.rpc('perform_downtime_therapy', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
    p_therapy_type: therapyType,
  });

  if (error) return fail(formatDowntimeError(error));

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    characterId: String(rec.character_id ?? characterId),
    characterName: String(rec.character_name ?? ''),
    therapyType: (String(rec.therapy_type ?? therapyType) as TherapyType),
    costEb: Number(rec.cost_eb ?? 500),
    diceFormula: String(rec.dice_formula ?? '2D6'),
    diceRolls: Array.isArray(rec.dice_rolls) ? (rec.dice_rolls as number[]) : [],
    rolledRecovery: Number(rec.rolled_recovery ?? 0),
    appliedRecovery: Number(rec.applied_recovery ?? 0),
    humanityBefore: Number(rec.humanity_before ?? 0),
    humanityAfter: Number(rec.humanity_after ?? 0),
    effectiveMaxHumanity: Number(rec.effective_max_humanity ?? 0),
    previousCash: Number(rec.previous_cash ?? 0),
    newCash: Number(rec.new_cash ?? 0),
    historyId: String(rec.history_id ?? ''),
  };
}

export async function gmSetDowntimeStatusRpc(
  campaignId: string,
  characterIds: string[],
  newStatus: 'available' | 'locked'
): Promise<{
  success: boolean;
  affectedCount?: number;
  settledDeferredCount?: number;
  settledDeferredTotal?: number;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('gm_set_downtime_status', {
    p_campaign_id: campaignId,
    p_character_ids: characterIds,
    p_new_status: newStatus,
  });

  if (error) return { success: false, error: formatDowntimeError(error) };

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    affectedCount: Number(rec.affected_count ?? 0),
    settledDeferredCount: Number(rec.settled_deferred_count ?? 0),
    settledDeferredTotal: Number(rec.settled_deferred_total ?? 0),
  };
}

export async function gmBulkSetAllDowntimeStatusRpc(
  campaignId: string,
  newStatus: 'available' | 'locked'
): Promise<{
  success: boolean;
  affectedCount?: number;
  settledDeferredCount?: number;
  settledDeferredTotal?: number;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('gm_bulk_set_all_downtime_status', {
    p_campaign_id: campaignId,
    p_new_status: newStatus,
  });

  if (error) return { success: false, error: formatDowntimeError(error) };

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    affectedCount: Number(rec.affected_count ?? 0),
    settledDeferredCount: Number(rec.settled_deferred_count ?? 0),
    settledDeferredTotal: Number(rec.settled_deferred_total ?? 0),
  };
}

export async function gmDismissDowntimeNotificationRpc(
  campaignId: string,
  notificationId?: string | null
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { error } = await supabase.rpc('gm_dismiss_downtime_notification', {
    p_campaign_id: campaignId,
    p_notification_id: notificationId ?? null,
  });

  if (error) return { success: false, error: formatDowntimeError(error) };
  return { success: true };
}
