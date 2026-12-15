import { supabase, isSupabaseConfigured } from '../supabaseClient';
import {
  CampaignEdition,
  CampaignRole,
  CampaignSummary,
  CreateCampaignResult,
  JoinCampaignResult,
} from '../../frontend/types/campaign';
import { normalizeCampaignEdition } from '../../frontend/utils/campaignEdition';

function normalizeRole(rawRole: unknown): CampaignRole {
  return String(rawRole ?? '').trim().toLowerCase() === 'gm' ? 'gm' : 'player';
}

function mapCampaignRow(
  campaignRow: Record<string, unknown>,
  role: CampaignRole,
  joinedAt: string | null = null,
  gmName: string | null = null
): CampaignSummary {
  return {
    id: String(campaignRow.id ?? ''),
    name: String(campaignRow.name ?? 'Untitled Campaign'),
    description:
      typeof campaignRow.description === 'string' && campaignRow.description.trim()
        ? campaignRow.description
        : null,
    edition: normalizeCampaignEdition(campaignRow.campaign_edition),
    joinCode:
      typeof campaignRow.join_code === 'string'
        ? campaignRow.join_code
        : typeof campaignRow.invite_code === 'string'
        ? campaignRow.invite_code
        : typeof campaignRow.code === 'string'
        ? campaignRow.code
        : null,
    createdAt:
      typeof campaignRow.created_at === 'string' ? campaignRow.created_at : null,
    createdBy:
      typeof campaignRow.created_by === 'string'
        ? campaignRow.created_by
        : typeof campaignRow.gm_id === 'string'
        ? campaignRow.gm_id
        : typeof campaignRow.owner_id === 'string'
        ? campaignRow.owner_id
        : null,
    gmName,
    role,
    joinedAt,
  };
}

/**
 * Fetches the authenticated user's display name or username from public.profiles.
 */
export async function fetchUserDisplayName(userId: string): Promise<string | null> {
  if (!isSupabaseConfigured || !supabase) return null;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('display_name, username')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.warn('[CampaignService] Profile display name query failed:', error.message);
      return null;
    }

    if (data) {
      const record = data as Record<string, unknown>;
      const displayName =
        typeof record.display_name === 'string' ? record.display_name.trim() : '';
      const username =
        typeof record.username === 'string' ? record.username.trim() : '';
      return displayName || username || null;
    }
  } catch (err) {
    console.warn('[CampaignService] Profile lookup warning:', err);
  }

  return null;
}

/**
 * Looks up display_name/username for a list of user UUIDs from public.profiles.
 */
async function fetchProfileNamesByIds(userIds: string[]): Promise<Record<string, string>> {
  const map: Record<string, string> = {};
  if (!isSupabaseConfigured || !supabase || userIds.length === 0) return map;

  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  if (uniqueIds.length === 0) return map;

  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, username')
      .in('id', uniqueIds);

    if (error) {
      console.warn('[CampaignService] Batch profile query failed:', error.message);
      return map;
    }

    if (Array.isArray(data)) {
      for (const row of data as Record<string, unknown>[]) {
        const id = typeof row.id === 'string' ? row.id : '';
        const name =
          (typeof row.display_name === 'string' && row.display_name.trim()) ||
          (typeof row.username === 'string' && row.username.trim()) ||
          '';
        if (id && name) map[id] = name;
      }
      return map;
    }
  } catch (err) {
    console.warn('[CampaignService] Batch profile lookup warning:', err);
  }

  return map;
}

/**
 * Loads all campaigns the authenticated user belongs to via campaign_members.
 * RLS ensures users only read their authorized memberships and campaigns.
 */
