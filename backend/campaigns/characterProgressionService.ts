import { supabase, isSupabaseConfigured } from '../supabaseClient';
import {
  CharacterProgression,
  ProgressionMutationResult,
  ProgressionRewardCategory,
  ProgressionRole,
  ProgressionSkill,
  ProgressionTransaction,
  ProgressionTransactionType,
} from '../../frontend/types/progression';
import { StatKey } from '../../frontend/types/character';

type JsonRecord = Record<string, unknown>;
const pendingRequestKeys = new Map<string, string>();
const CHARACTER_STATS = new Set<string>([
  'INT',
  'REF',
  'DEX',
  'TECH',
  'COOL',
  'WILL',
  'LUCK',
  'MOVE',
  'BODY',
  'EMP',
]);
const TRANSACTION_TYPES = new Set<string>([
  'opening_balance',
  'ip_reward',
  'skill_improvement',
  'role_ability_improvement',
  'multiclassing',
  'gm_adjustment',
]);
const REWARD_CATEGORIES = new Set<string>([
  'mission_completion',
  'combat_contribution',
  'social_contribution',
  'exploration',
  'roleplaying',
  'custom_gm_reward',
]);

function isCharacterStat(value: string): value is StatKey {
  return CHARACTER_STATS.has(value);
}

function isProgressionTransactionType(value: string): value is ProgressionTransactionType {
  return TRANSACTION_TYPES.has(value);
}

function isProgressionRewardCategory(value: string): value is ProgressionRewardCategory {
  return REWARD_CATEGORIES.has(value);
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function numberValue(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function nullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null;
}

function parseRoleRanks(value: unknown): Record<string, ProgressionRole> {
  if (!isRecord(value)) return {};

  const roles: Record<string, ProgressionRole> = {};
  Object.entries(value).forEach(([roleId, rawRole]) => {
    if (!isRecord(rawRole)) return;
    if (
      typeof rawRole.roleName !== 'string' ||
      typeof rawRole.abilityName !== 'string'
    ) {
      return;
    }

    roles[roleId] = {
      roleId,
      roleName: rawRole.roleName,
      abilityName: rawRole.abilityName,
      rank: numberValue(rawRole.rank),
      acquisitionOrder: numberValue(rawRole.acquisitionOrder),
      acquiredAt: typeof rawRole.acquiredAt === 'string' ? rawRole.acquiredAt : '',
    };
  });
  return roles;
}

function parseSkillRanks(value: unknown): Record<string, ProgressionSkill> {
  if (!isRecord(value)) return {};

  const skills: Record<string, ProgressionSkill> = {};
  Object.entries(value).forEach(([skillId, rawSkill]) => {
    if (
      !isRecord(rawSkill) ||
      typeof rawSkill.name !== 'string' ||
      typeof rawSkill.category !== 'string' ||
      typeof rawSkill.stat !== 'string' ||
      !isCharacterStat(rawSkill.stat)
    ) {
      return;
    }

    skills[skillId] = {
      id: skillId,
      name: rawSkill.name,
      category: rawSkill.category,
      stat: rawSkill.stat,
      level: numberValue(rawSkill.level),
      isDoubleCost: rawSkill.ipMultiplier === 2,
      ipMultiplier: rawSkill.ipMultiplier === 2 ? 2 : 1,
      progressionOrder: numberValue(rawSkill.progressionOrder),
      customDetail: nullableString(rawSkill.customDetail) ?? undefined,
      isCustom: rawSkill.isCustom === true,
      canAddSubSkill: rawSkill.canAddSubSkill === true,
      subSkillType:
        rawSkill.subSkillType === 'language' ||
        rawSkill.subSkillType === 'local_expert' ||
        rawSkill.subSkillType === 'science' ||
        rawSkill.subSkillType === 'play_instrument'
          ? rawSkill.subSkillType
          : undefined,
    };
  });
  return skills;
}

function parseProgression(value: unknown): CharacterProgression | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.character_id !== 'string' ||
    typeof value.campaign_id !== 'string'
  ) {
    return null;
  }

  return {
    characterId: value.character_id,
    campaignId: value.campaign_id,
    availableIp: numberValue(value.available_ip),
    totalEarnedIp: numberValue(value.total_earned_ip),
    totalSpentIp: numberValue(value.total_spent_ip),
    skillRanks: parseSkillRanks(value.skill_ranks),
    roleRanks: parseRoleRanks(value.role_ranks),
    updatedAt: typeof value.updated_at === 'string' ? value.updated_at : '',
  };
}

