import {
  FOUNDRY_TARGET_SYSTEM_ID,
  FOUNDRY_TARGET_VERSION,
} from './foundryExportMetadata';
import { CharacterMappingResult } from './foundryCharacterMapper';
import {
  FoundryExportValidationReport,
  FoundryItemType,
  FoundryStatKey,
  FoundryValidationIssue,
  LoadedFoundrySourceBundle,
  ValidationIssueStatus,
} from './foundryTypes';

const VALID_FOUNDRY_ITEM_TYPES = new Set<FoundryItemType>([
  'ammo',
  'armor',
  'clothing',
  'criticalInjury',
  'cyberdeck',
  'cyberware',
  'drug',
  'gear',
  'itemUpgrade',
  'netarch',
  'program',
  'role',
  'skill',
  'vehicle',
  'weapon',
]);

const VALID_SKILL_CATEGORIES = new Set([
  'awarenessSkills',
  'bodySkills',
  'controlSkills',
  'educationSkills',
  'fightingSkills',
  'performanceSkills',
  'rangedweaponSkills',
  'socialSkills',
  'techniqueSkills',
]);

const VALID_CYBERWARE_TYPES = new Set([
  'cyberAudioSuite',
  'cyberEye',
  'cyberArm',
  'cyberLeg',
  'neuralWare',
  'cyberwareInternal',
  'cyberwareExternal',
  'fashionware',
  'borgware',
]);

const VALID_WEAPON_TYPES = new Set([
  'assaultRifle',
  'bow',
  'grenadeLauncher',
  'heavyMelee',
  'heavyPistol',
  'heavySmg',
  'lightMelee',
  'martialArts',
  'medMelee',
  'medPistol',
  'rocketLauncher',
  'shotgun',
  'smg',
  'sniperRifle',
  'thrownWeapon',
  'unarmed',
  'vHeavyMelee',
  'vHeavyPistol',
]);

const FOUNDRY_STAT_KEYS: FoundryStatKey[] = [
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
];

const FOUNDRY_ID_REGEX = /^[A-Za-z0-9]{16}$/;