export async function fetchUserCampaigns(
  userId: string,
  currentUsername?: string
): Promise<{ campaigns: CampaignSummary[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return {
      campaigns: [],
      error: 'Supabase is not configured. Check your environment variables.',
    };
  }

  try {
    // Primary query: join campaign_members -> campaigns
    const { data, error } = await supabase
      .from('campaign_members')
      .select('*, campaigns(*)')
      .eq('user_id', userId);

    let memberRows: Record<string, unknown>[] = [];
    let campaignsById: Record<string, Record<string, unknown>> = {};

    if (!error && Array.isArray(data)) {
      memberRows = data as Record<string, unknown>[];
      for (const row of memberRows) {
        const embedded = Array.isArray(row.campaigns)
          ? (row.campaigns[0] as Record<string, unknown> | undefined)
          : (row.campaigns as Record<string, unknown> | null | undefined);
        if (embedded && typeof embedded.id === 'string') {
          campaignsById[embedded.id] = embedded;
        }
      }
    } else {
      // Fallback: two-step query in case relationship embedding is unavailable
      const membersRes = await supabase
        .from('campaign_members')
        .select('*')
        .eq('user_id', userId);

      if (membersRes.error) {
        return { campaigns: [], error: membersRes.error.message };
      }

      memberRows = (membersRes.data ?? []) as Record<string, unknown>[];
      const campaignIds = memberRows
        .map((r) => (typeof r.campaign_id === 'string' ? r.campaign_id : ''))
        .filter(Boolean);

      if (campaignIds.length > 0) {
        const campaignsRes = await supabase
          .from('campaigns')
          .select('*')
          .in('id', campaignIds);

        if (campaignsRes.error) {
          return { campaigns: [], error: campaignsRes.error.message };
        }

        for (const c of (campaignsRes.data ?? []) as Record<string, unknown>[]) {
          if (typeof c.id === 'string') {
            campaignsById[c.id] = c;
          }
        }
      }
    }

    // If any memberRows didn't include embedded campaigns (e.g., partial RLS or null), fetch missing
    const missingCampaignIds = memberRows
      .map((r) => (typeof r.campaign_id === 'string' ? r.campaign_id : ''))
      .filter((id) => id && !campaignsById[id]);

    if (missingCampaignIds.length > 0) {
      const missingRes = await supabase
        .from('campaigns')
        .select('*')
        .in('id', missingCampaignIds);

      if (!missingRes.error && Array.isArray(missingRes.data)) {
        for (const c of missingRes.data as Record<string, unknown>[]) {
          if (typeof c.id === 'string') {
            campaignsById[c.id] = c;
          }
        }
      }
    }

    // Collect creator/GM user IDs to resolve GM display names
    const gmIdByCampaign: Record<string, string> = {};
    const creatorIdsToFetch: string[] = [];

    for (const row of memberRows) {
      const cid = typeof row.campaign_id === 'string' ? row.campaign_id : '';
      const camp = campaignsById[cid];
      if (!camp) continue;

      const creatorId =
        (typeof camp.created_by === 'string' && camp.created_by) ||
        (typeof camp.gm_id === 'string' && camp.gm_id) ||
        (typeof camp.owner_id === 'string' && camp.owner_id) ||
        '';

      if (creatorId) {
        gmIdByCampaign[cid] = creatorId;
        creatorIdsToFetch.push(creatorId);
      } else if (normalizeRole(row.role) === 'gm') {
        gmIdByCampaign[cid] = userId;
      }
    }

    // Also attempt to resolve GM user IDs from campaign_members if creator column wasn't present
    const campaignsWithoutGm = Object.keys(campaignsById).filter(
      (cid) => !gmIdByCampaign[cid]
    );
    if (campaignsWithoutGm.length > 0) {
      try {
        const gmMembersRes = await supabase
          .from('campaign_members')
          .select('campaign_id, user_id')
          .in('campaign_id', campaignsWithoutGm)
          .eq('role', 'gm');

        if (!gmMembersRes.error && Array.isArray(gmMembersRes.data)) {
          for (const gmRow of gmMembersRes.data as Record<string, unknown>[]) {
            const cid = typeof gmRow.campaign_id === 'string' ? gmRow.campaign_id : '';
            const uid = typeof gmRow.user_id === 'string' ? gmRow.user_id : '';
            if (cid && uid) {
              gmIdByCampaign[cid] = uid;
              creatorIdsToFetch.push(uid);
            }
          }
        }
      } catch {
        // Optional enrichment; ignore if restricted by RLS
      }
    }

    const profileMap = await fetchProfileNamesByIds(creatorIdsToFetch);

    const summaries: CampaignSummary[] = [];
    const seenIds = new Set<string>();

    for (const row of memberRows) {
      const cid = typeof row.campaign_id === 'string' ? row.campaign_id : '';
      if (!cid || seenIds.has(cid)) continue;

      const camp = campaignsById[cid];
      if (!camp) continue;

      seenIds.add(cid);
      const role = normalizeRole(row.role);
      const joinedAt =
        typeof row.joined_at === 'string'
          ? row.joined_at
          : typeof row.created_at === 'string'
          ? row.created_at
          : null;

      const gmUid = gmIdByCampaign[cid];
      const gmName =
        (gmUid && profileMap[gmUid]) ||
        (role === 'gm' && currentUsername ? currentUsername : null);

      summaries.push(mapCampaignRow(camp, role, joinedAt, gmName));
    }

    // Sort newest first by createdAt or joinedAt
    summaries.sort((a, b) => {
      const timeA = Date.parse(a.createdAt || a.joinedAt || '') || 0;
      const timeB = Date.parse(b.createdAt || b.joinedAt || '') || 0;
      return timeB - timeA;
    });

    return { campaigns: summaries };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : 'Failed to retrieve campaign records.';
    return { campaigns: [], error: message };
  }
}

