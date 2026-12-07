import {
  ArmorSection,
  CompleteCharacter,
  CoreStats,
  CyberwareData,
  CyberwareOptionSlot,
  FoundationalCyberware,
} from '../types/character';
import { CampaignMarketplaceItem } from '../types/campaign';
import {
  BodySystemDefinition,
  CyberneticEffectDefinition,
  CyberneticItemSpec,
  CyberneticsBodySystem,
  CyberneticsFoundationalKey,
  DynamicSlotTargetKey,
  HomebrewCyberneticDefinition,
  InstalledCyberneticView,
} from '../types/cybernetics';
import {
  evaluateCharacterCyberneticEffects,
  extractInstalledWithEffects,
} from './cyberneticEffectProcessor';

/**
 * Exact 12 Cyberpunk RED Core Rulebook / Character Creator Cyberware Categories
 */
export const BODY_SYSTEM_DEFINITIONS: BodySystemDefinition[] = [
  // Left Column (Sensory, Neural & Arms)
  {
    id: 'neuralLink',
    title: 'NEURAL LINK',
    shortLabel: 'NEURAL',
    side: 'left',
    pillar: 'sensory_neural',
    requiresFoundationalBase: true,
    foundationalKey: 'neuralLink',
    description: 'Spinal neural backbone (5 option slots: Interface Plugs, Sandevistan, Kerenzikov, Chipware).',
    maxSlots: 5,
    highlightZone: 'neuralLink',
  },
  {
    id: 'cyberaudioSuite',
    title: 'CYBERAUDIO SUITE',
    shortLabel: 'CYBERAUDIO',
    side: 'left',
    pillar: 'sensory_neural',
    requiresFoundationalBase: true,
    foundationalKey: 'cyberaudioSuite',
    description: 'Auditory processor hub (3 option slots: Amplified Hearing, Voice Stress Analyzer, Radio).',
    maxSlots: 3,
    highlightZone: 'cyberaudioSuite',
  },
  {
    id: 'rightCybereye',
    title: 'RIGHT CYBEREYE',
    shortLabel: 'EYE (R)',
    side: 'left',
    pillar: 'sensory_neural',
    requiresFoundationalBase: true,
    foundationalKey: 'rightCybereye',
    description: 'Right artificial eye housing (3 option slots: Targeting Scope, Low Light/IR, Chyron).',
    maxSlots: 3,
    highlightZone: 'rightCybereye',
  },
  {
    id: 'leftCybereye',
    title: 'LEFT CYBEREYE',
    shortLabel: 'EYE (L)',
    side: 'left',
    pillar: 'sensory_neural',
    requiresFoundationalBase: true,
    foundationalKey: 'leftCybereye',
    description: 'Left artificial eye housing (3 option slots: TeleOptics, Image Enhance, Anti-Dazzle).',
    maxSlots: 3,
    highlightZone: 'leftCybereye',
  },
  {
    id: 'rightCyberarm',
    title: 'RIGHT CYBERARM',
    shortLabel: 'ARM (R)',
    side: 'left',
    pillar: 'limbs',
    requiresFoundationalBase: true,
    foundationalKey: 'rightCyberarm',
    description: 'Right bionic arm & standard hand (4 option slots: Wolvers, Big Knucks, Subdermal Grip, Rippers).',
    maxSlots: 4,
    highlightZone: 'rightCyberarm',
  },
  {
    id: 'leftCyberarm',
    title: 'LEFT CYBERARM',
    shortLabel: 'ARM (L)',
    side: 'left',
    pillar: 'limbs',
    requiresFoundationalBase: true,
    foundationalKey: 'leftCyberarm',
    description: 'Left bionic arm & standard hand (4 option slots: Popup Shield, Medscanner, Tool Hand).',
    maxSlots: 4,
    highlightZone: 'leftCyberarm',
  },

  // Right Column (Body Mods, Plating & Legs)
  {
    id: 'internalCyberware',
    title: 'INTERNAL CYBERWARE',
    shortLabel: 'INTERNAL',
    side: 'right',
    pillar: 'body_mods',
    requiresFoundationalBase: false,
    description: 'Organ & internal implants (7 slots: Grafted Muscle & Bone Lace, Nasal Filters, Toxin Binders).',
    maxSlots: 7,
    highlightZone: 'internalCyberware',
  },
  {
    id: 'externalCyberware',
    title: 'EXTERNAL CYBERWARE',
    shortLabel: 'EXTERNAL',
    side: 'right',
    pillar: 'body_mods',
    requiresFoundationalBase: false,
    description: 'Plating & surface cyberware (7 slots: Skinweave SP 7, Subdermal Armor SP 11, Hidden Holster).',
    maxSlots: 7,
    highlightZone: 'externalCyberware',
  },
  {
    id: 'fashionware',
    title: 'FASHIONWARE',
    shortLabel: 'FASHION',
    side: 'right',
    pillar: 'body_mods',
    requiresFoundationalBase: false,
    description: 'Zero Humanity Loss style enhancements (7 slots: Biomonitor, Chemskin, Techhair, Light Tattoo).',
    maxSlots: 7,
    highlightZone: 'fashionware',
  },
  {
    id: 'borgware',
    title: 'BORGWARE',
    shortLabel: 'BORGWARE',
    side: 'right',
    pillar: 'body_mods',
    requiresFoundationalBase: false,
    description: 'Full-conversion frames & heavy mounts (4 slots: Linear Frame Sigma/Beta, Shoulder Mount).',
    maxSlots: 4,
    highlightZone: 'borgware',
  },
  {
    id: 'rightCyberleg',
    title: 'RIGHT CYBERLEG',
    shortLabel: 'LEG (R)',
    side: 'right',
    pillar: 'limbs',
    requiresFoundationalBase: true,
    foundationalKey: 'rightCyberleg',
    description: 'Right bionic leg & standard foot (3 option slots: Jump Booster, Skate Foot, Talon Foot).',
    maxSlots: 3,
    highlightZone: 'rightCyberleg',
  },
  {
    id: 'leftCyberleg',
    title: 'LEFT CYBERLEG',
    shortLabel: 'LEG (L)',
    side: 'right',
    pillar: 'limbs',
    requiresFoundationalBase: true,
    foundationalKey: 'leftCyberleg',
    description: 'Left bionic leg & standard foot (3 option slots: Grip Foot, Jump Booster, Web Foot).',
    maxSlots: 3,
    highlightZone: 'leftCyberleg',
  },
];

