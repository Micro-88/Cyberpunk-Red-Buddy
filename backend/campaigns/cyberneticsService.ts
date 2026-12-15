import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { invalidateInventoryCaches } from '../cache/cacheInvalidation';
import {
  CyberneticAssetRecord,
  CyberneticsBodySystem,
} from '../../frontend/types/cybernetics';
import { CampaignCharacterRecord, CampaignMarketplaceItem, MarketplaceItemInput } from '../../frontend/types/campaign';
import {
  createCampaignMarketplaceItem,
  deleteCampaignMarketplaceItem,
  fetchCampaignMarketplaceItems,
  importCatalogToCampaign,
  toggleCampaignMarketplaceAvailability,
  updateCampaignMarketplaceItem,
} from './marketplaceService';
import { extractInstalledCybernetics } from '../../frontend/utils/cyberneticsRules';
import { CompleteCharacter } from '../../frontend/types/character';
import { SUPPLEMENTAL_CYBERNETICS_CATALOG } from '../../frontend/pages/10-cybernetics/cyberneticsCatalog';
import { STREET_ECONOMY_CATALOG } from '../../frontend/pages/07-marketplace/streetEconomyCatalog';

function formatCyberneticsError(error: { code?: string; message?: string }): string {
  const msg = error.message || 'Cybernetics database operation failed.';
  const lower = msg.toLowerCase();
  if (error.code === '42501' || lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Permission denied by campaign cybernetics security policy (RLS).';
  }
  if (lower.includes('could not find the table') || lower.includes('could not find the function')) {
    return 'Cybernetics Supabase tables/RPCs are not installed yet. Run backend/database/cybernetics_system_migration.sql in Supabase SQL Editor.';
  }
  return msg;
}

export async function fetchCyberneticsMarketplaceCatalog(
  campaignId: string
): Promise<{ items: CampaignMarketplaceItem[]; error?: string }> {
  const res = await fetchCampaignMarketplaceItems(campaignId);
  if (res.error) return res;
  return {
    items: res.items.filter((it) => it.category === 'cyberware'),
  };
}

export async function seedCyberneticsCatalogToCampaign(
  campaignId: string,
  userId: string
): Promise<{ insertedCount: number; skippedCount: number; error?: string }> {
  const cyberFromStreetEconomy = STREET_ECONOMY_CATALOG.filter((it) => it.category === 'cyberware');
  const combined = [...cyberFromStreetEconomy, ...SUPPLEMENTAL_CYBERNETICS_CATALOG];
  return importCatalogToCampaign(campaignId, userId, combined);
}

export async function fetchCharacterCyberneticsState(
  campaignId: string,
  characterId: string
): Promise<{
  assets: CyberneticAssetRecord[];
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { assets: [], error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !characterId) {
    return { assets: [] };
  }

  const assetsRes = await supabase
    .from('character_cybernetic_assets')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('character_id', characterId)
    .order('created_at', { ascending: false });

  if (assetsRes.error) {
    return {
      assets: [],
      error: formatCyberneticsError(assetsRes.error),
    };
  }

  const assets: CyberneticAssetRecord[] = ((assetsRes.data ?? []) as Record<string, unknown>[]).map((r) => ({
    id: String(r.id ?? ''),
    campaignId: String(r.campaign_id ?? ''),
    characterId: String(r.character_id ?? ''),
    ownerUserId: typeof r.owner_user_id === 'string' ? r.owner_user_id : null,
    marketplaceItemId: typeof r.marketplace_item_id === 'string' ? r.marketplace_item_id : null,
    itemName: String(r.item_name ?? ''),
    bodySystem: (r.body_system as CyberneticsBodySystem) || 'internalCyberware',
    slotType: String(r.slot_type ?? 'option'),
    status: (r.status as CyberneticAssetRecord['status']) || 'owned_ready',
    purchaseType: String(r.purchase_type ?? 'full'),
    unitPrice: Number(r.unit_price ?? 0),
    humanityLoss: Number(r.humanity_loss ?? 0),
    armorSp: Number(r.armor_sp ?? 0),
    installedSlotId: typeof r.installed_slot_id === 'string' ? r.installed_slot_id : null,
    itemSnapshot: (r.item_snapshot as Record<string, unknown>) || {},
    createdAt: typeof r.created_at === 'string' ? r.created_at : null,
    updatedAt: typeof r.updated_at === 'string' ? r.updated_at : null,
  }));

  return { assets };
}