/**
 * Calls Supabase RPC create_campaign(p_name, p_description) and returns the created campaign details.
 */
export async function createCampaignRpc(
  name: string,
  description: string,
  creatorName?: string,
  edition: CampaignEdition = 'cyberpunk_red_2040s'
): Promise<CreateCampaignResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }

  const trimmedName = name.trim();
  if (!trimmedName) {
    return { error: 'Campaign name is required.' };
  }

  const trimmedDesc = description.trim();

  const { data, error } = await supabase.rpc('create_campaign', {
    p_name: trimmedName,
    p_description: trimmedDesc,
  });

  if (error) {
    return { error: error.message || 'Failed to create campaign.' };
  }

  // Parse various possible RPC return shapes (row, array of 1 row, JSON object, or UUID string)
  let rawRecord: Record<string, unknown> | null = null;
  let campaignId: string | null = null;

  if (typeof data === 'string') {
    campaignId = data;
  } else if (Array.isArray(data) && data.length > 0 && typeof data[0] === 'object' && data[0] !== null) {
    rawRecord = data[0] as Record<string, unknown>;
  } else if (data && typeof data === 'object') {
    rawRecord = data as Record<string, unknown>;
  }

  if (rawRecord) {
    campaignId =
      (typeof rawRecord.id === 'string' && rawRecord.id) ||
      (typeof rawRecord.campaign_id === 'string' && rawRecord.campaign_id) ||
      null;
  }

  // If we don't already have the join code in the RPC response, fetch the campaign row directly
  const hasJoinCode =
    rawRecord &&
    (typeof rawRecord.join_code === 'string' ||
      typeof rawRecord.invite_code === 'string' ||
      typeof rawRecord.code === 'string');

  if (campaignId && (!rawRecord || !hasJoinCode)) {
    const { data: fetchedCampaign } = await supabase
      .from('campaigns')
      .select('*')
      .eq('id', campaignId)
      .maybeSingle();

    if (fetchedCampaign && typeof fetchedCampaign === 'object') {
      rawRecord = {
        ...(rawRecord || {}),
        ...(fetchedCampaign as Record<string, unknown>),
      };
    }
  }

  if (!rawRecord) {
    return {
      error: 'Campaign created, but details could not be retrieved. Try refreshing the dashboard.',
    };
  }

  const finalCampaignId = campaignId || String(rawRecord.id || '');
  const normalizedEdition = normalizeCampaignEdition(edition);

  if (finalCampaignId && normalizedEdition === 'cyberpunk_edgerunners_2070s') {
    const editionRes = await gmSetCampaignEditionRpc(finalCampaignId, normalizedEdition);
    if (editionRes.success) {
      rawRecord = { ...rawRecord, campaign_edition: normalizedEdition };
    }
  }

  return {
    campaign: mapCampaignRow(
      {
        ...rawRecord,
        id: finalCampaignId,
        name: rawRecord.name ?? trimmedName,
        description: rawRecord.description ?? (trimmedDesc || null),
        campaign_edition: rawRecord.campaign_edition ?? normalizedEdition,
      },
      'gm',
      new Date().toISOString(),
      creatorName || null
    ),
  };
}

