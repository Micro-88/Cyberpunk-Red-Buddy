import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { CampaignMarketplaceItem } from '../../frontend/types/campaign';
import {
  CORE_RULEBOOK_IMPORT_ISSUES,
  CORE_RULEBOOK_MARKETPLACE_SHELF_RULES,
} from '../../frontend/pages/07-marketplace/coreRulebookMarketplaceCatalog';
import type {
  CoreRulebookCatalogItem,
  CoreRulebookImportIssue,
} from '../../frontend/pages/07-marketplace/coreRulebookMarketplaceCatalog';

export interface Marketplace24hSnapshot {
  id: string;
  campaignId: string;
  rollCount: number;
  generatedAt: string;
  expiresAt: string;
  status: 'active' | 'expired';
}

export interface Marketplace24hEntry {
  id: string;
  snapshotId: string;
  merchandiseId: string;
  sourcePrice: number;
  sellingPrice: number;
  remainingStock: number;
  item: Pick<
    CampaignMarketplaceItem,
    'id' | 'itemName' | 'itemType' | 'category' | 'description' | 'itemData' | 'imageUrl'
  >;
}

export interface Marketplace24hRoll {
  id: string;
  rollIndex: number;
  d100Result: number;
  category: string;
  rollMin: number | null;
  rollMax: number | null;
  priceMin: number | null;
  priceMax: number | null;
  resultText: string;
  outcome: string;
  selectedMerchandiseId: string | null;
  matches: Array<{ entryId: string; itemId: string; itemName: string }>;
}

export interface Marketplace24hMarket {
  snapshot: Marketplace24hSnapshot;
  entries: Marketplace24hEntry[];
  rolls: Marketplace24hRoll[];
}

export interface Marketplace24hHistoryRow {
  id: string;
  generatedAt: string;
  expiresAt: string;
  rollCount: number;
  status: 'active' | 'expired';
}

export interface Marketplace24hImportResult {
  catalogInserted: number;
  catalogSkipped: number;
  catalogFailed: number;
  importedCategories: string[];
  shelfRowsStored: number;
  unresolvedRows: CoreRulebookImportIssue[];
  error?: string;
}

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const toString = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback;

const toNumber = (value: unknown, fallback = 0): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const toNullableNumber = (value: unknown): number | null =>
  value === null || value === undefined ? null : toNumber(value);

