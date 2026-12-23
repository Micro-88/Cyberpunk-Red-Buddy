import {
  FoundryCyberwareType,
  FoundrySkillCategory,
  FoundrySkillDifficulty,
  FoundrySkillType,
  FoundryStatKey,
} from './foundryTypes';

export interface CoreSkillDefinition {
  name: string;
  stat: FoundryStatKey;
  category: FoundrySkillCategory;
  difficulty: FoundrySkillDifficulty;
  skillType: FoundrySkillType;
  basic: boolean;
  core: boolean;
}

/**
 * Complete core skill registry aligned with `fvtt-cyberpunk-red-core` (`v12-last`)
 * (`src/modules/system/config.js` + `src/packs/internal/skills`).
 * Core skills MUST be included in JSON Actor exports because Foundry's `CPRActor.create()`
 * skips auto-generating core skills when `data.system` is supplied during `importFromJSON()`.
 */
export const FOUNDRY_CORE_SKILLS: CoreSkillDefinition[] = [
  // Awareness
  { name: 'Concentration', stat: 'will', category: 'awarenessSkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Conceal/Reveal Object', stat: 'int', category: 'awarenessSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Lip Reading', stat: 'int', category: 'awarenessSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Perception', stat: 'int', category: 'awarenessSkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Tracking', stat: 'int', category: 'awarenessSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },

  // Body
  { name: 'Athletics', stat: 'dex', category: 'bodySkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Contortionist', stat: 'dex', category: 'bodySkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Dance', stat: 'dex', category: 'bodySkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Endurance', stat: 'will', category: 'bodySkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Resist Torture/Drugs', stat: 'will', category: 'bodySkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Stealth', stat: 'dex', category: 'bodySkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },

  // Control
  { name: 'Drive Land Vehicle', stat: 'ref', category: 'controlSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Pilot Air Vehicle', stat: 'ref', category: 'controlSkills', difficulty: 'difficult', skillType: 'generic', basic: false, core: true },
  { name: 'Pilot Sea Vehicle', stat: 'ref', category: 'controlSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Riding', stat: 'ref', category: 'controlSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },

  // Education
  { name: 'Accounting', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Animal Handling', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Bureaucracy', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Business', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Composition', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Criminology', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Cryptography', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Deduction', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Education', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Gamble', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Language (Streetslang)', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'language', basic: true, core: true },
  { name: 'Library Search', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Local Expert (Your Home)', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'localExpert', basic: true, core: true },
  { name: 'Science', stat: 'int', category: 'educationSkills', difficulty: 'difficult', skillType: 'science', basic: false, core: true },
  { name: 'Tactics', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Wilderness Survival', stat: 'int', category: 'educationSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },

  // Fighting
  { name: 'Brawling', stat: 'dex', category: 'fightingSkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Evasion', stat: 'dex', category: 'fightingSkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Martial Arts', stat: 'dex', category: 'fightingSkills', difficulty: 'difficult', skillType: 'martialArt', basic: false, core: true },
  { name: 'Melee Weapon', stat: 'dex', category: 'fightingSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },

  // Performance
  { name: 'Acting', stat: 'cool', category: 'performanceSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Play Instrument', stat: 'tech', category: 'performanceSkills', difficulty: 'typical', skillType: 'playInstrument', basic: false, core: true },

  // Ranged Weapon
  { name: 'Archery', stat: 'ref', category: 'rangedweaponSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Autofire', stat: 'ref', category: 'rangedweaponSkills', difficulty: 'difficult', skillType: 'generic', basic: false, core: true },
  { name: 'Handgun', stat: 'ref', category: 'rangedweaponSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Heavy Weapons', stat: 'ref', category: 'rangedweaponSkills', difficulty: 'difficult', skillType: 'generic', basic: false, core: true },
  { name: 'Shoulder Arms', stat: 'ref', category: 'rangedweaponSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },

  // Social
  { name: 'Bribery', stat: 'cool', category: 'socialSkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Conversation', stat: 'emp', category: 'socialSkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Human Perception', stat: 'emp', category: 'socialSkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Interrogation', stat: 'cool', category: 'socialSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Personal Grooming', stat: 'cool', category: 'socialSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Persuasion', stat: 'cool', category: 'socialSkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Streetwise', stat: 'cool', category: 'socialSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Trading', stat: 'cool', category: 'socialSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Wardrobe & Style', stat: 'cool', category: 'socialSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },

  // Technique
  { name: 'Air Vehicle Tech', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Basic Tech', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Cybertech', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Demolitions', stat: 'tech', category: 'techniqueSkills', difficulty: 'difficult', skillType: 'generic', basic: false, core: true },
  { name: 'Electronics/Security Tech', stat: 'tech', category: 'techniqueSkills', difficulty: 'difficult', skillType: 'generic', basic: false, core: true },
  { name: 'First Aid', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: true, core: true },
  { name: 'Forgery', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Land Vehicle Tech', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Paint/Draw/Sculpt', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Paramedic', stat: 'tech', category: 'techniqueSkills', difficulty: 'difficult', skillType: 'generic', basic: false, core: true },
  { name: 'Photography/Film', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Pick Lock', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Pick Pocket', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Sea Vehicle Tech', stat: 'tech', category: 'techniqueSkills', difficulty: 'typical', skillType: 'generic', basic: false, core: true },
  { name: 'Weaponstech', stat: 'tech', category: 'techniqueSkills', difficulty: 'difficult', skillType: 'generic', basic: false, core: true },
];

export interface RoleTemplateSpec {
  name: string;
  mainRoleAbility: string;
  hasRoll: boolean;
  addRoleAbilityRank: boolean;
  stat: FoundryStatKey | '--';
  skill: string;
  bonusRatio: number;
  universalBonuses: string[];
  abilities: Array<{
    name: string;
    multiplier: 0.25 | 0.5 | 1 | 2;
    stat: FoundryStatKey | '--';
    hasRoll: boolean;
    skill: string;
    bonusRatio: number;
    universalBonuses: string[];
    isSituational: boolean;
    onByDefault: boolean;
  }>;
}

export const FOUNDRY_ROLE_TEMPLATES: Record<string, RoleTemplateSpec> = {
  solo: {
    name: 'Solo',
    mainRoleAbility: 'Combat Awareness',
    hasRoll: false,
    addRoleAbilityRank: true,
    stat: '--',
    skill: '--',
    bonusRatio: 1,
    universalBonuses: [],
    abilities: [
      { name: 'Damage Deflection', multiplier: 1, stat: '--', hasRoll: false, skill: '--', bonusRatio: 2, universalBonuses: ['damageReduction'], isSituational: true, onByDefault: true },
      { name: 'Fumble Recovery', multiplier: 1, stat: '--', hasRoll: false, skill: '--', bonusRatio: 4, universalBonuses: ['fumbleRecovery'], isSituational: false, onByDefault: false },
      { name: 'Initiative Reaction', multiplier: 1, stat: '--', hasRoll: false, skill: '--', bonusRatio: 1, universalBonuses: ['initiative'], isSituational: false, onByDefault: false },
      { name: 'Precision Attack', multiplier: 1, stat: '--', hasRoll: false, skill: '--', bonusRatio: 3, universalBonuses: ['attack'], isSituational: false, onByDefault: false },
      { name: 'Spot Weakness', multiplier: 1, stat: '--', hasRoll: false, skill: '--', bonusRatio: 1, universalBonuses: ['damage'], isSituational: true, onByDefault: true },
      { name: 'Threat Detection', multiplier: 1, stat: '--', hasRoll: false, skill: '--', bonusRatio: 1, universalBonuses: [], isSituational: false, onByDefault: false },
    ],
  },
  netrunner: {
    name: 'Netrunner',
    mainRoleAbility: 'Interface',
    hasRoll: true,
    addRoleAbilityRank: true,
    stat: '--',
    skill: '--',
    bonusRatio: 1,
    universalBonuses: [],
    abilities: [],
  },
  tech: {
    name: 'Tech',
    mainRoleAbility: 'Maker',
    hasRoll: true,
    addRoleAbilityRank: true,
    stat: 'tech',
    skill: '--',
    bonusRatio: 1,
    universalBonuses: [],
    abilities: [
      { name: 'Fabrication Expertise', multiplier: 1, stat: 'tech', hasRoll: true, skill: '--', bonusRatio: 1, universalBonuses: [], isSituational: false, onByDefault: false },
      { name: 'Field Expertise', multiplier: 1, stat: 'tech', hasRoll: true, skill: '--', bonusRatio: 1, universalBonuses: [], isSituational: false, onByDefault: false },
      { name: 'Invention Expertise', multiplier: 1, stat: 'tech', hasRoll: true, skill: '--', bonusRatio: 1, universalBonuses: [], isSituational: false, onByDefault: false },
      { name: 'Upgrade Expertise', multiplier: 1, stat: 'tech', hasRoll: true, skill: '--', bonusRatio: 1, universalBonuses: [], isSituational: false, onByDefault: false },
    ],
  },
  medtech: {
    name: 'Medtech',
    mainRoleAbility: 'Medicine',
    hasRoll: false,
    addRoleAbilityRank: true,
    stat: '--',
    skill: '--',
    bonusRatio: 1,
    universalBonuses: [],
    abilities: [
      { name: 'Medical Tech (Cryosystem Operation)', multiplier: 1, stat: 'tech', hasRoll: false, skill: '--', bonusRatio: 1, universalBonuses: [], isSituational: false, onByDefault: false },
      { name: 'Medical Tech (Pharmaceuticals)', multiplier: 1, stat: 'tech', hasRoll: false, skill: '--', bonusRatio: 1, universalBonuses: [], isSituational: false, onByDefault: false },
      { name: 'Medical Tech Skill', multiplier: 1, stat: 'tech', hasRoll: true, skill: '--', bonusRatio: 1, universalBonuses: [], isSituational: false, onByDefault: false },
      { name: 'Surgery', multiplier: 1, stat: 'tech', hasRoll: false, skill: '--', bonusRatio: 2, universalBonuses: [], isSituational: false, onByDefault: false },
      { name: 'Surgery Skill', multiplier: 1, stat: 'tech', hasRoll: true, skill: '--', bonusRatio: 2, universalBonuses: [], isSituational: false, onByDefault: false },
    ],
  },
  rockerboy: {
    name: 'Rockerboy',
    mainRoleAbility: 'Charismatic Impact',
    hasRoll: true,
    addRoleAbilityRank: true,
    stat: '--',
    skill: '--',
    bonusRatio: 1,
    universalBonuses: [],
    abilities: [],
  },
  fixer: {
    name: 'Fixer',
    mainRoleAbility: 'Operator',
    hasRoll: true,
    addRoleAbilityRank: true,
    stat: 'cool',
    skill: '--',
    bonusRatio: 1,
    universalBonuses: [],
    abilities: [
      { name: 'Haggle', multiplier: 1, stat: 'cool', hasRoll: true, skill: 'Trading', bonusRatio: 1, universalBonuses: [], isSituational: false, onByDefault: false },
    ],
  },
  nomad: {
    name: 'Nomad',
    mainRoleAbility: 'Moto',
    hasRoll: false,
    addRoleAbilityRank: true,
    stat: 'tech',
    skill: '--',
    bonusRatio: 1,
    universalBonuses: [],
    abilities: [],
  },
  lawman: {
    name: 'Lawman',
    mainRoleAbility: 'Backup',
    hasRoll: false,
    addRoleAbilityRank: true,
    stat: '--',
    skill: '--',
    bonusRatio: 1,
    universalBonuses: [],
    abilities: [],
  },
  exec: {
    name: 'Exec',
    mainRoleAbility: 'Teamwork',
    hasRoll: false,
    addRoleAbilityRank: true,
    stat: '--',
    skill: '--',
    bonusRatio: 1,
    universalBonuses: [],
    abilities: [],
  },
  media: {
    name: 'Media',
    mainRoleAbility: 'Credibility',
    hasRoll: true,
    addRoleAbilityRank: true,
    stat: '--',
    skill: '--',
    bonusRatio: 1,
    universalBonuses: [],
    abilities: [],
  },
};

export interface CoreCyberwareContainerSpec {
  idSeed: string;
  name: string;
  cyberwareType: Extract<FoundryCyberwareType, 'cyberwareInternal' | 'cyberwareExternal' | 'fashionware'>;
  installLocation: 'hospital' | 'mall';
  page: number;
}

export const FOUNDRY_CORE_CYBERWARE_CONTAINERS: CoreCyberwareContainerSpec[] = [
  {
    idSeed: 'core-cyberware-internal-slots',
    name: 'Internal (7 Option Slots)',
    cyberwareType: 'cyberwareInternal',
    installLocation: 'hospital',
    page: 362,
  },
  {
    idSeed: 'core-cyberware-external-slots',
    name: 'External (7 Option Slots)',
    cyberwareType: 'cyberwareExternal',
    installLocation: 'hospital',
    page: 364,
  },
  {
    idSeed: 'core-cyberware-fashionware-slots',
    name: 'Fashionware (7 Option Slots)',
    cyberwareType: 'fashionware',
    installLocation: 'mall',
    page: 358,
  },
];
