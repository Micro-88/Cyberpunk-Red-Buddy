import { CompleteCharacter } from '../types/character';
import { CampaignMarketplaceItem, CampaignMarketplaceItemData } from '../types/campaign';
import {
  CyberneticAssetRecord,
  CyberneticItemSpec,
  CyberneticsBodySystem,
  InstalledCyberneticView,
} from '../types/cybernetics';
import {
  applyInstallCybernetic,
  applyRemoveCybernetic,
  applyReplaceCybernetic,
  BODY_SYSTEM_DEFINITIONS,
  marketplaceItemToCyberneticSpec,
  validateInstallEligibility,
} from './cyberneticsRules';
import { evaluateCharacterCyberneticEffects } from './cyberneticEffectProcessor';

export interface QuickchangeMountInfo {
  mountName: string;
  mountType: 'cyberlimb' | 'faceplate';
  hostSystem: CyberneticsBodySystem;
  compatibleSystems: CyberneticsBodySystem[];
}

export interface QuickchangeEligibilityResult {
  eligible: boolean;
  mounts: QuickchangeMountInfo[];
  compatibleSystems: CyberneticsBodySystem[];
  compatibleInstalled: InstalledCyberneticView[];
  compatibleOwnedAssets: Array<{
    asset: CyberneticAssetRecord;
    targetSystem: CyberneticsBodySystem;
    slotsRequired: number;
    description: string;
    humanityLoss: number;
  }>;
  reason?: string;
}

export function isQuickchangeMountName(name: string): boolean {
  const norm = name.trim().toLowerCase();
  return norm.includes('quick change mount') || norm.includes('quick change faceplate mount');
}

function assetRecordToSpec(asset: CyberneticAssetRecord): CyberneticItemSpec {
  const snapshot = (asset.itemSnapshot || {}) as Record<string, unknown>;
  const rawItemData =
    snapshot.item_data && typeof snapshot.item_data === 'object'
      ? (snapshot.item_data as CampaignMarketplaceItemData)
      : {};
  const syntheticItem: CampaignMarketplaceItem = {
    id: asset.marketplaceItemId || asset.id,
    campaignId: asset.campaignId,
    itemName: asset.itemName,
    itemType: String(snapshot.item_type ?? asset.slotType ?? 'Cyberware'),
    category: 'cyberware',
    description: String(snapshot.description ?? (rawItemData as Record<string, unknown>).notes ?? rawItemData.effects ?? ''),
    price: asset.unitPrice || 0,
    itemData: rawItemData,
    imageUrl: typeof snapshot.image_url === 'string' ? snapshot.image_url : null,
    isAvailable: true,
    createdBy: asset.ownerUserId,
    createdAt: asset.createdAt,
    updatedAt: asset.updatedAt,
  };
  const spec = marketplaceItemToCyberneticSpec(syntheticItem);
  return {
    ...spec,
    humanityLoss: asset.humanityLoss || spec.humanityLoss,
    armorSp: asset.armorSp || spec.armorSp,
  };
}

function getMountCompatibleSystems(
  mount: InstalledCyberneticView
): { mountType: 'cyberlimb' | 'faceplate'; systems: CyberneticsBodySystem[] } {
  const norm = mount.name.trim().toLowerCase();
  if (norm.includes('faceplate')) {
    return {
      mountType: 'faceplate',
      systems: ['rightCybereye', 'leftCybereye', 'cyberaudioSuite'],
    };
  }
  // Standard Quick Change Mount (CP:R p.365): mounted on a specific Cyberarm/Cyberleg
  if (
    mount.bodySystem === 'rightCyberarm' ||
    mount.bodySystem === 'leftCyberarm' ||
    mount.bodySystem === 'rightCyberleg' ||
    mount.bodySystem === 'leftCyberleg'
  ) {
    return {
      mountType: 'cyberlimb',
      systems: [mount.bodySystem],
    };
  }
  // Fallback if user installed Quick Change Mount inside general cyberware before assigning arm
  return {
    mountType: 'cyberlimb',
    systems: ['rightCyberarm', 'leftCyberarm'],
  };
}

function inferAssetTargetSystems(asset: CyberneticAssetRecord): CyberneticsBodySystem[] {
  const snapshot = asset.itemSnapshot || {};
  const itemData =
    snapshot.item_data && typeof snapshot.item_data === 'object'
      ? (snapshot.item_data as Record<string, unknown>)
      : {};
  const slotText = `${asset.slotType} ${asset.itemName} ${String(itemData.cyberwareSlot ?? '')}`.toLowerCase();

  if (slotText.includes('cybereye')) return ['rightCybereye', 'leftCybereye'];
  if (slotText.includes('cyberaudio')) return ['cyberaudioSuite'];
  if (slotText.includes('cyberleg')) return ['rightCyberleg', 'leftCyberleg'];
  if (slotText.includes('cyberarm') || slotText.includes('cyberlimb')) {
    return asset.bodySystem === 'leftCyberarm'
      ? ['leftCyberarm', 'rightCyberarm']
      : ['rightCyberarm', 'leftCyberarm'];
  }
  if (asset.bodySystem === 'rightCyberarm' || asset.bodySystem === 'leftCyberarm') {
    return ['rightCyberarm', 'leftCyberarm'];
  }
  if (asset.bodySystem === 'rightCybereye' || asset.bodySystem === 'leftCybereye') {
    return ['rightCybereye', 'leftCybereye'];
  }
  return [asset.bodySystem];
}

