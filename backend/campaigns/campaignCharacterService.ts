import { supabase, isSupabaseConfigured } from '../supabaseClient';
import { invalidateCharacterCaches } from '../cache/cacheInvalidation';
import {
  CampaignCharacterRecord,
  CampaignCharacterType,
  CampaignMemberRecord,
  CampaignRole,
  CrewActiveCharacterSummary,
} from '../../frontend/types/campaign';
import { CompleteCharacter } from '../../frontend/types/character';
import { DEFAULT_CHARACTER } from '../../frontend/pages/02-character-creator/characterRulesData';

/**
 * Serializes a CompleteCharacter object cleanly into plain JSON-compatible data for JSONB storage.
 */
export function serializeCharacterData(character: CompleteCharacter): Record<string, unknown> {
  const jsonString = JSON.stringify(character);
  return JSON.parse(jsonString) as Record<string, unknown>;
}

/**
 * Safely hydrates a stored character_data JSONB payload onto DEFAULT_CHARACTER
 * so partial or legacy records never cause undefined nested property errors.
 */
export function hydrateCharacterData(
  rawData: unknown,
  fallbackName: string = '',
  fallbackId: string = ''
): CompleteCharacter {
  const base = JSON.parse(JSON.stringify(DEFAULT_CHARACTER)) as CompleteCharacter;
  const data =
    rawData && typeof rawData === 'object' && !Array.isArray(rawData)
      ? (rawData as Record<string, unknown>)
      : {};

  const profileRaw =
    data.profile && typeof data.profile === 'object'
      ? (data.profile as Record<string, unknown>)
      : {};
  const statsRaw =
    data.stats && typeof data.stats === 'object'
      ? (data.stats as Record<string, unknown>)
      : {};
  const armorRaw =
    data.armor && typeof data.armor === 'object'
      ? (data.armor as Record<string, unknown>)
      : {};
  const lifepathRaw =
    data.lifepath && typeof data.lifepath === 'object'
      ? (data.lifepath as Record<string, unknown>)
      : {};
  const cyberwareRaw =
    data.cyberware && typeof data.cyberware === 'object'
      ? (data.cyberware as Record<string, unknown>)
      : {};
  const inventoryRaw =
    data.inventory && typeof data.inventory === 'object'
      ? (data.inventory as Record<string, unknown>)
      : {};

  return {
    id: typeof data.id === 'string' && data.id ? data.id : fallbackId || base.id,
    lastModified:
      typeof data.lastModified === 'string' ? data.lastModified : base.lastModified,
    profile: {
      ...base.profile,
      ...(profileRaw as Partial<CompleteCharacter['profile']>),
      name:
        typeof profileRaw.name === 'string' && profileRaw.name.trim()
          ? profileRaw.name
          : fallbackName,
    },
    stats: {
      ...base.stats,
      ...(statsRaw as Partial<CompleteCharacter['stats']>),
    },
    skills: Array.isArray(data.skills)
      ? (data.skills as CompleteCharacter['skills'])
      : base.skills,
    weapons: Array.isArray(data.weapons)
      ? (data.weapons as CompleteCharacter['weapons'])
      : base.weapons,
    armor: {
      head: {
        ...base.armor.head,
        ...((armorRaw.head as Partial<CompleteCharacter['armor']['head']>) || {}),
      },
      body: {
        ...base.armor.body,
        ...((armorRaw.body as Partial<CompleteCharacter['armor']['body']>) || {}),
      },
      shield: {
        ...base.armor.shield,
        ...((armorRaw.shield as Partial<CompleteCharacter['armor']['shield']>) || {}),
      },
    },
    lifepath: {
      ...base.lifepath,
      ...(lifepathRaw as Partial<CompleteCharacter['lifepath']>),
      friends: Array.isArray(lifepathRaw.friends)
        ? (lifepathRaw.friends as string[])
        : base.lifepath.friends,
      tragicLoveAffairs: Array.isArray(lifepathRaw.tragicLoveAffairs)
        ? (lifepathRaw.tragicLoveAffairs as string[])
        : base.lifepath.tragicLoveAffairs,
      enemies: Array.isArray(lifepathRaw.enemies)
        ? (lifepathRaw.enemies as CompleteCharacter['lifepath']['enemies'])
        : base.lifepath.enemies,
    },
    cyberware: {
      ...base.cyberware,
      ...(cyberwareRaw as Partial<CompleteCharacter['cyberware']>),
      rightCybereye: {
        ...base.cyberware.rightCybereye,
        ...((cyberwareRaw.rightCybereye as Partial<CompleteCharacter['cyberware']['rightCybereye']>) || {}),
      },
      leftCybereye: {
        ...base.cyberware.leftCybereye,
        ...((cyberwareRaw.leftCybereye as Partial<CompleteCharacter['cyberware']['leftCybereye']>) || {}),
      },
      cyberaudioSuite: {
        ...base.cyberware.cyberaudioSuite,
        ...((cyberwareRaw.cyberaudioSuite as Partial<CompleteCharacter['cyberware']['cyberaudioSuite']>) || {}),
      },
      rightCyberarm: {
        ...base.cyberware.rightCyberarm,
        ...((cyberwareRaw.rightCyberarm as Partial<CompleteCharacter['cyberware']['rightCyberarm']>) || {}),
      },
      leftCyberarm: {
        ...base.cyberware.leftCyberarm,
        ...((cyberwareRaw.leftCyberarm as Partial<CompleteCharacter['cyberware']['leftCyberarm']>) || {}),
      },
      neuralLink: {
        ...base.cyberware.neuralLink,
        ...((cyberwareRaw.neuralLink as Partial<CompleteCharacter['cyberware']['neuralLink']>) || {}),
      },
      rightCyberleg: {
        ...base.cyberware.rightCyberleg,
        ...((cyberwareRaw.rightCyberleg as Partial<CompleteCharacter['cyberware']['rightCyberleg']>) || {}),
      },
      leftCyberleg: {
        ...base.cyberware.leftCyberleg,
        ...((cyberwareRaw.leftCyberleg as Partial<CompleteCharacter['cyberware']['leftCyberleg']>) || {}),
      },
      internalCyberware: Array.isArray(cyberwareRaw.internalCyberware)
        ? (cyberwareRaw.internalCyberware as CompleteCharacter['cyberware']['internalCyberware'])
        : base.cyberware.internalCyberware,
      externalCyberware: Array.isArray(cyberwareRaw.externalCyberware)
        ? (cyberwareRaw.externalCyberware as CompleteCharacter['cyberware']['externalCyberware'])
        : base.cyberware.externalCyberware,
      fashionware: Array.isArray(cyberwareRaw.fashionware)
        ? (cyberwareRaw.fashionware as CompleteCharacter['cyberware']['fashionware'])
        : base.cyberware.fashionware,
      borgware: Array.isArray(cyberwareRaw.borgware)
        ? (cyberwareRaw.borgware as CompleteCharacter['cyberware']['borgware'])
        : base.cyberware.borgware,
    },
    inventory: {
      ...base.inventory,
      ...(inventoryRaw as Partial<CompleteCharacter['inventory']>),
      gear: Array.isArray(inventoryRaw.gear)
        ? (inventoryRaw.gear as CompleteCharacter['inventory']['gear'])
        : base.inventory.gear,
      ammo: Array.isArray(inventoryRaw.ammo)
        ? (inventoryRaw.ammo as CompleteCharacter['inventory']['ammo'])
        : base.inventory.ammo,
    },
  };
}