export function parseHumanityLoss(raw?: string | number | null): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0, Math.round(raw));
  }
  if (typeof raw === 'string') {
    const match = raw.trim().match(/^(\d+)/);
    if (match) {
      return Math.max(0, parseInt(match[1], 10));
    }
  }
  return 0;
}

export function parseArmorSp(
  name: string,
  description?: string,
  explicitSp?: number
): number {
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
  if (spMatch) {
    return parseInt(spMatch[1], 10);
  }
  return 0;
}

export function inferBodySystemForName(
  name: string,
  storageKey?: string,
  explicitSystem?: string
): CyberneticsBodySystem {
  const validKeys = new Set<string>(BODY_SYSTEM_DEFINITIONS.map((d) => d.id));
  if (explicitSystem && validKeys.has(explicitSystem)) {
    return explicitSystem as CyberneticsBodySystem;
  }
  if (storageKey && validKeys.has(storageKey)) {
    return storageKey as CyberneticsBodySystem;
  }

  const lower = name.toLowerCase();

  if (
    lower.includes('neural link') ||
    lower.includes('sandevistan') ||
    lower.includes('kerenzikov') ||
    lower.includes('interface plugs') ||
    lower.includes('chipware') ||
    lower.includes('pain editor') ||
    lower.includes('braindance') ||
    lower.includes('skill chip') ||
    lower.includes('memory chip') ||
    lower.includes('olfactory') ||
    lower.includes('tactile boost') ||
    lower.includes('chemical analyzer')
  ) {
    return 'neuralLink';
  }
  if (
    lower.includes('cyberaudio') ||
    lower.includes('amplified hearing') ||
    lower.includes('audio recorder') ||
    lower.includes('bug detector') ||
    lower.includes('homing tracer') ||
    lower.includes('internal agent') ||
    lower.includes('level damper') ||
    lower.includes('radio') ||
    lower.includes('scrambler') ||
    lower.includes('voice stress')
  ) {
    return 'cyberaudioSuite';
  }
  if (
    lower.includes('cybereye') ||
    lower.includes('optics') ||
    lower.includes('anti-dazzle') ||
    lower.includes('chyron') ||
    lower.includes('color shift') ||
    lower.includes('dartgun') ||
    lower.includes('image enhance') ||
    lower.includes('microvideo') ||
    lower.includes('radiation detector') ||
    lower.includes('targeting scope') ||
    lower.includes('virtuality')
  ) {
    return lower.includes('left') ? 'leftCybereye' : 'rightCybereye';
  }
  if (
    lower.includes('cyberarm') ||
    lower.includes('wolvers') ||
    lower.includes('big knucks') ||
    lower.includes('rippers') ||
    lower.includes('scratchers') ||
    lower.includes('slice') ||
    lower.includes('subdermal grip') ||
    lower.includes('tool hand') ||
    lower.includes('grapple hand') ||
    lower.includes('popup') ||
    lower.includes('medscanner') ||
    lower.includes('techscanner')
  ) {
    return lower.includes('left') || lower.includes('shield') ? 'leftCyberarm' : 'rightCyberarm';
  }
  if (
    lower.includes('cyberleg') ||
    lower.includes('jump booster') ||
    lower.includes('skate foot') ||
    lower.includes('grip foot') ||
    lower.includes('talon foot') ||
    lower.includes('web foot')
  ) {
    return lower.includes('left') ? 'leftCyberleg' : 'rightCyberleg';
  }
  if (
    lower.includes('biomonitor') ||
    lower.includes('chemskin') ||
    lower.includes('techhair') ||
    lower.includes('emp threading') ||
    lower.includes('light tattoo') ||
    lower.includes('shift tacts') ||
    lower.includes('skinwatch')
  ) {
    return 'fashionware';
  }
  if (
    lower.includes('skinweave') ||
    lower.includes('subdermal armor') ||
    lower.includes('subdermal pocket') ||
    lower.includes('hidden holster')
  ) {
    return 'externalCyberware';
  }
  if (
    lower.includes('borgware') ||
    lower.includes('linear frame') ||
    lower.includes('shoulder mount') ||
    lower.includes('multioptic') ||
    lower.includes('sensor array')
  ) {
    return 'borgware';
  }

  return 'internalCyberware';
}