function parseTransaction(value: unknown): ProgressionTransaction | null {
  if (!isRecord(value)) return null;
  if (
    typeof value.id !== 'string' ||
    typeof value.campaign_id !== 'string' ||
    typeof value.character_id !== 'string' ||
    typeof value.transaction_type !== 'string' ||
    !isProgressionTransactionType(value.transaction_type) ||
    typeof value.description !== 'string'
  ) {
    return null;
  }
  const rewardCategory = nullableString(value.reward_category);
  if (
    rewardCategory !== null &&
    !isProgressionRewardCategory(rewardCategory)
  ) {
    return null;
  }

  return {
    id: value.id,
    campaignId: value.campaign_id,
    characterId: value.character_id,
    actorUserId: nullableString(value.actor_user_id),
    amountIp: numberValue(value.amount_ip),
    transactionType: value.transaction_type,
    rewardCategory,
    description: value.description,
    skillId: nullableString(value.skill_id),
    roleId: nullableString(value.role_id),
    rankFrom: typeof value.rank_from === 'number' ? value.rank_from : null,
    rankTo: typeof value.rank_to === 'number' ? value.rank_to : null,
    resultingBalance: numberValue(value.resulting_balance),
    createdAt: typeof value.created_at === 'string' ? value.created_at : '',
  };
}

function createProgressionIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  if (typeof crypto === 'undefined' || typeof crypto.getRandomValues !== 'function') {
    throw new Error('Secure random number generation is unavailable.');
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function parseMutationResult(value: unknown): ProgressionMutationResult {
  if (!isRecord(value) || value.success !== true) {
    return { success: false, error: 'The progression request returned an invalid response.' };
  }

  const result: ProgressionMutationResult = { success: true };
  if (typeof value.character_id === 'string') result.characterId = value.character_id;
  if (typeof value.skill_id === 'string') result.skillId = value.skill_id;
  if (typeof value.role_id === 'string') result.roleId = value.role_id;
  if (typeof value.rank === 'number') result.rank = value.rank;
  if (typeof value.cost_ip === 'number') result.costIp = value.cost_ip;
  if (typeof value.available_ip === 'number') result.availableIp = value.available_ip;

  if (Array.isArray(value.awards)) {
    result.awards = value.awards.filter(isRecord).flatMap((award) => {
      if (
        typeof award.character_id !== 'string' ||
        typeof award.amount_ip !== 'number' ||
        typeof award.available_ip !== 'number'
      ) {
        return [];
      }
      return [{
        characterId: award.character_id,
        amountIp: award.amount_ip,
        availableIp: award.available_ip,
      }];
    });
  }
  return result;
}

function clientError(): string | null {
  return !isSupabaseConfigured || !supabase
    ? 'Supabase client is not configured.'
    : null;
}

export async function fetchCharacterProgression(
  campaignId: string,
  characterId: string
): Promise<{ progression?: CharacterProgression; error?: string }> {
  const configError = clientError();
  if (configError) return { error: configError };
  if (!campaignId || !characterId) {
    return { error: 'Campaign or character identifier is missing.' };
  }

  const { data, error } = await supabase!
    .from('character_progression')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('character_id', characterId)
    .maybeSingle();

  if (error) return { error: error.message };
  const progression = parseProgression(data);
  return progression
    ? { progression }
    : { error: 'Character progression was not found or is not available.' };
}

export async function fetchCampaignProgression(
  campaignId: string
): Promise<{ progressions: CharacterProgression[]; error?: string }> {
  const configError = clientError();
  if (configError) return { progressions: [], error: configError };
  if (!campaignId) return { progressions: [], error: 'Campaign identifier is missing.' };

  const { data, error } = await supabase!
    .from('character_progression')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('updated_at', { ascending: false });

  if (error) return { progressions: [], error: error.message };
  const progressions = Array.isArray(data)
    ? data.map(parseProgression).filter((value): value is CharacterProgression => value !== null)
    : [];
  return { progressions };
}

export async function fetchProgressionTransactions(
  campaignId: string,
  characterId?: string
): Promise<{ transactions: ProgressionTransaction[]; error?: string }> {
  const configError = clientError();
  if (configError) return { transactions: [], error: configError };
  if (!campaignId) return { transactions: [], error: 'Campaign identifier is missing.' };

  let query = supabase!
    .from('character_progression_transactions')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('created_at', { ascending: false });
  if (characterId) query = query.eq('character_id', characterId);

  const { data, error } = await query;
  if (error) return { transactions: [], error: error.message };
  const transactions = Array.isArray(data)
    ? data.map(parseTransaction).filter((value): value is ProgressionTransaction => value !== null)
    : [];
  return { transactions };
}

async function callMutation(
  rpcName: string,
  args: Record<string, unknown>
): Promise<ProgressionMutationResult> {
  const configError = clientError();
  if (configError) return { success: false, error: configError };

  const requestSignature = JSON.stringify([rpcName, args]);
  const idempotencyKey =
    pendingRequestKeys.get(requestSignature) ?? createProgressionIdempotencyKey();
  pendingRequestKeys.set(requestSignature, idempotencyKey);
  if (pendingRequestKeys.size > 100) {
    const oldestSignature = pendingRequestKeys.keys().next().value;
    if (oldestSignature) pendingRequestKeys.delete(oldestSignature);
  }

  const { data, error } = await supabase!.rpc(rpcName, {
    ...args,
    p_idempotency_key: idempotencyKey,
  });
  if (error) return { success: false, error: error.message };
  const result = parseMutationResult(data);
  if (result.success) pendingRequestKeys.delete(requestSignature);
  return result;
}

export function purchaseSkillRank(
  campaignId: string,
  characterId: string,
  skillId: string
): Promise<ProgressionMutationResult> {
  return callMutation('purchase_character_skill_rank', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
    p_skill_id: skillId,
  });
}

export function purchaseRoleRank(
  campaignId: string,
  characterId: string,
  roleId: string
): Promise<ProgressionMutationResult> {
  return callMutation('purchase_character_role_rank', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
    p_role_id: roleId,
  });
}

export function acquireRole(
  campaignId: string,
  characterId: string,
  roleId: string
): Promise<ProgressionMutationResult> {
  return callMutation('acquire_campaign_character_role', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
    p_role_id: roleId,
  });
}

export interface CharacterIpAward {
  characterId: string;
  amountIp: number;
  description?: string;
}

export function awardCampaignCharacterIp(
  campaignId: string,
  awards: CharacterIpAward[],
  category: ProgressionRewardCategory,
  description: string
): Promise<ProgressionMutationResult> {
  return callMutation('gm_award_campaign_character_ip', {
    p_campaign_id: campaignId,
    p_awards: awards.map((award) => ({
      character_id: award.characterId,
      amount: award.amountIp,
      description: award.description,
    })),
    p_reward_category: category,
    p_description: description,
  });
}

export function adjustCharacterIp(
  campaignId: string,
  characterId: string,
  amountIp: number,
  description: string
): Promise<ProgressionMutationResult> {
  return callMutation('gm_adjust_character_ip', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
    p_amount: amountIp,
    p_description: description,
  });
}
