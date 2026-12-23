import {
  ArmorSection,
  CompleteCharacter,
  CyberwareOptionSlot,
  FoundationalCyberware,
  InventoryAmmoItem,
  InventoryGearItem,
  SkillEntry,
  WeaponItem,
} from '../../types/character';
import { CyberneticsBodySystem } from '../../types/cybernetics';
import { CharacterProgression } from '../../types/progression';
import { CharacterCriticalInjuryRecord } from '../../../backend/campaigns/campaignOperationsService';
import {
  evaluateCharacterCyberneticEffects,
  extractInstalledWithEffects,
} from '../../utils/cyberneticEffectProcessor';
import {
  getArmorStoppingPower,
  inferArmorSlot,
  inferInventoryCategory,
  weaponItemToStashWeapon,
} from '../../utils/characterEquipmentMapper';
import {
  FOUNDRY_CORE_CYBERWARE_CONTAINERS,
  FOUNDRY_CORE_SKILLS,
  FOUNDRY_ROLE_TEMPLATES,
} from './foundryCatalogMaps';
import { makeFoundryId } from './foundryExportMetadata';
import {
  FoundryAmmoType,
  FoundryAmmoVariety,
  FoundryCyberwareType,
  FoundryEmbeddedItem,
  FoundryEquipState,
  FoundryInstallLocation,
  FoundryItemType,
  FoundryStatKey,
  FoundryValidationIssue,
  FoundryWeaponQuality,
  FoundryWeaponType,
} from './foundryTypes';

export interface ItemMappingOutput {
  items: FoundryEmbeddedItem[];
  actorInstalledCyberwareIds: string[];
  externalData: {
    currentArmorBody: { id: string; value: number; max: number };
    currentArmorHead: { id: string; value: number; max: number };
    currentArmorShield: { id: string; value: number; max: number };
    currentWeapon: { id: string; value: number; max: number };
  };
  counts: {
    skills: number;
    roles: number;
    cyberware: number;
    weapons: number;
    armor: number;
    inventoryItems: number;
    criticalInjuries: number;
    unsupportedItems: number;
  };
  issues: FoundryValidationIssue[];
  preservedNotes: string[];
  activeRoleName: string;
}

const VALID_STATS = new Set<string>([
  'int',
  'ref',
  'dex',
  'tech',
  'cool',
  'will',
  'luck',
  'move',
  'body',
  'emp',
]);

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function toHtmlParagraphs(text?: string | null): string {
  const trimmed = (text || '').trim();
  if (!trimmed) return '';
  return trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join('\n');
}

function normalizeStatKey(stat: unknown, fallback: FoundryStatKey = 'int'): FoundryStatKey {
  const s = String(stat || '').trim().toLowerCase();
  return VALID_STATS.has(s) ? (s as FoundryStatKey) : fallback;
}

function mapWebsiteCategoryToFoundry(categoryRaw: string): FoundryEmbeddedItem['system']['category'] {
  const c = categoryRaw.trim().toLowerCase();
  if (c.includes('awareness')) return 'awarenessSkills';
  if (c.includes('body')) return 'bodySkills';
  if (c.includes('control')) return 'controlSkills';
  if (c.includes('education')) return 'educationSkills';
  if (c.includes('fighting')) return 'fightingSkills';
  if (c.includes('performance')) return 'performanceSkills';
  if (c.includes('ranged')) return 'rangedweaponSkills';
  if (c.includes('social')) return 'socialSkills';
  if (c.includes('technique')) return 'techniqueSkills';
  return 'educationSkills';
}

function resolveFoundrySkillType(skill: SkillEntry): {
  skillType: 'generic' | 'language' | 'localExpert' | 'martialArt' | 'playInstrument' | 'science';
  difficulty: 'typical' | 'difficult' | 'role';
} {
  const nameLower = skill.name.toLowerCase();
  const isDiff = Boolean(skill.isDoubleCost);
  const difficulty: 'typical' | 'difficult' | 'role' = isDiff ? 'difficult' : 'typical';

  if (skill.subSkillType === 'language' || nameLower.startsWith('language')) {
    return { skillType: 'language', difficulty };
  }
  if (skill.subSkillType === 'local_expert' || nameLower.startsWith('local expert')) {
    return { skillType: 'localExpert', difficulty };
  }
  if (skill.subSkillType === 'play_instrument' || nameLower.startsWith('play instrument')) {
    return { skillType: 'playInstrument', difficulty };
  }
  if (skill.subSkillType === 'science' || nameLower.startsWith('science')) {
    return { skillType: 'science', difficulty: 'difficult' };
  }
  if (nameLower.includes('martial art')) {
    return { skillType: 'martialArt', difficulty: 'difficult' };
  }
  return { skillType: 'generic', difficulty };
}

function mapSkillItems(
  character: CompleteCharacter,
  progression: CharacterProgression | null
): { items: FoundryEmbeddedItem[]; count: number } {
  const progSkillsByName = new Map<string, number>();
  const progSkillsExtra: SkillEntry[] = [];

  if (progression?.skillRanks) {
    Object.values(progression.skillRanks).forEach((ps) => {
      progSkillsByName.set(ps.name.trim().toLowerCase(), ps.level);
      progSkillsExtra.push(ps);
    });
  }

  const websiteSkillsMap = new Map<string, SkillEntry>();
  for (const s of character.skills || []) {
    const key = s.name.trim().toLowerCase();
    const progLevel = progSkillsByName.get(key);
    const mergedLevel = Math.max(Number(s.level || 0), typeof progLevel === 'number' ? progLevel : 0);
    websiteSkillsMap.set(key, { ...s, level: mergedLevel });
  }
  for (const ps of progSkillsExtra) {
    const key = ps.name.trim().toLowerCase();
    if (!websiteSkillsMap.has(key)) {
      websiteSkillsMap.set(key, ps);
    }
  }

  const coreMatchedKeys = new Set<string>();
  const items: FoundryEmbeddedItem[] = [];

  for (const core of FOUNDRY_CORE_SKILLS) {
    const key = core.name.toLowerCase();
    const match = websiteSkillsMap.get(key);
    if (match) coreMatchedKeys.add(key);

    items.push({
      _id: makeFoundryId(`skill:core:${key}`),
      name: core.name,
      type: 'skill',
      img: 'icons/svg/item-bag.svg',
      effects: [],
      flags: {},
      system: {
        description: { value: '' },
        favorite: false,
        source: { book: 'Core', page: 0 },
        level: Math.max(0, Math.round(Number(match?.level ?? 0))),
        stat: core.stat,
        category: core.category,
        difficulty: core.difficulty,
        skillType: core.skillType,
        core: true,
        basic: core.basic,
      },
    });
  }

  // Add non-core / custom / specialty skills (Language: Japanese, Martial Arts: Judo, etc.)
  for (const [key, sk] of websiteSkillsMap.entries()) {
    if (coreMatchedKeys.has(key)) continue;
    const { skillType, difficulty } = resolveFoundrySkillType(sk);
    const fullName =
      sk.customDetail && !sk.name.toLowerCase().includes(sk.customDetail.toLowerCase())
        ? `${sk.name} (${sk.customDetail})`
        : sk.name;

    items.push({
      _id: makeFoundryId(`skill:custom:${sk.id || key}`),
      name: fullName.trim() || 'Custom Skill',
      type: 'skill',
      img: 'icons/svg/item-bag.svg',
      effects: [],
      flags: {},
      system: {
        description: { value: sk.customDetail ? toHtmlParagraphs(`Specialty: ${sk.customDetail}`) : '' },
        favorite: false,
        source: { book: '', page: 0 },
        level: Math.max(0, Math.round(Number(sk.level || 0))),
        stat: normalizeStatKey(sk.stat),
        category: mapWebsiteCategoryToFoundry(sk.category || ''),
        difficulty,
        skillType,
        core: false,
        basic: false,
      },
    });
  }

  return { items, count: items.length };
}

