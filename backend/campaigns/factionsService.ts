import { supabase, isSupabaseConfigured } from '../supabaseClient';
import {
  FactionCategory,
  FactionEditorInput,
  FactionEntry,
  HybridFactionKind,
  HybridFactionRecord,
  ThreatLevel,
} from '../../frontend/types/factions';
import { FACTION_GANGS, FACTION_MEGACORPS } from '../../frontend/pages/04-factions/factionsData';
import { uploadMarketplaceImage } from './marketplaceService';

function formatFactionsError(error: { code?: string; message?: string }): string {
  const msg = error.message || 'Factions database operation failed.';
  const lower = msg.toLowerCase();
  if (
    error.code === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied')
  ) {
    return 'Permission denied by campaign Factions security policy (RLS).';
  }
  if (
    lower.includes('could not find the table') ||
    lower.includes('could not find the function')
  ) {
    return 'Hybrid Factions tables are not installed yet. Run backend/database/hybrid_factions_and_gm_settings_migration.sql in Supabase SQL Editor.';
  }
  return msg;
}

function asStringArray(val: unknown): string[] {
  if (Array.isArray(val)) {
    return val.map((v) => String(v ?? '').trim()).filter(Boolean);
  }
  return [];
}

function normalizeThreat(val: unknown): ThreatLevel {
  const raw = String(val ?? 'Moderate').trim();
  if (raw === 'Low' || raw === 'Moderate' || raw === 'High' || raw === 'Very High' || raw === 'Extreme') {
    return raw;
  }
  return 'Moderate';
}

function normalizeCategory(val: unknown): FactionCategory {
  const raw = String(val ?? 'faction').trim().toLowerCase();
  if (raw === 'megacorp' || raw === 'gang' || raw === 'organization' || raw === 'faction') {
    return raw;
  }
  return 'faction';
}

function mapDefaultRow(row: Record<string, unknown>): FactionEntry {
  return {
    id: String(row.id ?? ''),
    name: String(row.name ?? 'Unnamed Faction'),
    alias: String(row.alias ?? ''),
    type: normalizeCategory(row.category),
    creed: String(row.creed ?? ''),
    threatLevel: normalizeThreat(row.threat_level),
    influenceLevel: String(row.influence_level ?? ''),
    reputation: String(row.reputation ?? ''),
    territory: String(row.territory ?? ''),
    headquarters: String(row.headquarters ?? ''),
    leaders: asStringArray(row.leaders),
    specialties: asStringArray(row.specialties),
    signatureGear: asStringArray(row.signature_gear),
    allies: asStringArray(row.allies),
    enemies: asStringArray(row.enemies),
    affiliations: String(row.affiliations ?? ''),
    overview: String(row.overview ?? ''),
    history: String(row.history ?? ''),
    tacticalProfile: String(row.tactical_profile ?? ''),
    edgerunnerAdvisory: String(row.edgerunner_advisory ?? ''),
    additionalInfo: String(row.additional_info ?? ''),
    imageUrl: typeof row.image_url === 'string' && row.image_url.trim() ? row.image_url.trim() : null,
    accentColor: String(row.accent_color ?? '#ff003c'),
  };
}

