import { CYBERPUNK_ROLES } from '../pages/02-character-creator/characterRulesData';
import { SkillEntry } from '../types/character';
import { ProgressionRole } from '../types/progression';

export const MAX_PROGRESSION_RANK = 10;

export function getSkillImprovementCost(
  targetRank: number,
  isDifficult: boolean
): number {
  return targetRank * (isDifficult ? 40 : 20);
}

export function getRoleImprovementCost(targetRank: number): number {
  return targetRank * 60;
}

export function getSkillRank(skill: SkillEntry): number {
  return Math.max(0, Math.min(MAX_PROGRESSION_RANK, Math.floor(Number(skill.level) || 0)));
}

export function getNewestRole(roles: ProgressionRole[]): ProgressionRole | null {
  return roles.reduce<ProgressionRole | null>(
    (newest, role) =>
      !newest || role.acquisitionOrder > newest.acquisitionOrder ? role : newest,
    null
  );
}

export function canAcquireAnotherRole(roles: ProgressionRole[]): boolean {
  const newestRole = getNewestRole(roles);
  return Boolean(newestRole && newestRole.rank >= 4);
}

export function getUnacquiredRoles(roles: ProgressionRole[]) {
  const acquiredIds = new Set(roles.map((role) => role.roleId));
  return CYBERPUNK_ROLES.filter((role) => !acquiredIds.has(role.id));
}