export async function purchaseCyberneticItemRpc(params: {
  campaignId: string;
  characterId: string;
  marketplaceItemId: string;
  bodySystem?: CyberneticsBodySystem;
}): Promise<{
  success: boolean;
  assetId?: string;
  newCash?: number;
  status?: string;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('purchase_cybernetic_item', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_marketplace_item_id: params.marketplaceItemId,
    p_body_system: params.bodySystem ?? 'internalCyberware',
  });

  if (error) {
    return { success: false, error: formatCyberneticsError(error) };
  }

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    assetId: typeof rec.asset_id === 'string' ? rec.asset_id : undefined,
    newCash: typeof rec.new_cash === 'number' ? rec.new_cash : Number(rec.new_cash ?? 0),
    status: typeof rec.status === 'string' ? rec.status : undefined,
  };
}

export async function replaceCharacterCyberneticRpc(params: {
  campaignId: string;
  characterId: string;
  oldSlotId: string;
  oldName: string;
  newMarketplaceItemId?: string | null;
  newAssetId?: string | null;
  bodySystem: CyberneticsBodySystem;
  oldPrice?: number;
  oldHumanityLoss?: number;
  oldArmorSp?: number;
  oldDescription?: string;
}): Promise<{
  success: boolean;
  assetId?: string;
  oldStored?: boolean;
  oldPrice?: number;
  newPrice?: number;
  finalCost?: number;
  newCash?: number;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('replace_character_cybernetic', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_old_slot_id: params.oldSlotId,
    p_old_name: params.oldName,
    p_new_marketplace_item_id: params.newMarketplaceItemId ?? null,
    p_new_asset_id: params.newAssetId ?? null,
    p_body_system: params.bodySystem,
    p_old_price: params.oldPrice ?? 0,
    p_old_hl: params.oldHumanityLoss ?? 0,
    p_old_armor_sp: params.oldArmorSp ?? 0,
    p_old_description: params.oldDescription ?? '',
  });

  if (error) {
    return { success: false, error: formatCyberneticsError(error) };
  }

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    assetId: typeof rec.asset_id === 'string' ? rec.asset_id : undefined,
    oldStored: Boolean(rec.old_stored ?? true),
    oldPrice: Number(rec.old_price ?? 0),
    newPrice: Number(rec.new_price ?? 0),
    finalCost: Number(rec.final_cost ?? 0),
    newCash: Number(rec.new_cash ?? 0),
  };
}

export async function storeRemovedCyberneticAssetRpc(params: {
  campaignId: string;
  characterId: string;
  assetId?: string | null;
  installedSlotId?: string | null;
  itemName: string;
  bodySystem: CyberneticsBodySystem;
  unitPrice?: number;
  humanityLoss?: number;
  armorSp?: number;
  description?: string;
}): Promise<{ success: boolean; assetId?: string; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('store_removed_cybernetic_asset', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_asset_id: params.assetId ?? null,
    p_installed_slot_id: params.installedSlotId ?? null,
    p_item_name: params.itemName,
    p_body_system: params.bodySystem,
    p_unit_price: Math.max(0, Math.round(params.unitPrice ?? 0)),
    p_humanity_loss: Math.max(0, Math.round(params.humanityLoss ?? 0)),
    p_armor_sp: Math.max(0, Math.round(params.armorSp ?? 0)),
    p_description: params.description ?? '',
  });

  if (error) {
    return { success: false, error: formatCyberneticsError(error) };
  }

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    assetId: typeof rec.asset_id === 'string' ? rec.asset_id : undefined,
  };
}

