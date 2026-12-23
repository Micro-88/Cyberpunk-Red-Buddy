import { supabase, isSupabaseConfigured } from '../supabaseClient';
import {
  CampaignTraumaTeamPlan,
  CharacterTraumaTeamSubscription,
  TraumaTeamNotificationRecord,
  TraumaTeamPlanInput,
  TraumaTeamSubscriptionStatus,
} from '../../frontend/types/traumaTeam';
import { buildFallbackPlansForCampaign } from '../../frontend/utils/traumaTeamRules';

function formatTraumaError(error: { code?: string; message?: string }): string {
  const msg = error.message || 'Trauma Team operation failed.';
  const lower = msg.toLowerCase();
  if (lower.includes('could not find the table') || lower.includes('could not find the function')) {
    return 'Trauma Team database tables/RPCs are not installed yet. Apply supabase/migrations/20261222000000_baseline.sql in Supabase SQL Editor.';
  }
  return msg;
}

function mapPlanRow(row: Record<string, unknown>, fallbackCampaignId: string): CampaignTraumaTeamPlan {
  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? fallbackCampaignId),
    planKey: String(row.plan_key ?? 'silver'),
    name: String(row.name ?? 'Trauma Team Plan'),
    monthlyPriceEb: Number(row.monthly_price_eb ?? 500),
    responseTime: String(row.response_time ?? ''),
    benefitsText: String(row.benefits_text ?? ''),
    summary: String(row.summary ?? ''),
    sortOrder: Number(row.sort_order ?? 1),
    isActive: row.is_active !== false,
  };
}

function mapSubscriptionRow(row: Record<string, unknown>): CharacterTraumaTeamSubscription {
  const rawStatus = String(row.status ?? 'canceled').toLowerCase();
  const status: TraumaTeamSubscriptionStatus =
    rawStatus === 'active' ||
    rawStatus === 'company_sponsored' ||
    rawStatus === 'payment_failed' ||
    rawStatus === 'canceled'
      ? (rawStatus as TraumaTeamSubscriptionStatus)
      : 'canceled';

  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    characterId: String(row.character_id ?? ''),
    planKey: String(row.plan_key ?? ''),
    planName: String(row.plan_name ?? ''),
    status,
    monthlyPriceSnapshot: Number(row.monthly_price_snapshot ?? 0),
    isCompanySponsored: Boolean(row.is_company_sponsored),
    sponsoredReason: typeof row.sponsored_reason === 'string' ? row.sponsored_reason : null,
    startCycle: Number(row.start_cycle ?? 0),
    nextBillingCycle: Number(row.next_billing_cycle ?? 4),
    lastBilledCycle: typeof row.last_billed_cycle === 'number' ? row.last_billed_cycle : null,
    lastBillingResult: typeof row.last_billing_result === 'string' ? row.last_billing_result : null,
    lastNotificationMessage:
      typeof row.last_notification_message === 'string' ? row.last_notification_message : null,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

export async function fetchCharacterTraumaTeamSubscription(
  campaignId: string,
  characterId: string
): Promise<{ subscription: CharacterTraumaTeamSubscription | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !campaignId || !characterId) {
    return { subscription: null };
  }

  const { data, error } = await supabase
    .from('character_trauma_team_subscriptions')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('character_id', characterId)
    .maybeSingle();

  if (error) {
    return { subscription: null, error: formatTraumaError(error) };
  }

  return {
    subscription: data ? mapSubscriptionRow(data as Record<string, unknown>) : null,
  };
}

function mapNotificationRow(row: Record<string, unknown>): TraumaTeamNotificationRecord {
  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    characterId: String(row.character_id ?? ''),
    characterName: String(row.character_name ?? 'Operative'),
    notificationType: (String(row.notification_type ?? 'billing_paid') as TraumaTeamNotificationRecord['notificationType']),
    message: String(row.message ?? ''),
    cycleNumber: Number(row.cycle_number ?? 0),
    isRead: Boolean(row.is_read),
    createdAt: String(row.created_at ?? ''),
  };
}