function mapRoleItems(
  character: CompleteCharacter,
  progression: CharacterProgression | null,
  issues: FoundryValidationIssue[]
): { items: FoundryEmbeddedItem[]; activeRoleName: string; count: number } {
  const roleEntries: Array<{ roleName: string; abilityName: string; rank: number }> = [];
  const primaryRoleName = (character.profile.role || '').trim();
  const primaryAbilityName = (character.profile.roleAbility || '').trim();
  const primaryRank = Math.max(0, Math.round(Number(character.profile.roleAbilityRank ?? 4)));

  if (primaryRoleName) {
    roleEntries.push({
      roleName: primaryRoleName,
      abilityName: primaryAbilityName,
      rank: primaryRank,
    });
  }

  if (progression?.roleRanks) {
    const sorted = Object.values(progression.roleRanks).sort(
      (a, b) => (a.acquisitionOrder || 0) - (b.acquisitionOrder || 0)
    );
    for (const pr of sorted) {
      const idx = roleEntries.findIndex(
        (existing) => existing.roleName.toLowerCase() === pr.roleName.trim().toLowerCase()
      );
      if (idx >= 0) {
        roleEntries[idx].rank = Math.max(roleEntries[idx].rank, Math.round(Number(pr.rank || 0)));
      } else if (pr.roleName.trim()) {
        roleEntries.push({
          roleName: pr.roleName.trim(),
          abilityName: pr.abilityName.trim() || pr.roleName.trim(),
          rank: Math.max(0, Math.round(Number(pr.rank || 0))),
        });
      }
    }
  }

  if (roleEntries.length === 0) {
    issues.push({
      id: 'role-missing',
      severity: 'warning',
      status: 'missing_optional_information',
      category: 'role',
      message: 'No Role was selected on this character; Foundry sheet will have an empty role list.',
    });
    return { items: [], activeRoleName: '', count: 0 };
  }

  const items: FoundryEmbeddedItem[] = roleEntries.map((entry, idx) => {
    const key = entry.roleName.toLowerCase();
    const tpl = FOUNDRY_ROLE_TEMPLATES[key];
    if (!tpl) {
      issues.push({
        id: `role-custom-${idx}`,
        severity: 'warning',
        status: 'item_conversion_warning',
        category: 'role',
        itemName: entry.roleName,
        message: `Role "${entry.roleName}" is custom/homebrew; mapped as a generic Foundry role item.`,
      });
    }

    return {
      _id: makeFoundryId(`role:${key}`),
      name: tpl?.name || entry.roleName,
      type: 'role',
      img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Role.svg',
      effects: [],
      flags: {},
      system: {
        description: { value: '' },
        favorite: false,
        source: { book: tpl ? 'Core' : '', page: 0 },
        rank: entry.rank,
        mainRoleAbility: tpl?.mainRoleAbility || entry.abilityName || entry.roleName,
        hasRoll: tpl?.hasRoll ?? false,
        addRoleAbilityRank: tpl?.addRoleAbilityRank ?? true,
        stat: tpl?.stat ?? '--',
        skill: tpl?.skill ?? '--',
        bonuses: [],
        universalBonuses: tpl?.universalBonuses ?? [],
        bonusRatio: tpl?.bonusRatio ?? 1,
        abilities: (tpl?.abilities || []).map((ab) => ({
          name: ab.name,
          rank: 0,
          multiplier: ab.multiplier,
          stat: ab.stat,
          hasRoll: ab.hasRoll,
          skill: ab.skill,
          bonuses: [],
          universalBonuses: ab.universalBonuses,
          bonusRatio: ab.bonusRatio,
          isSituational: ab.isSituational,
          onByDefault: ab.onByDefault,
        })),
        isSituational: false,
        onByDefault: false,
      },
    };
  });

  return {
    items,
    activeRoleName: items[0].name,
    count: items.length,
  };
}

function mapBodySystemToFoundryCyberwareType(
  system: CyberneticsBodySystem,
  isBorgware?: boolean
): FoundryCyberwareType {
  if (isBorgware) return 'borgware';
  switch (system) {
    case 'neuralLink':
      return 'neuralWare';
    case 'cyberaudioSuite':
      return 'cyberAudioSuite';
    case 'rightCybereye':
    case 'leftCybereye':
      return 'cyberEye';
    case 'rightCyberarm':
    case 'leftCyberarm':
      return 'cyberArm';
    case 'rightCyberleg':
    case 'leftCyberleg':
      return 'cyberLeg';
    case 'internalCyberware':
      return 'cyberwareInternal';
    case 'externalCyberware':
      return 'cyberwareExternal';
    case 'fashionware':
      return 'fashionware';
    case 'borgware':
      return 'borgware';
  }
}

function inferFoundationalSlots(system: CyberneticsBodySystem): number {
  switch (system) {
    case 'neuralLink':
      return 5;
    case 'cyberaudioSuite':
    case 'rightCybereye':
    case 'leftCybereye':
      return 3;
    case 'rightCyberarm':
    case 'leftCyberarm':
    case 'rightCyberleg':
    case 'leftCyberleg':
      return 4;
    default:
      return 7;
  }
}

function inferFoundryInstallLocation(price?: number, isBorgware?: boolean): FoundryInstallLocation {
  if (isBorgware) return 'hospital';
  const p = Number(price || 0);
  if (p >= 1000) return 'hospital';
  if (p >= 500) return 'clinic';
  return 'mall';
}

function inferFoundryCyberwareTypeFromText(name: string, notes: string): FoundryCyberwareType {
  const lower = `${name} ${notes}`.toLowerCase();
  if (/borgware|linear frame|multiopt|extra arm|shoulder mount|dragoon/.test(lower)) return 'borgware';
  if (/cybereye|teleoptics|low light|infrared|anti-dazzle|targeting scope|chyron/.test(lower)) return 'cyberEye';
  if (/cyberarm|wolvers|big knucks|rippers|scratchers|popup|subdermal grip/.test(lower)) return 'cyberArm';
  if (/cyberleg|grip foot|jump booster|skate foot|talon/.test(lower)) return 'cyberLeg';
  if (/cyberaudio|amplified hearing|homing tracer|radar detector|scrambler|voice stress/.test(lower)) return 'cyberAudioSuite';
  if (/neural|sandevistan|kerenzikov|chipware|speedware|interface plug|reflex co-processor|pain editor/.test(lower)) return 'neuralWare';
  if (/skinweave|subdermal armor|subdermal pocket|hidden holster/.test(lower)) return 'cyberwareExternal';
  if (/biomonitor|emp threading|chemskin|techhair|light tattoo|shift tacts|skinwatch/.test(lower)) return 'fashionware';
  return 'cyberwareInternal';
}