function mapMarketPayload(value: unknown): Marketplace24hMarket | null {
  const payload = asRecord(value);
  const rawSnapshot = asRecord(payload?.snapshot);
  if (!rawSnapshot) return null;

  const rawEntries = Array.isArray(payload?.entries) ? payload.entries : [];
  const rawRolls = Array.isArray(payload?.rolls) ? payload.rolls : [];
  const entries: Marketplace24hEntry[] = [];

  for (const raw of rawEntries) {
    const row = asRecord(raw);
    const entry = asRecord(row?.entry);
    const item = asRecord(row?.merchandise);
    if (!entry || !item) continue;
    const itemData = asRecord(item.item_data) ?? {};
    entries.push({
      id: toString(entry.id),
      snapshotId: toString(entry.snapshot_id),
      merchandiseId: toString(entry.merchandise_id),
      sourcePrice: toNumber(entry.source_price),
      sellingPrice: toNumber(entry.selling_price),
      remainingStock: toNumber(entry.remaining_stock),
      item: {
        id: toString(item.id),
        itemName: toString(item.item_name, 'Unnamed item'),
        itemType: toString(item.item_type, 'Other'),
        category: toString(itemData.category, toString(item.category, 'other')) as CampaignMarketplaceItem['category'],
        description: toString(item.description),
        itemData: itemData as CampaignMarketplaceItem['itemData'],
        imageUrl: typeof item.image_url === 'string' ? item.image_url : null,
      },
    });
  }

  const rolls: Marketplace24hRoll[] = [];
  for (const raw of rawRolls) {
    const row = asRecord(raw);
    const roll = asRecord(row?.roll);
    if (!roll) continue;
    const matchesRaw = Array.isArray(row?.matches) ? row.matches : [];
    rolls.push({
      id: toString(roll.id),
      rollIndex: toNumber(roll.roll_index),
      d100Result: toNumber(roll.d100_result),
      category: toString(roll.category_key),
      rollMin: toNullableNumber(roll.roll_min),
      rollMax: toNullableNumber(roll.roll_max),
      priceMin: toNullableNumber(roll.price_min),
      priceMax: toNullableNumber(roll.price_max),
      resultText: toString(roll.result_text),
      outcome: toString(roll.outcome),
      selectedMerchandiseId:
        typeof roll.selected_merchandise_id === 'string' ? roll.selected_merchandise_id : null,
      matches: matchesRaw.flatMap((matchValue) => {
        const match = asRecord(matchValue);
        if (!match) return [];
        return [{
          entryId: toString(match.entry_id),
          itemId: toString(match.item_id),
          itemName: toString(match.item_name),
        }];
      }),
    });
  }

  return {
    snapshot: {
      id: toString(rawSnapshot.id),
      campaignId: toString(rawSnapshot.campaign_id),
      rollCount: toNumber(rawSnapshot.roll_1d10),
      generatedAt: toString(rawSnapshot.generated_at),
      expiresAt: toString(rawSnapshot.expires_at),
      status: rawSnapshot.status === 'expired' ? 'expired' : 'active',
    },
    entries,
    rolls,
  };
}

function formatRpcError(error: { code?: string; message?: string }): string {
  const message = error.message || 'The 24 Hour Market request failed.';
  if (error.code === '42501' || /permission denied|row-level security/i.test(message)) {
    return 'You do not have permission to perform this 24 Hour Market action.';
  }
  if (/could not find the function/i.test(message)) {
    return 'The 24 Hour Market migration is not installed on Supabase.';
  }
  return message;
}

export async function getOrGenerateMarketplace24h(
  campaignId: string
): Promise<{ market?: Marketplace24hMarket; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }
  if (!campaignId) return { error: 'No active campaign selected.' };

  const { data, error } = await supabase.rpc('get_or_generate_campaign_marketplace_24h', {
    p_campaign_id: campaignId,
  });
  if (error) return { error: formatRpcError(error) };

  const market = mapMarketPayload(data);
  if (!market) return { error: 'The 24 Hour Market returned an invalid response.' };
  return { market };
}

export async function rerollMarketplace24h(
  campaignId: string
): Promise<{ market?: Marketplace24hMarket; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }
  if (!campaignId) return { error: 'No active campaign selected.' };

  const { data, error } = await supabase.rpc('reroll_campaign_marketplace_24h', {
    p_campaign_id: campaignId,
  });
  if (error) return { error: formatRpcError(error) };

  const market = mapMarketPayload(data);
  if (!market) return { error: 'The rerolled 24 Hour Market returned an invalid response.' };
  return { market };
}

