import {
  CompleteCharacter,
  LifepathData,
  SkillEntry,
  StatKey,
} from '../../types/character';
import { CampaignRole } from '../../types/campaign';
import {
  CYBERPUNK_ROLES,
  INITIAL_SKILLS,
  LIFEPATH_TABLES,
  STREETRAT_SKILL_PACKAGES,
  STREETRAT_STAT_TABLES,
  calculateDerivedStats,
  rollEdgerunnerCharacter,
  rollStreetratCharacter,
} from './characterRulesData';

export type CreationMethod = 'streetrat' | 'edgerunner' | 'manual';

export type CreatorSectionId =
  | 'identity_role'
  | 'core_stats'
  | 'skills'
  | 'lifepath'
  | 'review_save';

export const CORE_STAT_ORDER: StatKey[] = [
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
];

export const STAT_METADATA: Record<
  StatKey,
  { fullName: string; description: string; min: number; max: number }
> = {
  INT: {
    fullName: 'Intelligence',
    description: 'Analytical reasoning, street awareness, perception, deduction, and Net architecture tactics.',
    min: 2,
    max: 10,
  },
  REF: {
    fullName: 'Reflexes',
    description: 'Response speed, coordination in gunfights, driving/piloting, and Initiative rolls.',
    min: 2,
    max: 10,
  },
  DEX: {
    fullName: 'Dexterity',
    description: 'Physical agility, athletics, stealth, melee combat, and evasion.',
    min: 2,
    max: 10,
  },
  TECH: {
    fullName: 'Technique',
    description: 'Manipulating tools, weaponsmithing, cybertech repair, electronics, and medical procedures.',
    min: 2,
    max: 10,
  },
  COOL: {
    fullName: 'Cool',
    description: 'Composure under fire, persuasion, streetwise negotiation, and social dominance.',
    min: 2,
    max: 10,
  },
  WILL: {
    fullName: 'Willpower',
    description: 'Mental fortitude, resisting interrogation/torture, stamina, and Hit Point resilience.',
    min: 2,
    max: 10,
  },
  LUCK: {
    fullName: 'Luck',
    description: 'Daily pool spent point-for-point before rolling to shift critical checks in your favor.',
    min: 2,
    max: 10,
  },
  MOVE: {
    fullName: 'Movement',
    description: 'Foot speed and combat repositioning distance (MOVE x 2 meters per Move Action).',
    min: 2,
    max: 10,
  },
  BODY: {
    fullName: 'Body',
    description: 'Raw physical power, Hit Points, Unarmed/Brawling strength, and Death Save threshold.',
    min: 2,
    max: 10,
  },
  EMP: {
    fullName: 'Empathy',
    description: 'Reading people, human connection, and starting Humanity capacity (EMP x 10).',
    min: 2,
    max: 10,
  },
};