export function marketplaceItemToCyberneticSpec(
  item: CampaignMarketplaceItem
): CyberneticItemSpec {
  const data = item.itemData || {};
  const hb = data.homebrew as HomebrewCyberneticDefinition | undefined;

  if (hb && hb.isHomebrew) {
    const isBorgware = hb.cyberneticType === 'borgware';
    const armorSp = hb.armorConfig?.grantsArmor ? Math.max(0, Number(hb.armorConfig.sp) || 0) : 0;
    const hlAmount = Math.max(0, Number(hb.humanityConfig?.amount) || 0);
    const reqParts: string[] = [];
    if (hb.requiredCybernetics?.length) reqParts.push(hb.requiredCybernetics.join(' + '));
    if (hb.requiredAttributes?.length) {
      reqParts.push(hb.requiredAttributes.map((r) => `${r.stat} ${r.min}+`).join(', '));
    }
    if (hb.restrictionNote?.trim()) reqParts.push(hb.restrictionNote.trim());

    const isFoundationalTarget =
      hb.slotCategory === 'cybereyes' ||
      hb.slotCategory === 'cyberarms' ||
      hb.slotCategory === 'cyberlegs';

    return {
      marketplaceItemId: item.id,
      name: item.itemName,
      itemType: item.itemType || (isBorgware ? 'Borgware [Homebrew]' : 'Cyberware [Homebrew]'),
      description: item.description,
      price: Math.max(0, Number(item.price) || 0),
      humanityLoss: hlAmount,
      humanityLossLabel: hb.humanityConfig?.label || `${hlAmount}`,
      humanityMode: hb.humanityConfig?.mode || 'standard_formula',
      maxHumanityPenaltyOverride: hb.humanityConfig?.customMaxPenalty,
      armorSp,
      armorCoverage: hb.armorConfig?.grantsArmor ? hb.armorConfig.coverage : 'none',
      armorStacking: hb.armorConfig?.stacking || 'non_stacking',
      bodySystem: hb.bodySystem,
      slotType: isBorgware
        ? 'borgware'
        : hb.bodySystem === 'fashionware'
        ? 'fashionware'
        : hb.bodySystem === 'externalCyberware'
        ? 'external'
        : hb.bodySystem === 'internalCyberware'
        ? 'internal'
        : isFoundationalTarget
        ? 'foundational'
        : 'option',
      slotCategory: hb.slotCategory,
      slotsRequired: Math.max(1, Number(hb.slotsRequired) || 1),
      compatibleSystems: hb.compatibleSystems?.length ? hb.compatibleSystems : [hb.bodySystem],
      requiredCybernetics: hb.requiredCybernetics || [],
      requiredAttributes: hb.requiredAttributes || [],
      foundationalKey:
        hb.bodySystem === 'neuralLink' ||
        hb.bodySystem === 'cyberaudioSuite' ||
        hb.bodySystem === 'rightCybereye' ||
        hb.bodySystem === 'leftCybereye' ||
        hb.bodySystem === 'rightCyberarm' ||
        hb.bodySystem === 'leftCyberarm' ||
        hb.bodySystem === 'rightCyberleg' ||
        hb.bodySystem === 'leftCyberleg'
          ? hb.bodySystem
          : undefined,
      requirementText: reqParts.join(' // ') || 'Clinic / Homebrew',
      effect: item.description,
      imageUrl: item.imageUrl,
      graphicId: data.graphicId,
      isBorgware,
      isHomebrew: true,
      homebrew: hb,
      effects: (hb.effects || []) as CyberneticEffectDefinition[],
    };
  }

  const slotText = String(data.cyberwareSlot || item.itemType || '');
  const lowerType = `${slotText} ${item.itemType} ${item.itemName}`.toLowerCase();

  const rawBodySys = data.customProperties?.['Body System'] || data.customProperties?.bodySystem;
  const bodySystem = inferBodySystemForName(item.itemName, undefined, rawBodySys);

  let slotType: CyberneticItemSpec['slotType'] = 'internal';
  let foundationalKey: CyberneticsFoundationalKey | undefined;
  let requiresFoundational: CyberneticsFoundationalKey | undefined;
  let isBorgware = false;

  if (bodySystem === 'fashionware' || lowerType.includes('fashionware')) {
    slotType = 'fashionware';
  } else if (bodySystem === 'borgware' || lowerType.includes('borgware')) {
    slotType = 'borgware';
    isBorgware = true;
  } else if (bodySystem === 'externalCyberware' || lowerType.includes('external')) {
    slotType = 'external';
  } else if (bodySystem === 'internalCyberware') {
    slotType = 'internal';
  } else if (
    lowerType.includes('foundational') ||
    slotText.toLowerCase().includes('slots)')
  ) {
    slotType = 'foundational';
    foundationalKey = bodySystem as CyberneticsFoundationalKey;
  } else {
    slotType = 'option';
    requiresFoundational = bodySystem as CyberneticsFoundationalKey;
  }

  const humanityLoss = parseHumanityLoss(data.humanityLoss);
  const armorSp = parseArmorSp(item.itemName, `${item.description} ${data.effect || ''}`);

  return {
    marketplaceItemId: item.id,
    name: item.itemName,
    itemType: item.itemType || slotText || 'Cyberware',
    description: item.description,
    price: Math.max(0, Number(item.price) || 0),
    humanityLoss,
    humanityLossLabel: String(data.humanityLoss || `${humanityLoss}`),
    humanityMode: 'standard_formula',
    armorSp,
    armorCoverage: armorSp > 0 ? 'both' : 'none',
    armorStacking: 'non_stacking',
    bodySystem,
    slotType,
    slotsRequired: 1,
    foundationalKey,
    requiresFoundational,
    requirementText: String(data.installationRequirement || 'Clinic / Ripperdoc'),
    effect: String(data.effect || item.description),
    imageUrl: item.imageUrl,
    graphicId: data.graphicId,
    isBorgware,
    effects: Array.isArray(data.effects) ? data.effects : undefined,
  };
}