export async function gmSetCampaignEditionRpc(
  campaignId: string,
  edition: CampaignEdition
): Promise<{ success: boolean; edition?: CampaignEdition; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }
  const normalized = normalizeCampaignEdition(edition);
  const { data, error } = await supabase.rpc('gm_set_campaign_edition', {
    p_campaign_id: campaignId,
    p_edition: normalized,
  });

  if (error) {
    return { success: false, error: error.message || 'Failed to switch campaign edition.' };
  }
  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    edition: normalizeCampaignEdition(rec.campaign_edition ?? normalized),
  };
}

/**
 * Calls Supabase RPC join_campaign_by_code(p_join_code).
 * Role assignment ('player') is handled strictly on the database side.
 */
export async function joinCampaignByCodeRpc(
  joinCode: string
): Promise<JoinCampaignResult> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const cleanCode = joinCode.trim();
  if (!cleanCode) {
    return { success: false, error: 'Please enter a campaign invitation code.' };
  }

  const { data, error } = await supabase.rpc('join_campaign_by_code', {
    p_join_code: cleanCode,
  });

  if (error) {
    const msg = (error.message || '').toLowerCase();
    const code = error.code || '';

    if (
      code === '23505' ||
      msg.includes('already') ||
      msg.includes('duplicate') ||
      msg.includes('unique constraint') ||
      msg.includes('member')
    ) {
      return {
        success: false,
        alreadyMember: true,
        error: 'You are already a member of this campaign.',
      };
    }

    if (
      code === 'P0002' ||
      msg.includes('invalid') ||
      msg.includes('not found') ||
      msg.includes('no campaign') ||
      msg.includes('does not exist')
    ) {
      return {
        success: false,
        error: 'Invalid invitation code. No matching campaign was found.',
      };
    }

    return {
      success: false,
      error: error.message || 'Unable to join campaign with that code.',
    };
  }

  // Check if the RPC returned a structured error/status JSON object
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const record = data as Record<string, unknown>;
    if (record.success === false || record.error) {
      const errText = String(record.error || record.message || 'Unable to join campaign.');
      const lower = errText.toLowerCase();
      if (lower.includes('already')) {
        return {
          success: false,
          alreadyMember: true,
          error: 'You are already a member of this campaign.',
        };
      }
      return { success: false, error: errText };
    }

    const cid =
      (typeof record.campaign_id === 'string' && record.campaign_id) ||
      (typeof record.id === 'string' && record.id) ||
      undefined;
    return { success: true, campaignId: cid };
  }

  if (typeof data === 'string') {
    return { success: true, campaignId: data };
  }

  return { success: true };
}

export async function updateCampaignSettingsRpc(params: {
  campaignId: string;
  name: string;
  description: string;
  regenerateJoinCode?: boolean;
}): Promise<{
  success: boolean;
  name?: string;
  description?: string | null;
  joinCode?: string | null;
  error?: string;
}> {
  if (!isSupabaseConfigured || !supabase) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data, error } = await supabase.rpc('update_campaign_settings', {
    p_campaign_id: params.campaignId,
    p_name: params.name,
    p_description: params.description,
    p_regenerate_join_code: Boolean(params.regenerateJoinCode),
  });

  if (error) {
    return { success: false, error: error.message || 'Failed to update campaign settings.' };
  }

  const rec = (data ?? {}) as Record<string, unknown>;
  return {
    success: true,
    name: typeof rec.name === 'string' ? rec.name : params.name,
    description: typeof rec.description === 'string' ? rec.description : null,
    joinCode: typeof rec.join_code === 'string' ? rec.join_code : undefined,
  };
}
