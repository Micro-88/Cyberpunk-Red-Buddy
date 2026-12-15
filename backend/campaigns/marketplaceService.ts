import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { invalidateInventoryCaches } from '../cache/cacheInvalidation';
import {
  CampaignMarketplaceItem,
  CampaignMarketplaceItemData,
  CampaignMarketplacePurchase,
  MarketplaceCategoryKey,
  MarketplaceItemInput,
} from '../../frontend/types/campaign';
import { CoreRulebookCatalogItem } from '../../frontend/pages/07-marketplace/coreRulebookMarketplaceCatalog';

const VALID_MARKETPLACE_CATEGORIES: MarketplaceCategoryKey[] = [
  'weapons',
  'armor',
  'clothing',
  'gear',
  'cyberware',
  'consumables',
  'vehicles',
  'other',
];

export function inferMarketplaceCategory(
  explicitCategory?: unknown,
  itemType?: unknown
): MarketplaceCategoryKey {
  if (typeof explicitCategory === 'string') {
    const norm = explicitCategory.trim().toLowerCase();
    if (norm === 'weapon' || norm === 'weapons') return 'weapons';
    if (norm === 'armor') return 'armor';
    if (norm === 'clothing' || norm === 'fashion') return 'clothing';
    if (norm === 'gear' || norm === 'tool' || norm === 'tools') return 'gear';
    if (norm === 'cyberware' || norm === 'ripperdocs' || norm === 'ripperdoc') return 'cyberware';
    if (norm === 'consumable' || norm === 'consumables') return 'consumables';
    if (norm === 'vehicle' || norm === 'vehicles') return 'vehicles';
    if (VALID_MARKETPLACE_CATEGORIES.includes(norm as MarketplaceCategoryKey)) {
      return norm as MarketplaceCategoryKey;
    }
  }

  const typeStr = typeof itemType === 'string' ? itemType.trim().toLowerCase() : '';
  if (
    typeStr.includes('pistol') ||
    typeStr.includes('smg') ||
    typeStr.includes('rifle') ||
    typeStr.includes('shotgun') ||
    typeStr.includes('sniper') ||
    typeStr.includes('melee') ||
    typeStr.includes('weapon') ||
    typeStr.includes('katana') ||
    typeStr.includes('launcher')
  ) {
    return 'weapons';
  }
  if (typeStr.includes('armor') || typeStr.includes('kevlar') || typeStr.includes('flak') || typeStr.includes('shield') || typeStr.includes('helmet')) {
    return 'armor';
  }
  if (typeStr.includes('cloth') || typeStr.includes('jacket') || typeStr.includes('fashion') || typeStr.includes('suit') || typeStr.includes('apparel')) {
    return 'clothing';
  }
  if (typeStr.includes('cyber') || typeStr.includes('implant') || typeStr.includes('optic') || typeStr.includes('neural') || typeStr.includes('ripper')) {
    return 'cyberware';
  }
  if (typeStr.includes('consum') || typeStr.includes('med') || typeStr.includes('stim') || typeStr.includes('booster') || typeStr.includes('grenade') || typeStr.includes('drug') || typeStr.includes('ammo')) {
    return 'consumables';
  }
  if (typeStr.includes('vehicle') || typeStr.includes('car') || typeStr.includes('bike') || typeStr.includes('moto') || typeStr.includes('aero')) {
    return 'vehicles';
  }
  if (typeStr.includes('gear') || typeStr.includes('tool') || typeStr.includes('deck') || typeStr.includes('agent') || typeStr.includes('kit')) {
    return 'gear';
  }

  return 'other';
}