export function extractInstalledCybernetics(cyberware: CyberwareData) {
  return extractInstalledWithEffects(cyberware);
}

/**
 * Unified Humanity calculation delegated to Universal Effect Processor.
 */
export function calculateHumanityStats(stats: CoreStats, cyberware: CyberwareData) {
  const dummyChar: CompleteCharacter = {
    id: '',
    lastModified: '',
    profile: { name: '', handle: '', role: '', roleAbility: '', roleAbilityRank: 4, portraitUrl: '', notes: '' },
    stats,
    skills: [],
    weapons: [],
    armor: { head: { name: 'None', sp: 0, penalty: 0 }, body: { name: 'None', sp: 0, penalty: 0 }, shield: { name: 'None', sp: 0 } },
    lifepath: {
      culturalOrigins: '',
      personality: '',
      clothingStyle: '',
      hairstyle: '',
      valueMost: '',
      feelingsAboutPeople: '',
      mostValuedPerson: '',
      mostValuedPossession: '',
      familyBackground: '',
      childhoodEnvironment: '',
      familyCrisis: '',
      lifeGoals: '',
      friends: [],
      tragicLoveAffairs: [],
      enemies: [],
      roleSpecificLifepath: '',
      aliases: '',
      improvementPoints: 0,
      reputation: 0,
      reputationEvents: '',
    },
    cyberware,
    inventory: { gear: [], ammo: [], cash: 0, fashion: '', housingLocation: '', housingRent: '', lifestyle: '' },
  };
  return evaluateCharacterCyberneticEffects(dummyChar).humanitySummary;
}

/**
 * Unified Armor calculation delegated to Universal Effect Processor.
 */
export function calculateArmorStats(armor: ArmorSection, cyberware: CyberwareData) {
  const dummyChar: CompleteCharacter = {
    id: '',
    lastModified: '',
    profile: { name: '', handle: '', role: '', roleAbility: '', roleAbilityRank: 4, portraitUrl: '', notes: '' },
    stats: {
      INT: 5,
      REF: 5,
      DEX: 5,
      TECH: 5,
      COOL: 5,
      WILL: 5,
      LUCK: 5,
      MOVE: 5,
      BODY: 5,
      EMP: 5,
      currentLuck: 5,
      currentHp: 35,
      maxHp: 35,
      seriouslyWounded: 18,
      deathSave: 5,
      humanity: 50,
      maxHumanity: 50,
      criticalInjuries: '',
      addictions: '',
    },
    skills: [],
    weapons: [],
    armor,
    lifepath: {
      culturalOrigins: '',
      personality: '',
      clothingStyle: '',
      hairstyle: '',
      valueMost: '',
      feelingsAboutPeople: '',
      mostValuedPerson: '',
      mostValuedPossession: '',
      familyBackground: '',
      childhoodEnvironment: '',
      familyCrisis: '',
      lifeGoals: '',
      friends: [],
      tragicLoveAffairs: [],
      enemies: [],
      roleSpecificLifepath: '',
      aliases: '',
      improvementPoints: 0,
      reputation: 0,
      reputationEvents: '',
    },
    cyberware,
    inventory: { gear: [], ammo: [], cash: 0, fashion: '', housingLocation: '', housingRent: '', lifestyle: '' },
  };
  return evaluateCharacterCyberneticEffects(dummyChar).armorSummary;
}

