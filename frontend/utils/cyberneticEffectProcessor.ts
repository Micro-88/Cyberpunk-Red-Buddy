import {
  ArmorSection,
  CompleteCharacter,
  CoreStats,
  CyberwareData,
  CyberwareOptionSlot,
  FoundationalCyberware,
} from '../types/character';
import {
  ArmorStatsSummary,
  BorgwareRemovalConflict,
  CyberneticEffectDefinition,
  CyberneticEffectType,
  CyberneticItemSpec,
  CyberneticsBodySystem,
  CyberneticsFoundationalKey,
  DynamicSlotTargetKey,
  HomebrewCyberneticDefinition,
  HumanityStatsSummary,
  InstalledCyberneticView,
  ProcessedCyberneticEffectsSummary,
  SlotCapacityStatus,
  StatModifierSummary,
} from '../types/cybernetics';

export const SLOT_TARGET_METADATA: Record<
  DynamicSlotTargetKey,
  { label: string; baseCapacity: number; categoryKind: 'housing' | 'module' }
> = {
  cybereyes: { label: 'Cybereyes (Ocular Sockets)', baseCapacity: 2, categoryKind: 'housing' },
  cyberarms: { label: 'Cyberarms (Arm Mounts)', baseCapacity: 2, categoryKind: 'housing' },
  cyberlegs: { label: 'Cyberlegs (Leg Mounts)', baseCapacity: 2, categoryKind: 'housing' },
  neuralLink: { label: 'Neural Link Options', baseCapacity: 5, categoryKind: 'module' },
  cyberaudioSuite: { label: 'Cyberaudio Options', baseCapacity: 3, categoryKind: 'module' },
  rightCybereye: { label: 'Right Cybereye Options', baseCapacity: 3, categoryKind: 'module' },
  leftCybereye: { label: 'Left Cybereye Options', baseCapacity: 3, categoryKind: 'module' },
  rightCyberarm: { label: 'Right Cyberarm Options', baseCapacity: 4, categoryKind: 'module' },
  leftCyberarm: { label: 'Left Cyberarm Options', baseCapacity: 4, categoryKind: 'module' },
  rightCyberleg: { label: 'Right Cyberleg Options', baseCapacity: 3, categoryKind: 'module' },
  leftCyberleg: { label: 'Left Cyberleg Options', baseCapacity: 3, categoryKind: 'module' },
  internalCyberware: { label: 'Internal Cyberware Slots', baseCapacity: 7, categoryKind: 'module' },
  externalCyberware: { label: 'External Cyberware Slots', baseCapacity: 7, categoryKind: 'module' },
  fashionware: { label: 'Fashionware Slots', baseCapacity: 7, categoryKind: 'module' },
  borgware: { label: 'Borgware Slots', baseCapacity: 4, categoryKind: 'module' },
};

export const VALID_EFFECT_TYPES: CyberneticEffectType[] = [
  'expand_slot_capacity',
  'armor_modifier',
  'humanity_modifier',
  'attribute_modifier',
  'stat_modifier',
  'requirement_modifier',
  'descriptive',
];

export const VALID_ATTRIBUTE_TARGETS = [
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
] as const;

export const VALID_SECONDARY_STAT_TARGETS = [
  'initiative',
  'maxHp',
  'perception',
  'stealth',
  'meleeDamage',
  'rangedAttack',
  'wardrobeStyle',
] as const;

function parseArmorSpFallback(name: string, description?: string, explicitSp?: number): number {
  if (typeof explicitSp === 'number' && Number.isFinite(explicitSp) && explicitSp > 0) {
    return Math.round(explicitSp);
  }
  const combined = `${name} ${description || ''}`;
  const lower = combined.toLowerCase();
  if (lower.includes('subdermal armor')) {
    const m = combined.match(/sp\s*(\d+)/i);
    return m ? parseInt(m[1], 10) : 11;
  }
  if (lower.includes('skinweave')) {
    const m = combined.match(/sp\s*(\d+)/i);
    return m ? parseInt(m[1], 10) : 7;
  }
  const spMatch = combined.match(/\bsp\s*(\d+)\b/i);
  return spMatch ? parseInt(spMatch[1], 10) : 0;
}