function formatMarketplaceError(error: { code?: string; message?: string }): string {
  const msg = error.message || 'Marketplace database request failed.';
  const lower = msg.toLowerCase();
  if (
    error.code === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied')
  ) {
    return 'Permission denied by campaign Marketplace security policy (RLS).';
  }
  if (lower.includes('could not find the function') && lower.includes('purchase_marketplace_item')) {
    return 'Marketplace purchase RPC is not installed on Supabase yet. Please run backend/database/marketplace_and_gm_tools_migration.sql in Supabase SQL Editor.';
  }
  if (
    lower.includes('could not find the function') &&
    (lower.includes('gm_give_marketplace_item_to_character') ||
      lower.includes('gm_remove_character_item'))
  ) {
    return 'GM item management RPCs are not installed on Supabase yet. Please run backend/database/gm_inventory_and_homebrew_migration.sql in Supabase SQL Editor.';
  }
  if (
    lower.includes('could not find the function') &&
    lower.includes('seed_campaign_marketplace_catalog')
  ) {
    return 'Marketplace catalog seeding is not installed on Supabase yet. Please run backend/database/marketplace_catalog_seed_migration.sql in Supabase SQL Editor.';
  }
  return msg;
}

function mapMarketplaceRow(row: Record<string, unknown>): CampaignMarketplaceItem {
  const rawItemData =
    row.item_data && typeof row.item_data === 'object' && !Array.isArray(row.item_data)
      ? (row.item_data as CampaignMarketplaceItemData)
      : {};

  const category = inferMarketplaceCategory(rawItemData.category, row.item_type);
  const priceNum = Number(row.price);
  const sourcePriceNum = Number(row.source_price);

  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    itemName: String(row.item_name ?? 'Unnamed Item'),
    itemType: String(row.item_type ?? 'Other'),
    category,
    description: typeof row.description === 'string' ? row.description : '',
    price: Number.isFinite(priceNum) ? Math.max(0, priceNum) : 0,
    sourcePrice: Number.isFinite(sourcePriceNum) ? Math.max(0, sourcePriceNum) : undefined,
    itemData: {
      ...rawItemData,
      category,
    },
    imageUrl: typeof row.image_url === 'string' && row.image_url.trim() ? row.image_url.trim() : null,
    isAvailable: row.is_available !== false,
    createdBy: typeof row.created_by === 'string' ? row.created_by : null,
    createdAt: typeof row.created_at === 'string' ? row.created_at : null,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

export async function fetchCampaignMarketplaceItems(
  campaignId: string
): Promise<{ items: CampaignMarketplaceItem[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { items: [], error: 'Supabase client is not configured.' };
  }
  if (!campaignId) {
    return { items: [], error: 'No active campaign selected.' };
  }

  const PAGE_SIZE = 1000;
  const allRows: Record<string, unknown>[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await supabase
      .from('campaign_marketplace_items')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('created_at', { ascending: false })
      .order('id', { ascending: true })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) {
      return { items: [], error: formatMarketplaceError(error) };
    }

    const batch = (data ?? []) as Record<string, unknown>[];
    allRows.push(...batch);

    if (batch.length < PAGE_SIZE) {
      break;
    }
    offset += PAGE_SIZE;
  }

  const items = allRows.map(mapMarketplaceRow);
  return { items };
}

export async function createCampaignMarketplaceItem(
  campaignId: string,
  userId: string,
  input: MarketplaceItemInput
): Promise<{ item?: CampaignMarketplaceItem; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !userId) {
    return { error: 'Campaign or authenticated user is missing.' };
  }

  const cleanName = input.itemName.trim();
  const cleanType = input.itemType.trim() || input.category;
  if (!cleanName) {
    return { error: 'Item name is required.' };
  }
  if (!Number.isFinite(input.price) || input.price < 0) {
    return { error: 'Price must be a valid non-negative number.' };
  }

  const payloadData: CampaignMarketplaceItemData = {
    ...input.itemData,
    category: input.category,
  };

  const { data, error } = await supabase
    .from('campaign_marketplace_items')
    .insert({
      campaign_id: campaignId,
      item_name: cleanName,
      item_type: cleanType,
      description: input.description.trim(),
      price: Math.round(input.price),
      item_data: payloadData,
      image_url: input.imageUrl?.trim() || null,
      is_available: input.isAvailable,
      created_by: userId,
    })
    .select('*')
    .single();

  if (error) {
    return { error: formatMarketplaceError(error) };
  }

  return { item: mapMarketplaceRow(data as Record<string, unknown>) };
}