export async function seedCampaignDefaultMarketplace24h(
  campaignId: string,
  selectedItems: CoreRulebookCatalogItem[]
): Promise<Marketplace24hImportResult> {
  const unresolvedRows = CORE_RULEBOOK_IMPORT_ISSUES;
  if (!isSupabaseConfigured || !supabase) {
    return {
      catalogInserted: 0,
      catalogSkipped: 0,
      catalogFailed: 0,
      importedCategories: [],
      shelfRowsStored: 0,
      unresolvedRows,
      error: 'Supabase client is not configured.',
    };
  }
  if (!campaignId) {
    return {
      catalogInserted: 0,
      catalogSkipped: 0,
      catalogFailed: 0,
      importedCategories: [],
      shelfRowsStored: 0,
      unresolvedRows,
      error: 'No active campaign selected.',
    };
  }
  if (selectedItems.length === 0) {
    return {
      catalogInserted: 0,
      catalogSkipped: 0,
      catalogFailed: 0,
      importedCategories: [],
      shelfRowsStored: 0,
      unresolvedRows,
      error: 'Select at least one catalog category to seed.',
    };
  }

  const { data: result, error } = await supabase.rpc(
    'import_campaign_marketplace_24h_source_rows',
    {
      p_campaign_id: campaignId,
      p_catalog_items: selectedItems,
      p_rows: CORE_RULEBOOK_MARKETPLACE_SHELF_RULES,
    }
  );
  if (error) {
    return {
      catalogInserted: 0,
      catalogSkipped: 0,
      catalogFailed: 0,
      importedCategories: [],
      shelfRowsStored: 0,
      unresolvedRows,
      error: formatRpcError(error),
    };
  }

  const payload = asRecord(result);
  const catalogResult = asRecord(payload?.catalog_import);
  if (!payload || !catalogResult) {
    return {
      catalogInserted: 0,
      catalogSkipped: 0,
      catalogFailed: 0,
      importedCategories: [],
      shelfRowsStored: 0,
      unresolvedRows,
      error: 'The default catalog seed returned an invalid response.',
    };
  }

  return {
    catalogInserted: toNumber(catalogResult.inserted_count),
    catalogSkipped: toNumber(catalogResult.skipped_count),
    catalogFailed: toNumber(catalogResult.failed_count),
    importedCategories: Array.from(new Set(selectedItems.map((item) => item.seedCategory))),
    shelfRowsStored: toNumber(payload.stored_count),
    unresolvedRows,
  };
}

export async function resolveMarketplace24hChoice(
  campaignId: string,
  rollId: string,
  merchandiseId: string,
  stockQuantity = 1
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  if (!Number.isSafeInteger(stockQuantity) || stockQuantity < 1 || stockQuantity > 2147483647) {
    return { success: false, error: 'Stock quantity must be a whole number between 1 and 2,147,483,647.' };
  }
  const { error } = await supabase.rpc('resolve_campaign_marketplace_24h_choice_with_stock', {
    p_campaign_id: campaignId,
    p_roll_id: rollId,
    p_merchandise_id: merchandiseId,
    p_stock_quantity: stockQuantity,
  });
  return error ? { success: false, error: formatRpcError(error) } : { success: true };
}

export async function skipMarketplace24hChoice(
  campaignId: string,
  rollId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  const { error } = await supabase.rpc('skip_campaign_marketplace_24h_choice', {
    p_campaign_id: campaignId,
    p_roll_id: rollId,
  });
  return error ? { success: false, error: formatRpcError(error) } : { success: true };
}

export async function purchaseMarketplace24hEntry(
  campaignId: string,
  entryId: string,
  targetCharacterId?: string
): Promise<{ success: boolean; characterName?: string; totalPrice?: number; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  const { data, error } = await supabase.rpc('purchase_campaign_marketplace_24h_entry_with_stock', {
    p_campaign_id: campaignId,
    p_entry_id: entryId,
    p_target_character_id: targetCharacterId || null,
  });
  if (error) return { success: false, error: formatRpcError(error) };
  const result = asRecord(data);
  if (!result || result.success !== true) {
    return { success: false, error: toString(result?.error, 'The purchase was not completed.') };
  }
  return {
    success: true,
    characterName: toString(result.character_name),
    totalPrice: toNumber(result.total_price),
  };
}

export async function fetchMarketplace24hHistory(
  campaignId: string
): Promise<{ history: Marketplace24hHistoryRow[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { history: [], error: 'Supabase client is not configured.' };
  }
  const { data, error } = await supabase
    .from('campaign_marketplace_24h_snapshots')
    .select('id, generated_at, expires_at, roll_1d10, status')
    .eq('campaign_id', campaignId)
    .order('generated_at', { ascending: false });
  if (error) return { history: [], error: formatRpcError(error) };
  return {
    history: (data ?? []).map((row) => ({
      id: row.id,
      generatedAt: row.generated_at,
      expiresAt: row.expires_at,
      rollCount: row.roll_1d10,
      status: row.status,
    })),
  };
}