export const SKILL_DESCRIPTIONS: Record<string, string> = {
  concentration: 'Focus through pain, distractions, suppression, and memory recall.',
  conceal_reveal: 'Hide weapons/contraband on your person or spot concealed gear on others.',
  lip_reading: 'Read spoken words visually from distance or muted surveillance.',
  perception: 'Spot ambushes, hidden clues, traps, and subtle sensory details.',
  tracking: 'Follow footprints, vehicle trails, and biological traces across terrain.',
  athletics: 'Climb, jump, swim, throw objects, and perform physical feats.',
  contortionist: 'Escape handcuffs, squeeze through vents, and slip grapples.',
  dance: 'Perform choreographed movement, club dancing, and physical grace.',
  endurance: 'Withstand exhaustion, harsh weather, deprivation, and long marches.',
  resist_torture_drugs: 'Shrug off toxins, flashbangs, gas, pain, and coercion.',
  stealth: 'Move silently, stay unseen in shadows, and avoid patrols.',
  drive_land_vehicle: 'Operate cars, bikes, and combat maneuvers behind the wheel.',
  pilot_air_vehicle: 'Fly AVs, helicopters, and gyrocopters under combat stress (x2 cost).',
  pilot_sea_vehicle: 'Steer boats, hovercraft, and submersibles.',
  riding: 'Control horses, cyber-mounts, and pack animals.',
  accounting: 'Audit ledgers, spot laundered Eurobucks, and trace corp funds.',
  animal_handling: 'Calm, train, and handle animals or bio-engineered beasts.',
  bureaucracy: 'Navigate Night City permits, corp red tape, and official filings.',
  business: 'Manage operations, negotiate corporate deals, and spot market trends.',
  composition: 'Write articles, lyrics, briefings, and persuasive manifestos.',
  criminology: 'Analyze crime scenes, gang MOs, forensics, and underworld evidence.',
  cryptography: 'Encrypt data shards, crack coded comms, and decipher ciphers.',
  deduction: 'Connect scattered clues into accurate tactical conclusions.',
  education: 'General schooling, Night City history, sciences, and civic knowledge.',
  gamble: 'Play cards/dice, read odds, and spot rigged games.',
  lang_streetslang: 'Speak Night City street idioms, Fixer cant, and gang lingo.',
  library_search: 'Query CitiNet archives, Data Pools, and public registries efficiently.',
  local_expert_home: 'Know shortcuts, power players, and safe houses in your home turf.',
  science: 'Apply deep academic mastery in a chosen scientific discipline (x2 cost).',
  tactics: 'Read battlefields, coordinate squad flanking, and predict enemy maneuvers.',
  wilderness_survival: 'Forage, build shelter, and survive Badlands hazards.',
  brawling: 'Unarmed punches, grapples, chokes, and street fighting.',
  evasion: 'Dodge melee strikes, grenades, and—with REF 8+—incoming gunfire.',
  martial_arts: 'Specialized high-impact unarmed combat techniques and armor-piercing strikes (x2 cost).',
  melee_weapon: 'Fight with blades, mono-katanas, hammers, and batons.',
  acting: 'Impersonate identities, lie convincingly, and command dramatic roles.',
  play_instrument: 'Perform skillfully on a specific musical instrument.',
  archery: 'Fire bows and crossbows with silent precision.',
  autofire: 'Control full-auto bursts and suppressive fire from SMGs and rifles (x2 cost).',
  handgun: 'Aim and fire pistols accurately in close-to-medium skirmishes.',
  heavy_weapons: 'Deploy rocket launchers, grenade launchers, and heavy ordnance (x2 cost).',
  shoulder_arms: 'Shoot assault rifles, sniper rifles, and shotguns at range.',
  bribery: 'Know who can be bought and how much Eurobucks it takes without insult.',
  conversation: 'Draw truths casually out of targets during everyday talk.',
  human_perception: 'Read body language, micro-expressions, and detect lies.',
  interrogation: 'Extract secrets through targeted psychological or intimidating pressure.',
  persuasion: 'Convince crowds, clients, or rivals to accept your argument.',
  personal_grooming: 'Maintain sharp style, presence, and clean street presentation.',
  streetwise: 'Know black-market etiquette, boostergang turf, and underground contacts.',
  trading: 'Haggle prices at Night Markets, fence loot, and appraise gear.',
  wardrobe_style: 'Dress appropriately to command respect in any social tier.',
  air_vehicle_tech: 'Repair, tune, and jury-rig AVs and aerial craft.',
  basic_tech: 'Fix everyday electronics, locks, cyberdecks, and household machinery.',
  cybertech: 'Install, repair, and diagnose cyberware systems and neural hardware.',
  demolitions: 'Set, disarm, and maximize shaped charges and explosives (x2 cost).',
  electronics_sec_tech: 'Bypass cameras, alarms, maglocks, and hardened security grids (x2 cost).',
  first_aid: 'Stabilize bleeding teammates and patch light battlefield wounds.',
  forgery: 'Fabricate IDs, SIN papers, passes, and signatures.',
  land_vehicle_tech: 'Maintain, armor, and hotwire motorcycles, nomads, and cars.',
  paint_draw_sculpt: 'Create graffiti, digital art, schematics, or fine sculptures.',
  paramedic: 'Treat critical injuries, perform field triage, and stabilize near death (x2 cost).',
  photography_film: 'Shoot crisp tactical surveillance, BDs, and investigative footage.',
  pick_lock: 'Defeat mechanical locks, safes, and physical padlocks without keys.',
  pick_pocket: 'Lift keycards, credchips, and small items unnoticed.',
  sea_vehicle_tech: 'Maintain and repair watercraft engines and hulls.',
  weaponstech: 'Maintain, clear jams, customize, and craft firearms and blades.',
};

export const MANUAL_STAT_BUDGET = 62;
export const STARTING_SKILL_BUDGET = 86;

export function computeStatPointsSpent(stats: CompleteCharacter['stats']): number {
  return CORE_STAT_ORDER.reduce((sum, key) => sum + (Number(stats[key]) || 0), 0);
}