function buildFoundryCyberwareItem(params: {
  id: string;
  name: string;
  cyberwareType: FoundryCyberwareType;
  isFoundational: boolean;
  core: boolean;
  size: number;
  slots: number;
  usedSlots: number;
  installedChildIds: string[];
  humanityLoss: number;
  price: number;
  description: string;
  installLocation: FoundryInstallLocation;
}): FoundryEmbeddedItem {
  return {
    _id: params.id,
    name: params.name,
    type: 'cyberware',
    img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Cyberware.svg',
    effects: [],
    flags: {},
    system: {
      description: { value: toHtmlParagraphs(params.description) },
      favorite: false,
      source: { book: params.core ? 'Core' : '', page: 0 },
      type: params.cyberwareType,
      isWeapon: false,
      isFoundational: params.isFoundational,
      core: params.core,
      humanityLoss: {
        static: Math.max(0, Math.round(params.humanityLoss)),
        roll: params.humanityLoss > 0 ? String(Math.round(params.humanityLoss)) : '0',
      },
      price: { market: Math.max(0, Math.round(params.price)) },
      installLocation: params.installLocation,
      size: Math.max(0, Math.round(params.size)),
      concealable: { concealable: false, isConcealed: false },
      brand: '',
      isElectronic: params.cyberwareType !== 'fashionware',
      providesHardening: false,
      revealed: true,
      usage: 'toggled',
      installedItems: {
        allowed: params.isFoundational,
        allowedTypes: params.isFoundational ? ['itemUpgrade', 'cyberware'] : ['itemUpgrade'],
        list: params.installedChildIds,
        usedSlots: params.usedSlots,
        slots: params.slots,
      },
      ammoVariety: [],
      attackmod: 0,
      canIgnoreArmor: false,
      damage: '1d6',
      dvTable: '',
      fireModes: { autoFire: 0, suppressiveFire: false },
      ignoreArmorPercent: 0,
      ignoreBelowSP: 0,
      isRanged: false,
      magazine: { ammoData: null, max: 0, value: 0 },
      rof: 1,
      unarmedAutomaticCalculation: true,
      usesType: 'magazine',
      weaponSkill: '',
      weaponType: '',
    },
  };
}