function detectCharacterType(
  row: Record<string, unknown>,
  gmUserIds?: Set<string>
): CampaignCharacterType {
  const rawType = row.character_type ?? row.type;
  if (typeof rawType === 'string') {
    const normalized = rawType.trim().toLowerCase();
    if (normalized === 'npc') return 'npc';
    if (normalized === 'pc' || normalized === 'player') return 'pc';
  }
  if (typeof row.is_npc === 'boolean') {
    return row.is_npc ? 'npc' : 'pc';
  }
  const ownerId = typeof row.owner_user_id === 'string' ? row.owner_user_id : '';
  if (gmUserIds && ownerId && gmUserIds.has(ownerId)) {
    return 'npc';
  }
  return 'pc';
}

function mapCampaignCharacterRow(
  row: Record<string, unknown>,
  gmUserIds?: Set<string>
): CampaignCharacterRecord {
  const id = String(row.id ?? '');
  const characterName =
    typeof row.character_name === 'string' && row.character_name.trim()
      ? row.character_name.trim()
      : 'Unnamed Operative';

  return {
    id,
    campaignId: String(row.campaign_id ?? ''),
    ownerUserId: String(row.owner_user_id ?? ''),
    characterName,
    characterType: detectCharacterType(row, gmUserIds),
    characterData: hydrateCharacterData(row.character_data, characterName, id),
    createdAt: typeof row.created_at === 'string' ? row.created_at : null,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

function formatSupabaseError(error: { code?: string; message?: string }): string {
  const msg = error.message || 'Database request failed.';
  const lower = msg.toLowerCase();
  if (
    error.code === '42501' ||
    lower.includes('row-level security') ||
    lower.includes('permission denied')
  ) {
    return 'Permission denied by campaign security policy (RLS).';
  }
  return msg;
}

/**
 * Calls Supabase RPC create_campaign_character(p_campaign_id, p_character_name, p_character_data).
 * Database automatically classifies the record as PC (player) or NPC (gm).
 */
export async function createCampaignCharacterRpc(
  campaignId: string,
  character: CompleteCharacter,
  idempotencyKey?: string | null
): Promise<{ characterId?: string; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }
  if (!campaignId) {
    return { error: 'No active campaign selected.' };
  }

  const characterName = character.profile.name.trim();
  if (!characterName) {
    return { error: 'Character Name is required before saving.' };
  }

  let serialized: Record<string, unknown>;
  try {
    serialized = serializeCharacterData({
      ...character,
      lastModified: new Date().toISOString(),
    });
  } catch {
    return { error: 'Character sheet data could not be serialized to JSON.' };
  }

  const cleanKey = idempotencyKey?.trim() || null;
  let { data, error } = await supabase.rpc('create_campaign_character', {
    p_campaign_id: campaignId,
    p_character_name: characterName,
    p_character_data: serialized,
    ...(cleanKey ? { p_idempotency_key: cleanKey } : {}),
  });

  // Backward compatibility if DB still has 3-arg create_campaign_character before running migration
  if (
    error &&
    cleanKey &&
    error.message?.toLowerCase().includes('could not find the function')
  ) {
    const fallbackRes = await supabase.rpc('create_campaign_character', {
      p_campaign_id: campaignId,
      p_character_name: characterName,
      p_character_data: serialized,
    });
    data = fallbackRes.data;
    error = fallbackRes.error;
  }

  if (error) {
    return { error: formatSupabaseError(error) };
  }

  if (typeof data === 'string') {
    await invalidateCharacterCaches(campaignId, data);
    return { characterId: data };
  }
  if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object' && data[0] !== null) {
    const rec = data[0] as Record<string, unknown>;
    const cid = typeof rec.id === 'string' ? rec.id : undefined;
    await invalidateCharacterCaches(campaignId, cid);
    return { characterId: cid };
  }
  if (data && typeof data === 'object') {
    const rec = data as Record<string, unknown>;
    if (rec.error) {
      return { error: String(rec.error) };
    }
    const cid =
      (typeof rec.id === 'string' && rec.id) ||
      (typeof rec.character_id === 'string' && rec.character_id) ||
      undefined;
    await invalidateCharacterCaches(campaignId, cid);
    return { characterId: cid };
  }

  return {};
}