export function computeSellValue(originalPrice: number): number {
  return Math.round(Math.max(0, Number(originalPrice) || 0) * 0.5);
}

export function computeReplacementQuote(oldPrice: number, newPrice: number) {
  const safeOld = Math.max(0, Number(oldPrice) || 0);
  const safeNew = Math.max(0, Number(newPrice) || 0);
  const tradeInCredit = Math.round(safeOld * 0.2);
  const finalCost = Math.max(0, safeNew - tradeInCredit);
  return {
    oldPrice: safeOld,
    tradeInCredit,
    newPrice: safeNew,
    finalCost,
  };
}

export function validateInstallEligibility(
  character: CompleteCharacter,
  spec: CyberneticItemSpec,
  targetSystem: CyberneticsBodySystem,
  ignoreSlotId?: string
): { ok: true } | { ok: false; reason: string } {
  const processed = evaluateCharacterCyberneticEffects(character);
  const installed = processed.installed.filter((it) => it.slotId !== ignoreSlotId);
  const def = BODY_SYSTEM_DEFINITIONS.find((d) => d.id === targetSystem);

  // Check homebrew compatibleSystems constraint
  if (spec.compatibleSystems && spec.compatibleSystems.length > 0) {
    const eyePair = targetSystem === 'rightCybereye' || targetSystem === 'leftCybereye';
    const armPair = targetSystem === 'rightCyberarm' || targetSystem === 'leftCyberarm';
    const legPair = targetSystem === 'rightCyberleg' || targetSystem === 'leftCyberleg';
    const compatible =
      spec.compatibleSystems.includes(targetSystem) ||
      (eyePair && (spec.compatibleSystems.includes('rightCybereye') || spec.compatibleSystems.includes('leftCybereye'))) ||
      (armPair && (spec.compatibleSystems.includes('rightCyberarm') || spec.compatibleSystems.includes('leftCyberarm'))) ||
      (legPair && (spec.compatibleSystems.includes('rightCyberleg') || spec.compatibleSystems.includes('leftCyberleg')));
    if (!compatible) {
      return {
        ok: false,
        reason: `${spec.name} is incompatible with ${def?.title || targetSystem}.`,
      };
    }
  }

  // Foundational / Expanded Housing Check (Cybereyes, Cyberarms, Cyberlegs)
  if (spec.slotType === 'foundational' && def?.requiresFoundationalBase) {
    const housingCategory: DynamicSlotTargetKey | null =
      targetSystem === 'rightCybereye' || targetSystem === 'leftCybereye'
        ? 'cybereyes'
        : targetSystem === 'rightCyberarm' || targetSystem === 'leftCyberarm'
        ? 'cyberarms'
        : targetSystem === 'rightCyberleg' || targetSystem === 'leftCyberleg'
        ? 'cyberlegs'
        : null;

    const fBase = character.cyberware[targetSystem as CyberneticsFoundationalKey];
    if (!fBase?.installed || ignoreSlotId === `base_${targetSystem}`) {
      return { ok: true };
    }

    // Both bilateral slots or chosen slot already filled -> check expanded Borgware socket capacity!
    if (housingCategory) {
      const cap = processed.slotCapacities[housingCategory];
      if (cap.installedCount < cap.totalCapacity) {
        return { ok: true };
      }
      return {
        ok: false,
        reason: `${cap.label} capacity full (${cap.installedCount}/${cap.totalCapacity}). Install capacity-expanding Borgware (e.g. MultiOptic Mount) to add more.`,
      };
    }

    return {
      ok: false,
      reason: `${def.title} foundational base is already installed.`,
    };
  }

  // Foundational requirement check for option modules (unless bypassed by cybernetic effect)
  if (def?.requiresFoundationalBase && !processed.requirementWaivers.bypassFoundational) {
    const fBase = character.cyberware[targetSystem as CyberneticsFoundationalKey];
    if (!fBase?.installed) {
      return {
        ok: false,
        reason: `Requires foundational hardware: ${def.title} base must be installed first.`,
      };
    }
  }

  // Dynamic Slot capacity check (includes Borgware bonus slots!)
  const modCap = processed.slotCapacities[targetSystem];
  const slotsNeeded = Math.max(1, Number(spec.slotsRequired) || 1);
  if (modCap) {
    const effectiveAfterIgnore = evaluateCharacterCyberneticEffects(character, installed);
    const curMod = effectiveAfterIgnore.slotCapacities[targetSystem];
    if (curMod && curMod.installedCount + slotsNeeded > curMod.totalCapacity) {
      return {
        ok: false,
        reason: `${def?.title || targetSystem} capacity full (${curMod.installedCount}/${curMod.totalCapacity} slots used; needs ${slotsNeeded}). Remove/replace an implant or expand slots.`,
      };
    }
  }

  // Homebrew required cybernetics check
  for (const reqCyber of spec.requiredCybernetics || []) {
    const norm = reqCyber.trim().toLowerCase();
    if (!norm) continue;
    const hasReq = installed.some((i) => i.name.toLowerCase().includes(norm));
    if (!hasReq) {
      return {
        ok: false,
        reason: `Requires existing cybernetic installed: ${reqCyber}.`,
      };
    }
  }

  // Homebrew required attribute checks
  for (const attrReq of spec.requiredAttributes || []) {
    const statVal =
      (Number(character.stats[attrReq.stat]) || 0) +
      (processed.attributeModifiers[attrReq.stat]?.delta || 0);
    const adjMin =
      attrReq.stat === 'BODY'
        ? Math.max(1, attrReq.min - processed.requirementWaivers.bodyRequirementReduction)
        : attrReq.min;
    if (statVal < adjMin) {
      return {
        ok: false,
        reason: `Requires ${attrReq.stat} ${adjMin}+ (current effective: ${statVal}).`,
      };
    }
  }

  // Chipware Socket requirement
  if (spec.requirementText.toLowerCase().includes('chipware socket')) {
    const hasChipSocket = installed.some((i) => i.name.toLowerCase().includes('chipware socket'));
    if (!hasChipSocket) {
      return {
        ok: false,
        reason: 'Requires a Chipware Socket installed in Neural Link.',
      };
    }
  }

  // Linear Frame BODY / Grafted Muscle requirements (Cyberpunk RED p.367)
  const lowerName = spec.name.toLowerCase();
  const bodyMinReduce = processed.requirementWaivers.bodyRequirementReduction;
  if (lowerName.includes('linear frame sigma')) {
    const hasGraft = installed.some((i) => i.name.toLowerCase().includes('grafted muscle'));
    if ((character.stats.BODY || 0) < Math.max(1, 6 - bodyMinReduce) || !hasGraft) {
      return {
        ok: false,
        reason: 'Requires BODY 6+ and Grafted Muscle & Bone Lace installed.',
      };
    }
  }
  if (lowerName.includes('linear frame beta')) {
    const graftCount = installed.filter((i) => i.name.toLowerCase().includes('grafted muscle')).length;
    if ((character.stats.BODY || 0) < Math.max(1, 8 - bodyMinReduce) || graftCount < 2) {
      return {
        ok: false,
        reason: 'Requires BODY 8+ and 2x Grafted Muscle & Bone Lace installed.',
      };
    }
  }

  return { ok: true };
}

