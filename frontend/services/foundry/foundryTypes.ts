import { CampaignCharacterRecord, CampaignEdition } from '../../types/campaign';
import { CharacterProgression } from '../../types/progression';
import { CharacterTraumaTeamSubscription } from '../../types/traumaTeam';
import {
  CharacterCriticalInjuryRecord,
  CharacterHealingStateRecord,
} from '../../../backend/campaigns/campaignOperationsService';

export type FoundryStatKey =
  | 'int'
  | 'ref'
  | 'dex'
  | 'tech'
  | 'cool'
  | 'will'
  | 'luck'
  | 'move'
  | 'body'
  | 'emp';

export type FoundrySkillCategory =
  | 'awarenessSkills'
  | 'bodySkills'
  | 'controlSkills'
  | 'educationSkills'
  | 'fightingSkills'
  | 'performanceSkills'
  | 'rangedweaponSkills'
  | 'socialSkills'
  | 'techniqueSkills';

export type FoundrySkillType =
  | 'generic'
  | 'language'
  | 'localExpert'
  | 'martialArt'
  | 'playInstrument'
  | 'science';

export type FoundrySkillDifficulty = 'typical' | 'difficult' | 'role';

export type FoundryCyberwareType =
  | 'cyberAudioSuite'
  | 'cyberEye'
  | 'cyberArm'
  | 'cyberLeg'
  | 'neuralWare'
  | 'cyberwareInternal'
  | 'cyberwareExternal'
  | 'fashionware'
  | 'borgware';

export type FoundryInstallLocation = 'mall' | 'clinic' | 'hospital' | 'notApplicable';

export type FoundryEquipState = 'owned' | 'carried' | 'equipped';

export type FoundryWeaponQuality = 'poor' | 'standard' | 'excellent';

export type FoundryWeaponType =
  | 'assaultRifle'
  | 'bow'
  | 'grenadeLauncher'
  | 'heavyMelee'
  | 'heavyPistol'
  | 'heavySmg'
  | 'lightMelee'
  | 'martialArts'
  | 'medMelee'
  | 'medPistol'
  | 'rocketLauncher'
  | 'shotgun'
  | 'smg'
  | 'sniperRifle'
  | 'thrownWeapon'
  | 'unarmed'
  | 'vHeavyMelee'
  | 'vHeavyPistol';

export type FoundryAmmoVariety =
  | 'arrow'
  | 'battery'
  | 'grenade'
  | 'heavyPistol'
  | 'medPistol'
  | 'paintball'
  | 'rifle'
  | 'rocket'
  | 'shotgunShell'
  | 'shotgunSlug'
  | 'vHeavyPistol'
  | 'custom';

export type FoundryAmmoType =
  | 'basic'
  | 'acid'
  | 'armorPiercing'
  | 'biotoxin'
  | 'emp'
  | 'expansive'
  | 'flashbang'
  | 'incendiary'
  | 'poison'
  | 'rubber'
  | 'sleep'
  | 'smart'
  | 'smoke'
  | 'teargas'
  | 'special';

export type FoundryWoundState =
  | 'notWounded'
  | 'lightlyWounded'
  | 'seriouslyWounded'
  | 'mortallyWounded'
  | 'dead';

export type FoundryItemType =
  | 'ammo'
  | 'armor'
  | 'clothing'
  | 'criticalInjury'
  | 'cyberdeck'
  | 'cyberware'
  | 'drug'
  | 'gear'
  | 'itemUpgrade'
  | 'netarch'
  | 'program'
  | 'role'
  | 'skill'
  | 'vehicle'
  | 'weapon';

export interface FoundryLedger {
  value: number;
  transactions: string[][];
}

export interface FoundryEmbeddedItem<TSystem = Record<string, unknown>> {
  _id: string;
  name: string;
  type: FoundryItemType;
  img: string;
  system: TSystem;
  effects: unknown[];
  flags: Record<string, unknown>;
}