export function extractInstalledWithEffects(cyberware: CyberwareData): InstalledCyberneticView[] {
  const list: InstalledCyberneticView[] = [];
  const foundationalKeys: CyberneticsFoundationalKey[] = [
    'cyberaudioSuite',
    'neuralLink',
    'rightCybereye',
    'leftCybereye',
    'rightCyberarm',
    'leftCyberarm',
    'rightCyberleg',
    'leftCyberleg',
  ];

  for (const key of foundationalKeys) {
    const f = cyberware[key] as FoundationalCyberware | undefined;
    if (!f) continue;

    if (f.installed) {
      list.push({
        slotId: `base_${key}`,
        storageKind: 'foundational_base',
        storageKey: key,
        bodySystem: key,
        name: f.name || key,
        description: f.data || 'Foundational hardware base.',
        humanityLoss: f.humanityLoss ?? (key === 'rightCyberleg' || key === 'leftCyberleg' ? 3 : 7),
        humanityMode: f.humanityMode || 'standard_formula',
        armorSp: 0,
        price: f.price ?? (key.includes('Cybereye') || key.includes('Cyberleg') ? 100 : 500),
        assetId: f.assetId,
        isFoundationalBase: true,
        isHomebrew: f.isHomebrew,
        homebrew: f.homebrew,
        effects: f.effects || f.homebrew?.effects,
      });
    }

    for (const slot of f.slots || []) {
      list.push({
        slotId: slot.id,
        storageKind: 'foundational_slot',
        storageKey: key,
        bodySystem: key,
        name: slot.name,
        description: slot.data,
        humanityLoss: slot.humanityLoss || 0,
        humanityMode: slot.humanityMode || slot.homebrew?.humanityConfig.mode || 'standard_formula',
        armorSp: parseArmorSpFallback(slot.name, slot.data, slot.armorSp),
        armorCoverage: slot.armorCoverage || slot.homebrew?.armorConfig.coverage,
        armorStacking: slot.armorStacking || slot.homebrew?.armorConfig.stacking,
        price: typeof slot.price === 'number' ? slot.price : 0,
        slotsConsumed: slot.slotsConsumed || slot.homebrew?.slotsRequired || 1,
        slotCategory: slot.slotCategory || slot.homebrew?.slotCategory,
        assetId: slot.assetId,
        isHomebrew: slot.isHomebrew,
        homebrew: slot.homebrew,
        effects: slot.effects || slot.homebrew?.effects,
      });
    }
  }

  const arrayDefs: {
    key: 'internalCyberware' | 'externalCyberware' | 'fashionware' | 'borgware';
    kind: InstalledCyberneticView['storageKind'];
  }[] = [
    { key: 'internalCyberware', kind: 'internal' },
    { key: 'externalCyberware', kind: 'external' },
    { key: 'fashionware', kind: 'fashionware' },
    { key: 'borgware', kind: 'borgware' },
  ];

  for (const { key, kind } of arrayDefs) {
    const arr = (cyberware[key] || []) as CyberwareOptionSlot[];
    for (const slot of arr) {
      list.push({
        slotId: slot.id,
        storageKind: kind,
        storageKey: key,
        bodySystem: key,
        name: slot.name,
        description: slot.data,
        humanityLoss: slot.humanityLoss || 0,
        humanityMode: slot.humanityMode || slot.homebrew?.humanityConfig.mode || 'standard_formula',
        armorSp: parseArmorSpFallback(slot.name, slot.data, slot.armorSp),
        armorCoverage: slot.armorCoverage || slot.homebrew?.armorConfig.coverage,
        armorStacking: slot.armorStacking || slot.homebrew?.armorConfig.stacking,
        price: typeof slot.price === 'number' ? slot.price : 0,
        slotsConsumed: slot.slotsConsumed || slot.homebrew?.slotsRequired || 1,
        slotCategory: slot.slotCategory || slot.homebrew?.slotCategory,
        assetId: slot.assetId,
        isBorgware: kind === 'borgware' || slot.homebrew?.cyberneticType === 'borgware',
        isHomebrew: slot.isHomebrew,
        homebrew: slot.homebrew,
        effects: slot.effects || slot.homebrew?.effects,
      });
    }
  }

  // Dynamic expanded Borgware housings (e.g. extra Cybereyes from MultiOptic Mount)
  for (const housing of cyberware.extraHousings || []) {
    const fallbackSys: CyberneticsBodySystem =
      housing.kind === 'cybereye'
        ? 'rightCybereye'
        : housing.kind === 'cyberarm'
        ? 'rightCyberarm'
        : 'rightCyberleg';
    list.push({
      slotId: housing.id,
      storageKind: 'extra_housing',
      storageKey: 'extraHousings',
      bodySystem: fallbackSys,
      name: housing.name,
      description: housing.data,
      humanityLoss: housing.humanityLoss || 0,
      humanityMode: housing.humanityMode || 'standard_formula',
      armorSp: 0,
      price: housing.price || 0,
      slotCategory:
        housing.kind === 'cybereye'
          ? 'cybereyes'
          : housing.kind === 'cyberarm'
          ? 'cyberarms'
          : 'cyberlegs',
      assetId: housing.assetId,
      isFoundationalBase: true,
      isHomebrew: housing.isHomebrew,
      homebrew: housing.homebrew,
      effects: housing.effects || housing.homebrew?.effects,
    });
  }

  return list;
}