export async function fetchTraumaTeamBundle(
  campaignId: string,
  characterId: string | null
): Promise<{
  plans: CampaignTraumaTeamPlan[];
  subscription: CharacterTraumaTeamSubscription | null;
  notifications: TraumaTeamNotificationRecord[];
  currentCycle: number;
  migrationPending?: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase || !campaignId) {
    return {
      plans: buildFallbackPlansForCampaign(campaignId || 'local'),
      subscription: null,
      notifications: [],
      currentCycle: 0,
    };
  }

  const [plansRes, subRes, notifRes, dtRes] = await Promise.all([
    supabase
      .from('campaign_trauma_team_plans')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('sort_order', { ascending: true }),
    characterId
      ? supabase
          .from('character_trauma_team_subscriptions')
          .select('*')
          .eq('campaign_id', campaignId)
          .eq('character_id', characterId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    characterId
      ? supabase
          .from('trauma_team_notifications')
          .select('*')
          .eq('campaign_id', campaignId)
          .eq('character_id', characterId)
          .order('created_at', { ascending: false })
          .limit(20)
      : Promise.resolve({ data: [], error: null }),
    characterId
      ? supabase
          .from('character_downtime_states')
          .select('cycle_number')
          .eq('character_id', characterId)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (plansRes.error) {
    const isPending = Boolean(
      plansRes.error.message?.toLowerCase().includes('could not find the table') ||
        plansRes.error.message?.toLowerCase().includes('does not exist')
    );
    return {
      plans: buildFallbackPlansForCampaign(campaignId),
      subscription: null,
      notifications: [],
      currentCycle: 0,
      migrationPending: isPending,
      error: isPending ? undefined : formatTraumaError(plansRes.error),
    };
  }

  let plans = ((plansRes.data ?? []) as Record<string, unknown>[]).map((r) =>
    mapPlanRow(r, campaignId)
  );
  if (plans.length === 0) {
    // Seed campaign defaults lazily via RPC or show local defaults until GM edits
    const { data: seedRes } = await supabase.rpc('ensure_campaign_trauma_team_plans', {
      p_campaign_id: campaignId,
    });
    if (Array.isArray(seedRes)) {
      plans = (seedRes as Record<string, unknown>[]).map((r) => mapPlanRow(r, campaignId));
    }
    if (plans.length === 0) {
      plans = buildFallbackPlansForCampaign(campaignId);
    }
  }

  return {
    plans,
    subscription:
      subRes.data && typeof subRes.data === 'object'
        ? mapSubscriptionRow(subRes.data as Record<string, unknown>)
        : null,
    notifications: ((notifRes.data ?? []) as Record<string, unknown>[]).map(mapNotificationRow),
    currentCycle: Number((dtRes.data as { cycle_number?: number } | null)?.cycle_number ?? 0),
  };
}

export async function purchaseTraumaTeamSubscriptionRpc(
  campaignId: string,
  characterId: string,
  planKey: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  const { data, error } = await supabase.rpc('purchase_trauma_team_subscription', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
    p_plan_key: planKey,
  });
  if (error) return { success: false, error: formatTraumaError(error) };
  if (data && typeof data === 'object' && (data as Record<string, unknown>).error) {
    return { success: false, error: String((data as Record<string, unknown>).error) };
  }
  return { success: true };
}

export async function cancelTraumaTeamSubscriptionRpc(
  campaignId: string,
  characterId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  const { error } = await supabase.rpc('cancel_trauma_team_subscription', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
  });
  if (error) return { success: false, error: formatTraumaError(error) };
  return { success: true };
}

export async function syncExecTraumaTeamCoverageRpc(
  campaignId: string,
  characterId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  const { error } = await supabase.rpc('sync_exec_trauma_team_coverage', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
  });
  if (error) return { success: false, error: formatTraumaError(error) };
  return { success: true };
}

export async function saveCampaignTraumaTeamPlanRpc(
  campaignId: string,
  input: TraumaTeamPlanInput
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  const { error } = await supabase.rpc('upsert_campaign_trauma_team_plan', {
    p_campaign_id: campaignId,
    p_plan_key: input.planKey.trim().toLowerCase(),
    p_name: input.name.trim(),
    p_monthly_price_eb: Math.max(0, Math.round(input.monthlyPriceEb)),
    p_response_time: input.responseTime.trim(),
    p_benefits_text: input.benefitsText.trim(),
    p_summary: input.summary.trim(),
    p_sort_order: Math.max(1, Math.round(input.sortOrder || 1)),
    p_is_active: input.isActive,
  });
  if (error) return { success: false, error: formatTraumaError(error) };
  return { success: true };
}