/**
 * Updates a campaign character's name and JSONB character_data in public.campaign_characters (subject to RLS).
 */
export async function updateCampaignCharacterSheet(
  campaignId: string,
  characterId: string,
  character: CompleteCharacter
): Promise<{ character?: CampaignCharacterRecord; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !characterId) {
    return { error: 'Campaign or character identifier is missing.' };
  }

  const characterName = character.profile.name.trim();
  if (!characterName) {
    return { error: 'Character Name is required before saving.' };
  }

  let serialized: Record<string, unknown>;
  try {
    serialized = serializeCharacterData({
      ...character,
      lastModified: new Date().toISOString(),
    });
  } catch {
    return { error: 'Character sheet data could not be serialized to JSON.' };
  }

  const { data, error } = await supabase
    .from('campaign_characters')
    .update({
      character_name: characterName,
      character_data: serialized,
    })
    .eq('id', characterId)
    .eq('campaign_id', campaignId)
    .select('*');

  if (error) {
    return { error: formatSupabaseError(error) };
  }

  const rows = (data ?? []) as Record<string, unknown>[];
  if (rows.length === 0) {
    return {
      error: 'Unable to save character changes. Record was not found or blocked by campaign RLS permissions.',
    };
  }

  const mapped = mapCampaignCharacterRow(rows[0]);
  await invalidateCharacterCaches(campaignId, mapped.id);
  return { character: mapped };
}

/**
 * Updates an existing NPC in public.campaign_characters (subject to RLS).
 */
export async function updateCampaignNpc(
  campaignId: string,
  characterId: string,
  character: CompleteCharacter
): Promise<{ character?: CampaignCharacterRecord; error?: string }> {
  return updateCampaignCharacterSheet(campaignId, characterId, character);
}

/**
 * Deletes an NPC from public.campaign_characters (subject to RLS).
 */
export async function deleteCampaignNpc(
  campaignId: string,
  characterId: string
): Promise<{ success: boolean; error?: string }> {
  return gmDeleteCampaignCharacterRpc(campaignId, characterId);
}

/**
 * Deletes an NPC or Player Character as Campaign GM using the transaction-safe
 * gm_delete_campaign_character RPC (cleaning active character references), with
 * safe fallback to direct table delete if the latest SQL migration is not yet applied.
 */