/**
 * Universal Name-Agnostic Effect Processor:
 * Evaluates EVERY cybernetic strictly by its structured `effects[]`, `armorConfig`,
 * `humanityConfig`, and `slotsConsumed` properties—never hardcoding item names.
 */
export function evaluateCharacterCyberneticEffects(
  character: CompleteCharacter,
  overrideInstalled?: InstalledCyberneticView[],
  overrideExtraHousingCounts?: { cybereye: number; cyberarm: number; cyberleg: number }
): ProcessedCyberneticEffectsSummary {
  const installed = overrideInstalled || extractInstalledWithEffects(character.cyberware);

  // Initialize slot capacities cleanly
  const slotCapacities = {} as Record<DynamicSlotTargetKey, SlotCapacityStatus>;
  for (const key of Object.keys(SLOT_TARGET_METADATA) as DynamicSlotTargetKey[]) {
    const meta = SLOT_TARGET_METADATA[key];
    slotCapacities[key] = {
      key,
      label: meta.label,
      baseCapacity: meta.baseCapacity,
      borgwareBonus: 0,
      totalCapacity: meta.baseCapacity,
      installedCount: 0,
      availableSlots: meta.baseCapacity,
      contributingItems: [],
    };
  }

  const attributeModifiers: Record<string, StatModifierSummary> = {};
  const secondaryModifiers: Record<string, StatModifierSummary> = {};
  const descriptiveEffects: { itemName: string; description: string }[] = [];

  // Deduplication sets so identical effects from same slotInstance or unique_per_item never double-count
  const seenEffectInstances = new Set<string>();
  const highestTracker = new Map<string, number>();
  const uniquePerItemName = new Set<string>();

  let effectCurrentHumanityDelta = 0;
  let effectMaxHumanityDelta = 0;

  let nonStackCyberHeadSp = 0;
  let nonStackCyberBodySp = 0;
  let additiveHeadBonusSp = 0;
  let additiveBodyBonusSp = 0;
  const cyberwareArmorSources: string[] = [];

  let bypassFoundational = false;
  let bodyRequirementReduction = 0;

  for (const item of installed) {
    // 1. Direct Armor properties on item
    if (item.armorSp > 0) {
      const cov = item.armorCoverage || 'both';
      const stackMode = item.armorStacking || 'non_stacking';
      cyberwareArmorSources.push(
        `${item.name} (SP ${item.armorSp}${stackMode === 'additive' ? ' +stack' : ''})`
      );
      if (stackMode === 'additive') {
        if (cov === 'head' || cov === 'both') additiveHeadBonusSp += item.armorSp;
        if (cov === 'body' || cov === 'both') additiveBodyBonusSp += item.armorSp;
      } else {
        if (cov === 'head' || cov === 'both') nonStackCyberHeadSp = Math.max(nonStackCyberHeadSp, item.armorSp);
        if (cov === 'body' || cov === 'both') nonStackCyberBodySp = Math.max(nonStackCyberBodySp, item.armorSp);
      }
    }

    // 2. Structured Effect Definitions
    for (const eff of item.effects || []) {
      if (!eff || eff.enabled === false) continue;

      const instanceKey = `${item.slotId}::${eff.id}`;
      if (seenEffectInstances.has(instanceKey)) continue;
      seenEffectInstances.add(instanceKey);

      if (eff.stackingRule === 'unique_per_item') {
        const uKey = `${item.name.toLowerCase()}::${eff.type}::${eff.target}`;
        if (uniquePerItemName.has(uKey)) continue;
        uniquePerItemName.add(uKey);
      }

      const val = Number(eff.value) || 0;

      if (eff.type === 'expand_slot_capacity') {
        const targetKey = eff.target as DynamicSlotTargetKey;
        if (slotCapacities[targetKey] && val > 0) {
          if (eff.stackingRule === 'highest') {
            const hKey = `cap::${targetKey}`;
            const prevBest = highestTracker.get(hKey) ?? 0;
            if (val > prevBest) {
              slotCapacities[targetKey].borgwareBonus += val - prevBest;
              highestTracker.set(hKey, val);
              slotCapacities[targetKey].contributingItems.push({ name: item.name, bonus: val });
            }
          } else {
            slotCapacities[targetKey].borgwareBonus += val;
            slotCapacities[targetKey].contributingItems.push({ name: item.name, bonus: val });
          }
        }
      } else if (eff.type === 'armor_modifier') {
        const cov = (eff.target || 'both') as 'head' | 'body' | 'both';
        const isAdditive = eff.stackingRule === 'stack';
        if (val > 0) {
          cyberwareArmorSources.push(`${item.name} [Effect SP ${val}${isAdditive ? ' +stack' : ''}]`);
          if (isAdditive) {
            if (cov === 'head' || cov === 'both') additiveHeadBonusSp += val;
            if (cov === 'body' || cov === 'both') additiveBodyBonusSp += val;
          } else {
            if (cov === 'head' || cov === 'both') nonStackCyberHeadSp = Math.max(nonStackCyberHeadSp, val);
            if (cov === 'body' || cov === 'both') nonStackCyberBodySp = Math.max(nonStackCyberBodySp, val);
          }
        }
      } else if (eff.type === 'humanity_modifier') {
        if (eff.target === 'maxHumanity') {
          effectMaxHumanityDelta += val;
        } else {
          effectCurrentHumanityDelta += val;
        }
      } else if (eff.type === 'attribute_modifier') {
        const statKey = eff.target.toUpperCase();
        if (!attributeModifiers[statKey]) {
          attributeModifiers[statKey] = { key: statKey, delta: 0, sources: [] };
        }
        if (eff.stackingRule === 'highest') {
          const hKey = `attr::${statKey}`;
          const prev = highestTracker.get(hKey) ?? 0;
          if (Math.abs(val) > Math.abs(prev)) {
            attributeModifiers[statKey].delta += val - prev;
            highestTracker.set(hKey, val);
            attributeModifiers[statKey].sources.push(`${item.name} (${val >= 0 ? '+' : ''}${val})`);
          }
        } else {
          attributeModifiers[statKey].delta += val;
          attributeModifiers[statKey].sources.push(`${item.name} (${val >= 0 ? '+' : ''}${val})`);
        }
      } else if (eff.type === 'stat_modifier') {
        const statKey = eff.target;
        if (!secondaryModifiers[statKey]) {
          secondaryModifiers[statKey] = { key: statKey, delta: 0, sources: [] };
        }
        if (eff.stackingRule === 'highest') {
          const hKey = `stat::${statKey}`;
          const prev = highestTracker.get(hKey) ?? 0;
          if (Math.abs(val) > Math.abs(prev)) {
            secondaryModifiers[statKey].delta += val - prev;
            highestTracker.set(hKey, val);
            secondaryModifiers[statKey].sources.push(`${item.name} (${val >= 0 ? '+' : ''}${val})`);
          }
        } else {
          secondaryModifiers[statKey].delta += val;
          secondaryModifiers[statKey].sources.push(`${item.name} (${val >= 0 ? '+' : ''}${val})`);
        }
      } else if (eff.type === 'requirement_modifier') {
        if (eff.target === 'bypass_foundational') bypassFoundational = true;
        if (eff.target === 'reduce_body_req') bodyRequirementReduction += Math.max(0, val);
      } else if (eff.type === 'descriptive') {
        descriptiveEffects.push({
          itemName: item.name,
          description: eff.description || `${eff.target}: ${eff.value || 'Active'}`,
        });
      }
    }
  }

  // Count occupied slots for each module category
  for (const item of installed) {
    if (!item.isFoundationalBase && slotCapacities[item.bodySystem]) {
      slotCapacities[item.bodySystem].installedCount += item.slotsConsumed || 1;
    }
  }

  // Count housing sockets (`cybereyes`, `cyberarms`, `cyberlegs`)
  const extraEyes =
    overrideExtraHousingCounts?.cybereye ??
    (character.cyberware.extraHousings || []).filter((h) => h.kind === 'cybereye').length;
  const extraArms =
    overrideExtraHousingCounts?.cyberarm ??
    (character.cyberware.extraHousings || []).filter((h) => h.kind === 'cyberarm').length;
  const extraLegs =
    overrideExtraHousingCounts?.cyberleg ??
    (character.cyberware.extraHousings || []).filter((h) => h.kind === 'cyberleg').length;

  const baseEyeRight = installed.some((i) => i.slotId === 'base_rightCybereye') ? 1 : 0;
  const baseEyeLeft = installed.some((i) => i.slotId === 'base_leftCybereye') ? 1 : 0;
  slotCapacities.cybereyes.installedCount = baseEyeRight + baseEyeLeft + extraEyes;

  const baseArmRight = installed.some((i) => i.slotId === 'base_rightCyberarm') ? 1 : 0;
  const baseArmLeft = installed.some((i) => i.slotId === 'base_leftCyberarm') ? 1 : 0;
  slotCapacities.cyberarms.installedCount = baseArmRight + baseArmLeft + extraArms;

  const baseLegRight = installed.some((i) => i.slotId === 'base_rightCyberleg') ? 1 : 0;
  const baseLegLeft = installed.some((i) => i.slotId === 'base_leftCyberleg') ? 1 : 0;
  slotCapacities.cyberlegs.installedCount = baseLegRight + baseLegLeft + extraLegs;

  // Finalize totals & remaining capacities
  for (const key of Object.keys(slotCapacities) as DynamicSlotTargetKey[]) {
    const cap = slotCapacities[key];
    cap.totalCapacity = cap.baseCapacity + cap.borgwareBonus;
    cap.availableSlots = Math.max(0, cap.totalCapacity - cap.installedCount);
  }

  // Humanity Calculation (Preserves EMP * 10 base)
  const stats: CoreStats = character.stats;
  const emp = Math.max(0, Number(stats.EMP) || 0);
  const baseMaxHumanity = emp > 0 ? emp * 10 : Math.max(0, Number(stats.maxHumanity) || 0);

  let totalHumanityLoss = 0;
  let maxHumanityReduction = 0;

  for (const item of installed) {
    const hl = Math.max(0, item.humanityLoss || 0);
    totalHumanityLoss += hl;
    if (hl > 0 && item.humanityMode !== 'fixed') {
      const customPen = item.homebrew?.humanityConfig.customMaxPenalty;
      maxHumanityReduction +=
        typeof customPen === 'number' ? Math.max(0, customPen) : item.isBorgware ? 4 : 2;
    }
  }

  const therapyRecovered = Math.max(0, Number(stats.therapyRecovered) || 0);
  const effectiveMaxHumanity = Math.max(
    0,
    baseMaxHumanity - maxHumanityReduction + effectMaxHumanityDelta
  );
  const currentHumanity = Math.max(
    0,
    Math.min(
      effectiveMaxHumanity,
      baseMaxHumanity - totalHumanityLoss + effectCurrentHumanityDelta + therapyRecovered
    )
  );
  const netHumanityLost = Math.max(0, totalHumanityLoss - therapyRecovered);
  const empPenalty = Math.floor(netHumanityLost / 10);
  const effectiveEmp = Math.max(0, emp - empPenalty);

  const humanitySummary: HumanityStatsSummary = {
    baseMaxHumanity,
    maxHumanityReduction,
    effectiveMaxHumanity,
    totalHumanityLoss,
    currentHumanity,
    empPenalty,
    effectiveEmp,
    cyberpsychosisRisk: currentHumanity <= 20,
    bonusDeltaFromEffects: effectCurrentHumanityDelta + effectMaxHumanityDelta,
  };

  // Armor Calculation (Non-stacking RED base + optional additive effect bonus)
  const armor: ArmorSection = character.armor;
  const wornHeadSp = Math.max(0, Number(armor?.head?.sp) || 0);
  const wornBodySp = Math.max(0, Number(armor?.body?.sp) || 0);
  const shieldSp = Math.max(0, Number(armor?.shield?.sp) || 0);

  const armorSummary: ArmorStatsSummary = {
    wornHeadSp,
    wornBodySp,
    shieldSp,
    cyberwareHeadSp: nonStackCyberHeadSp,
    cyberwareBodySp: nonStackCyberBodySp,
    additiveHeadBonusSp,
    additiveBodyBonusSp,
    effectiveHeadSp: Math.max(wornHeadSp, nonStackCyberHeadSp) + additiveHeadBonusSp,
    effectiveBodySp: Math.max(wornBodySp, nonStackCyberBodySp) + additiveBodyBonusSp,
    cyberwareArmorSources,
    nonStackingRule:
      'Cyberpunk RED Rule: Non-stacking Cyberware Armor takes highest SP vs worn armor. Explicit additive effects stack cleanly on top.',
  };

  return {
    installed,
    slotCapacities,
    humanitySummary,
    armorSummary,
    attributeModifiers,
    secondaryModifiers,
    requirementWaivers: { bypassFoundational, bodyRequirementReduction },
    descriptiveEffects,
  };
}