export async function updateCampaignMarketplaceItem(
  campaignId: string,
  itemId: string,
  input: MarketplaceItemInput
): Promise<{ item?: CampaignMarketplaceItem; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !itemId) {
    return { error: 'Campaign or item identifier is missing.' };
  }

  const cleanName = input.itemName.trim();
  const cleanType = input.itemType.trim() || input.category;
  if (!cleanName) {
    return { error: 'Item name is required.' };
  }
  if (!Number.isFinite(input.price) || input.price < 0) {
    return { error: 'Price must be a valid non-negative number.' };
  }

  const payloadData: CampaignMarketplaceItemData = {
    ...input.itemData,
    category: input.category,
  };

  const { data, error } = await supabase
    .from('campaign_marketplace_items')
    .update({
      item_name: cleanName,
      item_type: cleanType,
      description: input.description.trim(),
      price: Math.round(input.price),
      item_data: payloadData,
      image_url: input.imageUrl?.trim() || null,
      is_available: input.isAvailable,
      updated_at: new Date().toISOString(),
    })
    .eq('id', itemId)
    .eq('campaign_id', campaignId)
    .select('*')
    .maybeSingle();

  if (error) {
    return { error: formatMarketplaceError(error) };
  }
  if (!data) {
    return { error: 'Listing not found or update blocked by campaign security policy.' };
  }

  return { item: mapMarketplaceRow(data as Record<string, unknown>) };
}

export async function toggleCampaignMarketplaceAvailability(
  campaignId: string,
  itemId: string,
  isAvailable: boolean
): Promise<{ item?: CampaignMarketplaceItem; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase
    .from('campaign_marketplace_items')
    .update({
      is_available: isAvailable,
      updated_at: new Date().toISOString(),
    })
    .eq('id', itemId)
    .eq('campaign_id', campaignId)
    .select('*')
    .maybeSingle();

  if (error) {
    return { error: formatMarketplaceError(error) };
  }
  if (!data) {
    return { error: 'Listing not found or blocked by security policy.' };
  }

  return { item: mapMarketplaceRow(data as Record<string, unknown>) };
}

export async function deleteCampaignMarketplaceItem(
  campaignId: string,
  itemId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !itemId) {
    return { success: false, error: 'Campaign or item identifier is missing.' };
  }

  const { data, error } = await supabase
    .from('campaign_marketplace_items')
    .delete()
    .eq('id', itemId)
    .eq('campaign_id', campaignId)
    .select('id');

  if (error) {
    return { success: false, error: formatMarketplaceError(error) };
  }
  if (!Array.isArray(data) || data.length === 0) {
    return { success: false, error: 'Listing not found or delete blocked by campaign security policy.' };
  }

  return { success: true };
}

export async function importCatalogToCampaign(
  campaignId: string,
  userId: string,
  catalog: MarketplaceItemInput[]
): Promise<{ insertedCount: number; skippedCount: number; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { insertedCount: 0, skippedCount: 0, error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !userId) {
    return { insertedCount: 0, skippedCount: 0, error: 'Campaign or authenticated user is missing.' };
  }

  const existingRes = await fetchCampaignMarketplaceItems(campaignId);
  if (existingRes.error) {
    return { insertedCount: 0, skippedCount: 0, error: existingRes.error };
  }

  const existingNames = new Set(
    existingRes.items.map((it) => it.itemName.trim().toLowerCase())
  );

  const toInsert = catalog.filter(
    (entry) => !existingNames.has(entry.itemName.trim().toLowerCase())
  );
  const skippedCount = catalog.length - toInsert.length;

  if (toInsert.length === 0) {
    return { insertedCount: 0, skippedCount };
  }

  const rows = toInsert.map((entry) => ({
    campaign_id: campaignId,
    item_name: entry.itemName.trim(),
    item_type: entry.itemType.trim() || entry.category,
    description: entry.description.trim(),
    price: Math.max(0, Math.round(entry.price)),
    item_data: {
      ...entry.itemData,
      category: entry.category,
    },
    image_url: entry.imageUrl?.trim() || null,
    is_available: entry.isAvailable,
    created_by: userId,
  }));

  const { error } = await supabase.from('campaign_marketplace_items').insert(rows);
  if (error) {
    return { insertedCount: 0, skippedCount, error: formatMarketplaceError(error) };
  }

  return { insertedCount: rows.length, skippedCount };
}