function mapCyberwareItems(
  character: CompleteCharacter,
  issues: FoundryValidationIssue[],
  preservedNotes: string[]
): {
  items: FoundryEmbeddedItem[];
  actorInstalledIds: string[];
  count: number;
} {
  const cw = character.cyberware;
  const items: FoundryEmbeddedItem[] = [];
  const actorInstalledIds: string[] = [];

  const coreContainerChildIds: Record<'cyberwareInternal' | 'cyberwareExternal' | 'fashionware', string[]> = {
    cyberwareInternal: [],
    cyberwareExternal: [],
    fashionware: [],
  };
  const coreContainerUsedSlots: Record<'cyberwareInternal' | 'cyberwareExternal' | 'fashionware', number> = {
    cyberwareInternal: 0,
    cyberwareExternal: 0,
    fashionware: 0,
  };

  // Map option lists stored inside internalCyberware / externalCyberware / fashionware / borgware
  const flatGroups: Array<{
    key: 'internalCyberware' | 'externalCyberware' | 'fashionware' | 'borgware';
    entries: CyberwareOptionSlot[];
  }> = [
    { key: 'internalCyberware', entries: cw.internalCyberware || [] },
    { key: 'externalCyberware', entries: cw.externalCyberware || [] },
    { key: 'fashionware', entries: cw.fashionware || [] },
    { key: 'borgware', entries: cw.borgware || [] },
  ];

  flatGroups.forEach(({ key, entries }) => {
    entries.forEach((slot, idx) => {
      if (!slot.installed) return;
      const cwType = mapBodySystemToFoundryCyberwareType(
        slot.bodySystem || key,
        key === 'borgware' || Boolean(slot.isHomebrew && slot.homebrew?.cyberneticType === 'borgware')
      );
      const optionSize = Math.max(1, Math.round(Number(slot.slotsConsumed ?? 1)));
      const optionId = makeFoundryId(`cw:${key}:${slot.id || slot.name}:${idx}`);

      const descParts = [slot.data];
      if (slot.armorSp && slot.armorSp > 0) {
        descParts.push(`Subdermal/Armor SP: ${slot.armorSp} (${slot.armorCoverage || 'body'})`);
        preservedNotes.push(
          `Cyberware "${slot.name}" grants SP ${slot.armorSp} (${slot.armorCoverage || 'body'}) in Cyberpunk RED Buddy — verify armor SP stacking on Foundry sheet.`
        );
      }
      if (slot.isHomebrew && slot.homebrew) {
        descParts.push(`Homebrew Manufacturer: ${slot.homebrew.manufacturer || 'Custom'} (${slot.homebrew.rarity || 'Standard'})`);
      }

      const item = buildFoundryCyberwareItem({
        id: optionId,
        name: slot.name,
        cyberwareType: cwType,
        isFoundational: false,
        core: false,
        size: optionSize,
        slots: 0,
        usedSlots: 0,
        installedChildIds: [],
        humanityLoss: Number(slot.humanityLoss || 0),
        price: Number(slot.price || 0),
        description: descParts.filter(Boolean).join('\n'),
        installLocation: inferFoundryInstallLocation(slot.price, key === 'borgware'),
      });
      items.push(item);

      if (cwType === 'cyberwareInternal' || cwType === 'cyberwareExternal' || cwType === 'fashionware') {
        coreContainerChildIds[cwType].push(optionId);
        coreContainerUsedSlots[cwType] += optionSize;
      } else {
        // Borgware or top-level standalone cyberware attaches directly to the actor
        actorInstalledIds.push(optionId);
      }
    });
  });

  // Always embed the 3 Foundry Core cyberware slot containers (with installed options linked!)
  for (const coreSpec of FOUNDRY_CORE_CYBERWARE_CONTAINERS) {
    const coreId = makeFoundryId(coreSpec.idSeed);
    const children = coreContainerChildIds[coreSpec.cyberwareType];
    const used = coreContainerUsedSlots[coreSpec.cyberwareType];
    const slotCount = Math.max(7, used);

    items.push(
      buildFoundryCyberwareItem({
        id: coreId,
        name: coreSpec.name,
        cyberwareType: coreSpec.cyberwareType,
        isFoundational: true,
        core: true,
        size: 0,
        slots: slotCount,
        usedSlots: used,
        installedChildIds: children,
        humanityLoss: 0,
        price: 0,
        description: '',
        installLocation: coreSpec.installLocation,
      })
    );
    actorInstalledIds.push(coreId);
  }

  // Foundational hubs (Neural Link, Cyberaudio Suite, R/L Cybereye, R/L Cyberarm, R/L Cyberleg)
  const foundationalList: Array<{ key: CyberneticsBodySystem; data: FoundationalCyberware }> = [
    { key: 'neuralLink', data: cw.neuralLink },
    { key: 'cyberaudioSuite', data: cw.cyberaudioSuite },
    { key: 'rightCybereye', data: cw.rightCybereye },
    { key: 'leftCybereye', data: cw.leftCybereye },
    { key: 'rightCyberarm', data: cw.rightCyberarm },
    { key: 'leftCyberarm', data: cw.leftCyberarm },
    { key: 'rightCyberleg', data: cw.rightCyberleg },
    { key: 'leftCyberleg', data: cw.leftCyberleg },
  ];

  foundationalList.forEach(({ key, data }) => {
    const installedOptions = (data.slots || []).filter((s) => s.installed);
    if (!data.installed && installedOptions.length === 0) return;

    const cwType = mapBodySystemToFoundryCyberwareType(key, false);
    const baseId = makeFoundryId(`cw:base:${key}:${data.name}`);
    const childIds: string[] = [];
    let usedSlots = 0;

    installedOptions.forEach((opt, idx) => {
      const optId = makeFoundryId(`cw:opt:${key}:${opt.id || opt.name}:${idx}`);
      const optSize = Math.max(1, Math.round(Number(opt.slotsConsumed ?? 1)));
      usedSlots += optSize;
      childIds.push(optId);
      items.push(
        buildFoundryCyberwareItem({
          id: optId,
          name: opt.name,
          cyberwareType: cwType,
          isFoundational: false,
          core: false,
          size: optSize,
          slots: 0,
          usedSlots: 0,
          installedChildIds: [],
          humanityLoss: Number(opt.humanityLoss || 0),
          price: Number(opt.price || 0),
          description: opt.data || '',
          installLocation: inferFoundryInstallLocation(opt.price),
        })
      );
    });

    const slotsCapacity = Math.max(inferFoundationalSlots(key), usedSlots);
    const baseItem = buildFoundryCyberwareItem({
      id: baseId,
      name: data.name || key,
      cyberwareType: cwType,
      isFoundational: true,
      core: false,
      size: 0,
      slots: slotsCapacity,
      usedSlots,
      installedChildIds: childIds,
      humanityLoss: Number(data.humanityLoss ?? (cwType === 'neuralWare' || cwType === 'cyberAudioSuite' || cwType === 'cyberEye' ? 7 : 7)),
      price: Number(data.price ?? 500),
      description: data.data || '',
      installLocation: inferFoundryInstallLocation(data.price ?? 500),
    });

    items.push(baseItem);
    actorInstalledIds.push(baseId);
  });

  // Extra housings (Borgware MultiOptic Mount / Artificial Shoulder Mount extra limbs)
  (cw.extraHousings || []).forEach((housing, hIdx) => {
    const sysKey: CyberneticsBodySystem =
      housing.kind === 'cybereye'
        ? 'rightCybereye'
        : housing.kind === 'cyberarm'
        ? 'rightCyberarm'
        : 'rightCyberleg';
    const cwType = mapBodySystemToFoundryCyberwareType(sysKey, false);
    const housingId = makeFoundryId(`cw:extra:${housing.id}:${hIdx}`);
    const childIds: string[] = [];
    let usedSlots = 0;

    (housing.slots || [])
      .filter((s) => s.installed)
      .forEach((opt, oIdx) => {
        const optId = makeFoundryId(`cw:extra-opt:${housing.id}:${opt.id}:${oIdx}`);
        const optSize = Math.max(1, Math.round(Number(opt.slotsConsumed ?? 1)));
        usedSlots += optSize;
        childIds.push(optId);
        items.push(
          buildFoundryCyberwareItem({
            id: optId,
            name: opt.name,
            cyberwareType: cwType,
            isFoundational: false,
            core: false,
            size: optSize,
            slots: 0,
            usedSlots: 0,
            installedChildIds: [],
            humanityLoss: Number(opt.humanityLoss || 0),
            price: Number(opt.price || 0),
            description: opt.data || '',
            installLocation: inferFoundryInstallLocation(opt.price),
          })
        );
      });

    items.push(
      buildFoundryCyberwareItem({
        id: housingId,
        name: housing.name,
        cyberwareType: cwType,
        isFoundational: true,
        core: false,
        size: 0,
        slots: Math.max(inferFoundationalSlots(sysKey), usedSlots),
        usedSlots,
        installedChildIds: childIds,
        humanityLoss: Number(housing.humanityLoss || 0),
        price: Number(housing.price || 500),
        description: housing.data || '',
        installLocation: inferFoundryInstallLocation(housing.price),
      })
    );
    actorInstalledIds.push(housingId);
  });

  // Preserve custom cybernetic Active-Effect summary for reference
  const allInstalled = extractInstalledWithEffects(character.cyberware);
  const effectsSummary = evaluateCharacterCyberneticEffects(character);
  const statModEntries = Object.entries(effectsSummary.attributeModifiers).filter(
    ([, m]) => m.delta !== 0
  );
  if (statModEntries.length > 0) {
    preservedNotes.push(
      `Cyberware/Homebrew Attribute Modifiers: ${statModEntries
        .map(([k, v]) => `${k} ${v.delta >= 0 ? `+${v.delta}` : v.delta} (${v.sources.join(', ')})`)
        .join('; ')}.`
    );
  }
  const homebrewCount = allInstalled.filter((i) => i.isHomebrew).length;
  if (homebrewCount > 0) {
    issues.push({
      id: 'cyberware-homebrew-info',
      severity: 'info',
      status: 'item_conversion_warning',
      category: 'cyberware',
      message: `${homebrewCount} homebrew cyberware item(s) exported as Foundry cyberware documents with custom mechanics summarized in Biography/Notes.`,
    });
  }

  return {
    items,
    actorInstalledIds,
    count: items.filter((i) => !Boolean((i.system as Record<string, unknown>).core)).length,
  };
}