export async function gmDeleteCampaignCharacterRpc(
  campaignId: string,
  characterId: string
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !characterId) {
    return { success: false, error: 'Campaign or character identifier is missing.' };
  }

  const { data: rpcData, error: rpcErr } = await supabase.rpc('gm_delete_campaign_character', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
  });

  if (!rpcErr) {
    if (rpcData && typeof rpcData === 'object' && (rpcData as Record<string, unknown>).error) {
      return { success: false, error: String((rpcData as Record<string, unknown>).error) };
    }
    await invalidateCharacterCaches(campaignId, characterId);
    return { success: true };
  }

  // Fallback for environments before running the new migration
  if (rpcErr.message?.toLowerCase().includes('could not find the function')) {
    await supabase
      .from('campaign_member_active_characters')
      .delete()
      .eq('campaign_id', campaignId)
      .eq('character_id', characterId);

    const { data, error } = await supabase
      .from('campaign_characters')
      .delete()
      .eq('id', characterId)
      .eq('campaign_id', campaignId)
      .select('id');

    if (error) {
      return { success: false, error: formatSupabaseError(error) };
    }

    if (!Array.isArray(data) || data.length === 0) {
      return {
        success: false,
        error: 'Unable to delete character. Record not found or blocked by campaign RLS permissions.',
      };
    }

    return { success: true };
  }

  return { success: false, error: formatSupabaseError(rpcErr) };
}

/**
 * Fetches Player Characters owned by a specific user in the active campaign.
 * Scoped by campaign_id and owner_user_id.
 */
export async function fetchPlayerCharactersByOwner(
  campaignId: string,
  ownerUserId: string
): Promise<{ characters: CampaignCharacterRecord[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { characters: [], error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !ownerUserId) {
    return { characters: [], error: 'Active campaign or user session is missing.' };
  }

  const { data, error } = await supabase
    .from('campaign_characters')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('owner_user_id', ownerUserId);

  if (error) {
    return { characters: [], error: formatSupabaseError(error) };
  }

  const records = ((data ?? []) as Record<string, unknown>[])
    .map((row) => mapCampaignCharacterRow(row))
    .filter((c) => c.characterType === 'pc');

  records.sort((a, b) => {
    const timeA = Date.parse(a.updatedAt || a.createdAt || '') || 0;
    const timeB = Date.parse(b.updatedAt || b.createdAt || '') || 0;
    return timeB - timeA;
  });

  return { characters: records };
}

/**
 * Fetches all NPCs belonging to the active campaign (for GMs).
 */
export async function fetchCampaignNpcs(
  campaignId: string,
  gmUserIds?: string[]
): Promise<{ npcs: CampaignCharacterRecord[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { npcs: [], error: 'Supabase client is not configured.' };
  }
  if (!campaignId) {
    return { npcs: [], error: 'No active campaign selected.' };
  }

  const { data, error } = await supabase
    .from('campaign_characters')
    .select('*')
    .eq('campaign_id', campaignId);

  if (error) {
    return { npcs: [], error: formatSupabaseError(error) };
  }

  const gmSet = new Set(gmUserIds || []);
  const npcs = ((data ?? []) as Record<string, unknown>[])
    .map((row) => mapCampaignCharacterRow(row, gmSet))
    .filter((c) => c.characterType === 'npc');

  npcs.sort((a, b) => {
    const timeA = Date.parse(a.updatedAt || a.createdAt || '') || 0;
    const timeB = Date.parse(b.updatedAt || b.createdAt || '') || 0;
    return timeB - timeA;
  });

  return { npcs };
}

/**
 * Fetches all members of the active campaign joined with their public.profiles info.
 */
export async function fetchCampaignMembersWithProfiles(
  campaignId: string
): Promise<{ members: CampaignMemberRecord[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { members: [], error: 'Supabase client is not configured.' };
  }
  if (!campaignId) {
    return { members: [], error: 'No active campaign selected.' };
  }

  const { data: memberData, error: memberError } = await supabase
    .from('campaign_members')
    .select('*')
    .eq('campaign_id', campaignId);

  if (memberError) {
    return { members: [], error: formatSupabaseError(memberError) };
  }

  const memberRows = (memberData ?? []) as Record<string, unknown>[];
  if (memberRows.length === 0) {
    return { members: [] };
  }

  const userIds = Array.from(
    new Set(
      memberRows
        .map((r) => (typeof r.user_id === 'string' ? r.user_id : ''))
        .filter(Boolean)
    )
  );

  const profilesById: Record<string, Record<string, unknown>> = {};

  if (userIds.length > 0) {
    const profileRes = await supabase
      .from('profiles')
      .select('id, username, display_name, avatar_url, created_at')
      .in('id', userIds);

    if (profileRes.error) {
      console.error('[CampaignCharacterService] Failed to fetch campaign member profiles:', profileRes.error);
      return {
        members: [],
        error: `Failed to load member profiles: ${formatSupabaseError(profileRes.error)}`,
      };
    }

    if (Array.isArray(profileRes.data)) {
      for (const p of profileRes.data as Record<string, unknown>[]) {
        if (typeof p.id === 'string') profilesById[p.id] = p;
      }
    }
  }

  const members: CampaignMemberRecord[] = memberRows.map((row) => {
    const uid = String(row.user_id ?? '');
    const profile = profilesById[uid] || {};
    const role: CampaignRole =
      String(row.role ?? '').trim().toLowerCase() === 'gm' ? 'gm' : 'player';

    const username =
      (typeof profile.username === 'string' && profile.username.trim()) ||
      (typeof profile.display_name === 'string' && profile.display_name.trim()) ||
      'Unknown Operative';
    const displayName =
      typeof profile.display_name === 'string' && profile.display_name.trim()
        ? profile.display_name.trim()
        : null;
    const avatarUrl =
      typeof profile.avatar_url === 'string' && profile.avatar_url.trim()
        ? profile.avatar_url.trim()
        : null;

    return {
      userId: uid,
      campaignId: String(row.campaign_id ?? campaignId),
      role,
      username,
      displayName,
      avatarUrl,
      joinedAt:
        typeof row.joined_at === 'string'
          ? row.joined_at
          : typeof row.created_at === 'string'
          ? row.created_at
          : null,
      createdAt:
        typeof profile.created_at === 'string' ? profile.created_at : null,
    };
  });

  // Sort GMs first, then alphabetically by display name / username
  members.sort((a, b) => {
    if (a.role !== b.role) return a.role === 'gm' ? -1 : 1;
    const nameA = (a.displayName || a.username).toLowerCase();
    const nameB = (b.displayName || b.username).toLowerCase();
    return nameA.localeCompare(nameB);
  });

  return { members };
}

/**
 * Sets or clears the current user's active character for a campaign using the
 * Supabase RPC set_active_campaign_character(p_campaign_id, p_character_id).
 */
export async function setActiveCampaignCharacterRpc(
  campaignId: string,
  characterId: string | null
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  if (!campaignId) {
    return { success: false, error: 'No active campaign selected.' };
  }

  const { data, error } = await supabase.rpc('set_active_campaign_character', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
  });

  if (error) {
    return { success: false, error: formatSupabaseError(error) };
  }

  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const rec = data as Record<string, unknown>;
    if (rec.success === false || rec.error) {
      return { success: false, error: String(rec.error || rec.message || 'Unable to set active character.') };
    }
  }

  return { success: true };
}

