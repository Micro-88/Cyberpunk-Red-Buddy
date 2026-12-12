import { SkillEntry } from './character';

export type ProgressionTransactionType =
  | 'opening_balance'
  | 'ip_reward'
  | 'skill_improvement'
  | 'role_ability_improvement'
  | 'multiclassing'
  | 'gm_adjustment';

export type ProgressionRewardCategory =
  | 'mission_completion'
  | 'combat_contribution'
  | 'social_contribution'
  | 'exploration'
  | 'roleplaying'
  | 'custom_gm_reward';

export interface ProgressionSkill extends SkillEntry {
  ipMultiplier: 1 | 2;
  progressionOrder: number;
}

export interface ProgressionRole {
  roleId: string;
  roleName: string;
  abilityName: string;
  rank: number;
  acquisitionOrder: number;
  acquiredAt: string;
}

export interface CharacterProgression {
  characterId: string;
  campaignId: string;
  availableIp: number;
  totalEarnedIp: number;
  totalSpentIp: number;
  skillRanks: Record<string, ProgressionSkill>;
  roleRanks: Record<string, ProgressionRole>;
  updatedAt: string;
}

export interface ProgressionTransaction {
  id: string;
  campaignId: string;
  characterId: string;
  actorUserId: string | null;
  amountIp: number;
  transactionType: ProgressionTransactionType;
  rewardCategory: ProgressionRewardCategory | null;
  description: string;
  skillId: string | null;
  roleId: string | null;
  rankFrom: number | null;
  rankTo: number | null;
  resultingBalance: number;
  createdAt: string;
}

export interface ProgressionMutationResult {
  success: boolean;
  error?: string;
  characterId?: string;
  skillId?: string;
  roleId?: string;
  rank?: number;
  costIp?: number;
  availableIp?: number;
  awards?: Array<{
    characterId: string;
    amountIp: number;
    availableIp: number;
  }>;
}