function inferFoundryWeaponMapping(w: WeaponItem): {
  weaponType: FoundryWeaponType;
  weaponSkill: string;
  isRanged: boolean;
  ammoVariety: FoundryAmmoVariety[];
  handsReq: number;
  dvTable: string;
} {
  const stash = weaponItemToStashWeapon(w);
  const text = `${w.name} ${w.type || ''} ${stash.weaponClass}`.toLowerCase();

  if (text.includes('sniper')) {
    return { weaponType: 'sniperRifle', weaponSkill: 'Shoulder Arms', isRanged: true, ammoVariety: ['rifle'], handsReq: 2, dvTable: 'DV Sniper Rifle' };
  }
  if (text.includes('shotgun')) {
    return { weaponType: 'shotgun', weaponSkill: 'Shoulder Arms', isRanged: true, ammoVariety: ['shotgunShell', 'shotgunSlug'], handsReq: 2, dvTable: 'DV Shotgun (Slug)' };
  }
  if (text.includes('assault') || (text.includes('rifle') && !text.includes('sniper'))) {
    return { weaponType: 'assaultRifle', weaponSkill: 'Shoulder Arms', isRanged: true, ammoVariety: ['rifle'], handsReq: 2, dvTable: 'DV Assault Rifle' };
  }
  if (text.includes('heavy smg')) {
    return { weaponType: 'heavySmg', weaponSkill: 'Handgun', isRanged: true, ammoVariety: ['heavyPistol'], handsReq: 1, dvTable: 'DV SMG' };
  }
  if (text.includes('smg') || text.includes('submachine')) {
    return { weaponType: 'smg', weaponSkill: 'Handgun', isRanged: true, ammoVariety: ['medPistol'], handsReq: 1, dvTable: 'DV SMG' };
  }
  if (text.includes('grenade launcher')) {
    return { weaponType: 'grenadeLauncher', weaponSkill: 'Heavy Weapons', isRanged: true, ammoVariety: ['grenade'], handsReq: 2, dvTable: 'DV Grenade Launcher' };
  }
  if (text.includes('rocket') || text.includes('heavy weapon') || text.includes('railgun')) {
    return { weaponType: 'rocketLauncher', weaponSkill: 'Heavy Weapons', isRanged: true, ammoVariety: ['rocket'], handsReq: 2, dvTable: 'DV Rocket Launcher' };
  }
  if (text.includes('bow') || text.includes('crossbow')) {
    return { weaponType: 'bow', weaponSkill: 'Archery', isRanged: true, ammoVariety: ['arrow'], handsReq: 2, dvTable: 'DV Bows & Crossbows' };
  }
  if (text.includes('very heavy pistol') || text.includes('v. heavy pistol')) {
    return { weaponType: 'vHeavyPistol', weaponSkill: 'Handgun', isRanged: true, ammoVariety: ['vHeavyPistol'], handsReq: 1, dvTable: 'DV Pistol' };
  }
  if (text.includes('medium pistol')) {
    return { weaponType: 'medPistol', weaponSkill: 'Handgun', isRanged: true, ammoVariety: ['medPistol'], handsReq: 1, dvTable: 'DV Pistol' };
  }
  if (text.includes('pistol') || text.includes('revolver')) {
    return { weaponType: 'heavyPistol', weaponSkill: 'Handgun', isRanged: true, ammoVariety: ['heavyPistol'], handsReq: 1, dvTable: 'DV Pistol' };
  }
  if (text.includes('very heavy melee') || text.includes('katana') || text.includes('chainsaw')) {
    return { weaponType: 'vHeavyMelee', weaponSkill: 'Melee Weapon', isRanged: false, ammoVariety: [], handsReq: 2, dvTable: '' };
  }
  if (text.includes('heavy melee') || text.includes('machete')) {
    return { weaponType: 'heavyMelee', weaponSkill: 'Melee Weapon', isRanged: false, ammoVariety: [], handsReq: 1, dvTable: '' };
  }
  if (text.includes('light melee') || text.includes('knife') || text.includes('dagger')) {
    return { weaponType: 'lightMelee', weaponSkill: 'Melee Weapon', isRanged: false, ammoVariety: [], handsReq: 1, dvTable: '' };
  }
  if (text.includes('melee') || text.includes('blade') || text.includes('sword') || text.includes('bat')) {
    return { weaponType: 'medMelee', weaponSkill: 'Melee Weapon', isRanged: false, ammoVariety: [], handsReq: 1, dvTable: '' };
  }
  if (text.includes('thrown') || text.includes('grenade')) {
    return { weaponType: 'thrownWeapon', weaponSkill: 'Athletics', isRanged: true, ammoVariety: [], handsReq: 1, dvTable: 'DV Thrown Weapon' };
  }
  return { weaponType: 'heavyPistol', weaponSkill: 'Handgun', isRanged: true, ammoVariety: ['heavyPistol'], handsReq: 1, dvTable: 'DV Pistol' };
}

function mapWeaponQuality(rarity?: string): FoundryWeaponQuality {
  const lower = (rarity || '').toLowerCase();
  if (lower === 'iconic' || lower === 'legendary' || lower === 'rare' || lower === 'excellent') {
    return 'excellent';
  }
  if (lower === 'poor' || lower === 'common') {
    return 'poor';
  }
  return 'standard';
}

