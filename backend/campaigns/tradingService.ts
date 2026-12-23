import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { invalidatePlayerTradeCaches } from '../cache/cacheInvalidation';
import {
  CampaignTradeRecipient,
  PlayerTradeMode,
  PlayerTradeRecord,
  PlayerTradeStatus,
  TradeableCatalogResponse,
  TradeAssetKind,
  TradeAssetSelection,
} from '../../frontend/types/trading';

function formatTradingError(error: { code?: string; message?: string }): string {
  const msg = error.message || 'Player trading operation failed.';
  const lower = msg.toLowerCase();
  if (
    error.code === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied')
  ) {
    return 'Permission denied by campaign trading policy (RLS).';
  }
  if (
    lower.includes('could not find the table') ||
    lower.includes('could not find the function')
  ) {
    return 'Trading tables/RPCs are not installed yet. Run supabase/migrations/20261223000000_npc_uncapped_and_player_trading.sql in Supabase SQL Editor.';
  }
  return msg;
}

function normalizeTradeAssetArray(raw: unknown): TradeAssetSelection[] {
  if (!Array.isArray(raw)) return [];
  const items: TradeAssetSelection[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const rawKind = String(rec.kind || 'gear').toLowerCase();
    const kind: TradeAssetKind =
      rawKind === 'weapon' || rawKind === 'ammo' || rawKind === 'cyberware'
        ? rawKind
        : 'gear';
    const id = String(rec.id || '').trim();
    if (!id) continue;
    items.push({
      kind,
      id,
      name: String(rec.name || 'Item'),
      category: String(rec.category || kind),
      qty: Math.max(1, Number(rec.qty ?? 1) || 1),
      summary: typeof rec.summary === 'string' && rec.summary ? rec.summary : undefined,
    });
  }
  return items;
}

function mapTradeRecord(row: Record<string, unknown>): PlayerTradeRecord {
  const rawMode = String(row.trade_mode || 'give').toLowerCase();
  const tradeMode: PlayerTradeMode =
    rawMode === 'item_for_item' || rawMode === 'item_for_eb' || rawMode === 'eb_for_eb'
      ? rawMode
      : 'give';

  const rawStatus = String(row.status || 'pending').toLowerCase();
  const status: PlayerTradeStatus =
    rawStatus === 'accepted' || rawStatus === 'declined' || rawStatus === 'cancelled'
      ? rawStatus
      : 'pending';

  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    initiatorUserId: String(row.initiator_user_id ?? ''),
    initiatorCharacterId: String(row.initiator_character_id ?? ''),
    initiatorCharacterName: String(row.initiator_character_name ?? 'Unknown'),
    initiatorCharacterHandle: String(row.initiator_character_handle ?? 'Unknown'),
    initiatorPortraitUrl: String(row.initiator_portrait_url ?? ''),
    initiatorOwnerName: String(row.initiator_owner_name ?? 'Player'),
    recipientUserId: String(row.recipient_user_id ?? ''),
    recipientCharacterId: String(row.recipient_character_id ?? ''),
    recipientCharacterName: String(row.recipient_character_name ?? 'Unknown'),
    recipientCharacterHandle: String(row.recipient_character_handle ?? 'Unknown'),
    recipientPortraitUrl: String(row.recipient_portrait_url ?? ''),
    recipientOwnerName: String(row.recipient_owner_name ?? 'Player'),
    tradeMode,
    status,
    offeredEb: Math.max(0, Number(row.offered_eb ?? 0) || 0),
    requestedEb: Math.max(0, Number(row.requested_eb ?? 0) || 0),
    offeredItems: normalizeTradeAssetArray(row.offered_items),
    requestedItems: normalizeTradeAssetArray(row.requested_items),
    note: String(row.note ?? ''),
    resolvedAt: typeof row.resolved_at === 'string' ? row.resolved_at : null,
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
  };
}

export async function fetchCampaignTradeRecipients(
  campaignId: string
): Promise<{ recipients: CampaignTradeRecipient[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { recipients: [], error: 'Supabase client is not configured.' };
  }
  if (!campaignId) {
    return { recipients: [], error: 'No active campaign selected.' };
  }

  const { data, error } = await supabase.rpc('get_campaign_trade_recipients', {
    p_campaign_id: campaignId,
  });

  if (error) {
    return { recipients: [], error: formatTradingError(error) };
  }

  const list = Array.isArray(data) ? data : [];
  const recipients: CampaignTradeRecipient[] = list.map((raw) => {
    const row = (raw || {}) as Record<string, unknown>;
    return {
      characterId: String(row.character_id ?? ''),
      characterName: String(row.character_name ?? 'Operative'),
      characterHandle: String(row.character_handle ?? row.character_name ?? 'Operative'),
      characterRole: String(row.character_role ?? 'Edgerunner'),
      portraitUrl: String(row.portrait_url ?? ''),
      ownerUserId: String(row.owner_user_id ?? ''),
      ownerDisplayName: String(row.owner_display_name ?? 'Player'),
      isActiveForOwner: Boolean(row.is_active_for_owner),
      isOwnCharacter: Boolean(row.is_own_character),
      cash: Math.max(0, Number(row.cash ?? 0) || 0),
    };
  });

  return { recipients };
}