function mapCampaignFactionRow(row: Record<string, unknown>): HybridFactionRecord {
  const rawKind = String(row.entry_kind ?? 'custom').trim();
  const entryKind: HybridFactionKind =
    rawKind === 'default_linked' || rawKind === 'customized' || rawKind === 'custom'
      ? rawKind
      : 'custom';
  const sourceDefaultId =
    typeof row.source_default_id === 'string' && row.source_default_id.trim()
      ? row.source_default_id.trim()
      : null;

  return {
    id: sourceDefaultId || String(row.id ?? ''),
    campaignFactionId: String(row.id ?? ''),
    sourceDefaultId,
    entryKind,
    isActiveInCampaign: row.is_active_in_campaign !== false,
    isInCampaign: row.is_active_in_campaign !== false,
    name: String(row.name ?? 'Unnamed Faction'),
    alias: String(row.alias ?? ''),
    type: normalizeCategory(row.category),
    creed: String(row.creed ?? ''),
    threatLevel: normalizeThreat(row.threat_level),
    influenceLevel: String(row.influence_level ?? ''),
    reputation: String(row.reputation ?? ''),
    territory: String(row.territory ?? ''),
    headquarters: String(row.headquarters ?? ''),
    leaders: asStringArray(row.leaders),
    specialties: asStringArray(row.specialties),
    signatureGear: asStringArray(row.signature_gear),
    allies: asStringArray(row.allies),
    enemies: asStringArray(row.enemies),
    affiliations: String(row.affiliations ?? ''),
    overview: String(row.overview ?? ''),
    history: String(row.history ?? ''),
    tacticalProfile: String(row.tactical_profile ?? ''),
    edgerunnerAdvisory: String(row.edgerunner_advisory ?? ''),
    additionalInfo: String(row.additional_info ?? ''),
    imageUrl: typeof row.image_url === 'string' && row.image_url.trim() ? row.image_url.trim() : null,
    accentColor: String(row.accent_color ?? '#ff003c'),
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

export function buildStaticDefaultFactionsFallback(): HybridFactionRecord[] {
  return [...FACTION_MEGACORPS, ...FACTION_GANGS].map((d) => ({
    ...d,
    reputation: d.reputation || '',
    affiliations: d.affiliations || '',
    additionalInfo: d.additionalInfo || '',
    imageUrl: d.imageUrl || null,
    campaignFactionId: null,
    sourceDefaultId: d.id,
    entryKind: 'default',
    isActiveInCampaign: true,
    isInCampaign: true,
  }));
}

/**
 * Resolves the merged Hybrid Faction list for a campaign:
 * - Campaign-customized overrides replace their matching default_factions row.
 * - Removed defaults (is_active_in_campaign=false) stay hidden from players while visible to GMs under inactive/default filters.
 * - Custom campaign entries appear cleanly for this campaign only.
 */
export function mergeHybridFactions(
  defaults: FactionEntry[],
  campaignRows: HybridFactionRecord[]
): HybridFactionRecord[] {
  const bySourceDefaultId: Record<string, HybridFactionRecord> = {};
  const customEntries: HybridFactionRecord[] = [];

  for (const row of campaignRows) {
    if (row.sourceDefaultId) {
      bySourceDefaultId[row.sourceDefaultId] = row;
    } else {
      customEntries.push(row);
    }
  }

  const merged: HybridFactionRecord[] = [];
  for (const def of defaults) {
    const campaignOverride = bySourceDefaultId[def.id];
    if (campaignOverride) {
      merged.push(campaignOverride);
    } else {
      merged.push({
        ...def,
        reputation: def.reputation || '',
        affiliations: def.affiliations || '',
        additionalInfo: def.additionalInfo || '',
        imageUrl: def.imageUrl || null,
        campaignFactionId: null,
        sourceDefaultId: def.id,
        entryKind: 'default',
        isActiveInCampaign: true,
        isInCampaign: true,
      });
    }
  }

  // Also include any orphaned/linked rows whose default id wasn't in defaults
  const defaultIds = new Set(defaults.map((d) => d.id));
  for (const row of campaignRows) {
    if (row.sourceDefaultId && !defaultIds.has(row.sourceDefaultId)) {
      merged.push(row);
    }
  }

  return [...customEntries, ...merged];
}

export async function fetchCampaignFactionsHybrid(
  campaignId: string
): Promise<{
  factions: HybridFactionRecord[];
  migrationPending?: boolean;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase || !campaignId) {
    return { factions: buildStaticDefaultFactionsFallback() };
  }

  const [defRes, campRes] = await Promise.all([
    supabase.from('default_factions').select('*').order('name', { ascending: true }),
    supabase
      .from('campaign_factions')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('updated_at', { ascending: false }),
  ]);

  if (defRes.error || campRes.error) {
    const err = defRes.error || campRes.error;
    const msg = err ? formatFactionsError(err) : '';
    const isPending = Boolean(
      err?.message?.toLowerCase().includes('could not find the table') ||
        err?.message?.toLowerCase().includes('does not exist')
    );
    return {
      factions: buildStaticDefaultFactionsFallback(),
      migrationPending: isPending,
      error: isPending ? undefined : msg,
    };
  }

  const defaults =
    defRes.data && defRes.data.length > 0
      ? (defRes.data as Record<string, unknown>[]).map(mapDefaultRow)
      : [...FACTION_MEGACORPS, ...FACTION_GANGS];

  const campaignRows = ((campRes.data ?? []) as Record<string, unknown>[]).map(
    mapCampaignFactionRow
  );

  return {
    factions: mergeHybridFactions(defaults, campaignRows),
    migrationPending: false,
  };
}

function toDbColumns(input: FactionEditorInput) {
  return {
    name: input.name.trim(),
    alias: input.alias.trim(),
    category: input.type,
    creed: input.creed.trim(),
    threat_level: input.threatLevel,
    influence_level: input.influenceLevel.trim(),
    reputation: input.reputation.trim(),
    territory: input.territory.trim(),
    headquarters: input.headquarters.trim(),
    leaders: input.leaders,
    specialties: input.specialties,
    signature_gear: input.signatureGear,
    allies: input.allies,
    enemies: input.enemies,
    affiliations: input.affiliations.trim(),
    overview: input.overview.trim(),
    history: input.history.trim(),
    tactical_profile: input.tacticalProfile.trim(),
    edgerunner_advisory: input.edgerunnerAdvisory.trim(),
    additional_info: input.additionalInfo.trim(),
    image_url: input.imageUrl?.trim() || null,
    accent_color: input.accentColor.trim() || '#ff003c',
    is_active_in_campaign: input.isActiveInCampaign,
  };
}

export async function createCustomCampaignFaction(
  campaignId: string,
  userId: string,
  input: FactionEditorInput
): Promise<{ faction?: HybridFactionRecord; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase
    .from('campaign_factions')
    .insert({
      campaign_id: campaignId,
      source_default_id: null,
      entry_kind: 'custom',
      created_by: userId,
      ...toDbColumns(input),
    })
    .select('*')
    .single();

  if (error) return { error: formatFactionsError(error) };
  return { faction: mapCampaignFactionRow(data as Record<string, unknown>) };
}

export async function saveCustomizedDefaultFaction(
  campaignId: string,
  userId: string,
  defaultId: string,
  input: FactionEditorInput
): Promise<{ faction?: HybridFactionRecord; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }

  const { data: existing } = await supabase
    .from('campaign_factions')
    .select('id')
    .eq('campaign_id', campaignId)
    .eq('source_default_id', defaultId)
    .maybeSingle();

  if (existing && typeof (existing as { id?: string }).id === 'string') {
    const { data, error } = await supabase
      .from('campaign_factions')
      .update({
        entry_kind: 'customized',
        ...toDbColumns(input),
      })
      .eq('id', (existing as { id: string }).id)
      .eq('campaign_id', campaignId)
      .select('*')
      .single();
    if (error) return { error: formatFactionsError(error) };
    return { faction: mapCampaignFactionRow(data as Record<string, unknown>) };
  }

  const { data, error } = await supabase
    .from('campaign_factions')
    .insert({
      campaign_id: campaignId,
      source_default_id: defaultId,
      entry_kind: 'customized',
      created_by: userId,
      ...toDbColumns(input),
    })
    .select('*')
    .single();

  if (error) return { error: formatFactionsError(error) };
  return { faction: mapCampaignFactionRow(data as Record<string, unknown>) };
}