export function computeSkillPointsSpent(skills: SkillEntry[]): number {
  return skills.reduce((sum, s) => sum + (Number(s.level) || 0) * (s.isDoubleCost ? 2 : 1), 0);
}

export function applyStatRecomputeWithoutCyberware(
  character: CompleteCharacter
): CompleteCharacter['stats'] {
  const body = Number(character.stats.BODY) || 0;
  const will = Number(character.stats.WILL) || 0;
  const emp = Number(character.stats.EMP) || 0;

  if (body === 0 && will === 0 && emp === 0) {
    return character.stats;
  }

  const calculatedMaxHp = 10 + 5 * Math.ceil((body + will) / 2);
  const calculatedSeriouslyWounded = Math.ceil(calculatedMaxHp / 2);
  const calculatedMaxHumanity = emp * 10;

  return {
    ...character.stats,
    maxHp: calculatedMaxHp,
    currentHp:
      character.stats.currentHp === 0
        ? calculatedMaxHp
        : Math.min(character.stats.currentHp, calculatedMaxHp),
    seriouslyWounded: calculatedSeriouslyWounded,
    deathSave: body,
    maxHumanity: calculatedMaxHumanity,
    humanity:
      character.stats.humanity === 0
        ? calculatedMaxHumanity
        : Math.min(character.stats.humanity, calculatedMaxHumanity),
    currentLuck:
      character.stats.currentLuck === 0
        ? character.stats.LUCK
        : Math.min(character.stats.currentLuck, character.stats.LUCK),
  };
}

export function applyStreetratTemplate(
  baseCharacter: CompleteCharacter,
  roleName?: string,
  preserveEnteredIdentity: boolean = true
): { character: CompleteCharacter; roll: number; role: string } {
  const targetRole = roleName || baseCharacter.profile.role || 'Solo';
  const result = rollStreetratCharacter(targetRole, baseCharacter.lifepath.culturalOrigins);

  const next: CompleteCharacter = {
    ...baseCharacter,
    profile: {
      ...baseCharacter.profile,
      name: preserveEnteredIdentity ? baseCharacter.profile.name : baseCharacter.profile.name,
      handle: preserveEnteredIdentity ? baseCharacter.profile.handle : baseCharacter.profile.handle,
      portraitUrl: preserveEnteredIdentity ? baseCharacter.profile.portraitUrl : baseCharacter.profile.portraitUrl,
      notes: preserveEnteredIdentity ? baseCharacter.profile.notes : baseCharacter.profile.notes,
      role: result.role,
      roleAbility: result.roleAbility,
      roleAbilityRank: result.roleAbilityRank,
    },
    stats: {
      ...baseCharacter.stats,
      ...result.stats,
    },
    skills: result.skills,
    weapons: result.weapons,
    armor: result.armor,
    cyberware: result.cyberware,
    inventory: {
      ...baseCharacter.inventory,
      gear: result.gear,
      ammo: result.ammo,
      cash: result.cash,
      fashion: result.fashion,
      housingLocation: baseCharacter.inventory.housingLocation || '',
      housingRent: baseCharacter.inventory.housingRent || '',
      lifestyle: baseCharacter.inventory.lifestyle || '',
    },
  };

  return { character: next, roll: result.roll, role: result.role };
}

export function applyEdgerunnerTemplate(
  baseCharacter: CompleteCharacter,
  roleName?: string
): { character: CompleteCharacter; roll: number; role: string } {
  const targetRole = roleName || baseCharacter.profile.role || 'Solo';
  const result = rollEdgerunnerCharacter(targetRole, baseCharacter.lifepath.culturalOrigins);

  const next: CompleteCharacter = {
    ...baseCharacter,
    profile: {
      ...baseCharacter.profile,
      role: result.role,
      roleAbility: result.roleAbility,
      roleAbilityRank: result.roleAbilityRank,
    },
    stats: {
      ...baseCharacter.stats,
      ...result.stats,
    },
    skills: result.skills,
    weapons: result.weapons,
    armor: result.armor,
    cyberware: result.cyberware,
    inventory: {
      ...baseCharacter.inventory,
      gear: result.gear,
      ammo: result.ammo,
      cash: result.cash,
      fashion: result.fashion,
      housingLocation: baseCharacter.inventory.housingLocation || '',
      housingRent: baseCharacter.inventory.housingRent || '',
      lifestyle: baseCharacter.inventory.lifestyle || '',
    },
  };

  return { character: next, roll: result.roll, role: result.role };
}