function getCyberZoneArmorSp(item: InstalledCyberneticView, zone: 'head' | 'body'): number {
  let maxSp = 0;
  if (item.armorSp > 0) {
    const cov = item.armorCoverage || 'both';
    if (cov === zone || cov === 'both') maxSp = Math.max(maxSp, item.armorSp);
  }
  for (const eff of item.effects || []) {
    if (!eff.enabled || eff.type !== 'armor_modifier') continue;
    const cov = (eff.target || 'both') as 'head' | 'body' | 'both';
    if ((cov === zone || cov === 'both') && Number(eff.value) > 0) {
      maxSp = Math.max(maxSp, Math.round(Number(eff.value)));
    }
  }
  return maxSp;
}

function synchronizeCharacterDerivedFields(
  character: CompleteCharacter,
  removedItemName?: string
): CompleteCharacter {
  const hum = calculateHumanityStats(character.stats, character.cyberware);
  const armorStats = calculateArmorStats(character.armor, character.cyberware);

  const nextHead = { ...character.armor.head };
  const nextBody = { ...character.armor.body };
  const installed = extractInstalledWithEffects(character.cyberware);

  const removedLower = removedItemName?.trim().toLowerCase();
  const isCyberNamedBody =
    nextBody.name.toLowerCase().includes('subdermal armor') ||
    nextBody.name.toLowerCase().includes('skinweave') ||
    (Boolean(removedLower) && nextBody.name.trim().toLowerCase() === removedLower);
  const isCyberNamedHead =
    nextHead.name.toLowerCase().includes('subdermal armor') ||
    nextHead.name.toLowerCase().includes('skinweave') ||
    (Boolean(removedLower) && nextHead.name.trim().toLowerCase() === removedLower);

  const bestBodyCyber = installed
    .map((i) => ({ item: i, sp: getCyberZoneArmorSp(i, 'body') }))
    .filter((x) => x.sp > 0)
    .sort((a, b) => b.sp - a.sp)[0];

  if (armorStats.cyberwareBodySp > nextBody.sp || (isCyberNamedBody && armorStats.cyberwareBodySp !== nextBody.sp)) {
    if (bestBodyCyber && armorStats.cyberwareBodySp > 0) {
      nextBody.name = bestBodyCyber.item.name;
      nextBody.sp = armorStats.cyberwareBodySp;
      nextBody.penalty = 0;
    } else if (isCyberNamedBody) {
      nextBody.name = 'None';
      nextBody.sp = 0;
      nextBody.penalty = 0;
    }
  } else if (armorStats.cyberwareBodySp === 0 && isCyberNamedBody) {
    nextBody.name = 'None';
    nextBody.sp = 0;
    nextBody.penalty = 0;
  }

  const bestHeadCyber = installed
    .map((i) => ({ item: i, sp: getCyberZoneArmorSp(i, 'head') }))
    .filter((x) => x.sp > 0)
    .sort((a, b) => b.sp - a.sp)[0];

  if (armorStats.cyberwareHeadSp > nextHead.sp || (isCyberNamedHead && armorStats.cyberwareHeadSp !== nextHead.sp)) {
    if (bestHeadCyber && armorStats.cyberwareHeadSp > 0) {
      nextHead.name = bestHeadCyber.item.name;
      nextHead.sp = armorStats.cyberwareHeadSp;
      nextHead.penalty = 0;
    } else if (isCyberNamedHead) {
      nextHead.name = 'None';
      nextHead.sp = 0;
      nextHead.penalty = 0;
    }
  } else if (armorStats.cyberwareHeadSp === 0 && isCyberNamedHead) {
    nextHead.name = 'None';
    nextHead.sp = 0;
    nextHead.penalty = 0;
  }

  return {
    ...character,
    lastModified: new Date().toISOString(),
    stats: {
      ...character.stats,
      humanity: hum.currentHumanity,
      maxHumanity: hum.baseMaxHumanity,
    },
    armor: {
      ...character.armor,
      head: nextHead,
      body: nextBody,
    },
  };
}

