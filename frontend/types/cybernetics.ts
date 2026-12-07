export type CyberneticsBodySystem =
  | 'neuralLink'
  | 'cyberaudioSuite'
  | 'rightCybereye'
  | 'leftCybereye'
  | 'rightCyberarm'
  | 'leftCyberarm'
  | 'rightCyberleg'
  | 'leftCyberleg'
  | 'internalCyberware'
  | 'externalCyberware'
  | 'fashionware'
  | 'borgware';

export type CyberneticsFoundationalKey =
  | 'neuralLink'
  | 'cyberaudioSuite'
  | 'rightCybereye'
  | 'leftCybereye'
  | 'rightCyberarm'
  | 'leftCyberarm'
  | 'rightCyberleg'
  | 'leftCyberleg';

export type CyberneticsSlotType =
  | 'foundational'
  | 'option'
  | 'internal'
  | 'external'
  | 'fashionware'
  | 'borgware';

/**
 * Targeted slot / housing capacities that Borgware and effects can expand cleanly.
 */
export type DynamicSlotTargetKey =
  | 'cybereyes'
  | 'cyberarms'
  | 'cyberlegs'
  | CyberneticsBodySystem;

export type CyberneticEffectType =
  | 'expand_slot_capacity'
  | 'armor_modifier'
  | 'humanity_modifier'
  | 'attribute_modifier'
  | 'stat_modifier'
  | 'requirement_modifier'
  | 'descriptive';

export type CyberneticEffectStackingRule = 'stack' | 'highest' | 'unique_per_item';

export interface CyberneticEffectDefinition {
  id: string;
  type: CyberneticEffectType;
  target: string;
  value: number;
  stackingRule: CyberneticEffectStackingRule;
  condition?: string;
  enabled: boolean;
  description?: string;
}

export interface HomebrewAttributeRequirement {
  stat: 'BODY' | 'REF' | 'DEX' | 'TECH' | 'EMP' | 'WILL';
  min: number;
}

export interface HomebrewHumanityConfig {
  amount: number;
  label?: string;
  mode: 'standard_formula' | 'fixed';
  customMaxPenalty?: number;
  note?: string;
}

export interface HomebrewArmorConfig {
  grantsArmor: boolean;
  sp: number;
  coverage: 'none' | 'body' | 'head' | 'both';
  armorType: string;
  stacking: 'non_stacking' | 'additive';
}

export interface HomebrewCyberneticDefinition {
  version: 1;
  isHomebrew: true;
  archived?: boolean;
  visibility: 'campaign' | 'gm_only';
  cyberneticType: 'standard' | 'borgware';
  bodySystem: CyberneticsBodySystem;
  anatomicalLabel?: string;
  slotCategory: DynamicSlotTargetKey;
  manufacturer: string;
  rarity: string;
  slotsRequired: number;
  compatibleSystems: CyberneticsBodySystem[];
  requiredCybernetics: string[];
  requiredAttributes: HomebrewAttributeRequirement[];
  restrictionNote?: string;
  humanityConfig: HomebrewHumanityConfig;
  armorConfig: HomebrewArmorConfig;
  effects: CyberneticEffectDefinition[];
}

export interface BodySystemDefinition {
  id: CyberneticsBodySystem;
  title: string;
  shortLabel: string;
  side: 'left' | 'right';
  pillar: 'sensory_neural' | 'limbs' | 'body_mods';
  requiresFoundationalBase: boolean;
  foundationalKey?: CyberneticsFoundationalKey;
  description: string;
  maxSlots: number;
  highlightZone: CyberneticsBodySystem;
}

export interface CyberneticItemSpec {
  marketplaceItemId?: string;
  name: string;
  itemType: string;
  description: string;
  price: number;
  humanityLoss: number;
  humanityLossLabel: string;
  humanityMode?: 'standard_formula' | 'fixed';
  maxHumanityPenaltyOverride?: number;
  armorSp: number;
  armorCoverage?: 'none' | 'body' | 'head' | 'both';
  armorStacking?: 'non_stacking' | 'additive';
  bodySystem: CyberneticsBodySystem;
  slotType: CyberneticsSlotType;
  slotCategory?: DynamicSlotTargetKey;
  slotsRequired?: number;
  compatibleSystems?: CyberneticsBodySystem[];
  requiredCybernetics?: string[];
  requiredAttributes?: HomebrewAttributeRequirement[];
  foundationalKey?: CyberneticsFoundationalKey;
  requiresFoundational?: CyberneticsFoundationalKey;
  requirementText: string;
  effect: string;
  imageUrl?: string | null;
  graphicId?: string;
  isBorgware?: boolean;
  isHomebrew?: boolean;
  homebrew?: HomebrewCyberneticDefinition;
  effects?: CyberneticEffectDefinition[];
}