export interface SeedMarketplaceCatalogResult {
  insertedCount: number;
  skippedCount: number;
  failedCount: number;
  importedCategories: string[];
  error?: string;
}

export async function seedMarketplaceCatalogToCampaign(
  campaignId: string,
  catalogItems: CoreRulebookCatalogItem[]
): Promise<SeedMarketplaceCatalogResult> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      insertedCount: 0,
      skippedCount: 0,
      failedCount: catalogItems.length,
      importedCategories: [],
      error: 'Supabase client is not configured.',
    };
  }
  if (!campaignId) {
    return {
      insertedCount: 0,
      skippedCount: 0,
      failedCount: 0,
      importedCategories: [],
      error: 'No active campaign selected.',
    };
  }
  if (catalogItems.length === 0) {
    return {
      insertedCount: 0,
      skippedCount: 0,
      failedCount: 0,
      importedCategories: [],
      error: 'No catalog items were selected.',
    };
  }

  const items = catalogItems.map((item) => ({
    sourceId: item.sourceId,
    seedCategory: item.seedCategory,
    itemName: item.itemName,
    itemType: item.itemType,
    category: item.category,
    description: item.description,
    price: item.price,
    itemData: item.itemData,
    imageUrl: item.imageUrl,
    isAvailable: item.isAvailable,
  }));
  const { data, error } = await supabase.rpc('seed_campaign_marketplace_catalog', {
    p_campaign_id: campaignId,
    p_items: items,
  });

  if (error) {
    return {
      insertedCount: 0,
      skippedCount: 0,
      failedCount: catalogItems.length,
      importedCategories: [],
      error: formatMarketplaceError(error),
    };
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      insertedCount: 0,
      skippedCount: 0,
      failedCount: catalogItems.length,
      importedCategories: [],
      error: 'Marketplace catalog import returned an invalid response.',
    };
  }

  const result = data as Record<string, unknown>;
  const insertedCount = Number(result.inserted_count);
  const skippedCount = Number(result.skipped_count);
  const failedCount = Number(result.failed_count);
  const importedCategories = Array.isArray(result.imported_categories)
    ? result.imported_categories.filter(
        (category): category is string => typeof category === 'string'
      )
    : [];

  if (
    !Number.isInteger(insertedCount) ||
    !Number.isInteger(skippedCount) ||
    !Number.isInteger(failedCount) ||
    insertedCount < 0 ||
    skippedCount < 0 ||
    failedCount < 0 ||
    insertedCount + skippedCount + failedCount !== catalogItems.length
  ) {
    return {
      insertedCount: 0,
      skippedCount: 0,
      failedCount: catalogItems.length,
      importedCategories: [],
      error: 'Marketplace catalog import returned invalid item counts.',
    };
  }

  return { insertedCount, skippedCount, failedCount, importedCategories };
}

export interface PurchaseMarketplaceResult {
  success: boolean;
  purchaseId?: string;
  characterId?: string;
  characterName?: string;
  newCash?: number;
  totalPrice?: number;
  isWeapon?: boolean;
  paidQuantity?: number;
  bonusQuantity?: number;
  deliveredQuantity?: number;
  haggleDiscountPercent?: number;
  discountAmount?: number;
  gmOverrideUsed?: boolean;
  error?: string;
}

export interface PurchaseMarketplaceOptions {
  targetCharacterId?: string;
  useHaggle?: boolean;
  gmOverride?: boolean;
  overrideReason?: string;
}

/**
 * Executes an atomic marketplace purchase through Supabase RPC purchase_marketplace_item.
 * Server validates campaign membership, Fixer tier access, Fixer Haggle/bulk passives,
 * optional GM Override audit logging, and authoritative DB pricing.
 */