export function checkBorgwareRemovalConflict(
  character: CompleteCharacter,
  itemToRemove: InstalledCyberneticView
): BorgwareRemovalConflict {
  const before = evaluateCharacterCyberneticEffects(character);
  const remaining = before.installed.filter((i) => i.slotId !== itemToRemove.slotId);
  const after = evaluateCharacterCyberneticEffects(character, remaining);

  const conflicts: BorgwareRemovalConflict['conflicts'] = [];

  for (const key of Object.keys(before.slotCapacities) as DynamicSlotTargetKey[]) {
    const capBefore = before.slotCapacities[key];
    const capAfter = after.slotCapacities[key];

    if (capAfter.totalCapacity < capBefore.installedCount) {
      const exceedingCount = capBefore.installedCount - capAfter.totalCapacity;
      const excessItems = before.installed.filter((it) => {
        if (it.slotId === itemToRemove.slotId) return false;
        if (key === 'cybereyes') {
          return it.storageKind === 'extra_housing' && it.slotCategory === 'cybereyes';
        }
        if (key === 'cyberarms') {
          return it.storageKind === 'extra_housing' && it.slotCategory === 'cyberarms';
        }
        if (key === 'cyberlegs') {
          return it.storageKind === 'extra_housing' && it.slotCategory === 'cyberlegs';
        }
        return !it.isFoundationalBase && it.bodySystem === key;
      });

      conflicts.push({
        categoryKey: key,
        categoryLabel: capBefore.label,
        currentCapacity: capBefore.totalCapacity,
        newCapacity: capAfter.totalCapacity,
        currentlyInstalled: capBefore.installedCount,
        exceedingCount,
        excessItems: excessItems.slice(-exceedingCount),
      });
    }
  }

  return {
    hasConflict: conflicts.length > 0,
    conflicts,
  };
}