/**
 * Fetches the authenticated user's currently active character in the given campaign
 * from public.campaign_member_active_characters -> public.campaign_characters.
 */
export async function fetchMyActiveCampaignCharacter(
  campaignId: string,
  userId: string
): Promise<{ character: CampaignCharacterRecord | null; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { character: null, error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !userId) {
    return { character: null };
  }

  const { data: activeRow, error: activeErr } = await supabase
    .from('campaign_member_active_characters')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('user_id', userId)
    .maybeSingle();

  if (activeErr) {
    return { character: null, error: formatSupabaseError(activeErr) };
  }

  if (!activeRow || typeof activeRow !== 'object') {
    return { character: null };
  }

  const row = activeRow as Record<string, unknown>;
  const activeCharacterId =
    (typeof row.character_id === 'string' && row.character_id) ||
    (typeof row.active_character_id === 'string' && row.active_character_id) ||
    null;

  if (!activeCharacterId) {
    return { character: null };
  }

  const { data: charRow, error: charErr } = await supabase
    .from('campaign_characters')
    .select('*')
    .eq('id', activeCharacterId)
    .eq('campaign_id', campaignId)
    .maybeSingle();

  if (charErr) {
    return { character: null, error: formatSupabaseError(charErr) };
  }

  if (!charRow || typeof charRow !== 'object') {
    return { character: null };
  }

  return { character: mapCampaignCharacterRow(charRow as Record<string, unknown>) };
}

/**
 * Fetches campaign members with their profile details AND attaches each Player's active PC
 * (if one is set and readable under RLS) for the Your Crew popup.
 * GM entries keep their account profile (activeCharacter stays null).
 */