export async function purchaseMarketplaceItemRpc(
  campaignId: string,
  itemId: string,
  quantity: number = 1,
  options: PurchaseMarketplaceOptions = {}
): Promise<PurchaseMarketplaceResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !itemId) {
    return { success: false, error: 'Campaign or item identifier is missing.' };
  }

  const safeQty = Math.max(1, Math.min(99, Math.floor(quantity || 1)));
  const hasExtendedOptions = Boolean(
    options.targetCharacterId || options.useHaggle || options.gmOverride
  );

  let { data, error } = await supabase.rpc('purchase_marketplace_item', {
    p_campaign_id: campaignId,
    p_item_id: itemId,
    p_quantity: safeQty,
    p_target_character_id: options.targetCharacterId || null,
    p_use_haggle: Boolean(options.useHaggle),
    p_gm_override: Boolean(options.gmOverride),
    p_override_reason: options.overrideReason?.trim() || null,
  });

  // Backward fallback ONLY for standard self-purchases on unmigrated 3-arg RPC DBs
  if (
    error &&
    !hasExtendedOptions &&
    error.message?.toLowerCase().includes('could not find the function')
  ) {
    const fallbackRes = await supabase.rpc('purchase_marketplace_item', {
      p_campaign_id: campaignId,
      p_item_id: itemId,
      p_quantity: safeQty,
    });
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) {
    return { success: false, error: formatMarketplaceError(error) };
  }

  if (data && typeof data === 'object') {
    const rec = data as Record<string, unknown>;
    if (rec.success === false || rec.error) {
      return { success: false, error: String(rec.error || 'Purchase could not be completed.') };
    }
    return {
      success: true,
      purchaseId: typeof rec.purchase_id === 'string' ? rec.purchase_id : undefined,
      characterId: typeof rec.character_id === 'string' ? rec.character_id : undefined,
      characterName: typeof rec.character_name === 'string' ? rec.character_name : undefined,
      newCash: typeof rec.new_cash === 'number' ? rec.new_cash : Number(rec.new_cash ?? 0),
      totalPrice: typeof rec.total_price === 'number' ? rec.total_price : Number(rec.total_price ?? 0),
      isWeapon: Boolean(rec.is_weapon),
      paidQuantity: typeof rec.paid_quantity === 'number' ? rec.paid_quantity : safeQty,
      bonusQuantity: typeof rec.bonus_quantity === 'number' ? rec.bonus_quantity : 0,
      deliveredQuantity:
        typeof rec.delivered_quantity === 'number' ? rec.delivered_quantity : safeQty,
      haggleDiscountPercent:
        typeof rec.haggle_discount_percent === 'number' ? rec.haggle_discount_percent : 0,
      discountAmount: typeof rec.discount_amount === 'number' ? rec.discount_amount : 0,
      gmOverrideUsed: Boolean(rec.gm_override_used),
    };
  }

  return { success: true };
}

export async function fetchCampaignMarketplacePurchases(
  campaignId: string
): Promise<{ purchases: CampaignMarketplacePurchase[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { purchases: [], error: 'Supabase client is not configured.' };
  }
  if (!campaignId) {
    return { purchases: [], error: 'No active campaign selected.' };
  }

  const { data, error } = await supabase
    .from('campaign_marketplace_purchases')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('purchased_at', { ascending: false });

  if (error) {
    return { purchases: [], error: formatMarketplaceError(error) };
  }

  const rows = (data ?? []) as Record<string, unknown>[];
  if (rows.length === 0) {
    return { purchases: [] };
  }

  // Enrich buyer display names
  const buyerIds = Array.from(
    new Set(rows.map((r) => (typeof r.buyer_user_id === 'string' ? r.buyer_user_id : '')).filter(Boolean))
  );
  const buyerNameMap: Record<string, string> = {};

  if (buyerIds.length > 0) {
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, display_name, username')
      .in('id', buyerIds);

    if (Array.isArray(profiles)) {
      for (const p of profiles as Record<string, unknown>[]) {
        const pid = typeof p.id === 'string' ? p.id : '';
        const name =
          (typeof p.display_name === 'string' && p.display_name.trim()) ||
          (typeof p.username === 'string' && p.username.trim()) ||
          '';
        if (pid && name) buyerNameMap[pid] = name;
      }
    }
  }

  const purchases: CampaignMarketplacePurchase[] = rows.map((r) => {
    const snap =
      r.item_snapshot && typeof r.item_snapshot === 'object' && !Array.isArray(r.item_snapshot)
        ? (r.item_snapshot as CampaignMarketplacePurchase['itemSnapshot'])
        : {};
    const buyerId = String(r.buyer_user_id ?? '');

    return {
      id: String(r.id ?? ''),
      campaignId: String(r.campaign_id ?? ''),
      itemId: typeof r.item_id === 'string' ? r.item_id : null,
      characterId: typeof r.character_id === 'string' ? r.character_id : null,
      buyerUserId: buyerId,
      buyerName: buyerNameMap[buyerId] || 'Operative',
      characterName: typeof snap.character_name === 'string' ? snap.character_name : undefined,
      itemSnapshot: snap,
      quantity: Number(r.quantity) || 1,
      unitPrice: Number(r.unit_price) || 0,
      totalPrice: Number(r.total_price) || 0,
      purchasedAt: typeof r.purchased_at === 'string' ? r.purchased_at : null,
    };
  });

  return { purchases };
}