export function applyInstallCybernetic(
  character: CompleteCharacter,
  spec: CyberneticItemSpec,
  targetSystem: CyberneticsBodySystem,
  assetId?: string
): { character?: CompleteCharacter; installedSlotId?: string; error?: string } {
  const check = validateInstallEligibility(character, spec, targetSystem);
  if (!check.ok) {
    return { error: check.reason };
  }

  const nextCw: CyberwareData = JSON.parse(JSON.stringify(character.cyberware));
  const def = BODY_SYSTEM_DEFINITIONS.find((d) => d.id === targetSystem);
  let installedSlotId = '';

  if (def?.requiresFoundationalBase) {
    const fKey = targetSystem as CyberneticsFoundationalKey;
    const base = nextCw[fKey];

    if (spec.slotType === 'foundational') {
      // Check if bilateral socket already occupied and route expanded socket into extraHousings cleanly!
      let targetBaseKey: CyberneticsFoundationalKey | null = !base.installed ? fKey : null;
      if (!targetBaseKey) {
        if (fKey === 'rightCybereye' && !nextCw.leftCybereye.installed) targetBaseKey = 'leftCybereye';
        else if (fKey === 'leftCybereye' && !nextCw.rightCybereye.installed) targetBaseKey = 'rightCybereye';
        else if (fKey === 'rightCyberarm' && !nextCw.leftCyberarm.installed) targetBaseKey = 'leftCyberarm';
        else if (fKey === 'leftCyberarm' && !nextCw.rightCyberarm.installed) targetBaseKey = 'rightCyberarm';
        else if (fKey === 'rightCyberleg' && !nextCw.leftCyberleg.installed) targetBaseKey = 'leftCyberleg';
        else if (fKey === 'leftCyberleg' && !nextCw.rightCyberleg.installed) targetBaseKey = 'rightCyberleg';
      }

      if (targetBaseKey) {
        const chosenBase = nextCw[targetBaseKey];
        nextCw[targetBaseKey] = {
          ...chosenBase,
          installed: true,
          name: spec.name || chosenBase.name,
          data: spec.description || spec.effect || chosenBase.data,
          price: spec.price,
          humanityLoss: spec.humanityLoss,
          humanityMode: spec.humanityMode,
          assetId,
          isHomebrew: spec.isHomebrew,
          homebrew: spec.homebrew,
          effects: spec.effects,
        };
        installedSlotId = `base_${targetBaseKey}`;
      } else {
        const kind: 'cybereye' | 'cyberarm' | 'cyberleg' = fKey.includes('eye')
          ? 'cybereye'
          : fKey.includes('arm')
          ? 'cyberarm'
          : 'cyberleg';
        const extraId = `housing_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        installedSlotId = extraId;
        nextCw.extraHousings = [
          ...(nextCw.extraHousings || []),
          {
            id: extraId,
            kind,
            name: `${spec.name} (Extra #${(nextCw.extraHousings || []).filter((h) => h.kind === kind).length + 3})`,
            data: spec.description || spec.effect || 'Expanded Borgware socket housing.',
            humanityLoss: spec.humanityLoss,
            humanityMode: spec.humanityMode,
            price: spec.price,
            assetId,
            isHomebrew: spec.isHomebrew,
            homebrew: spec.homebrew,
            effects: spec.effects,
            slots: [],
          },
        ];
      }
    } else {
      const newSlotId = `cyb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      installedSlotId = newSlotId;
      nextCw[fKey] = {
        ...base,
        slots: [
          ...(base.slots || []),
          {
            id: newSlotId,
            name: spec.name,
            installed: true,
            humanityLoss: spec.humanityLoss,
            humanityMode: spec.humanityMode,
            data: spec.effect || spec.description,
            bodySystem: targetSystem,
            price: spec.price,
            armorSp: spec.armorSp,
            armorCoverage: spec.armorCoverage,
            armorStacking: spec.armorStacking,
            slotsConsumed: spec.slotsRequired || 1,
            slotCategory: spec.slotCategory,
            assetId,
            isHomebrew: spec.isHomebrew,
            homebrew: spec.homebrew,
            effects: spec.effects,
          },
        ],
      };
    }
  } else {
    const arrKey = targetSystem as 'internalCyberware' | 'externalCyberware' | 'fashionware' | 'borgware';
    const newSlotId = `cyb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    installedSlotId = newSlotId;
    nextCw[arrKey] = [
      ...(nextCw[arrKey] || []),
      {
        id: newSlotId,
        name: spec.name,
        installed: true,
        humanityLoss: spec.humanityLoss,
        humanityMode: spec.humanityMode,
        data: spec.effect || spec.description,
        bodySystem: targetSystem,
        price: spec.price,
        armorSp: spec.armorSp,
        armorCoverage: spec.armorCoverage,
        armorStacking: spec.armorStacking,
        slotsConsumed: spec.slotsRequired || 1,
        slotCategory: spec.slotCategory,
        assetId,
        isHomebrew: spec.isHomebrew,
        homebrew: spec.homebrew,
        effects: spec.effects,
      },
    ];
  }

  const synced = synchronizeCharacterDerivedFields({
    ...character,
    cyberware: nextCw,
  });

  return { character: synced, installedSlotId };
}