/**
 * Rerolls ONLY Core Statistics from the official 1d10 Role Stat Table
 * without touching Identity, Skills, Lifepath, or existing gear.
 */
export function rerollStatsSectionOnly(
  character: CompleteCharacter
): { stats: CompleteCharacter['stats']; roll: number } {
  const roleKey = (character.profile.role || 'Solo').toLowerCase().trim();
  const matchedRole =
    CYBERPUNK_ROLES.find((r) => r.name.toLowerCase() === roleKey) || CYBERPUNK_ROLES[0];
  const table = STREETRAT_STAT_TABLES[matchedRole.id] || STREETRAT_STAT_TABLES.solo;
  const rollIndex = Math.floor(Math.random() * 10);
  const rolled = table[rollIndex];
  const computed = calculateDerivedStats(rolled);

  return {
    roll: rollIndex + 1,
    stats: {
      ...character.stats,
      ...computed,
      criticalInjuries: character.stats.criticalInjuries || 'None',
      addictions: character.stats.addictions || 'None',
    },
  };
}

/**
 * Applies Role Recommended Stat Allocation (62 pts) without resetting other sections.
 */
export function applyRecommendedManualStats(
  character: CompleteCharacter
): CompleteCharacter['stats'] {
  const roleKey = (character.profile.role || 'Solo').toLowerCase().trim();
  const matchedRole =
    CYBERPUNK_ROLES.find((r) => r.name.toLowerCase() === roleKey) || CYBERPUNK_ROLES[0];
  const computed = calculateDerivedStats(matchedRole.statsTemplate);
  return {
    ...character.stats,
    ...computed,
    criticalInjuries: character.stats.criticalInjuries || 'None',
    addictions: character.stats.addictions || 'None',
  };
}

/**
 * Rerolls or resets ONLY Skills according to the active Creation Method
 * without modifying Stats, Identity, or Lifepath.
 */
export function rollSkillsSectionOnly(
  character: CompleteCharacter,
  mode: 'streetrat' | 'edgerunner'
): SkillEntry[] {
  const rolled =
    mode === 'streetrat'
      ? rollStreetratCharacter(character.profile.role || 'Solo', character.lifepath.culturalOrigins)
      : rollEdgerunnerCharacter(character.profile.role || 'Solo', character.lifepath.culturalOrigins);

  // Preserve custom skills that aren't auto cultural language if user explicitly added extra specialties
  const extraCustom = character.skills.filter(
    (s) => s.isCustom && !s.id.startsWith('lang_cultural_')
  );
  return [...rolled.skills, ...extraCustom];
}

export function resetSkillsToZeroPreserveCustom(): SkillEntry[] {
  return INITIAL_SKILLS.map((s) => ({ ...s, level: 0 }));
}

export function pickRandomEntry<T>(arr: T[], excludeValue?: T): T {
  if (arr.length <= 1) return arr[0];
  const filtered = excludeValue !== undefined ? arr.filter((item) => item !== excludeValue) : arr;
  const source = filtered.length > 0 ? filtered : arr;
  return source[Math.floor(Math.random() * source.length)];
}

export function rerollAllLifepathFields(lifepath: LifepathData): Partial<LifepathData> {
  return {
    culturalOrigins: pickRandomEntry(LIFEPATH_TABLES.culturalOrigins),
    personality: pickRandomEntry(LIFEPATH_TABLES.personalities),
    clothingStyle: pickRandomEntry(LIFEPATH_TABLES.clothingStyles),
    hairstyle: pickRandomEntry(LIFEPATH_TABLES.hairstyles),
    valueMost: pickRandomEntry(LIFEPATH_TABLES.valueMost),
    feelingsAboutPeople: pickRandomEntry(LIFEPATH_TABLES.feelingsAboutPeople),
    mostValuedPerson: pickRandomEntry(LIFEPATH_TABLES.mostValuedPerson),
    mostValuedPossession: pickRandomEntry(LIFEPATH_TABLES.mostValuedPossession),
    familyBackground: pickRandomEntry(LIFEPATH_TABLES.familyBackgrounds),
    childhoodEnvironment: pickRandomEntry(LIFEPATH_TABLES.childhoodEnvironments),
    familyCrisis: pickRandomEntry(LIFEPATH_TABLES.familyCrises),
    lifeGoals: pickRandomEntry(LIFEPATH_TABLES.lifeGoals),
  };
}