export async function updateCampaignFactionRecord(
  campaignId: string,
  campaignFactionId: string,
  input: FactionEditorInput,
  currentKind: HybridFactionKind
): Promise<{ faction?: HybridFactionRecord; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }

  const nextKind: HybridFactionKind =
    currentKind === 'custom' ? 'custom' : 'customized';

  const { data, error } = await supabase
    .from('campaign_factions')
    .update({
      entry_kind: nextKind,
      ...toDbColumns(input),
    })
    .eq('id', campaignFactionId)
    .eq('campaign_id', campaignId)
    .select('*')
    .single();

  if (error) return { error: formatFactionsError(error) };
  return { faction: mapCampaignFactionRow(data as Record<string, unknown>) };
}

export async function setDefaultFactionCampaignActive(
  campaignId: string,
  userId: string,
  record: HybridFactionRecord,
  active: boolean
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  if (record.campaignFactionId) {
    const { error } = await supabase
      .from('campaign_factions')
      .update({ is_active_in_campaign: active })
      .eq('id', record.campaignFactionId)
      .eq('campaign_id', campaignId);
    if (error) return { success: false, error: formatFactionsError(error) };
    return { success: true };
  }

  if (!record.sourceDefaultId) {
    return { success: false, error: 'Missing faction identifier.' };
  }

  if (active) {
    const { error } = await supabase.rpc('add_default_faction_to_campaign', {
      p_campaign_id: campaignId,
      p_default_id: record.sourceDefaultId,
    });
    if (error) return { success: false, error: formatFactionsError(error) };
    return { success: true };
  }

  // Deactivate default for this campaign by inserting a campaign link with is_active_in_campaign=false
  const { error } = await supabase.from('campaign_factions').insert({
    campaign_id: campaignId,
    source_default_id: record.sourceDefaultId,
    entry_kind: 'default_linked',
    is_active_in_campaign: false,
    name: record.name,
    alias: record.alias,
    category: record.type,
    creed: record.creed,
    threat_level: record.threatLevel,
    influence_level: record.influenceLevel,
    reputation: record.reputation || '',
    territory: record.territory,
    headquarters: record.headquarters,
    leaders: record.leaders,
    specialties: record.specialties,
    signature_gear: record.signatureGear,
    allies: record.allies,
    enemies: record.enemies,
    affiliations: record.affiliations || '',
    overview: record.overview,
    history: record.history,
    tactical_profile: record.tacticalProfile,
    edgerunner_advisory: record.edgerunnerAdvisory,
    additional_info: record.additionalInfo || '',
    image_url: record.imageUrl || null,
    accent_color: record.accentColor,
    created_by: userId,
  });

  if (error) return { success: false, error: formatFactionsError(error) };
  return { success: true };
}