/**
 * Resizes an image file to fit neatly in Marketplace cards (max 360px) and attempts
 * upload to Supabase Storage ('marketplace-images'). Falls back cleanly to a compact
 * WebP/JPEG data URL if Storage isn't enabled on the Supabase project.
 */
export async function uploadMarketplaceImage(
  campaignId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { error: 'Please select a valid image file (PNG, JPG, WEBP, SVG).' };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { error: 'Image file must be 5 MB or smaller.' };
  }

  try {
    const resizedBlobOrDataUrl = await resizeImageToDataUrl(file, 360);

    if (isSupabaseConfigured && supabase) {
      try {
        const res = await fetch(resizedBlobOrDataUrl);
        const blob = await res.blob();
        const ext = blob.type.includes('webp') ? 'webp' : 'jpg';
        const filePath = `${campaignId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from('marketplace-images')
          .upload(filePath, blob, { contentType: blob.type, upsert: true });

        if (!uploadErr) {
          const { data: pub } = supabase.storage
            .from('marketplace-images')
            .getPublicUrl(filePath);
          if (pub?.publicUrl) {
            return { url: pub.publicUrl };
          }
        }
      } catch {
        // Fallback to compact data URL below
      }
    }

    return { url: resizedBlobOrDataUrl };
  } catch (err: unknown) {
    return { error: err instanceof Error ? err.message : 'Unable to process image file.' };
  }
}

function resizeImageToDataUrl(file: File, maxDim: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Empty image data.'));
        return;
      }
      if (file.type === 'image/svg+xml' && src.length < 32000) {
        resolve(src);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
        const targetW = Math.max(1, Math.round(img.width * scale));
        const targetH = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0, targetW, targetH);
        const webp = canvas.toDataURL('image/webp', 0.82);
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export async function gmGiveMarketplaceItemRpc(params: {
  campaignId: string;
  characterId: string;
  itemId: string;
  quantity?: number;
}): Promise<{
  success: boolean;
  characterName?: string;
  itemName?: string;
  category?: string;
  quantity?: number;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  const { data, error } = await supabase.rpc('gm_give_marketplace_item_to_character', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_item_id: params.itemId,
    p_quantity: Math.max(1, Math.min(99, Math.floor(params.quantity || 1))),
  });
  if (error) {
    return { success: false, error: formatMarketplaceError(error) };
  }
  const res = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  await invalidateInventoryCaches(params.campaignId, params.characterId);
  return {
    success: true,
    characterName: typeof res.character_name === 'string' ? res.character_name : undefined,
    itemName: typeof res.item_name === 'string' ? res.item_name : undefined,
    category: typeof res.category === 'string' ? res.category : undefined,
    quantity: typeof res.quantity === 'number' ? res.quantity : params.quantity || 1,
  };
}

export async function gmRemoveCharacterItemRpc(params: {
  campaignId: string;
  characterId: string;
  itemKind: 'weapon' | 'gear' | 'ammo' | 'cyberware';
  itemId: string;
  quantity?: number;
}): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  const { error } = await supabase.rpc('gm_remove_character_item', {
    p_campaign_id: params.campaignId,
    p_character_id: params.characterId,
    p_item_kind: params.itemKind,
    p_item_id: params.itemId,
    p_quantity: Math.max(1, Math.floor(params.quantity || 1)),
  });
  if (error) {
    return { success: false, error: formatMarketplaceError(error) };
  }
  await invalidateInventoryCaches(params.campaignId, params.characterId);
  return { success: true };
}