function mapWeaponItems(
  character: CompleteCharacter,
  issues: FoundryValidationIssue[]
): { items: FoundryEmbeddedItem[]; count: number } {
  const weapons = character.weapons || [];
  const items: FoundryEmbeddedItem[] = [];

  weapons.forEach((w, wIdx) => {
    const weaponId = makeFoundryId(`weapon:${w.id || w.name}:${wIdx}`);
    const inferred = inferFoundryWeaponMapping(w);
    const magSize = parseInt(String(w.specs?.magazine ?? (inferred.isRanged ? 8 : 0)), 10);
    const safeMagMax = Number.isFinite(magSize) && magSize >= 0 ? magSize : inferred.isRanged ? 8 : 0;
    const rof = Math.max(1, Math.round(Number(w.rof || w.specs?.rof || 1)));
    const equipped: FoundryEquipState = w.status === 'Stashed' ? 'owned' : 'equipped';

    // Attachments & Mods -> embedded `itemUpgrade` documents installed in this weapon
    const upgradeIds: string[] = [];
    const attachmentPairs: Array<{ label: string; slotName: string }> = [];

    if (w.attachments) {
      Object.entries(w.attachments).forEach(([slotKey, attName]) => {
        if (typeof attName === 'string' && attName.trim()) {
          attachmentPairs.push({ slotName: slotKey, label: attName.trim() });
        }
      });
    }
    if (Array.isArray(w.mods)) {
      w.mods.forEach((m) => {
        if (typeof m === 'string' && m.trim()) {
          attachmentPairs.push({ slotName: 'mod', label: m.trim() });
        }
      });
    }

    attachmentPairs.forEach((att, aIdx) => {
      const upgId = makeFoundryId(`weapon-upg:${weaponId}:${att.slotName}:${att.label}:${aIdx}`);
      upgradeIds.push(upgId);
      items.push({
        _id: upgId,
        name: att.label,
        type: 'itemUpgrade',
        img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Upgrade.svg',
        effects: [],
        flags: {},
        system: {
          description: { value: toHtmlParagraphs(`Installed ${att.slotName} attachment from ${w.name}.`) },
          favorite: false,
          source: { book: '', page: 0 },
          type: 'weapon',
          installLocation: 'mall',
          size: 1,
          handsReq: 0,
          concealable: { concealable: false, isConcealed: false },
          brand: '',
          isElectronic: /smart|sight|scope|sniping|infrared|laser/i.test(att.label),
          providesHardening: false,
          price: { market: 100 },
          installedItems: {
            allowed: false,
            allowedTypes: ['itemUpgrade'],
            list: [],
            usedSlots: 0,
            slots: 0,
          },
          ammoVariety: [],
          attackmod: 0,
          canIgnoreArmor: false,
          damage: '1d6',
          dvTable: '',
          fireModes: { autoFire: 0, suppressiveFire: false },
          ignoreArmorPercent: 0,
          ignoreBelowSP: 0,
          isRanged: false,
          magazine: { ammoData: null, max: 0, value: 0 },
          rof: 1,
          unarmedAutomaticCalculation: true,
          usesType: 'magazine',
          weaponSkill: '',
          weaponType: '',
          critFailEffect: 'jammed',
          modifiers: {
            secondaryWeapon: { configured: false },
          },
        },
      });
    });

    if (attachmentPairs.length > 0) {
      issues.push({
        id: `weapon-att-${weaponId}`,
        severity: 'info',
        status: 'item_conversion_warning',
        category: 'weapons',
        itemName: w.name,
        message: `${attachmentPairs.length} attachment/mod(s) on "${w.name}" converted to Foundry itemUpgrade records.`,
      });
    }

    const damageStr = (w.dmg || w.specs?.damage || '2d6').trim();
    if (!/^\d+d\d+/i.test(damageStr)) {
      issues.push({
        id: `weapon-dmg-${weaponId}`,
        severity: 'warning',
        status: 'item_conversion_warning',
        category: 'weapons',
        itemName: w.name,
        message: `Weapon "${w.name}" uses non-dice damage "${damageStr}"; Foundry attack rolls expect standard dice notation (e.g., 3d6).`,
      });
    }

    const slotsCapacity = Math.max(3, upgradeIds.length);
    const notesCombined = [
      w.notes,
      w.ammo && w.ammo !== '-' ? `Ammo: ${w.ammo}` : '',
      w.specs?.range ? `Range Note: ${w.specs.range}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    items.push({
      _id: weaponId,
      name: w.name || 'Unnamed Weapon',
      type: 'weapon',
      img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Weapon.svg',
      effects: [],
      flags: {},
      system: {
        description: { value: toHtmlParagraphs(notesCombined) },
        favorite: false,
        source: { book: '', page: 0 },
        weaponType: inferred.weaponType,
        weaponSkill: inferred.weaponSkill,
        fireModes: {
          autoFire: inferred.weaponType === 'smg' || inferred.weaponType === 'heavySmg' || inferred.weaponType === 'assaultRifle' ? 3 : 0,
          suppressiveFire: inferred.weaponType === 'smg' || inferred.weaponType === 'heavySmg' || inferred.weaponType === 'assaultRifle',
        },
        damage: damageStr || '2d6',
        rof,
        dvTable: inferred.dvTable,
        isRanged: inferred.isRanged,
        unarmedAutomaticCalculation: true,
        attackmod: 0,
        critFailEffect: 'jammed',
        canIgnoreArmor: false,
        ignoreArmorPercent: 0,
        ignoreBelowSP: 0,
        handsReq: inferred.handsReq,
        equipped,
        quality: mapWeaponQuality(w.rarity),
        concealable: {
          concealable: inferred.handsReq === 1 && !inferred.weaponType.includes('vHeavy'),
          isConcealed: false,
        },
        brand: '',
        usesType: 'magazine',
        magazine: { ammoData: null, value: safeMagMax, max: safeMagMax },
        ammoVariety: inferred.ammoVariety,
        price: { market: 100 },
        revealed: true,
        usage: 'equipped',
        installedItems: {
          allowed: true,
          allowedTypes: ['itemUpgrade', 'ammo'],
          list: upgradeIds,
          usedSlots: upgradeIds.length,
          slots: slotsCapacity,
        },
      },
    });
  });

  return { items, count: weapons.length };
}

function buildArmorFoundryItem(params: {
  id: string;
  name: string;
  isBodyLocation: boolean;
  isHeadLocation: boolean;
  isShield: boolean;
  sp: number;
  penalty: number;
  equipped: FoundryEquipState;
  price?: number;
  description?: string;
}): FoundryEmbeddedItem {
  const safeSp = Math.max(0, Math.round(params.sp));
  const safePenalty = Math.max(-10, Math.min(0, -Math.abs(Math.round(params.penalty || 0))));
  return {
    _id: params.id,
    name: params.name,
    type: 'armor',
    img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Armor.svg',
    effects: [],
    flags: {},
    system: {
      description: { value: toHtmlParagraphs(params.description) },
      favorite: false,
      source: { book: '', page: 0 },
      isBodyLocation: params.isBodyLocation,
      isHeadLocation: params.isHeadLocation,
      isShield: params.isShield,
      bodyLocation: { sp: params.isBodyLocation ? safeSp : 0, ablation: 0 },
      headLocation: { sp: params.isHeadLocation ? safeSp : 0, ablation: 0 },
      shieldHitPoints: { value: params.isShield ? safeSp : 0, max: params.isShield ? safeSp : 0 },
      penalty: safePenalty,
      equipped: params.equipped,
      price: { market: Math.max(0, Math.round(params.price ?? 100)) },
      concealable: { concealable: false, isConcealed: false },
      brand: '',
      isElectronic: false,
      providesHardening: false,
      revealed: true,
      usage: 'equipped',
      installedItems: {
        allowed: true,
        allowedTypes: ['itemUpgrade'],
        list: [],
        usedSlots: 0,
        slots: 3,
      },
    },
  };
}

function mapArmorFromSectionAndGear(
  armor: ArmorSection,
  gearList: InventoryGearItem[]
): {
  items: FoundryEmbeddedItem[];
  consumedGearIds: Set<string>;
  externalData: ItemMappingOutput['externalData'];
  count: number;
} {
  const items: FoundryEmbeddedItem[] = [];
  const consumedGearIds = new Set<string>();

  const externalData: ItemMappingOutput['externalData'] = {
    currentArmorBody: { id: '', value: 0, max: 0 },
    currentArmorHead: { id: '', value: 0, max: 0 },
    currentArmorShield: { id: '', value: 0, max: 0 },
    currentWeapon: { id: '', value: 0, max: 0 },
  };

  if (armor.body && armor.body.name.trim() && armor.body.name.trim().toLowerCase() !== 'none' && Number(armor.body.sp) > 0) {
    const id = makeFoundryId(`armor:equipped-body:${armor.body.itemId || armor.body.name}`);
    const sp = Math.max(0, Math.round(Number(armor.body.sp)));
    items.push(
      buildArmorFoundryItem({
        id,
        name: armor.body.name.trim(),
        isBodyLocation: true,
        isHeadLocation: false,
        isShield: false,
        sp,
        penalty: Number(armor.body.penalty || 0),
        equipped: 'equipped',
      })
    );
    externalData.currentArmorBody = { id, value: sp, max: sp };
    if (armor.body.itemId) consumedGearIds.add(armor.body.itemId);
  }

  if (armor.head && armor.head.name.trim() && armor.head.name.trim().toLowerCase() !== 'none' && Number(armor.head.sp) > 0) {
    const id = makeFoundryId(`armor:equipped-head:${armor.head.itemId || armor.head.name}`);
    const sp = Math.max(0, Math.round(Number(armor.head.sp)));
    items.push(
      buildArmorFoundryItem({
        id,
        name: armor.head.name.trim(),
        isBodyLocation: false,
        isHeadLocation: true,
        isShield: false,
        sp,
        penalty: Number(armor.head.penalty || 0),
        equipped: 'equipped',
      })
    );
    externalData.currentArmorHead = { id, value: sp, max: sp };
    if (armor.head.itemId) consumedGearIds.add(armor.head.itemId);
  }

  if (armor.shield && armor.shield.name.trim() && armor.shield.name.trim().toLowerCase() !== 'none' && Number(armor.shield.sp) > 0) {
    const id = makeFoundryId(`armor:equipped-shield:${armor.shield.name}`);
    const sp = Math.max(0, Math.round(Number(armor.shield.sp)));
    items.push(
      buildArmorFoundryItem({
        id,
        name: armor.shield.name.trim(),
        isBodyLocation: false,
        isHeadLocation: false,
        isShield: true,
        sp,
        penalty: 0,
        equipped: 'equipped',
      })
    );
    externalData.currentArmorShield = { id, value: sp, max: sp };
  }

  // Remaining un-equipped armor pieces stored in gear inventory
  gearList.forEach((g, idx) => {
    if (consumedGearIds.has(g.id)) return;
    if (inferInventoryCategory(g) !== 'armor') return;
    const isShield = /\bshield\b/i.test(`${g.item} ${g.type || ''}`);
    const slot = inferArmorSlot(g) || 'body';
    const sp = getArmorStoppingPower(g) ?? 11;
    const isEquipped = Boolean(g.isEquipped);
    const id = makeFoundryId(`armor:gear:${g.id || g.item}:${idx}`);

    items.push(
      buildArmorFoundryItem({
        id,
        name: g.item,
        isBodyLocation: !isShield && slot === 'body',
        isHeadLocation: !isShield && slot === 'head',
        isShield,
        sp,
        penalty: Number(g.armorPenalty || 0),
        equipped: isEquipped ? 'equipped' : 'owned',
        price: g.price,
        description: g.notes,
      })
    );
    consumedGearIds.add(g.id);
  });

  return { items, consumedGearIds, externalData, count: items.length };
}

function inferFoundryAmmoFields(text: string): { variety: FoundryAmmoVariety; type: FoundryAmmoType } {
  const lower = text.toLowerCase();
  let variety: FoundryAmmoVariety = 'heavyPistol';
  if (lower.includes('very heavy') || lower.includes('v. heavy')) variety = 'vHeavyPistol';
  else if (lower.includes('medium pistol')) variety = 'medPistol';
  else if (lower.includes('rifle') || lower.includes('5.56') || lower.includes('7.62')) variety = 'rifle';
  else if (lower.includes('slug')) variety = 'shotgunSlug';
  else if (lower.includes('shell') || lower.includes('shotgun')) variety = 'shotgunShell';
  else if (lower.includes('arrow') || lower.includes('bolt')) variety = 'arrow';
  else if (lower.includes('grenade')) variety = 'grenade';
  else if (lower.includes('rocket')) variety = 'rocket';
  else if (lower.includes('battery')) variety = 'battery';

  let type: FoundryAmmoType = 'basic';
  if (lower.includes('armor-piercing') || lower.includes('armor piercing') || /\bap\b/.test(lower)) type = 'armorPiercing';
  else if (lower.includes('incendiary')) type = 'incendiary';
  else if (lower.includes('expansive')) type = 'expansive';
  else if (lower.includes('smart')) type = 'smart';
  else if (lower.includes('rubber')) type = 'rubber';
  else if (lower.includes('biotoxin')) type = 'biotoxin';
  else if (lower.includes('poison')) type = 'poison';
  else if (lower.includes('emp')) type = 'emp';
  else if (lower.includes('smoke')) type = 'smoke';
  else if (lower.includes('teargas') || lower.includes('tear gas')) type = 'teargas';
  else if (lower.includes('sleep')) type = 'sleep';
  else if (lower.includes('flashbang')) type = 'flashbang';
  else if (lower.includes('acid')) type = 'acid';

  return { variety, type };
}

function mapInventoryAndAmmo(
  character: CompleteCharacter,
  consumedGearIds: Set<string>,
  issues: FoundryValidationIssue[]
): { items: FoundryEmbeddedItem[]; count: number; unsupportedCount: number } {
  const items: FoundryEmbeddedItem[] = [];
  let unsupportedCount = 0;

  // 1. Dedicated Ammo Array
  (character.inventory?.ammo || []).forEach((am: InventoryAmmoItem, idx) => {
    const { variety, type } = inferFoundryAmmoFields(am.type);
    items.push({
      _id: makeFoundryId(`ammo:${am.id || am.type}:${idx}`),
      name: am.type || 'Ammunition',
      type: 'ammo',
      img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Ammo.svg',
      effects: [],
      flags: {},
      system: {
        description: { value: '' },
        favorite: false,
        source: { book: '', page: 0 },
        amount: Math.max(0, Math.round(Number(am.qty ?? 1))),
        price: { market: 10 },
        installLocation: 'mall',
        size: 0,
        concealable: { concealable: false, isConcealed: false },
        brand: '',
        ablationValue: type === 'armorPiercing' ? 2 : 1,
        type,
        variety,
        overrides: {
          autofire: { minimum: 3, mode: 'none', value: -1 },
          damage: { minimum: '1d6', mode: 'none', value: '3d6' },
        },
      },
    });
  });

  // 2. Inventory Gear Items (excluding armor already consumed above)
  (character.inventory?.gear || []).forEach((g: InventoryGearItem, idx) => {
    if (consumedGearIds.has(g.id)) return;
    const cat = inferInventoryCategory(g);
    const id = makeFoundryId(`gear:${g.id || g.item}:${idx}`);
    const qty = Math.max(0, Math.round(Number(g.qty ?? 1)));
    const price = Math.max(0, Math.round(Number(g.price ?? 0)));
    const equipped: FoundryEquipState = g.isEquipped ? 'equipped' : 'owned';
    const textLower = `${g.item} ${g.type || ''} ${g.notes || ''}`.toLowerCase();

    if (cat === 'ammunition') {
      const { variety, type } = inferFoundryAmmoFields(`${g.item} ${g.notes}`);
      items.push({
        _id: id,
        name: g.item,
        type: 'ammo',
        img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Ammo.svg',
        effects: [],
        flags: {},
        system: {
          description: { value: toHtmlParagraphs(g.notes) },
          favorite: false,
          source: { book: '', page: 0 },
          amount: qty,
          price: { market: price },
          installLocation: 'mall',
          size: 0,
          concealable: { concealable: false, isConcealed: false },
          brand: '',
          ablationValue: type === 'armorPiercing' ? 2 : 1,
          type,
          variety,
          overrides: {
            autofire: { minimum: 3, mode: 'none', value: -1 },
            damage: { minimum: '1d6', mode: 'none', value: '3d6' },
          },
        },
      });
      return;
    }

    if (cat === 'cyberware') {
      // Uninstalled cyberware carried in character's gear stash (owned but NOT inside installedItems.list)
      const cwType = inferFoundryCyberwareTypeFromText(g.item, g.notes || '');
      items.push(
        buildFoundryCyberwareItem({
          id,
          name: g.item,
          cyberwareType: cwType,
          isFoundational: false,
          core: false,
          size: 1,
          slots: 0,
          usedSlots: 0,
          installedChildIds: [],
          humanityLoss: 0,
          price,
          description: `${g.notes ? g.notes + '\n' : ''}(Uninstalled cyberware in inventory)`,
          installLocation: inferFoundryInstallLocation(price),
        })
      );
      return;
    }

    if (cat === 'clothing') {
      items.push({
        _id: id,
        name: g.item,
        type: 'clothing',
        img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Clothing.svg',
        effects: [],
        flags: {},
        system: {
          description: { value: toHtmlParagraphs(g.notes) },
          favorite: false,
          source: { book: '', page: 0 },
          type: 'jacket',
          style: 'genericChic',
          amount: qty,
          equipped,
          price: { market: price },
          concealable: { concealable: false, isConcealed: false },
          brand: '',
          isElectronic: false,
          providesHardening: false,
          revealed: true,
          usage: 'toggled',
          installedItems: {
            allowed: true,
            allowedTypes: ['itemUpgrade'],
            list: [],
            usedSlots: 0,
            slots: 3,
          },
        },
      });
      return;
    }

    if (cat === 'vehicles') {
      items.push({
        _id: id,
        name: g.item,
        type: 'vehicle',
        img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Vehicle.svg',
        effects: [],
        flags: {},
        system: {
          description: { value: toHtmlParagraphs(g.notes) },
          favorite: false,
          source: { book: '', page: 0 },
          sdp: 50,
          seats: 2,
          speedCombat: 20,
          speedNarrative: '',
          price: { market: price },
          concealable: { concealable: false, isConcealed: false },
          brand: '',
          installedItems: {
            allowed: true,
            allowedTypes: ['itemUpgrade'],
            list: [],
            usedSlots: 0,
            slots: 3,
          },
        },
      });
      return;
    }

    if (textLower.includes('cyberdeck')) {
      items.push({
        _id: id,
        name: g.item,
        type: 'cyberdeck',
        img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Cyberdeck.svg',
        effects: [],
        flags: {},
        system: {
          description: { value: toHtmlParagraphs(g.notes) },
          favorite: false,
          source: { book: '', page: 0 },
          equipped,
          quality: 'standard',
          price: { market: price },
          concealable: { concealable: false, isConcealed: false },
          brand: '',
          isElectronic: true,
          providesHardening: false,
          installLocation: 'mall',
          size: 1,
          installedItems: {
            allowed: true,
            allowedTypes: ['itemUpgrade', 'program'],
            list: [],
            usedSlots: 0,
            slots: 7,
          },
        },
      });
      return;
    }

    if (cat === 'consumables' && /drug|pharma|synthcoke|smash|blue glass|black lace|boost|stim|antibiotic|speedheal|rapiddetox/.test(textLower)) {
      items.push({
        _id: id,
        name: g.item,
        type: 'drug',
        img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Drug.svg',
        effects: [],
        flags: {},
        system: {
          description: { value: toHtmlParagraphs(g.notes) },
          favorite: false,
          source: { book: '', page: 0 },
          consumed: 'None',
          amount: qty,
          equipped,
          price: { market: price },
          concealable: { concealable: false, isConcealed: false },
          brand: '',
          revealed: true,
          usage: 'toggled',
        },
      });
      return;
    }

    if (cat === 'weapons') {
      issues.push({
        id: `gear-weapon-${id}`,
        severity: 'warning',
        status: 'item_conversion_warning',
        category: 'inventory',
        itemName: g.item,
        message: `Inventory item "${g.item}" is categorized as weapons in gear rather than Weapon Stash; exported as gear with full specs in description.`,
      });
    } else if (cat === 'other') {
      unsupportedCount += 1;
      issues.push({
        id: `gear-fallback-${id}`,
        severity: 'info',
        status: 'unsupported_information',
        category: 'inventory',
        itemName: g.item,
        message: `Item "${g.item}" (${g.type || 'Custom'}) has no dedicated Foundry item type and was converted to Foundry Gear preserving notes & quantity.`,
      });
    }

    const extraLines = [
      g.notes,
      g.type ? `Type: ${g.type}` : '',
      g.rarity && g.rarity !== 'Standard' ? `Rarity: ${g.rarity}` : '',
      g.weightKg ? `Weight: ${g.weightKg} kg` : '',
    ]
      .filter(Boolean)
      .join('\n');

    items.push({
      _id: id,
      name: g.item || 'Gear Item',
      type: 'gear' as FoundryItemType,
      img: 'systems/cyberpunk-red-core/icons/compendium/default/Default_Gear.svg',
      effects: [],
      flags: {},
      system: {
        description: { value: toHtmlParagraphs(extraLines) },
        favorite: false,
        source: { book: '', page: 0 },
        amount: qty,
        equipped,
        price: { market: price },
        concealable: { concealable: false, isConcealed: false },
        brand: '',
        isElectronic: /agent|radio|scanner|tracker|optic|audio|computer|deck/i.test(textLower),
        providesHardening: false,
        revealed: true,
        usage: 'toggled',
        installedItems: {
          allowed: true,
          allowedTypes: ['itemUpgrade'],
          list: [],
          usedSlots: 0,
          slots: 3,
        },
      },
    });
  });

  return { items, count: items.length, unsupportedCount };
}

function mapCriticalInjuryItems(
  criticalInjuries: CharacterCriticalInjuryRecord[],
  legacyString: string,
  preservedNotes: string[]
): { items: FoundryEmbeddedItem[]; count: number } {
  const unresolved = criticalInjuries.filter((ci) => !ci.isResolved);
  const items: FoundryEmbeddedItem[] = unresolved.map((ci, idx) => {
    const isHead = /\bhead|eye|ear|jaw|skull|brain\b/i.test(`${ci.injuryName} ${ci.notes}`);
    return {
      _id: makeFoundryId(`crit:${ci.id || ci.injuryName}:${idx}`),
      name: ci.injuryName,
      type: 'criticalInjury',
      img: 'systems/cyberpunk-red-core/icons/compendium/critical_injuries/broken_ribs.svg',
      effects: [],
      flags: {},
      system: {
        description: {
          value: toHtmlParagraphs(
            [
              ci.severity ? `Severity: ${ci.severity}` : '',
              ci.treatmentStatus ? `Treatment: ${ci.treatmentStatus}` : '',
              ci.requiredTreatment ? `Required: ${ci.requiredTreatment}` : '',
              ci.notes,
            ]
              .filter(Boolean)
              .join('\n')
          ),
        },
        favorite: false,
        source: { book: 'Core', page: 0 },
        location: isHead ? 'head' : 'body',
        quickFix: { type: 'firstAidParamedic', dvFirstAid: 13, dvParamedic: 13 },
        treatment: { type: 'paramedicSurgery', dvParamedic: 15, dvSurgery: 15 },
        deathSaveIncrease: true,
        revealed: true,
        usage: 'toggled',
      },
    };
  });

  if (legacyString && legacyString.trim() && legacyString.trim().toLowerCase() !== 'none' && unresolved.length === 0) {
    preservedNotes.push(`Critical Injuries Summary: ${legacyString.trim()}`);
  }

  return { items, count: items.length };
}

export function mapAllCharacterItemsToFoundry(params: {
  character: CompleteCharacter;
  progression: CharacterProgression | null;
  criticalInjuries: CharacterCriticalInjuryRecord[];
}): ItemMappingOutput {
  const issues: FoundryValidationIssue[] = [];
  const preservedNotes: string[] = [];

  const skillsRes = mapSkillItems(params.character, params.progression);
  const rolesRes = mapRoleItems(params.character, params.progression, issues);
  const cyberRes = mapCyberwareItems(params.character, issues, preservedNotes);
  const weaponsRes = mapWeaponItems(params.character, issues);
  const armorRes = mapArmorFromSectionAndGear(
    params.character.armor,
    params.character.inventory?.gear || []
  );
  const invRes = mapInventoryAndAmmo(params.character, armorRes.consumedGearIds, issues);
  const critRes = mapCriticalInjuryItems(
    params.criticalInjuries,
    params.character.stats.criticalInjuries,
    preservedNotes
  );

  return {
    items: [
      ...skillsRes.items,
      ...rolesRes.items,
      ...cyberRes.items,
      ...weaponsRes.items,
      ...armorRes.items,
      ...invRes.items,
      ...critRes.items,
    ],
    actorInstalledCyberwareIds: cyberRes.actorInstalledIds,
    externalData: armorRes.externalData,
    counts: {
      skills: skillsRes.count,
      roles: rolesRes.count,
      cyberware: cyberRes.count,
      weapons: weaponsRes.count,
      armor: armorRes.count,
      inventoryItems: invRes.count,
      criticalInjuries: critRes.count,
      unsupportedItems: invRes.unsupportedCount,
    },
    issues,
    preservedNotes,
    activeRoleName: rolesRes.activeRoleName,
  };
}