export async function restoreDefaultFactionCopyRpc(
  campaignId: string,
  campaignFactionId: string
): Promise<{ faction?: HybridFactionRecord; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('restore_campaign_faction_default', {
    p_campaign_id: campaignId,
    p_faction_id: campaignFactionId,
  });

  if (error) return { error: formatFactionsError(error) };
  return { faction: mapCampaignFactionRow(data as Record<string, unknown>) };
}

export async function deleteCampaignFactionRecord(
  campaignId: string,
  campaignFactionId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { error } = await supabase
    .from('campaign_factions')
    .delete()
    .eq('id', campaignFactionId)
    .eq('campaign_id', campaignId);

  if (error) return { success: false, error: formatFactionsError(error) };
  return { success: true };
}

/**
 * Attempts upload to Supabase Storage ('faction-images'), then falls back cleanly
 * through shared Marketplace image upload / compact WebP data URL architecture.
 */
export async function uploadFactionImage(
  campaignId: string,
  file: File
): Promise<{ url?: string; error?: string }> {
  if (!file.type.startsWith('image/')) {
    return { error: 'Please select a valid image file (PNG, JPG, WEBP, SVG).' };
  }
  if (file.size > 5 * 1024 * 1024) {
    return { error: 'Image file must be 5 MB or smaller.' };
  }

  if (isSupabaseConfigured && supabase) {
    try {
      const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      const filePath = `${campaignId}/${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('faction-images')
        .upload(filePath, file, { contentType: file.type, upsert: true });

      if (!uploadErr) {
        const { data: pub } = supabase.storage
          .from('faction-images')
          .getPublicUrl(filePath);
        if (pub?.publicUrl) {
          return { url: pub.publicUrl };
        }
      }
    } catch {
      // Fall through to compact shared image resizer
    }
  }

  return uploadMarketplaceImage(campaignId, file);
}