export async function fetchCampaignCrewWithActiveCharacters(
  campaignId: string
): Promise<{ members: CampaignMemberRecord[]; error?: string }> {
  const membersResult = await fetchCampaignMembersWithProfiles(campaignId);
  if (membersResult.error || membersResult.members.length === 0) {
    return membersResult;
  }

  if (!isSupabaseConfigured || !supabase) {
    return membersResult;
  }

  // Primary path: read-only crew summary RPC lets ALL campaign players see active PC display cards
  // strictly inside Your Crew without relaxing campaign_characters RLS or exposing character sheets.
  const { data: crewSummaryRows, error: crewSummaryErr } = await supabase.rpc(
    'get_campaign_crew_active_characters',
    { p_campaign_id: campaignId }
  );

  if (!crewSummaryErr && Array.isArray(crewSummaryRows)) {
    const summaryByUser: Record<string, CrewActiveCharacterSummary> = {};
    for (const raw of crewSummaryRows as Record<string, unknown>[]) {
      const uid = typeof raw.user_id === 'string' ? raw.user_id : '';
      const cid = typeof raw.character_id === 'string' ? raw.character_id : '';
      if (!uid || !cid) continue;
      summaryByUser[uid] = {
        characterId: cid,
        characterName: String(raw.character_name ?? 'Active Operative'),
        role: String(raw.role ?? 'Edgerunner'),
        handle: String(raw.handle ?? ''),
        portraitUrl: String(raw.portrait_url ?? ''),
        currentHp: typeof raw.current_hp === 'number' ? raw.current_hp : null,
        maxHp: typeof raw.max_hp === 'number' ? raw.max_hp : null,
      };
    }

    const enrichedMembers = membersResult.members.map((member) => {
      if (member.role !== 'player') {
        return { ...member, activeCharacter: null, activeCrewCharacter: null };
      }
      return {
        ...member,
        activeCrewCharacter: summaryByUser[member.userId] || null,
      };
    });

    return { members: enrichedMembers };
  }

  // Fallback path for environments before running weekly_update_migration.sql
  // Fetch active character links for members of this campaign
  const { data: activeRows, error: activeErr } = await supabase
    .from('campaign_member_active_characters')
    .select('*')
    .eq('campaign_id', campaignId);

  if (activeErr) {
    console.warn('[CampaignCharacterService] Active characters lookup warning:', activeErr.message);
    return membersResult;
  }

  const activeCharIdByUser: Record<string, string> = {};
  for (const raw of (activeRows ?? []) as Record<string, unknown>[]) {
    const uid = typeof raw.user_id === 'string' ? raw.user_id : '';
    const cid =
      (typeof raw.character_id === 'string' && raw.character_id) ||
      (typeof raw.active_character_id === 'string' && raw.active_character_id) ||
      '';
    if (uid && cid) {
      activeCharIdByUser[uid] = cid;
    }
  }

  // Only players replace their crew profile with their active PC (never GMs)
  const playerActiveCharIds = Array.from(
    new Set(
      membersResult.members
        .filter((m) => m.role === 'player' && activeCharIdByUser[m.userId])
        .map((m) => activeCharIdByUser[m.userId])
    )
  );

  if (playerActiveCharIds.length === 0) {
    return membersResult;
  }

  const { data: charRows, error: charErr } = await supabase
    .from('campaign_characters')
    .select('*')
    .eq('campaign_id', campaignId)
    .in('id', playerActiveCharIds);

  if (charErr) {
    console.warn('[CampaignCharacterService] Crew active PC fetch warning:', charErr.message);
    return membersResult;
  }

  const charactersById: Record<string, CampaignCharacterRecord> = {};
  for (const row of (charRows ?? []) as Record<string, unknown>[]) {
    const mapped = mapCampaignCharacterRow(row);
    if (mapped.id && mapped.characterType === 'pc') {
      charactersById[mapped.id] = mapped;
    }
  }

  const enrichedMembers = membersResult.members.map((member) => {
    if (member.role !== 'player') {
      return { ...member, activeCharacter: null };
    }
    const activeId = activeCharIdByUser[member.userId];
    return {
      ...member,
      activeCharacter: activeId ? charactersById[activeId] || null : null,
    };
  });

  return { members: enrichedMembers };
}

/**
 * Transfers character ownership / converts between PC and NPC via the secure
 * Supabase RPC transfer_campaign_character(p_campaign_id, p_character_id, p_target_user_id).
 * Supply targetUserId = player UUID to give an NPC to a player, or null to take a PC as an NPC.
 */
export async function transferCampaignCharacterRpc(
  campaignId: string,
  characterId: string,
  targetUserId: string | null
): Promise<{ success: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  if (!campaignId || !characterId) {
    return { success: false, error: 'Campaign or character identifier is missing.' };
  }

  const { error } = await supabase.rpc('transfer_campaign_character', {
    p_campaign_id: campaignId,
    p_character_id: characterId,
    p_target_user_id: targetUserId,
  });

  if (error) {
    return { success: false, error: formatSupabaseError(error) };
  }

  await invalidateCharacterCaches(campaignId, characterId);
  return { success: true };
}