export async function fetchTradeableCharacterItems(
  campaignId: string,
  targetCharacterId: string
): Promise<{ catalog?: TradeableCatalogResponse; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !targetCharacterId) {
    return { error: 'Campaign and target character IDs are required.' };
  }

  const { data, error } = await supabase.rpc('get_campaign_trade_target_items', {
    p_campaign_id: campaignId,
    p_target_character_id: targetCharacterId,
  });

  if (error) {
    return { error: formatTradingError(error) };
  }

  const rec = (data || {}) as Record<string, unknown>;
  return {
    catalog: {
      characterId: String(rec.character_id ?? targetCharacterId),
      characterName: String(rec.character_name ?? 'Operative'),
      cash: Math.max(0, Number(rec.cash ?? 0) || 0),
      items: normalizeTradeAssetArray(rec.items),
    },
  };
}

export async function listCampaignPlayerTrades(
  campaignId: string,
  limit: number = 60
): Promise<{ trades: PlayerTradeRecord[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { trades: [], error: 'Supabase client is not configured.' };
  }
  if (!campaignId) {
    return { trades: [], error: 'No active campaign selected.' };
  }

  const { data, error } = await supabase.rpc('list_campaign_player_trades', {
    p_campaign_id: campaignId,
    p_limit: limit,
  });

  if (error) {
    return { trades: [], error: formatTradingError(error) };
  }

  const rows = Array.isArray(data) ? data : [];
  return {
    trades: rows.map((r) => mapTradeRecord((r || {}) as Record<string, unknown>)),
  };
}

export interface CreatePlayerTradeInput {
  campaignId: string;
  initiatorCharacterId: string;
  recipientCharacterId: string;
  tradeMode: PlayerTradeMode;
  offeredEb: number;
  requestedEb: number;
  offeredItems: TradeAssetSelection[];
  requestedItems: TradeAssetSelection[];
  note: string;
  executeImmediately?: boolean;
}

export async function createCampaignPlayerTrade(
  input: CreatePlayerTradeInput
): Promise<{ tradeId?: string; status?: PlayerTradeStatus; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('create_campaign_player_trade', {
    p_campaign_id: input.campaignId,
    p_initiator_character_id: input.initiatorCharacterId,
    p_recipient_character_id: input.recipientCharacterId,
    p_trade_mode: input.tradeMode,
    p_offered_eb: Math.max(0, Math.round(input.offeredEb || 0)),
    p_requested_eb: Math.max(0, Math.round(input.requestedEb || 0)),
    p_offered_items: input.offeredItems,
    p_requested_items: input.requestedItems,
    p_note: input.note.trim(),
    p_execute_immediately: Boolean(input.executeImmediately),
  });

  if (error) {
    return { error: formatTradingError(error) };
  }

  await invalidatePlayerTradeCaches(
    input.campaignId,
    input.initiatorCharacterId,
    input.recipientCharacterId
  );

  const rec = (data || {}) as Record<string, unknown>;
  const rawStatus = String(rec.status || 'pending');
  const status: PlayerTradeStatus =
    rawStatus === 'accepted' || rawStatus === 'declined' || rawStatus === 'cancelled'
      ? rawStatus
      : 'pending';

  return {
    tradeId: typeof rec.trade_id === 'string' ? rec.trade_id : undefined,
    status,
  };
}

export async function respondCampaignPlayerTrade(
  campaignId: string,
  tradeId: string,
  action: 'accept' | 'decline' | 'cancel'
): Promise<{ status?: PlayerTradeStatus; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('respond_campaign_player_trade', {
    p_campaign_id: campaignId,
    p_trade_id: tradeId,
    p_action: action,
  });

  if (error) {
    return { error: formatTradingError(error) };
  }

  const rec = (data || {}) as Record<string, unknown>;
  const initId =
    typeof rec.initiator_character_id === 'string' ? rec.initiator_character_id : undefined;
  const recId =
    typeof rec.recipient_character_id === 'string' ? rec.recipient_character_id : undefined;

  await invalidatePlayerTradeCaches(campaignId, initId, recId);

  const rawStatus = String(rec.status || action);
  const status: PlayerTradeStatus =
    rawStatus === 'accepted' || rawStatus === 'declined' || rawStatus === 'cancelled'
      ? rawStatus
      : 'pending';

  return { status };
}