export function validateHomebrewDefinition(
  itemName: string,
  price: number,
  def: HomebrewCyberneticDefinition
): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const cleanName = itemName.trim();

  if (!cleanName || cleanName.length < 2) {
    errors.push('Cybernetic Name must be at least 2 characters.');
  }
  if (!Number.isFinite(price) || price < 0) {
    errors.push('Price in EB must be 0 or greater.');
  }
  if (!Number.isFinite(def.humanityConfig.amount) || def.humanityConfig.amount < 0) {
    errors.push('Humanity Loss must be 0 or greater.');
  }
  if (!Number.isFinite(def.slotsRequired) || def.slotsRequired < 1) {
    errors.push('Required installation slots must be at least 1.');
  }
  if (!def.compatibleSystems || def.compatibleSystems.length === 0) {
    errors.push('Select at least one compatible body system.');
  } else if (!def.compatibleSystems.includes(def.bodySystem)) {
    errors.push('Compatible body systems must include the primary Body System.');
  }
  if (def.armorConfig.grantsArmor && (def.armorConfig.sp <= 0 || !Number.isFinite(def.armorConfig.sp))) {
    errors.push('Armor SP must be greater than 0 when Armor contribution is enabled.');
  }

  const seenSig = new Set<string>();
  for (let i = 0; i < def.effects.length; i++) {
    const eff = def.effects[i];
    if (!VALID_EFFECT_TYPES.includes(eff.type)) {
      errors.push(`Effect #${i + 1}: Unsupported effect type "${eff.type}".`);
      continue;
    }
    if (!eff.target || !eff.target.trim()) {
      errors.push(`Effect #${i + 1}: Target field cannot be empty.`);
    }
    if (eff.type === 'expand_slot_capacity') {
      if (!SLOT_TARGET_METADATA[eff.target as DynamicSlotTargetKey]) {
        errors.push(`Effect #${i + 1}: Invalid slot expansion target "${eff.target}".`);
      }
      if (!Number.isFinite(eff.value) || eff.value <= 0) {
        errors.push(`Effect #${i + 1}: Negative or zero slot expansion (${eff.value}) is not supported.`);
      }
    }
    const sig = `${eff.type}::${eff.target}::${eff.condition || 'always'}`;
    if (eff.type !== 'descriptive' && eff.enabled && seenSig.has(sig)) {
      errors.push(`Duplicate active effect detected (${eff.type} on "${eff.target}"). Combine or disable duplicate.`);
    }
    if (eff.enabled) seenSig.add(sig);
  }

  return { valid: errors.length === 0, errors };
}