/**
 * Fetches all characters (both PCs and NPCs) in a campaign for GM management screens.
 */
export async function fetchAllCampaignCharactersForGm(
  campaignId: string,
  gmUserIds?: string[]
): Promise<{ characters: CampaignCharacterRecord[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { characters: [], error: 'Supabase client is not configured.' };
  }
  if (!campaignId) {
    return { characters: [], error: 'No active campaign selected.' };
  }

  const { data, error } = await supabase
    .from('campaign_characters')
    .select('*')
    .eq('campaign_id', campaignId);

  if (error) {
    return { characters: [], error: formatSupabaseError(error) };
  }

  const gmSet = new Set(gmUserIds || []);
  const characters = ((data ?? []) as Record<string, unknown>[]).map((row) =>
    mapCampaignCharacterRow(row, gmSet)
  );

  characters.sort((a, b) => {
    if (a.characterType !== b.characterType) return a.characterType === 'pc' ? -1 : 1;
    return a.characterName.localeCompare(b.characterName);
  });

  return { characters };
}

export interface GmDashboardMemberSummary {
  userId: string;
  role: CampaignRole;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  joinedAt: string | null;
  ownedPcCount: number;
  activeCharacterId: string | null;
  activeCharacterName: string | null;
  activeCharacterType: CampaignCharacterType | null;
  activeCharacterRole: string | null;
  activeCharacterCash: number;
}

export interface GmDashboardNpcPreview {
  id: string;
  characterName: string;
  characterType: 'npc';
  role: string;
  roleRank: number;
  cash: number;
  currentHp: number;
  maxHp: number;
  updatedAt: string | null;
}

export interface GmDashboardActivityEntry {
  id: string;
  timestamp: string;
  type: string;
  title: string;
  detail: string;
  accent: string;
  routeTarget: string;
}

export interface GmDashboardSummaryPayload {
  counts: {
    players: number;
    pcs: number;
    npcs: number;
    activeCharacters: number;
    totalFactions: number;
    activeFactions: number;
    customFactions: number;
    pendingDowntime: number;
    unstabilizedInjured: number;
  };
  members: GmDashboardMemberSummary[];
  npcPreviews: GmDashboardNpcPreview[];
  recentActivity: GmDashboardActivityEntry[];
}

export interface GmCharacterSummaryItem {
  id: string;
  campaignId: string;
  ownerUserId: string;
  characterName: string;
  characterType: CampaignCharacterType;
  handle: string;
  role: string;
  roleAbilityRank: number;
  portraitUrl: string;
  currentHp: number;
  maxHp: number;
  cash: number;
  createdAt: string | null;
  updatedAt: string | null;
}

/**
 * Fetches lightweight GM Dashboard overview metrics, crew roster status, NPC previews,
 * and recent campaign activity in ONE RPC call without transferring full character_data JSONBs.
 */