export async function sellCharacterCyberneticRpc(params: {
  campaignId: string;
  characterId: string;
  assetId?: string | null;
  installedSlotId?: string | null;
  itemName: string;
  fallbackPrice?: number;
  useFixerHaggle?: boolean;
}): Promise<{
  success: boolean;
  soldName?: string;
  originalPrice?: number;
  baseRefundAmount?: number;
  refundAmount?: number;
  newCash?: number;
  haggleAttempted?: boolean;
  haggleSucceeded?: boolean;
  haggleRoll?: number;
  haggleModifier?: number;
  haggleTotal?: number;
  haggleDv?: number;
  haggleBonusRate?: number;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('sell_character_cybernetic', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_asset_id: params.assetId ?? null,
    p_installed_slot_id: params.installedSlotId ?? null,
    p_item_name: params.itemName,
    p_fallback_price: Math.max(0, Math.round(params.fallbackPrice ?? 0)),
    p_use_fixer_haggle: Boolean(params.useFixerHaggle),
  });

  if (error) {
    return { success: false, error: formatCyberneticsError(error) };
  }

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    soldName: typeof rec.sold_name === 'string' ? rec.sold_name : params.itemName,
    originalPrice: Number(rec.original_price ?? 0),
    baseRefundAmount: Number(rec.base_refund_amount ?? rec.refund_amount ?? 0),
    refundAmount: Number(rec.refund_amount ?? 0),
    newCash: Number(rec.new_cash ?? 0),
    haggleAttempted: Boolean(rec.haggle_attempted),
    haggleSucceeded: Boolean(rec.haggle_succeeded),
    haggleRoll: Number(rec.haggle_roll ?? 0),
    haggleModifier: Number(rec.haggle_modifier ?? 0),
    haggleTotal: Number(rec.haggle_total ?? 0),
    haggleDv: Number(rec.haggle_dv ?? 13),
    haggleBonusRate: Number(rec.haggle_bonus_rate ?? 0),
  };
}

export async function setCyberneticAssetInstallStateRpc(params: {
  campaignId: string;
  characterId: string;
  assetId?: string | null;
  installedSlotId?: string | null;
  newStatus: 'installed' | 'removed' | 'owned_ready';
}): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { error } = await supabase.rpc('set_cybernetic_asset_install_state', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_asset_id: params.assetId ?? null,
    p_installed_slot_id: params.installedSlotId ?? null,
    p_new_status: params.newStatus,
  });

  if (error) {
    return { success: false, error: formatCyberneticsError(error) };
  }

  return { success: true };
}

export async function saveCharacterCyberneticsSheet(
  campaignId: string,
  characterId: string,
  updatedData: CompleteCharacter
): Promise<{ character?: CampaignCharacterRecord; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !characterId) {
    return { error: 'Campaign or character identifier is missing.' };
  }

  const { data, error } = await supabase.rpc('save_character_cybernetics_sheet', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
    p_cyberware: updatedData.cyberware,
    p_stats: updatedData.stats,
    p_armor: updatedData.armor,
  });

  if (error) {
    return { error: formatCyberneticsError(error) };
  }

  const rec = (data ?? {}) as Record<string, unknown>;
  const record: CampaignCharacterRecord = {
    id: String(rec.id || characterId),
    campaignId: String(rec.campaign_id || campaignId),
    ownerUserId: String(rec.owner_user_id || ''),
    characterName: String(rec.character_name || updatedData.profile.name || 'Operative'),
    characterType: String(rec.character_type || '').toLowerCase() === 'npc' ? 'npc' : 'pc',
    characterData: {
      ...updatedData,
      lastModified: new Date().toISOString(),
    },
    createdAt: typeof rec.created_at === 'string' ? rec.created_at : null,
    updatedAt: typeof rec.updated_at === 'string' ? rec.updated_at : new Date().toISOString(),
  };

  return { character: record };
}

/* ============================================================
   HOMEBREW CYBERNETIC CRUD (Stored inside campaign_marketplace_items.item_data)
   ============================================================ */

export async function saveHomebrewCybernetic(
  campaignId: string,
  userId: string,
  input: MarketplaceItemInput,
  existingItemId?: string
): Promise<{ item?: CampaignMarketplaceItem; error?: string }> {
  if (existingItemId) {
    return updateCampaignMarketplaceItem(campaignId, existingItemId, input);
  }
  return createCampaignMarketplaceItem(campaignId, userId, input);
}

export async function duplicateHomebrewCybernetic(
  campaignId: string,
  userId: string,
  sourceItem: CampaignMarketplaceItem
): Promise<{ item?: CampaignMarketplaceItem; error?: string }> {
  const existingHb = sourceItem.itemData?.homebrew;
  const clonedData = {
    ...sourceItem.itemData,
    category: 'cyberware' as const,
    homebrew: existingHb
      ? { ...existingHb, archived: false }
      : undefined,
  };
  return createCampaignMarketplaceItem(campaignId, userId, {
    itemName: `${sourceItem.itemName} (Copy)`,
    itemType: sourceItem.itemType,
    category: 'cyberware',
    description: sourceItem.description,
    price: sourceItem.price,
    imageUrl: sourceItem.imageUrl,
    isAvailable: sourceItem.isAvailable,
    itemData: clonedData,
  });
}