export function buildEffectsFromHomebrewDefinition(
  def: HomebrewCyberneticDefinition
): CyberneticEffectDefinition[] {
  return (def.effects || []).map((e) => ({ ...e }));
}

export function homebrewDefinitionToInstalledView(
  itemName: string,
  price: number,
  description: string,
  def: HomebrewCyberneticDefinition,
  slotId = '__preview_slot__'
): InstalledCyberneticView {
  return {
    slotId,
    storageKind: def.cyberneticType === 'borgware' ? 'borgware' : 'internal',
    storageKey: def.bodySystem,
    bodySystem: def.bodySystem,
    name: itemName || 'Homebrew Cybernetic',
    description,
    humanityLoss: Math.max(0, Number(def.humanityConfig.amount) || 0),
    humanityMode: def.humanityConfig.mode,
    armorSp: def.armorConfig.grantsArmor ? Math.max(0, Number(def.armorConfig.sp) || 0) : 0,
    armorCoverage: def.armorConfig.grantsArmor ? def.armorConfig.coverage : 'none',
    armorStacking: def.armorConfig.stacking,
    price: Math.max(0, Number(price) || 0),
    slotsConsumed: Math.max(1, Number(def.slotsRequired) || 1),
    slotCategory: def.slotCategory,
    isBorgware: def.cyberneticType === 'borgware',
    isHomebrew: true,
    homebrew: def,
    effects: buildEffectsFromHomebrewDefinition(def),
  };
}