export interface FoundryCharacterActorSystem {
  stats: {
    int: { value: number };
    ref: { value: number };
    dex: { value: number };
    tech: { value: number };
    cool: { value: number };
    will: { value: number };
    luck: { value: number; max: number };
    move: { value: number };
    body: { value: number };
    emp: { value: number; max: number };
  };
  externalData: {
    currentArmorBody: { id: string; value: number; max: number };
    currentArmorHead: { id: string; value: number; max: number };
    currentArmorShield: { id: string; value: number; max: number };
    currentWeapon: { id: string; value: number; max: number };
  };
  derivedStats: {
    currentWoundState: FoundryWoundState;
    deathSave: { basePenalty: number; penalty: number; value: number };
    hp: { value: number; max: number; transactions: string[][] };
    humanity: { value: number; max: number; transactions: string[][] };
    run: { value: number };
    seriouslyWounded: number;
    walk: { value: number };
  };
  information: {
    alias: string;
    description: string;
    history: string;
    notes: string;
  };
  reputation: FoundryLedger;
  roleInfo: {
    activeNetRole: string;
    activeRole: string;
  };
  wealth: FoundryLedger;
  improvementPoints: FoundryLedger;
  installedItems: {
    allowed: boolean;
    allowedTypes: FoundryItemType[];
    list: string[];
  };
  lifepath: {
    aboutPeople: string;
    affectations: string;
    childhoodEnvironment: string;
    clothingStyle: string;
    culturalOrigin: string;
    enemies: string;
    familyBackground: string;
    familyCrisis: string;
    friends: string;
    hairStyle: string;
    lifeGoals: string;
    personality: string;
    roleLifepath: string;
    tragicLoveAffairs: string;
    valueMost: string;
    valuedPerson: string;
    valuedPossession: string;
  };
  lifestyle: {
    extras: { cost: number; description: string };
    fashion: { desription: string };
    housing: { cost: number; description: string };
    lifeStyle: { cost: number; description: string };
    traumaTeam: { cost: number; description: string };
  };
}

export interface FoundryBuddyFlags {
  sourceSystem: 'cyberpunk-red-buddy';
  sourceCharacterId: string;
  campaignId: string;
  campaignName: string;
  campaignEdition: CampaignEdition;
  characterType: 'pc' | 'npc';
  snapshotId: string;
  snapshotVersion: number;
  exportedAt: string;
  exportFormatVersion: string;
  targetFoundryVersion: '12';
  targetSystemId: 'cyberpunk-red-core';
  targetSystemCompatibility: string;
  characterLastModified: string | null;
  syncModel: 'manual_one_way';
  notes: {
    unsupportedItemsCount: number;
    preservedInNotesCount: number;
  };
}

export interface FoundryActorExportDocument {
  name: string;
  type: 'character';
  img: string;
  prototypeToken: {
    name: string;
    actorLink: boolean;
    disposition: number;
    sight: { enabled: boolean };
    bar1: { attribute: string };
  };
  system: FoundryCharacterActorSystem;
  items: FoundryEmbeddedItem[];
  effects: unknown[];
  flags: {
    'cyberpunk-red-core': Record<string, unknown>;
    'cyberpunk-red-buddy': FoundryBuddyFlags;
    exportSource: {
      world: string;
      system: 'cyberpunk-red-core';
      coreVersion: string;
      systemVersion: string;
    };
  };
}

export interface LoadedFoundrySourceBundle {
  characterRecord: CampaignCharacterRecord;
  campaignName: string;
  campaignEdition: CampaignEdition;
  progression: CharacterProgression | null;
  traumaTeamSubscription: CharacterTraumaTeamSubscription | null;
  healingState: CharacterHealingStateRecord | null;
  criticalInjuries: CharacterCriticalInjuryRecord[];
  loadedFromSupabaseAt: string;
  supplementalLoadWarnings: string[];
}

export type ValidationIssueSeverity = 'error' | 'warning' | 'info';

export type ValidationIssueStatus =
  | 'successfully_mapped'
  | 'unsupported_information'
  | 'missing_optional_information'
  | 'missing_required_information'
  | 'item_conversion_warning';

export interface FoundryValidationIssue {
  id: string;
  severity: ValidationIssueSeverity;
  status: ValidationIssueStatus;
  category:
    | 'identity'
    | 'attributes'
    | 'skills'
    | 'role'
    | 'vitals'
    | 'weapons'
    | 'armor'
    | 'cyberware'
    | 'inventory'
    | 'compatibility';
  message: string;
  itemName?: string;
}

export interface FoundryExportValidationReport {
  isValid: boolean;
  canDownload: boolean;
  overallStatus: ValidationIssueStatus;
  targetFoundryVersion: '12';
  targetSystemId: 'cyberpunk-red-core';
  characterName: string;
  attributesMappedCount: number;
  skillsMappedCount: number;
  rolesMappedCount: number;
  cyberwareMappedCount: number;
  weaponsMappedCount: number;
  armorMappedCount: number;
  inventoryItemsMappedCount: number;
  totalItemsMappedCount: number;
  unsupportedItemsCount: number;
  preservedFallbackNotes: string[];
  issues: FoundryValidationIssue[];
}

export interface FoundryExportBuildResult {
  canDownload: boolean;
  actorJson: FoundryActorExportDocument;
  jsonString: string;
  fileName: string;
  metadata: FoundryBuddyFlags;
  validationReport: FoundryExportValidationReport;
  sourceBundle: LoadedFoundrySourceBundle;
}