export function applyToggleFoundationalBaseDirect(
  character: CompleteCharacter,
  fKey: CyberneticsFoundationalKey,
  installed: boolean
): CompleteCharacter {
  const nextCw: CyberwareData = JSON.parse(JSON.stringify(character.cyberware));
  const defHl = fKey === 'rightCyberleg' || fKey === 'leftCyberleg' ? 3 : 7;
  const defPrice = fKey.includes('Cybereye') || fKey.includes('Cyberleg') ? 100 : 500;
  nextCw[fKey] = {
    ...nextCw[fKey],
    installed,
    humanityLoss: nextCw[fKey].humanityLoss ?? defHl,
    price: nextCw[fKey].price ?? defPrice,
    slots: installed ? nextCw[fKey].slots || [] : [],
  };
  return synchronizeCharacterDerivedFields({
    ...character,
    cyberware: nextCw,
  });
}

export function applyRemoveCybernetic(
  character: CompleteCharacter,
  installed: InstalledCyberneticView
): CompleteCharacter {
  const nextCw: CyberwareData = JSON.parse(JSON.stringify(character.cyberware));

  if (installed.storageKind === 'foundational_base') {
    const fKey = installed.storageKey as CyberneticsFoundationalKey;
    nextCw[fKey] = {
      ...nextCw[fKey],
      installed: false,
      slots: [],
      assetId: undefined,
    };
  } else if (installed.storageKind === 'foundational_slot') {
    const fKey = installed.storageKey as CyberneticsFoundationalKey;
    nextCw[fKey] = {
      ...nextCw[fKey],
      slots: (nextCw[fKey].slots || []).filter((s) => s.id !== installed.slotId),
    };
  } else if (installed.storageKind === 'extra_housing') {
    nextCw.extraHousings = (nextCw.extraHousings || []).filter((h) => h.id !== installed.slotId);
  } else {
    const arrKey = installed.storageKey as
      | 'internalCyberware'
      | 'externalCyberware'
      | 'fashionware'
      | 'borgware';
    nextCw[arrKey] = (nextCw[arrKey] || []).filter((s) => s.id !== installed.slotId);
  }

  return synchronizeCharacterDerivedFields(
    {
      ...character,
      cyberware: nextCw,
    },
    installed.name
  );
}

export function applyReplaceCybernetic(
  character: CompleteCharacter,
  oldInstalled: InstalledCyberneticView,
  newSpec: CyberneticItemSpec,
  targetSystem: CyberneticsBodySystem,
  updatedCash: number,
  newAssetId?: string
): { character?: CompleteCharacter; installedSlotId?: string; error?: string } {
  const check = validateInstallEligibility(character, newSpec, targetSystem, oldInstalled.slotId);
  if (!check.ok) {
    return { error: check.reason };
  }

  const afterRemove = applyRemoveCybernetic(character, oldInstalled);
  const afterInstall = applyInstallCybernetic(afterRemove, newSpec, targetSystem, newAssetId);
  if (afterInstall.error || !afterInstall.character) {
    return { error: afterInstall.error || 'Unable to install replacement cybernetic.' };
  }

  return {
    installedSlotId: afterInstall.installedSlotId,
    character: {
      ...afterInstall.character,
      inventory: {
        ...afterInstall.character.inventory,
        cash: Math.max(0, updatedCash),
      },
    },
  };
}
