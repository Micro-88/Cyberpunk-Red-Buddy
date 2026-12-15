import { supabase, isSupabaseConfigured } from '../supabaseClient';
import {
  invalidateCharacterCaches,
  invalidateCurrencyCaches,
  invalidateDowntimeCaches,
} from '../cache/cacheInvalidation';

export interface CharacterHealingStateRecord {
  characterId: string;
  campaignId: string;
  isStabilized: boolean;
  pushedSelf: boolean;
  accumulatedRestDays: number;
  totalHpRecovered: number;
  lastCycleProcessed: number;
  lastHealingSummary: string;
  updatedAt: string | null;
}

export interface CharacterCriticalInjuryRecord {
  id: string;
  campaignId: string;
  characterId: string;
  injuryName: string;
  severity: string;
  treatmentStatus: string;
  requiredTreatment: string;
  recoveryStatus: string;
  isResolved: boolean;
  resolvedAt: string | null;
  notes: string;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface GmCurrencyTransactionRecord {
  id: string;
  campaignId: string;
  characterId: string;
  gmUserId: string | null;
  previousBalance: number;
  adjustmentAmount: number;
  newBalance: number;
  actionType: 'add' | 'deduct';
  reason: string;
  createdAt: string | null;
}

export interface CampaignAuditLogRecord {
  id: string;
  campaignId: string;
  characterId: string | null;
  actorUserId: string | null;
  actorRole: 'gm' | 'player' | 'system';
  auditDomain: 'currency' | 'healing' | 'critical_injury' | 'item_distribution' | 'quickchange';
  actionType: string;
  summary: string;
  details: Record<string, unknown>;
  createdAt: string | null;
}

function formatOpsError(error: { code?: string; message?: string } | null | undefined, fallback: string): string {
  const msg = error?.message || fallback;
  const lower = msg.toLowerCase();
  if (error?.code === '42501' || lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Permission denied by campaign security policy (RLS).';
  }
  if (lower.includes('could not find the table') || lower.includes('could not find the function')) {
    return 'Healing/Currency migration is not installed yet. Run backend/database/downtime_healing_quickchange_currency_migration.sql in Supabase SQL Editor.';
  }
  return msg;
}

function mapHealingRow(row: Record<string, unknown>): CharacterHealingStateRecord {
  return {
    characterId: String(row.character_id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    isStabilized: Boolean(row.is_stabilized),
    pushedSelf: Boolean(row.pushed_self),
    accumulatedRestDays: Number(row.accumulated_rest_days ?? 0),
    totalHpRecovered: Number(row.total_hp_recovered ?? 0),
    lastCycleProcessed: Number(row.last_cycle_processed ?? 0),
    lastHealingSummary: String(row.last_healing_summary ?? ''),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

function mapInjuryRow(row: Record<string, unknown>): CharacterCriticalInjuryRecord {
  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    characterId: String(row.character_id ?? ''),
    injuryName: String(row.injury_name ?? ''),
    severity: String(row.severity ?? 'Major'),
    treatmentStatus: String(row.treatment_status ?? 'Untreated'),
    requiredTreatment: String(row.required_treatment ?? 'Paramedic / Surgery'),
    recoveryStatus: String(row.recovery_status ?? 'Active'),
    isResolved: Boolean(row.is_resolved),
    resolvedAt: typeof row.resolved_at === 'string' ? row.resolved_at : null,
    notes: String(row.notes ?? ''),
    createdAt: typeof row.created_at === 'string' ? row.created_at : null,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

function mapCurrencyTxRow(row: Record<string, unknown>): GmCurrencyTransactionRecord {
  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    characterId: String(row.character_id ?? ''),
    gmUserId: typeof row.gm_user_id === 'string' ? row.gm_user_id : null,
    previousBalance: Number(row.previous_balance ?? 0),
    adjustmentAmount: Number(row.adjustment_amount ?? 0),
    newBalance: Number(row.new_balance ?? 0),
    actionType: row.action_type === 'deduct' ? 'deduct' : 'add',
    reason: String(row.reason ?? ''),
    createdAt: typeof row.created_at === 'string' ? row.created_at : null,
  };
}

function mapAuditRow(row: Record<string, unknown>): CampaignAuditLogRecord {
  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    characterId: typeof row.character_id === 'string' ? row.character_id : null,
    actorUserId: typeof row.actor_user_id === 'string' ? row.actor_user_id : null,
    actorRole:
      row.actor_role === 'player' ? 'player' : row.actor_role === 'system' ? 'system' : 'gm',
    auditDomain: String(row.audit_domain ?? 'currency') as CampaignAuditLogRecord['auditDomain'],
    actionType: String(row.action_type ?? ''),
    summary: String(row.summary ?? ''),
    details:
      row.details && typeof row.details === 'object' && !Array.isArray(row.details)
        ? (row.details as Record<string, unknown>)
        : {},
    createdAt: typeof row.created_at === 'string' ? row.created_at : null,
  };
}

export async function fetchCharacterHealthBundle(
  campaignId: string,
  characterId: string
): Promise<{
  healingState: CharacterHealingStateRecord | null;
  injuries: CharacterCriticalInjuryRecord[];
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase || !campaignId || !characterId) {
    return { healingState: null, injuries: [] };
  }

  const ensureRes = await supabase.rpc('ensure_character_healing_state', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
  });

  if (ensureRes.error) {
    return {
      healingState: null,
      injuries: [],
      error: formatOpsError(ensureRes.error, 'Unable to initialize character healing state.'),
    };
  }

  const injRes = await supabase
    .from('character_critical_injuries')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('character_id', characterId)
    .order('is_resolved', { ascending: true })
    .order('created_at', { ascending: false });

  return {
    healingState: ensureRes.data ? mapHealingRow(ensureRes.data as Record<string, unknown>) : null,
    injuries: ((injRes.data ?? []) as Record<string, unknown>[]).map(mapInjuryRow),
    error: injRes.error ? formatOpsError(injRes.error, 'Unable to load critical injuries.') : undefined,
  };
}

export async function fetchCampaignHealingStates(
  campaignId: string
): Promise<{ statesByCharId: Record<string, CharacterHealingStateRecord>; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !campaignId) {
    return { statesByCharId: {} };
  }
  const { data, error } = await supabase
    .from('character_healing_states')
    .select('*')
    .eq('campaign_id', campaignId);
  if (error) {
    return { statesByCharId: {}, error: formatOpsError(error, 'Unable to load campaign healing states.') };
  }
  const map: Record<string, CharacterHealingStateRecord> = {};
  for (const row of (data ?? []) as Record<string, unknown>[]) {
    const mapped = mapHealingRow(row);
    map[mapped.characterId] = mapped;
  }
  return { statesByCharId: map };
}

