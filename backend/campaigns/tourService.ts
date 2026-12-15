import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { CampaignRole } from '../../frontend/types/campaign';

export interface CampaignTourProgressRecord {
  exists: boolean;
  campaignId: string;
  userId: string;
  roleType: CampaignRole;
  currentStep: number;
  completedSteps: number[];
  isCompleted: boolean;
  skipped: boolean;
  completedAt: string | null;
}

const TOUR_LOCAL_PREFIX = 'cpr_campaign_tour_v1_';

function tourLocalKey(campaignId: string, userId: string, roleType: CampaignRole): string {
  return `${TOUR_LOCAL_PREFIX}${userId}_${campaignId}_${roleType}`;
}

function readLocalTourMirror(
  campaignId: string,
  userId: string,
  roleType: CampaignRole
): CampaignTourProgressRecord | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(tourLocalKey(campaignId, userId, roleType));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CampaignTourProgressRecord>;
    return {
      exists: Boolean(parsed.exists),
      campaignId,
      userId,
      roleType,
      currentStep: Math.max(0, Number(parsed.currentStep ?? 0)),
      completedSteps: Array.isArray(parsed.completedSteps) ? parsed.completedSteps.map(Number) : [],
      isCompleted: Boolean(parsed.isCompleted),
      skipped: Boolean(parsed.skipped),
      completedAt: typeof parsed.completedAt === 'string' ? parsed.completedAt : null,
    };
  } catch {
    return null;
  }
}

function writeLocalTourMirror(record: CampaignTourProgressRecord): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(
      tourLocalKey(record.campaignId, record.userId, record.roleType),
      JSON.stringify(record)
    );
  } catch {
    // Ignore storage quota errors
  }
}

function mapTourRpcPayload(
  raw: unknown,
  campaignId: string,
  userId: string,
  roleType: CampaignRole
): CampaignTourProgressRecord {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const isDone = Boolean(obj.is_completed) || Boolean(obj.skipped);
  return {
    exists: Boolean(obj.exists),
    campaignId,
    userId,
    roleType,
    currentStep: Math.max(0, Number(obj.current_step ?? 0)),
    completedSteps: Array.isArray(obj.completed_steps) ? obj.completed_steps.map(Number) : [],
    isCompleted: isDone,
    skipped: Boolean(obj.skipped),
    completedAt: typeof obj.completed_at === 'string' ? obj.completed_at : null,
  };
}

export async function fetchCampaignTourProgress(
  campaignId: string,
  userId: string,
  roleType: CampaignRole
): Promise<CampaignTourProgressRecord> {
  const fallback: CampaignTourProgressRecord = readLocalTourMirror(campaignId, userId, roleType) ?? {
    exists: false,
    campaignId,
    userId,
    roleType,
    currentStep: 0,
    completedSteps: [],
    isCompleted: false,
    skipped: false,
    completedAt: null,
  };

  if (!isSupabaseConfigured || !supabase || !campaignId || !userId) {
    return fallback;
  }

  const { data, error } = await supabase.rpc('get_campaign_tour_progress', {
    p_campaign_id: campaignId,
    p_role_type: roleType,
  });

  if (error) {
    // Graceful fallback if migration isn't executed yet
    return fallback;
  }

  const mapped = mapTourRpcPayload(data, campaignId, userId, roleType);
  // If remote says fresh but local had completion (e.g. saved offline before migration), honor completed state
  if (!mapped.exists && fallback.exists && fallback.isCompleted) {
    return fallback;
  }
  writeLocalTourMirror(mapped);
  return mapped;
}

export async function saveCampaignTourProgressRpc(params: {
  campaignId: string;
  userId: string;
  roleType: CampaignRole;
  currentStep: number;
  completedStep?: number | null;
  isCompleted?: boolean;
  skipped?: boolean;
}): Promise<CampaignTourProgressRecord> {
  const localCurrent = readLocalTourMirror(params.campaignId, params.userId, params.roleType);
  const completedSet = new Set<number>(localCurrent?.completedSteps ?? []);
  if (typeof params.completedStep === 'number') completedSet.add(params.completedStep);
  const isCompleted = Boolean(params.isCompleted || params.skipped);

  const localNext: CampaignTourProgressRecord = {
    exists: true,
    campaignId: params.campaignId,
    userId: params.userId,
    roleType: params.roleType,
    currentStep: Math.max(0, params.currentStep),
    completedSteps: Array.from(completedSet).sort((a, b) => a - b),
    isCompleted,
    skipped: Boolean(params.skipped),
    completedAt: isCompleted ? new Date().toISOString() : null,
  };
  writeLocalTourMirror(localNext);

  if (!isSupabaseConfigured || !supabase) {
    return localNext;
  }

  const { data, error } = await supabase.rpc('save_campaign_tour_progress', {
    p_campaign_id: params.campaignId,
    p_role_type: params.roleType,
    p_current_step: Math.max(0, params.currentStep),
    p_completed_step: typeof params.completedStep === 'number' ? params.completedStep : null,
    p_is_completed: isCompleted,
    p_skipped: Boolean(params.skipped),
  });

  if (error) {
    return localNext;
  }

  const mapped = mapTourRpcPayload(data, params.campaignId, params.userId, params.roleType);
  writeLocalTourMirror(mapped);
  return mapped;
}

export async function resetCampaignTourProgressRpc(
  campaignId: string,
  userId: string,
  roleType: CampaignRole
): Promise<CampaignTourProgressRecord> {
  const resetLocal: CampaignTourProgressRecord = {
    exists: true,
    campaignId,
    userId,
    roleType,
    currentStep: 0,
    completedSteps: [],
    isCompleted: false,
    skipped: false,
    completedAt: null,
  };
  writeLocalTourMirror(resetLocal);

  if (!isSupabaseConfigured || !supabase) {
    return resetLocal;
  }

  const { data, error } = await supabase.rpc('reset_campaign_tour_progress', {
    p_campaign_id: campaignId,
    p_role_type: roleType,
  });

  if (error) {
    return resetLocal;
  }

  const mapped = mapTourRpcPayload(data, campaignId, userId, roleType);
  writeLocalTourMirror(mapped);
  return mapped;
}