export function evaluateQuickchangeEligibility(
  character: CompleteCharacter,
  ownedReadyAssets: CyberneticAssetRecord[]
): QuickchangeEligibilityResult {
  const effects = evaluateCharacterCyberneticEffects(character);
  const installed = effects.installed;

  const mountItems = installed.filter((it) => isQuickchangeMountName(it.name));
  if (mountItems.length === 0) {
    return {
      eligible: false,
      mounts: [],
      compatibleSystems: [],
      compatibleInstalled: [],
      compatibleOwnedAssets: [],
      reason:
        'Requires an installed Quick Change Mount (Cyberlimbs) or Quick Change Faceplate Mount to hot-swap modular cyberware.',
    };
  }

  const mounts: QuickchangeMountInfo[] = [];
  const systemSet = new Set<CyberneticsBodySystem>();

  for (const m of mountItems) {
    const resolved = getMountCompatibleSystems(m);
    for (const s of resolved.systems) systemSet.add(s);
    mounts.push({
      mountName: m.name,
      mountType: resolved.mountType,
      hostSystem: m.bodySystem,
      compatibleSystems: resolved.systems,
    });
  }

  const compatibleSystems = Array.from(systemSet);

  const compatibleInstalled = installed.filter(
    (it) =>
      !it.isFoundationalBase &&
      !isQuickchangeMountName(it.name) &&
      systemSet.has(it.bodySystem)
  );

  const compatibleOwnedAssets: QuickchangeEligibilityResult['compatibleOwnedAssets'] = [];
  const seenAssetIds = new Set<string>();

  for (const asset of ownedReadyAssets) {
    if (seenAssetIds.has(asset.id)) continue;
    const spec = assetRecordToSpec(asset);
    // Quickchange swaps modular option attachments, never permanent non-modular foundational surgeries
    if (spec.slotType === 'foundational' || isQuickchangeMountName(asset.itemName)) continue;

    const candidates = inferAssetTargetSystems(asset);
    const matchingTarget = candidates.find((sys) => systemSet.has(sys));
    if (!matchingTarget) continue;

    seenAssetIds.add(asset.id);
    compatibleOwnedAssets.push({
      asset,
      targetSystem: matchingTarget,
      slotsRequired: Math.max(1, spec.slotsRequired || 1),
      description: spec.description,
      humanityLoss: asset.humanityLoss || spec.humanityLoss,
    });
  }

  return {
    eligible: true,
    mounts,
    compatibleSystems,
    compatibleInstalled,
    compatibleOwnedAssets,
  };
}

export function buildQuickchangeInstallMutation(
  character: CompleteCharacter,
  asset: CyberneticAssetRecord,
  targetSystem: CyberneticsBodySystem
): { character?: CompleteCharacter; error?: string } {
  const spec = assetRecordToSpec(asset);
  const elig = validateInstallEligibility(character, spec, targetSystem);
  if (!elig.ok) {
    return { error: elig.reason };
  }
  const applied = applyInstallCybernetic(character, spec, targetSystem, asset.id);
  if (applied.error || !applied.character) {
    return { error: applied.error || 'Unable to install module.' };
  }
  return { character: applied.character };
}

export function buildQuickchangeRemoveMutation(
  character: CompleteCharacter,
  installed: InstalledCyberneticView
): { character?: CompleteCharacter; error?: string } {
  const nextChar = applyRemoveCybernetic(character, installed);
  return { character: nextChar };
}

export function buildQuickchangeSwapMutation(
  character: CompleteCharacter,
  oldInstalled: InstalledCyberneticView,
  newAsset: CyberneticAssetRecord
): { character?: CompleteCharacter; error?: string } {
  const spec = assetRecordToSpec(newAsset);
  const elig = validateInstallEligibility(
    character,
    spec,
    oldInstalled.bodySystem,
    oldInstalled.slotId
  );
  if (!elig.ok) {
    return { error: elig.reason };
  }

  const applied = applyReplaceCybernetic(
    character,
    oldInstalled,
    spec,
    oldInstalled.bodySystem,
    character.inventory.cash || 0,
    newAsset.id
  );
  if (applied.error || !applied.character) {
    return { error: applied.error || 'Unable to swap module.' };
  }
  return { character: applied.character };
}

export function getBodySystemLabel(sys: CyberneticsBodySystem): string {
  return BODY_SYSTEM_DEFINITIONS.find((d) => d.id === sys)?.title || sys;
}