export function validateFoundryActorExport(
  bundle: LoadedFoundrySourceBundle,
  mapping: CharacterMappingResult
): FoundryExportValidationReport {
  const { actorDocument, statsMappedCount, itemCounts, preservedNotes } = mapping;
  const issues: FoundryValidationIssue[] = [...mapping.issues];
  const char = bundle.characterRecord.characterData;

  const rawName = (char.profile?.name || bundle.characterRecord.characterName || '').trim();
  if (!rawName) {
    issues.push({
      id: 'missing-character-name',
      severity: 'error',
      status: 'missing_required_information',
      category: 'identity',
      message: 'Character name is required before exporting a usable Foundry VTT Actor.',
    });
  }

  if (actorDocument.type !== 'character') {
    issues.push({
      id: 'invalid-actor-type',
      severity: 'error',
      status: 'missing_required_information',
      category: 'compatibility',
      message: `Invalid Actor type "${actorDocument.type}". Expected "character" for cyberpunk-red-core v12.`,
    });
  }

  // Validate 10 core stats
  for (const key of FOUNDRY_STAT_KEYS) {
    const statObj = actorDocument.system.stats[key];
    if (!statObj || !Number.isInteger(statObj.value) || statObj.value < 0) {
      issues.push({
        id: `invalid-stat-${key}`,
        severity: 'error',
        status: 'missing_required_information',
        category: 'attributes',
        message: `Attribute "${key.toUpperCase()}" must be a non-negative integer for Foundry DataModel validation.`,
      });
    }
  }

  // Validate vitals
  if (
    !Number.isInteger(actorDocument.system.derivedStats.hp.max) ||
    actorDocument.system.derivedStats.hp.max <= 0
  ) {
    issues.push({
      id: 'invalid-max-hp',
      severity: 'error',
      status: 'missing_required_information',
      category: 'vitals',
      message: 'Maximum HP must be greater than 0.',
    });
  }

  // Validate embedded items and container references
  const itemIds = new Set<string>();
  for (const item of actorDocument.items) {
    if (!FOUNDRY_ID_REGEX.test(item._id)) {
      issues.push({
        id: `bad-item-id-${item._id}`,
        severity: 'error',
        status: 'missing_required_information',
        category: 'compatibility',
        itemName: item.name,
        message: `Embedded item "${item.name}" has invalid Foundry ID "${item._id}" (expected 16 alphanumeric chars).`,
      });
    }
    if (itemIds.has(item._id)) {
      issues.push({
        id: `dup-item-id-${item._id}`,
        severity: 'error',
        status: 'missing_required_information',
        category: 'compatibility',
        itemName: item.name,
        message: `Duplicate embedded item _id "${item._id}" detected on "${item.name}".`,
      });
    }
    itemIds.add(item._id);

    if (!VALID_FOUNDRY_ITEM_TYPES.has(item.type)) {
      issues.push({
        id: `invalid-item-type-${item._id}`,
        severity: 'error',
        status: 'unsupported_information',
        category: 'compatibility',
        itemName: item.name,
        message: `Embedded item "${item.name}" uses unsupported Foundry type "${item.type}".`,
      });
    }

    const sys = item.system as Record<string, unknown>;
    if (item.type === 'skill' && !VALID_SKILL_CATEGORIES.has(String(sys.category || ''))) {
      issues.push({
        id: `invalid-skill-cat-${item._id}`,
        severity: 'error',
        status: 'item_conversion_warning',
        category: 'skills',
        itemName: item.name,
        message: `Skill "${item.name}" has invalid Foundry skill category "${String(sys.category)}".`,
      });
    }
    if (item.type === 'cyberware' && !VALID_CYBERWARE_TYPES.has(String(sys.type || ''))) {
      issues.push({
        id: `invalid-cw-type-${item._id}`,
        severity: 'error',
        status: 'item_conversion_warning',
        category: 'cyberware',
        itemName: item.name,
        message: `Cyberware "${item.name}" has invalid Foundry type "${String(sys.type)}".`,
      });
    }
    if (item.type === 'weapon' && !VALID_WEAPON_TYPES.has(String(sys.weaponType || ''))) {
      issues.push({
        id: `invalid-weapon-type-${item._id}`,
        severity: 'error',
        status: 'item_conversion_warning',
        category: 'weapons',
        itemName: item.name,
        message: `Weapon "${item.name}" has invalid Foundry weaponType "${String(sys.weaponType)}".`,
      });
    }
  }

  // Verify installedItems pointers on Actor & container Items
  for (const installedId of actorDocument.system.installedItems.list) {
    if (!itemIds.has(installedId)) {
      issues.push({
        id: `dangling-actor-install-${installedId}`,
        severity: 'error',
        status: 'missing_required_information',
        category: 'cyberware',
        message: `Actor installedItems reference "${installedId}" does not match any embedded item.`,
      });
    }
  }

  for (const item of actorDocument.items) {
    const installed = (item.system as Record<string, unknown>).installedItems as
      | { list?: string[] }
      | undefined;
    if (installed && Array.isArray(installed.list)) {
      for (const childId of installed.list) {
        if (!itemIds.has(childId)) {
          issues.push({
            id: `dangling-item-install-${item._id}-${childId}`,
            severity: 'error',
            status: 'missing_required_information',
            category: 'compatibility',
            itemName: item.name,
            message: `Container item "${item.name}" references missing child item "${childId}".`,
          });
        }
      }
    }
  }

  // Missing optional information (non-blocking!)
  if (!char.profile?.handle?.trim()) {
    issues.push({
      id: 'missing-opt-handle',
      severity: 'info',
      status: 'missing_optional_information',
      category: 'identity',
      message: 'Handle / alias is blank (optional in Foundry VTT).',
    });
  }
  if (!char.profile?.portraitUrl?.trim()) {
    issues.push({
      id: 'missing-opt-portrait',
      severity: 'info',
      status: 'missing_optional_information',
      category: 'identity',
      message: 'No portrait image set; Foundry default token/portrait icon will be used.',
    });
  }
  if (!char.lifepath?.culturalOrigins?.trim() && !char.lifepath?.personality?.trim()) {
    issues.push({
      id: 'missing-opt-lifepath',
      severity: 'info',
      status: 'missing_optional_information',
      category: 'identity',
      message: 'Lifepath details are empty (optional; character still imports cleanly).',
    });
  }

  bundle.supplementalLoadWarnings.forEach((warnMsg, idx) => {
    issues.push({
      id: `supplemental-warn-${idx}`,
      severity: 'warning',
      status: 'missing_optional_information',
      category: 'compatibility',
      message: warnMsg,
    });
  });

  const hasBlockingError = issues.some((i) => i.severity === 'error');
  let overallStatus: ValidationIssueStatus = 'successfully_mapped';
  if (hasBlockingError) {
    overallStatus = 'missing_required_information';
  } else if (issues.some((i) => i.status === 'unsupported_information')) {
    overallStatus = 'unsupported_information';
  } else if (issues.some((i) => i.status === 'item_conversion_warning')) {
    overallStatus = 'item_conversion_warning';
  } else if (issues.some((i) => i.status === 'missing_optional_information')) {
    overallStatus = 'missing_optional_information';
  }

  const totalItemsMappedCount = actorDocument.items.length;

  return {
    isValid: !hasBlockingError,
    canDownload: !hasBlockingError,
    overallStatus,
    targetFoundryVersion: FOUNDRY_TARGET_VERSION,
    targetSystemId: FOUNDRY_TARGET_SYSTEM_ID,
    characterName: rawName || 'Unnamed Edgerunner',
    attributesMappedCount: statsMappedCount,
    skillsMappedCount: itemCounts.skills,
    rolesMappedCount: itemCounts.roles,
    cyberwareMappedCount: itemCounts.cyberware,
    weaponsMappedCount: itemCounts.weapons,
    armorMappedCount: itemCounts.armor,
    inventoryItemsMappedCount: itemCounts.inventoryItems,
    totalItemsMappedCount,
    unsupportedItemsCount: itemCounts.unsupportedItems,
    preservedFallbackNotes: preservedNotes,
    issues,
  };
}