export type SectionStatusKind = 'complete' | 'attention' | 'incomplete';

export interface CreatorValidationReport {
  blockingErrors: string[];
  warnings: string[];
  sectionStatus: Record<CreatorSectionId, SectionStatusKind>;
  sectionIssues: Record<CreatorSectionId, string[]>;
  progressPercent: number;
  lifepathFilledCount: number;
  lifepathTotalCount: number;
  statPointsSpent: number;
  skillPointsSpent: number;
}

const CORE_LIFEPATH_KEYS: (keyof LifepathData)[] = [
  'culturalOrigins',
  'personality',
  'clothingStyle',
  'hairstyle',
  'valueMost',
  'feelingsAboutPeople',
  'mostValuedPerson',
  'mostValuedPossession',
  'familyBackground',
  'childhoodEnvironment',
  'familyCrisis',
  'lifeGoals',
];

export function evaluateCreatorValidation(
  character: CompleteCharacter,
  method: CreationMethod,
  options?: {
    isEditingExisting?: boolean;
    activeRole?: CampaignRole | null;
    isEditingPc?: boolean;
  }
): CreatorValidationReport {
  const isEditingExisting = Boolean(options?.isEditingExisting);
  const isGmNpcBuild = options?.activeRole === 'gm' && !options?.isEditingPc;

  const blockingErrors: string[] = [];
  const warnings: string[] = [];
  const sectionIssues: Record<CreatorSectionId, string[]> = {
    identity_role: [],
    core_stats: [],
    skills: [],
    lifepath: [],
    review_save: [],
  };

  // 1. Identity & Role
  if (!character.profile.name.trim()) {
    const msg = 'Character Name is required.';
    blockingErrors.push(msg);
    sectionIssues.identity_role.push(msg);
  }
  if (!character.profile.role.trim()) {
    const msg = 'Role selection is required.';
    blockingErrors.push(msg);
    sectionIssues.identity_role.push(msg);
  }
  if (
    character.profile.roleAbilityRank < 0 ||
    (!isGmNpcBuild && character.profile.roleAbilityRank > 10)
  ) {
    const msg = isGmNpcBuild
      ? 'Role Ability Rank must be 0 or higher.'
      : 'Role Ability Rank must be between 0 and 10.';
    blockingErrors.push(msg);
    sectionIssues.identity_role.push(msg);
  }

  // 2. Core Statistics
  const statPointsSpent = computeStatPointsSpent(character.stats);
  const outOfRangeStats = CORE_STAT_ORDER.filter((key) => {
    const v = Number(character.stats[key]) || 0;
    return isGmNpcBuild ? v < 0 : v < 2 || v > 10;
  });

  if (outOfRangeStats.length > 0 && !isEditingExisting) {
    const msg = isGmNpcBuild
      ? `Core Statistics cannot be negative (Invalid: ${outOfRangeStats.join(', ')}).`
      : `All 10 Core Statistics must be between 2 and 10 (Unset/Invalid: ${outOfRangeStats.join(', ')}).`;
    blockingErrors.push(msg);
    sectionIssues.core_stats.push(msg);
  } else if (outOfRangeStats.length > 0 && isEditingExisting) {
    const msg = isGmNpcBuild
      ? `Some stats are negative (${outOfRangeStats.join(', ')}).`
      : `Some stats are outside 2–10 baseline (${outOfRangeStats.join(', ')}).`;
    warnings.push(msg);
    sectionIssues.core_stats.push(msg);
  }

  if (!isGmNpcBuild && method === 'manual' && !isEditingExisting && statPointsSpent > MANUAL_STAT_BUDGET) {
    const msg = `Manual stat allocation exceeds ${MANUAL_STAT_BUDGET} points (${statPointsSpent} / ${MANUAL_STAT_BUDGET}).`;
    blockingErrors.push(msg);
    sectionIssues.core_stats.push(msg);
  } else if (!isGmNpcBuild && method === 'manual' && !isEditingExisting && statPointsSpent < MANUAL_STAT_BUDGET && outOfRangeStats.length === 0) {
    const msg = `${MANUAL_STAT_BUDGET - statPointsSpent} stat points remain unallocated (${statPointsSpent} / ${MANUAL_STAT_BUDGET}).`;
    warnings.push(msg);
    sectionIssues.core_stats.push(msg);
  }

  // 3. Skills
  const skillPointsSpent = computeSkillPointsSpent(character.skills);
  if (!isGmNpcBuild && method === 'manual' && !isEditingExisting && skillPointsSpent > STARTING_SKILL_BUDGET) {
    const msg = `Skill points exceed ${STARTING_SKILL_BUDGET} budget (${skillPointsSpent} / ${STARTING_SKILL_BUDGET}).`;
    blockingErrors.push(msg);
    sectionIssues.skills.push(msg);
  } else if (skillPointsSpent === 0) {
    const msg = isGmNpcBuild
      ? 'No skill points allocated yet (uncapped NPC build).'
      : 'No skill points allocated yet (0 / 86).';
    warnings.push(msg);
    sectionIssues.skills.push(msg);
  } else if (!isGmNpcBuild && method === 'manual' && !isEditingExisting && skillPointsSpent < STARTING_SKILL_BUDGET) {
    const msg = `${STARTING_SKILL_BUDGET - skillPointsSpent} skill points remain unspent (${skillPointsSpent} / ${STARTING_SKILL_BUDGET}).`;
    warnings.push(msg);
    sectionIssues.skills.push(msg);
  }

  // 4. Lifepath
  const lifepathFilledCount = CORE_LIFEPATH_KEYS.filter((k) =>
    Boolean(String(character.lifepath[k] || '').trim())
  ).length;
  const lifepathTotalCount = CORE_LIFEPATH_KEYS.length;

  if (lifepathFilledCount === 0) {
    const msg = 'Lifepath background is empty — roll or fill your character backstory.';
    warnings.push(msg);
    sectionIssues.lifepath.push(msg);
  } else if (lifepathFilledCount < lifepathTotalCount) {
    const msg = `${lifepathTotalCount - lifepathFilledCount} Lifepath background fields left blank.`;
    warnings.push(msg);
    sectionIssues.lifepath.push(msg);
  }

  // Section Status Computation
  const identityStatus: SectionStatusKind =
    character.profile.name.trim() && character.profile.role.trim()
      ? 'complete'
      : character.profile.name.trim() || character.profile.role.trim()
      ? 'attention'
      : 'incomplete';

  const statsStatus: SectionStatusKind =
    outOfRangeStats.length > 0 && !isEditingExisting
      ? statPointsSpent === 0
        ? 'incomplete'
        : 'attention'
      : !isGmNpcBuild && method === 'manual' && !isEditingExisting && statPointsSpent > MANUAL_STAT_BUDGET
      ? 'attention'
      : !isGmNpcBuild && method === 'manual' && !isEditingExisting && statPointsSpent < MANUAL_STAT_BUDGET
      ? 'attention'
      : 'complete';

  const skillsStatus: SectionStatusKind =
    skillPointsSpent === 0
      ? 'incomplete'
      : !isGmNpcBuild && !isEditingExisting && skillPointsSpent > STARTING_SKILL_BUDGET
      ? 'attention'
      : !isGmNpcBuild && !isEditingExisting && skillPointsSpent < STARTING_SKILL_BUDGET
      ? 'attention'
      : 'complete';

  const lifepathStatus: SectionStatusKind =
    lifepathFilledCount === 0
      ? 'incomplete'
      : lifepathFilledCount < lifepathTotalCount
      ? 'attention'
      : 'complete';

  const reviewStatus: SectionStatusKind =
    blockingErrors.length > 0 ? 'attention' : warnings.length > 0 ? 'attention' : 'complete';

  // Progress %
  let progress = 0;
  if (character.profile.name.trim()) progress += 15;
  if (character.profile.role.trim()) progress += 15;
  if (outOfRangeStats.length === 0) progress += 25;
  else if (statPointsSpent > 0) progress += 12;
  if (isGmNpcBuild ? skillPointsSpent > 0 : skillPointsSpent >= STARTING_SKILL_BUDGET) progress += 25;
  else if (skillPointsSpent > 0) progress += Math.round((skillPointsSpent / STARTING_SKILL_BUDGET) * 20);
  progress += Math.round((lifepathFilledCount / lifepathTotalCount) * 20);

  return {
    blockingErrors,
    warnings,
    sectionStatus: {
      identity_role: identityStatus,
      core_stats: statsStatus,
      skills: skillsStatus,
      lifepath: lifepathStatus,
      review_save: reviewStatus,
    },
    sectionIssues,
    progressPercent: Math.min(100, progress),
    lifepathFilledCount,
    lifepathTotalCount,
    statPointsSpent,
    skillPointsSpent,
  };
}