export async function gmUpdateCharacterHealingStateRpc(params: {
  campaignId: string;
  characterId: string;
  currentHp?: number | null;
  isStabilized?: boolean | null;
  pushedSelf?: boolean | null;
  accumulatedRestDays?: number | null;
  overrideReason?: string;
}): Promise<{ success: boolean; error?: string }> {
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' };
  const { error } = await supabase.rpc('gm_update_character_healing_state', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_current_hp: params.currentHp ?? null,
    p_is_stabilized: params.isStabilized ?? null,
    p_pushed_self: params.pushedSelf ?? null,
    p_accumulated_rest_days: params.accumulatedRestDays ?? null,
    p_override_reason: params.overrideReason ?? '',
  });
  if (error) return { success: false, error: formatOpsError(error, 'Failed updating healing state.') };
  await invalidateCharacterCaches(params.campaignId, params.characterId);
  return { success: true };
}

export async function gmApplyNaturalHealingDaysRpc(params: {
  campaignId: string;
  characterIds: string[];
  totalDays: number;
  nonRestDaysByChar?: Record<string, number>;
  pushedCharIds?: string[];
  reason?: string;
}): Promise<{
  success: boolean;
  results?: Array<{
    characterId: string;
    characterName: string;
    eligibleRestDays: number;
    hpRecovered: number;
    newHp: number;
    maxHp: number;
    message: string;
  }>;
  error?: string;
}> {
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' };
  const { data, error } = await supabase.rpc('gm_apply_natural_healing_days', {
    p_campaign_id: params.campaignId,
    p_character_ids: params.characterIds,
    p_total_days: Math.max(0, Math.floor(params.totalDays)),
    p_non_rest_days_by_char: params.nonRestDaysByChar ?? {},
    p_pushed_char_ids: params.pushedCharIds ?? [],
    p_reason: params.reason ?? '',
  });
  if (error) return { success: false, error: formatOpsError(error, 'Failed processing natural healing.') };

  const obj = (data ?? {}) as Record<string, unknown>;
  await invalidateDowntimeCaches(params.campaignId);
  await invalidateCharacterCaches(params.campaignId);
  const rawResults = Array.isArray(obj.results) ? obj.results : [];
  return {
    success: true,
    results: rawResults.map((r) => {
      const rec = (r ?? {}) as Record<string, unknown>;
      return {
        characterId: String(rec.character_id ?? ''),
        characterName: String(rec.character_name ?? ''),
        eligibleRestDays: Number(rec.eligible_rest_days ?? 0),
        hpRecovered: Number(rec.hp_recovered ?? 0),
        newHp: Number(rec.new_hp ?? 0),
        maxHp: Number(rec.max_hp ?? 0),
        message: String(rec.message ?? ''),
      };
    }),
  };
}