export async function fetchGmDashboardSummaryRpc(
  campaignId: string
): Promise<{ summary?: GmDashboardSummaryPayload; rpcMissing?: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }
  if (!campaignId) {
    return { error: 'No active campaign selected.' };
  }

  const { data, error } = await supabase.rpc('get_gm_dashboard_summary', {
    p_campaign_id: campaignId,
  });

  if (error) {
    const lower = (error.message || '').toLowerCase();
    if (lower.includes('could not find the function')) {
      return { rpcMissing: true, error: error.message };
    }
    return { error: formatSupabaseError(error) };
  }

  const raw = (data ?? {}) as Record<string, unknown>;
  const countsRaw = (raw.counts ?? {}) as Record<string, unknown>;
  const membersRaw = Array.isArray(raw.members) ? (raw.members as Record<string, unknown>[]) : [];
  const npcRaw = Array.isArray(raw.npc_previews) ? (raw.npc_previews as Record<string, unknown>[]) : [];
  const actRaw = Array.isArray(raw.recent_activity) ? (raw.recent_activity as Record<string, unknown>[]) : [];

  return {
    summary: {
      counts: {
        players: Number(countsRaw.players ?? 0),
        pcs: Number(countsRaw.pcs ?? 0),
        npcs: Number(countsRaw.npcs ?? 0),
        activeCharacters: Number(countsRaw.active_characters ?? 0),
        totalFactions: Number(countsRaw.total_factions ?? 0),
        activeFactions: Number(countsRaw.active_factions ?? 0),
        customFactions: Number(countsRaw.custom_factions ?? 0),
        pendingDowntime: Number(countsRaw.pending_downtime ?? 0),
        unstabilizedInjured: Number(countsRaw.unstabilized_injured ?? 0),
      },
      members: membersRaw.map((m) => ({
        userId: String(m.user_id ?? ''),
        role: String(m.role ?? 'player').toLowerCase() === 'gm' ? 'gm' : 'player',
        username: String(m.username ?? 'Operative'),
        displayName: typeof m.display_name === 'string' ? m.display_name : null,
        avatarUrl: typeof m.avatar_url === 'string' ? m.avatar_url : null,
        joinedAt: typeof m.joined_at === 'string' ? m.joined_at : null,
        ownedPcCount: Number(m.owned_pc_count ?? 0),
        activeCharacterId: typeof m.active_character_id === 'string' ? m.active_character_id : null,
        activeCharacterName: typeof m.active_character_name === 'string' ? m.active_character_name : null,
        activeCharacterType:
          m.active_character_type === 'npc' || m.active_character_type === 'pc'
            ? m.active_character_type
            : null,
        activeCharacterRole: typeof m.active_character_role === 'string' ? m.active_character_role : null,
        activeCharacterCash: Number(m.active_character_cash ?? 0),
      })),
      npcPreviews: npcRaw.map((n) => ({
        id: String(n.id ?? ''),
        characterName: String(n.character_name ?? 'Unnamed NPC'),
        characterType: 'npc',
        role: String(n.role ?? 'NPC'),
        roleRank: Number(n.role_rank ?? 4),
        cash: Number(n.cash ?? 0),
        currentHp: Number(n.current_hp ?? 40),
        maxHp: Number(n.max_hp ?? 40),
        updatedAt: typeof n.updated_at === 'string' ? n.updated_at : null,
      })),
      recentActivity: actRaw.map((a) => ({
        id: String(a.id ?? ''),
        timestamp: String(a.timestamp ?? ''),
        type: String(a.type ?? 'character'),
        title: String(a.title ?? ''),
        detail: String(a.detail ?? ''),
        accent: String(a.accent ?? '#00f0ff'),
        routeTarget: String(a.routeTarget ?? 'home'),
      })),
    },
  };
}

/**
 * Fetches lightweight character summary cards for GM Roster without full JSONB payloads.
 */
export async function fetchGmCharacterSummariesRpc(
  campaignId: string
): Promise<{ summaries: GmCharacterSummaryItem[]; rpcMissing?: boolean; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { summaries: [], error: 'Supabase client is not configured.' };
  }
  const { data, error } = await supabase.rpc('get_gm_character_summaries', {
    p_campaign_id: campaignId,
  });
  if (error) {
    const lower = (error.message || '').toLowerCase();
    if (lower.includes('could not find the function')) {
      return { summaries: [], rpcMissing: true, error: error.message };
    }
    return { summaries: [], error: formatSupabaseError(error) };
  }
  const rows = Array.isArray((data as Record<string, unknown>)?.characters)
    ? ((data as Record<string, unknown>).characters as Record<string, unknown>[])
    : [];
  return {
    summaries: rows.map((r) => ({
      id: String(r.id ?? ''),
      campaignId: String(r.campaign_id ?? campaignId),
      ownerUserId: String(r.owner_user_id ?? ''),
      characterName: String(r.character_name ?? 'Unnamed Operative'),
      characterType: String(r.character_type ?? 'pc').toLowerCase() === 'npc' ? 'npc' : 'pc',
      handle: String(r.handle ?? ''),
      role: String(r.role ?? 'Edgerunner'),
      roleAbilityRank: Number(r.role_ability_rank ?? 4),
      portraitUrl: String(r.portrait_url ?? ''),
      currentHp: Number(r.current_hp ?? 40),
      maxHp: Number(r.max_hp ?? 40),
      cash: Number(r.cash ?? 0),
      createdAt: typeof r.created_at === 'string' ? r.created_at : null,
      updatedAt: typeof r.updated_at === 'string' ? r.updated_at : null,
    })),
  };
}

/**
 * Fetches a single full character record on demand when inspecting/opening one character.
 */
export async function fetchCampaignCharacterById(
  campaignId: string,
  characterId: string,
  gmUserIds?: string[]
): Promise<{ character?: CampaignCharacterRecord; error?: string }> {
  if (!isSupabaseConfigured || !supabase || !campaignId || !characterId) {
    return { error: 'Campaign or character identifier is missing.' };
  }
  const { data, error } = await supabase
    .from('campaign_characters')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('id', characterId)
    .maybeSingle();

  if (error) {
    return { error: formatSupabaseError(error) };
  }
  if (!data || typeof data !== 'object') {
    return { error: 'Character record not found.' };
  }
  return { character: mapCampaignCharacterRow(data as Record<string, unknown>, new Set(gmUserIds || [])) };
}