export async function toggleHomebrewCyberneticAvailability(
  campaignId: string,
  itemId: string,
  isAvailable: boolean
): Promise<{ item?: CampaignMarketplaceItem; error?: string }> {
  return toggleCampaignMarketplaceAvailability(campaignId, itemId, isAvailable);
}

export async function archiveHomebrewCybernetic(
  campaignId: string,
  item: CampaignMarketplaceItem
): Promise<{ item?: CampaignMarketplaceItem; error?: string }> {
  const nextHb = item.itemData?.homebrew
    ? { ...item.itemData.homebrew, archived: true }
    : undefined;
  return updateCampaignMarketplaceItem(campaignId, item.id, {
    itemName: item.itemName,
    itemType: item.itemType,
    category: 'cyberware',
    description: item.description,
    price: item.price,
    imageUrl: item.imageUrl,
    isAvailable: false,
    itemData: {
      ...item.itemData,
      category: 'cyberware',
      homebrew: nextHb,
    },
  });
}

export async function deleteHomebrewCyberneticSafely(
  campaignId: string,
  itemId: string,
  itemName: string
): Promise<{ success: boolean; inUse?: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  // 1. Check asset records across campaign
  const { data: usedAssets, error: assetErr } = await supabase
    .from('character_cybernetic_assets')
    .select('id, status')
    .eq('campaign_id', campaignId)
    .eq('marketplace_item_id', itemId)
    .in('status', ['owned_ready', 'installed'])
    .limit(1);

  if (assetErr) {
    return { success: false, error: formatCyberneticsError(assetErr) };
  }
  if (usedAssets && usedAssets.length > 0) {
    return {
      success: false,
      inUse: true,
      error: 'Cannot delete: this cybernetic is currently owned or installed by a character. Archive it instead.',
    };
  }

  // 2. Check campaign character sheets directly in case installed via HUD without asset ref
  const { data: chars } = await supabase
    .from('campaign_characters')
    .select('character_name, character_data')
    .eq('campaign_id', campaignId);

  for (const row of (chars ?? []) as Record<string, unknown>[]) {
    const cData = row.character_data as CompleteCharacter | undefined;
    if (!cData?.cyberware) continue;
    const installed = extractInstalledCybernetics(cData.cyberware);
    if (installed.some((i) => i.name.toLowerCase() === itemName.toLowerCase())) {
      return {
        success: false,
        inUse: true,
        error: `Cannot delete: currently installed on ${String(row.character_name || 'a character')}. Archive it instead.`,
      };
    }
  }

  return deleteCampaignMarketplaceItem(campaignId, itemId);
}

export async function performCyberwareQuickchangeRpc(params: {
  campaignId: string;
  characterId: string;
  action: 'install' | 'remove' | 'swap';
  bodySystem: CyberneticsBodySystem;
  installAssetId?: string | null;
  removeAssetId?: string | null;
  removeSlotId?: string | null;
  removeItemName?: string;
  newCyberwareData: CompleteCharacter['cyberware'];
  newStats: CompleteCharacter['stats'];
}): Promise<{ success: boolean; summary?: string; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  const { data, error } = await supabase.rpc('perform_cyberware_quickchange', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_action: params.action,
    p_body_system: params.bodySystem,
    p_install_asset_id: params.installAssetId ?? null,
    p_remove_asset_id: params.removeAssetId ?? null,
    p_remove_slot_id: params.removeSlotId ?? null,
    p_remove_item_name: params.removeItemName ?? '',
    p_new_cyberware_data: params.newCyberwareData as unknown as Record<string, unknown>,
    p_new_stats: params.newStats as unknown as Record<string, unknown>,
  });
  if (error) {
    return { success: false, error: formatCyberneticsError(error) };
  }
  const rec = (data ?? {}) as Record<string, unknown>;
  await invalidateInventoryCaches(params.campaignId, params.characterId);
  return {
    success: true,
    summary: typeof rec.summary === 'string' ? rec.summary : undefined,
  };
}