export async function gmUpsertCriticalInjuryRpc(params: {
  campaignId: string;
  characterId: string;
  injuryId?: string | null;
  injuryName?: string;
  severity?: string;
  treatmentStatus?: string;
  requiredTreatment?: string;
  recoveryStatus?: string;
  isResolved?: boolean;
  notes?: string;
}): Promise<{ success: boolean; error?: string }> {
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' };
  const { error } = await supabase.rpc('gm_upsert_character_critical_injury', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_injury_id: params.injuryId ?? null,
    p_injury_name: params.injuryName ?? '',
    p_severity: params.severity ?? 'Major',
    p_treatment_status: params.treatmentStatus ?? 'Untreated',
    p_required_treatment: params.requiredTreatment ?? 'Paramedic / Surgery',
    p_recovery_status: params.recoveryStatus ?? 'Active',
    p_is_resolved: params.isResolved ?? false,
    p_notes: params.notes ?? '',
  });
  if (error) return { success: false, error: formatOpsError(error, 'Failed saving critical injury.') };
  await invalidateCharacterCaches(params.campaignId, params.characterId);
  return { success: true };
}

export async function gmAdjustCharacterEbRpc(params: {
  campaignId: string;
  characterId: string;
  action: 'add' | 'deduct';
  amount: number;
  reason?: string;
}): Promise<{
  success: boolean;
  previousBalance?: number;
  newBalance?: number;
  error?: string;
}> {
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' };
  const { data, error } = await supabase.rpc('gm_adjust_character_eb', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_action: params.action,
    p_amount: Math.floor(params.amount),
    p_reason: params.reason ?? '',
  });
  if (error) return { success: false, error: formatOpsError(error, 'Failed adjusting Eurobucks.') };
  const rec = (data ?? {}) as Record<string, unknown>;
  await invalidateCurrencyCaches(params.campaignId, params.characterId);
  return {
    success: true,
    previousBalance: Number(rec.previous_balance ?? 0),
    newBalance: Number(rec.new_balance ?? 0),
  };
}

export async function fetchGmCurrencyTransactions(
  campaignId: string,
  characterId?: string | null
): Promise<{ transactions: GmCurrencyTransactionRecord[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !campaignId) {
    return { transactions: [] };
  }
  let query = supabase
    .from('gm_currency_transactions')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: false })
    .limit(60);
  if (characterId) {
    query = query.eq('character_id', characterId);
  }
  const { data, error } = await query;
  if (error) {
    return {
      transactions: [],
      error: formatOpsError(error, 'Unable to load Eurobuck transaction history.'),
    };
  }
  return { transactions: ((data ?? []) as Record<string, unknown>[]).map(mapCurrencyTxRow) };
}

export async function fetchCampaignAuditLogs(
  campaignId: string,
  domain?: CampaignAuditLogRecord['auditDomain'],
  characterId?: string | null
): Promise<{ logs: CampaignAuditLogRecord[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !campaignId) {
    return { logs: [] };
  }
  let query = supabase
    .from('campaign_audit_logs')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: false })
    .limit(80);
  if (domain) query = query.eq('audit_domain', domain);
  if (characterId) query = query.eq('character_id', characterId);
  const { data, error } = await query;
  if (error) return { logs: [], error: formatOpsError(error, 'Unable to load audit logs.') };
  return { logs: ((data ?? []) as Record<string, unknown>[]).map(mapAuditRow) };
}