/**
 * Live Preview Engine:
 * Uses the EXACT SAME `evaluateCharacterCyberneticEffects` used by the live HUD.
 */
export function previewHomebrewImpact(
  character: CompleteCharacter,
  itemName: string,
  price: number,
  description: string,
  def: HomebrewCyberneticDefinition
): {
  validation: { valid: boolean; errors: string[] };
  before: ProcessedCyberneticEffectsSummary;
  after: ProcessedCyberneticEffectsSummary;
  previewSpec: CyberneticItemSpec;
} {
  const validation = validateHomebrewDefinition(itemName, price, def);
  const before = evaluateCharacterCyberneticEffects(character);
  const previewView = homebrewDefinitionToInstalledView(itemName, price, description, def);
  const after = evaluateCharacterCyberneticEffects(character, [...before.installed, previewView]);

  const previewSpec: CyberneticItemSpec = {
    name: itemName || 'Homebrew Cybernetic',
    itemType: def.cyberneticType === 'borgware' ? 'Borgware [Homebrew]' : 'Homebrew Cyberware',
    description,
    price,
    humanityLoss: def.humanityConfig.amount,
    humanityLossLabel: def.humanityConfig.label || `${def.humanityConfig.amount}`,
    humanityMode: def.humanityConfig.mode,
    maxHumanityPenaltyOverride: def.humanityConfig.customMaxPenalty,
    armorSp: def.armorConfig.grantsArmor ? def.armorConfig.sp : 0,
    armorCoverage: def.armorConfig.grantsArmor ? def.armorConfig.coverage : 'none',
    armorStacking: def.armorConfig.stacking,
    bodySystem: def.bodySystem,
    slotType: def.cyberneticType === 'borgware' ? 'borgware' : 'option',
    slotCategory: def.slotCategory,
    slotsRequired: def.slotsRequired,
    compatibleSystems: def.compatibleSystems,
    requiredCybernetics: def.requiredCybernetics,
    requiredAttributes: def.requiredAttributes,
    requirementText: def.restrictionNote || 'Clinic / Homebrew',
    effect: description,
    isBorgware: def.cyberneticType === 'borgware',
    isHomebrew: true,
    homebrew: def,
    effects: def.effects,
  };

  return { validation, before, after, previewSpec };
}