export interface InstalledCyberneticView {
  slotId: string;
  storageKind:
    | 'foundational_base'
    | 'foundational_slot'
    | 'internal'
    | 'external'
    | 'fashionware'
    | 'borgware'
    | 'extra_housing';
  storageKey: string;
  bodySystem: CyberneticsBodySystem;
  name: string;
  description: string;
  humanityLoss: number;
  humanityMode?: 'standard_formula' | 'fixed';
  armorSp: number;
  armorCoverage?: 'none' | 'body' | 'head' | 'both';
  armorStacking?: 'non_stacking' | 'additive';
  price: number;
  slotsConsumed?: number;
  slotCategory?: DynamicSlotTargetKey;
  assetId?: string;
  isFoundationalBase?: boolean;
  isBorgware?: boolean;
  isHomebrew?: boolean;
  homebrew?: HomebrewCyberneticDefinition;
  effects?: CyberneticEffectDefinition[];
}

export interface HumanityStatsSummary {
  baseMaxHumanity: number;
  maxHumanityReduction: number;
  effectiveMaxHumanity: number;
  totalHumanityLoss: number;
  currentHumanity: number;
  empPenalty: number;
  effectiveEmp: number;
  cyberpsychosisRisk: boolean;
  bonusDeltaFromEffects?: number;
}

export interface ArmorStatsSummary {
  wornHeadSp: number;
  wornBodySp: number;
  shieldSp: number;
  cyberwareHeadSp: number;
  cyberwareBodySp: number;
  additiveHeadBonusSp?: number;
  additiveBodyBonusSp?: number;
  effectiveHeadSp: number;
  effectiveBodySp: number;
  cyberwareArmorSources: string[];
  nonStackingRule: string;
}

export interface SlotCapacityStatus {
  key: DynamicSlotTargetKey;
  label: string;
  baseCapacity: number;
  borgwareBonus: number;
  totalCapacity: number;
  installedCount: number;
  availableSlots: number;
  contributingItems: { name: string; bonus: number }[];
}

export interface StatModifierSummary {
  key: string;
  delta: number;
  sources: string[];
}

export interface ProcessedCyberneticEffectsSummary {
  installed: InstalledCyberneticView[];
  slotCapacities: Record<DynamicSlotTargetKey, SlotCapacityStatus>;
  humanitySummary: HumanityStatsSummary;
  armorSummary: ArmorStatsSummary;
  attributeModifiers: Record<string, StatModifierSummary>;
  secondaryModifiers: Record<string, StatModifierSummary>;
  requirementWaivers: { bypassFoundational: boolean; bodyRequirementReduction: number };
  descriptiveEffects: { itemName: string; description: string }[];
}

export interface BorgwareRemovalConflict {
  hasConflict: boolean;
  conflicts: {
    categoryKey: DynamicSlotTargetKey;
    categoryLabel: string;
    currentCapacity: number;
    newCapacity: number;
    currentlyInstalled: number;
    exceedingCount: number;
    excessItems: InstalledCyberneticView[];
  }[];
}

export interface CyberneticAssetRecord {
  id: string;
  campaignId: string;
  characterId: string;
  ownerUserId: string | null;
  marketplaceItemId: string | null;
  itemName: string;
  bodySystem: CyberneticsBodySystem;
  slotType: string;
  status: 'owned_ready' | 'installed' | 'removed';
  purchaseType: string;
  unitPrice: number;
  humanityLoss: number;
  armorSp: number;
  installedSlotId: string | null;
  itemSnapshot: Record<string, unknown>;
  createdAt: string | null;
  updatedAt: string | null;
}