export async function fetchMarketplace24hSnapshot(
  campaignId: string,
  snapshotId: string
): Promise<{ market?: Marketplace24hMarket; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }
  const { data: snapshot, error } = await supabase
    .from('campaign_marketplace_24h_snapshots')
    .select('id, campaign_id, roll_1d10, generated_at, expires_at, status')
    .eq('campaign_id', campaignId)
    .eq('id', snapshotId)
    .maybeSingle();
  if (error) return { error: formatRpcError(error) };
  if (!snapshot) return { error: 'The selected historical snapshot is unavailable.' };

  const [{ data: entries, error: entriesError }, { data: rolls, error: rollsError }] =
    await Promise.all([
      supabase
        .from('campaign_marketplace_24h_entries')
        .select('*')
        .eq('campaign_id', campaignId)
        .eq('snapshot_id', snapshotId),
      supabase
        .from('campaign_marketplace_24h_rolls')
        .select('*, matches:campaign_marketplace_24h_roll_matches(entry_id, entry:campaign_marketplace_24h_entries(id, merchandise_snapshot))')
        .eq('campaign_id', campaignId)
        .eq('snapshot_id', snapshotId)
        .order('roll_index')
        .order('category_key'),
    ]);
  const queryError = entriesError || rollsError;
  if (queryError) return { error: formatRpcError(queryError) };

  const mappedEntries = (entries ?? []).map((row) => {
    const merchandise = asRecord(row.merchandise_snapshot) ?? {};
    const itemData = asRecord(merchandise.item_data) ?? {};
    return {
      id: row.id,
      snapshotId: row.snapshot_id,
      merchandiseId: row.merchandise_id,
      sourcePrice: toNumber(row.source_price),
      sellingPrice: toNumber(row.selling_price),
      remainingStock: toNumber(row.remaining_stock),
      item: {
        id: toString(merchandise.id),
        itemName: toString(merchandise.item_name, 'Unnamed item'),
        itemType: toString(merchandise.item_type, 'Other'),
        category: toString(itemData.category, toString(merchandise.category, 'other')) as CampaignMarketplaceItem['category'],
        description: toString(merchandise.description),
        itemData: itemData as CampaignMarketplaceItem['itemData'],
        imageUrl: typeof merchandise.image_url === 'string' ? merchandise.image_url : null,
      },
    };
  });
  const mappedRolls = (rolls ?? []).map((row) => ({
    id: row.id,
    rollIndex: row.roll_index,
    d100Result: row.d100_result,
    category: row.category_key,
    rollMin: row.roll_min,
    rollMax: row.roll_max,
    priceMin: row.price_min,
    priceMax: row.price_max,
    resultText: row.result_text,
    outcome: row.outcome,
    selectedMerchandiseId: row.selected_merchandise_id,
    matches: (row.matches ?? []).flatMap((rawMatch: unknown) => {
      const match = asRecord(rawMatch);
      const entry = asRecord(match?.entry);
      const item = asRecord(entry?.merchandise_snapshot);
      if (!match || !entry || !item) return [];
      return [{
        entryId: toString(match.entry_id),
        itemId: toString(item.id),
        itemName: toString(item.item_name),
      }];
    }),
  }));
  return {
    market: {
      snapshot: {
        id: snapshot.id,
        campaignId: snapshot.campaign_id,
        rollCount: snapshot.roll_1d10,
        generatedAt: snapshot.generated_at,
        expiresAt: snapshot.expires_at,
        status: snapshot.status,
      },
      entries: mappedEntries,
      rolls: mappedRolls,
    },
  };
}
