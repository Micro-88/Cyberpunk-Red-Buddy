import { supabase, supabaseUrl, supabaseAnonKey, isSupabaseConfigured } from '../supabaseClient';
import {
  CampaignMapDrawingRecord,
  CampaignMapGigParticipantRecord,
  CampaignMapLayerRecord,
  CampaignMapPoiAdditionalData,
  CampaignMapPoiRecord,
  CampaignMapRecord,
  CampaignMapType,
  MapDrawingData,
  MapDrawingStyle,
  MapDrawingType,
  MapLayerTypeKey,
  MapPoiCategory,
  MapProcessingStatus,
} from '../../frontend/types/map';

export const MAX_CUSTOM_MAP_FILE_BYTES = 50 * 1024 * 1024; // 50 MB (matches storage bucket)
export const MIN_MAP_IMAGE_DIMENSION = 256;
export const MAX_MAP_IMAGE_DIMENSION = 24000;
export const ALLOWED_MAP_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

function formatMapError(error: { code?: string; message?: string } | null | undefined, fallback: string): string {
  const msg = error?.message || fallback;
  const lower = msg.toLowerCase();
  if (error?.code === '42501' || lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Permission denied by campaign map security policy (RLS).';
  }
  if (lower.includes('could not find the table') || lower.includes('could not find the function')) {
    return 'Campaign map database tables are not installed yet. Apply supabase/migrations/20261222000000_baseline.sql in Supabase SQL Editor.';
  }
  return msg;
}

function asRecord(val: unknown): Record<string, unknown> {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as Record<string, unknown>) : {};
}

function mapCampaignMapRow(row: Record<string, unknown>): CampaignMapRecord {
  const statusRaw = String(row.processing_status ?? 'PENDING').toUpperCase();
  const processingStatus: MapProcessingStatus =
    statusRaw === 'READY' || statusRaw === 'PROCESSING' || statusRaw === 'FAILED'
      ? statusRaw
      : 'PENDING';

  const typeRaw = String(row.map_type ?? 'custom').toLowerCase();
  const mapType: CampaignMapType = typeRaw === 'default' ? 'default' : 'custom';

  const fmtRaw = String(row.tile_format ?? 'webp').toLowerCase();
  const tileFormat = fmtRaw === 'png' || fmtRaw === 'jpg' ? fmtRaw : 'webp';

  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    defaultMapId: typeof row.default_map_id === 'string' ? row.default_map_id : null,
    mapName: String(row.map_name ?? 'Untitled Map'),
    description: String(row.description ?? ''),
    mapType,
    originalImagePath: typeof row.original_image_path === 'string' ? row.original_image_path : null,
    tileStoragePath: typeof row.tile_storage_path === 'string' ? row.tile_storage_path : null,
    imageWidth: Number(row.image_width ?? 0),
    imageHeight: Number(row.image_height ?? 0),
    tileSize: Number(row.tile_size ?? 512),
    maxZoomLevel: Number(row.max_zoom_level ?? 0),
    tileFormat,
    processingStatus,
    processingProgress: Number(row.processing_progress ?? 0),
    processingError: typeof row.processing_error === 'string' ? row.processing_error : null,
    processingJobId: typeof row.processing_job_id === 'string' ? row.processing_job_id : null,
    processingStartedAt: typeof row.processing_started_at === 'string' ? row.processing_started_at : null,
    isActiveDefault: Boolean(row.is_active_default),
    createdBy: typeof row.created_by === 'string' ? row.created_by : null,
    createdAt: typeof row.created_at === 'string' ? row.created_at : null,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

function mapLayerRow(row: Record<string, unknown>): CampaignMapLayerRecord {
  const lt = String(row.layer_type ?? 'custom') as MapLayerTypeKey;
  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    mapId: String(row.map_id ?? ''),
    layerName: String(row.layer_name ?? 'Layer'),
    layerType: lt,
    isVisibleToPlayers: Boolean(row.is_visible_to_players ?? true),
    isEnabled: Boolean(row.is_enabled ?? true),
    displayOrder: Number(row.display_order ?? 0),
    createdAt: typeof row.created_at === 'string' ? row.created_at : null,
  };
}

function mapPoiRow(row: Record<string, unknown>): CampaignMapPoiRecord {
  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    mapId: String(row.map_id ?? ''),
    layerId: typeof row.layer_id === 'string' ? row.layer_id : null,
    name: String(row.name ?? 'Point of Interest'),
    description: String(row.description ?? ''),
    category: (String(row.category ?? 'rp_location') as MapPoiCategory),
    icon: String(row.icon ?? 'pin'),
    xCoordinate: Math.min(1, Math.max(0, Number(row.x_coordinate ?? 0.5))),
    yCoordinate: Math.min(1, Math.max(0, Number(row.y_coordinate ?? 0.5))),
    isVisibleToPlayers: Boolean(row.is_visible_to_players ?? true),
    gmNotes: String(row.gm_notes ?? ''),
    linkedMissionId: typeof row.linked_mission_id === 'string' ? row.linked_mission_id : null,
    linkedFactionId: typeof row.linked_faction_id === 'string' ? row.linked_faction_id : null,
    imageUrl: typeof row.image_url === 'string' && row.image_url.trim() ? row.image_url : null,
    additionalData: asRecord(row.additional_data) as CampaignMapPoiAdditionalData,
    createdBy: typeof row.created_by === 'string' ? row.created_by : null,
    createdAt: typeof row.created_at === 'string' ? row.created_at : null,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

function mapDrawingRow(row: Record<string, unknown>): CampaignMapDrawingRecord {
  const rawStyle = asRecord(row.style_data);
  const styleData: MapDrawingStyle = {
    color: typeof rawStyle.color === 'string' ? rawStyle.color : '#ff003c',
    strokeWidth: Number(rawStyle.strokeWidth ?? 3),
    fillColor: typeof rawStyle.fillColor === 'string' ? rawStyle.fillColor : undefined,
    fillOpacity: typeof rawStyle.fillOpacity === 'number' ? rawStyle.fillOpacity : undefined,
    fontSize: typeof rawStyle.fontSize === 'number' ? rawStyle.fontSize : undefined,
    dashed: Boolean(rawStyle.dashed),
  };

  return {
    id: String(row.id ?? ''),
    campaignId: String(row.campaign_id ?? ''),
    mapId: String(row.map_id ?? ''),
    layerId: typeof row.layer_id === 'string' ? row.layer_id : null,
    drawingType: (String(row.drawing_type ?? 'line') as MapDrawingType),
    drawingData: asRecord(row.drawing_data) as MapDrawingData,
    styleData,
    layerName: String(row.layer_name ?? 'Drawings'),
    description: String(row.description ?? ''),
    isVisibleToPlayers: Boolean(row.is_visible_to_players ?? true),
    createdBy: typeof row.created_by === 'string' ? row.created_by : null,
    createdAt: typeof row.created_at === 'string' ? row.created_at : null,
    updatedAt: typeof row.updated_at === 'string' ? row.updated_at : null,
  };
}

export function getMapTileBaseUrl(tileStoragePath: string): string {
  if (tileStoragePath.startsWith('local:')) {
    return tileStoragePath;
  }
  const cleanPrefix = tileStoragePath.replace(/^\/+|\/+$/g, '');
  if (!supabase) return '';
  const { data } = supabase.storage.from('map-tiles').getPublicUrl(`${cleanPrefix}/`);
  return data.publicUrl.replace(/\/+$/, '');
}

export async function validateMapImageFile(
  file: File
): Promise<{ valid: boolean; width: number; height: number; ext: 'png' | 'jpg' | 'webp'; error?: string }> {
  const mime = file.type.toLowerCase();
  if (!ALLOWED_MAP_MIME_TYPES.has(mime)) {
    return {
      valid: false,
      width: 0,
      height: 0,
      ext: 'png',
      error: 'Unsupported file format. Upload a PNG, JPG/JPEG, or WebP map image.',
    };
  }
  if (file.size <= 0) {
    return { valid: false, width: 0, height: 0, ext: 'png', error: 'Selected image file is empty.' };
  }
  if (file.size > MAX_CUSTOM_MAP_FILE_BYTES) {
    return {
      valid: false,
      width: 0,
      height: 0,
      ext: 'png',
      error: `Image size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the 50 MB upload limit.`,
    };
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const dims = await new Promise<{ width: number; height: number }>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
      img.onerror = () => reject(new Error('Could not decode the selected image file.'));
      img.src = objectUrl;
    });

    if (dims.width < MIN_MAP_IMAGE_DIMENSION || dims.height < MIN_MAP_IMAGE_DIMENSION) {
      return {
        valid: false,
        width: dims.width,
        height: dims.height,
        ext: 'png',
        error: `Image resolution (${dims.width}x${dims.height}) is too small. Minimum size is ${MIN_MAP_IMAGE_DIMENSION}x${MIN_MAP_IMAGE_DIMENSION}.`,
      };
    }

    if (dims.width > MAX_MAP_IMAGE_DIMENSION || dims.height > MAX_MAP_IMAGE_DIMENSION) {
      return {
        valid: false,
        width: dims.width,
        height: dims.height,
        ext: 'png',
        error: `Image dimensions (${dims.width}x${dims.height}) exceed the ${MAX_MAP_IMAGE_DIMENSION}px safety limit.`,
      };
    }

    const ext: 'png' | 'jpg' | 'webp' =
      mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';

    return { valid: true, width: dims.width, height: dims.height, ext };
  } catch (err) {
    return {
      valid: false,
      width: 0,
      height: 0,
      ext: 'png',
      error: err instanceof Error ? err.message : 'Unable to validate image dimensions.',
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function ensureAndFetchCampaignMaps(
  campaignId: string
): Promise<{ maps: CampaignMapRecord[]; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { maps: [], error: 'Supabase client is not configured.' };
  }
  if (!campaignId) return { maps: [] };

  const { error: ensureErr } = await supabase.rpc('ensure_campaign_default_map', {
    p_campaign_id: campaignId,
  });
  if (ensureErr) {
    return { maps: [], error: formatMapError(ensureErr, 'Unable to initialize campaign maps.') };
  }

  const { data, error } = await supabase
    .from('campaign_maps')
    .select('*')
    .eq('campaign_id', campaignId)
    .order('map_type', { ascending: true }) // 'custom' vs 'default' sorted below
    .order('created_at', { ascending: true });

  if (error) {
    return { maps: [], error: formatMapError(error, 'Unable to fetch campaign maps.') };
  }

  const mapped = ((data ?? []) as Record<string, unknown>[])
    .map(mapCampaignMapRow)
    .sort((a, b) => {
      if (a.mapType !== b.mapType) return a.mapType === 'default' ? -1 : 1;
      return a.mapName.localeCompare(b.mapName);
    });

  return { maps: mapped };
}

export async function fetchCampaignMapStatus(
  campaignId: string,
  mapId: string
): Promise<{ map?: CampaignMapRecord; error?: string }> {
  if (!supabase || !campaignId || !mapId) return {};
  const { data, error } = await supabase
    .from('campaign_maps')
    .select('*')
    .eq('campaign_id', campaignId)
    .eq('id', mapId)
    .maybeSingle();

  if (error) return { error: formatMapError(error, 'Failed checking map processing status.') };
  if (!data) return {};
  return { map: mapCampaignMapRow(data as Record<string, unknown>) };
}

async function uploadFileWithProgressToSignedUrl(
  signedUrl: string,
  file: File,
  onProgress?: (pct: number) => void
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PUT', signedUrl, true);
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('x-upsert', 'true');
    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && onProgress) {
        onProgress(Math.min(100, Math.round((evt.loaded / evt.total) * 100)));
      }
    };
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (onProgress) onProgress(100);
        resolve();
      } else {
        reject(new Error(`Storage upload failed (${xhr.status}): ${xhr.responseText || xhr.statusText}`));
      }
    };
    xhr.onerror = () => reject(new Error('Network error while uploading map image.'));
    xhr.send(file);
  });
}

export async function triggerMapProcessingJob(
  campaignId: string,
  mapId: string
): Promise<{ success: boolean; error?: string }> {
  if (!supabase || !supabaseUrl || !supabaseAnonKey) {
    return { success: false, error: 'Supabase client is not configured.' };
  }

  const { data: sessionData, error: sessionErr } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (sessionErr || !accessToken) {
    return {
      success: false,
      error: 'Authentication session expired. Please sign out and sign back in before uploading a map.',
    };
  }

  // Try canonical slug first, then fall back to Supabase Dashboard's default `hyper-handler` slug
  // when `process-campaign-map` fails CORS/404 lookup.
  const candidateSlugs = ['process-campaign-map', 'hyper-handler'];
  let lastError = 'Failed invoking map processing Edge Function.';

  for (let i = 0; i < candidateSlugs.length; i += 1) {
    const slug = candidateSlugs[i];
    const hasNext = i < candidateSlugs.length - 1;
    const endpoint = `${supabaseUrl}/functions/v1/${slug}`;

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: supabaseAnonKey,
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ campaignId, mapId }),
      });

      const rawText = await res.text();
      let parsedBody: Record<string, unknown> = {};
      try {
        parsedBody = asRecord(JSON.parse(rawText));
      } catch {
        parsedBody = {};
      }

      if (res.ok) {
        if (parsedBody.error) {
          return { success: false, error: String(parsedBody.error) };
        }
        return { success: true };
      }

      const serverMsg =
        typeof parsedBody.error === 'string'
          ? parsedBody.error
          : typeof parsedBody.message === 'string'
          ? parsedBody.message
          : rawText.trim();

      if (res.status === 404 && hasNext) {
        lastError = serverMsg || `Edge Function '${slug}' returned HTTP 404.`;
        continue;
      }

      if (res.status === 404) {
        return {
          success: false,
          error:
            "Edge Function 'process-campaign-map' (or 'hyper-handler') was not found on your Supabase project (HTTP 404).",
        };
      }
      if (res.status === 401) {
        return {
          success: false,
          error:
            serverMsg ||
            `Edge Function '${slug}' rejected authorization (HTTP 401). Make sure 'Enforce JWT Verification' is OFF on the Edge Function.`,
        };
      }
      return {
        success: false,
        error: serverMsg || `Map processing Edge Function '${slug}' failed (HTTP ${res.status}).`,
      };
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err);
      lastError = `Could not reach Edge Function '${slug}' (${errMsg}).`;
      if (hasNext) {
        continue;
      }
    }
  }

  return {
    success: false,
    error: `${lastError} Verify the Edge Function is deployed on Supabase with 'Enforce JWT Verification' OFF and secrets GITHUB_PAT, GITHUB_REPOSITORY, and GITHUB_REF configured.`,
  };
}

export async function uploadAndProcessCustomMap(params: {
  campaignId: string;
  userId: string;
  mapName: string;
  description: string;
  file: File;
  replaceMapId?: string;
  onUploadProgress?: (pct: number) => void;
}): Promise<{ map?: CampaignMapRecord; dispatchWarning?: string; error?: string }> {
  if (!isSupabaseConfigured || !supabase) {
    return { error: 'Supabase client is not configured.' };
  }

  const validation = await validateMapImageFile(params.file);
  if (!validation.valid) {
    return { error: validation.error || 'Invalid map image.' };
  }

  const cleanName = params.mapName.trim();
  if (!cleanName) {
    return { error: 'Map name is required.' };
  }

  let mapRow: CampaignMapRecord;

  if (params.replaceMapId) {
    const { data: existing, error: exErr } = await supabase
      .from('campaign_maps')
      .select('*')
      .eq('id', params.replaceMapId)
      .eq('campaign_id', params.campaignId)
      .single();

    if (exErr || !existing) {
      return { error: formatMapError(exErr, 'Map to replace was not found.') };
    }
    if (existing.processing_status === 'PROCESSING') {
      return { error: 'This map is already being processed. Wait until it finishes before replacing.' };
    }
    if (existing.map_type !== 'custom') {
      return { error: 'The shared Night City 2045 default map cannot be overwritten.' };
    }

    const { data: updated, error: updErr } = await supabase
      .from('campaign_maps')
      .update({
        map_name: cleanName,
        description: params.description.trim(),
        image_width: validation.width,
        image_height: validation.height,
        processing_status: 'PENDING',
        processing_progress: 0,
        processing_error: null,
      })
      .eq('id', params.replaceMapId)
      .eq('campaign_id', params.campaignId)
      .select('*')
      .single();

    if (updErr || !updated) {
      return { error: formatMapError(updErr, 'Failed updating custom map metadata.') };
    }
    mapRow = mapCampaignMapRow(updated as Record<string, unknown>);
  } else {
    const { data: inserted, error: insErr } = await supabase
      .from('campaign_maps')
      .insert({
        campaign_id: params.campaignId,
        default_map_id: null,
        map_name: cleanName,
        description: params.description.trim(),
        map_type: 'custom',
        image_width: validation.width,
        image_height: validation.height,
        tile_size: 512,
        tile_format: 'webp',
        processing_status: 'PENDING',
        processing_progress: 0,
        created_by: params.userId,
      })
      .select('*')
      .single();

    if (insErr || !inserted) {
      return { error: formatMapError(insErr, 'Failed creating custom map record.') };
    }
    mapRow = mapCampaignMapRow(inserted as Record<string, unknown>);

    await supabase.rpc('ensure_custom_map_default_layers', {
      p_campaign_id: params.campaignId,
      p_map_id: mapRow.id,
    });
  }

  const originalPath = `campaigns/${params.campaignId}/maps/${mapRow.id}/original.${validation.ext}`;

  const { data: signedData, error: signErr } = await supabase.storage
    .from('map-originals')
    .createSignedUploadUrl(originalPath, { upsert: true });

  if (signErr || !signedData?.signedUrl) {
    // Fallback to standard SDK upload if signed URL creation unavailable
    const { error: directErr } = await supabase.storage
      .from('map-originals')
      .upload(originalPath, params.file, { upsert: true, contentType: params.file.type });

    if (directErr) {
      await supabase
        .from('campaign_maps')
        .update({ processing_status: 'FAILED', processing_error: directErr.message })
        .eq('id', mapRow.id);
      return { error: `Failed uploading original map: ${directErr.message}` };
    }
    params.onUploadProgress?.(100);
  } else {
    try {
      await uploadFileWithProgressToSignedUrl(
        signedData.signedUrl,
        params.file,
        params.onUploadProgress
      );
    } catch (uploadErr) {
      const msg = uploadErr instanceof Error ? uploadErr.message : 'Upload failed.';
      await supabase
        .from('campaign_maps')
        .update({ processing_status: 'FAILED', processing_error: msg })
        .eq('id', mapRow.id);
      return { error: msg };
    }
  }

  const { data: withOrig, error: pathErr } = await supabase
    .from('campaign_maps')
    .update({
      original_image_path: originalPath,
      processing_status: 'PENDING',
      processing_progress: 2,
      processing_error: null,
    })
    .eq('id', mapRow.id)
    .select('*')
    .single();

  if (pathErr || !withOrig) {
    return { error: formatMapError(pathErr, 'Uploaded original file, but could not record path.') };
  }

  const finalRow = mapCampaignMapRow(withOrig as Record<string, unknown>);

  const dispatchRes = await triggerMapProcessingJob(params.campaignId, finalRow.id);
  if (!dispatchRes.success) {
    await supabase
      .from('campaign_maps')
      .update({
        processing_status: 'FAILED',
        processing_error: dispatchRes.error || 'Failed dispatching map tiling worker.',
      })
      .eq('id', finalRow.id);
    return {
      map: {
        ...finalRow,
        processingStatus: 'FAILED',
        processingError: dispatchRes.error || 'Failed dispatching map tiling worker.',
      },
      dispatchWarning: dispatchRes.error,
    };
  }

  return {
    map: {
      ...finalRow,
      processingStatus: 'PROCESSING',
      processingProgress: 5,
    },
  };
}

export async function updateCustomCampaignMapMetadata(
  campaignId: string,
  mapId: string,
  updates: { mapName: string; description: string }
): Promise<{ map?: CampaignMapRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase client is not configured.' };
  const cleanName = updates.mapName.trim();
  if (!cleanName) return { error: 'Map name is required.' };

  const { data, error } = await supabase
    .from('campaign_maps')
    .update({
      map_name: cleanName,
      description: updates.description.trim(),
    })
    .eq('id', mapId)
    .eq('campaign_id', campaignId)
    .select('*')
    .maybeSingle();

  if (error || !data) {
    return { error: formatMapError(error, 'Unable to update map details.') };
  }
  return { map: mapCampaignMapRow(data as Record<string, unknown>) };
}

export async function deleteCustomCampaignMap(
  campaignId: string,
  map: CampaignMapRecord
): Promise<{ success: boolean; error?: string }> {
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' };
  if (map.mapType !== 'custom') {
    return { success: false, error: 'The shared Night City 2045 default map cannot be deleted.' };
  }

  const { error } = await supabase
    .from('campaign_maps')
    .delete()
    .eq('id', map.id)
    .eq('campaign_id', campaignId)
    .eq('map_type', 'custom');

  if (error) {
    return { success: false, error: formatMapError(error, 'Unable to delete custom map.') };
  }

  // Clean up original image & tile storage best-effort
  if (map.originalImagePath) {
    await supabase.storage.from('map-originals').remove([map.originalImagePath]).catch(() => {});
  }
  if (map.tileStoragePath) {
    const cleanPrefix = map.tileStoragePath.replace(/^\/+|\/+$/g, '');
    try {
      const { data: dirs } = await supabase.storage.from('map-tiles').list(cleanPrefix, { limit: 100 });
      const paths: string[] = [];
      for (const entry of dirs ?? []) {
        if (entry.id === null) {
          const { data: tiles } = await supabase.storage
            .from('map-tiles')
            .list(`${cleanPrefix}/${entry.name}`, { limit: 1000 });
          for (const t of tiles ?? []) {
            if (t.name) paths.push(`${cleanPrefix}/${entry.name}/${t.name}`);
          }
        } else if (entry.name) {
          paths.push(`${cleanPrefix}/${entry.name}`);
        }
      }
      for (let i = 0; i < paths.length; i += 100) {
        await supabase.storage.from('map-tiles').remove(paths.slice(i, i + 100));
      }
    } catch {
      // Ignore storage cleanup error after DB record deleted
    }
  }

  return { success: true };
}

function mapGigParticipantRow(row: Record<string, unknown>): CampaignMapGigParticipantRecord {
  return {
    id: String(row.id ?? ''),
    poiId: String(row.poi_id ?? ''),
    userId: String(row.user_id ?? ''),
    playerName: String(row.player_name ?? 'Player'),
    characterId: String(row.character_id ?? ''),
    characterName: String(row.character_name ?? 'Unnamed Character'),
    handle: String(row.handle ?? ''),
    portraitUrl: typeof row.portrait_url === 'string' ? row.portrait_url : '',
    joinedAt: typeof row.joined_at === 'string' ? row.joined_at : null,
    payoutAwardedEb: Number(row.payout_awarded_eb ?? 0),
    ipAwarded: Number(row.ip_awarded ?? 0),
    completedAt: typeof row.completed_at === 'string' ? row.completed_at : null,
  };
}

export async function fetchMapWorkspaceData(
  campaignId: string,
  mapId: string
): Promise<{
  layers: CampaignMapLayerRecord[];
  pois: CampaignMapPoiRecord[];
  drawings: CampaignMapDrawingRecord[];
  participants: CampaignMapGigParticipantRecord[];
  error?: string;
}> {
  if (!supabase || !campaignId || !mapId) {
    return { layers: [], pois: [], drawings: [], participants: [] };
  }

  const [layersRes, poisRes, drawingsRes, participantsRes] = await Promise.all([
    supabase
      .from('campaign_map_layers')
      .select('*')
      .eq('campaign_id', campaignId)
      .eq('map_id', mapId)
      .order('display_order', { ascending: true }),
    supabase.rpc('get_campaign_map_pois', {
      p_campaign_id: campaignId,
      p_map_id: mapId,
    }),
    supabase
      .from('campaign_map_drawings')
      .select('*')
      .eq('campaign_id', campaignId)
      .eq('map_id', mapId)
      .order('created_at', { ascending: true }),
    supabase.rpc('get_campaign_map_gig_participants', {
      p_campaign_id: campaignId,
      p_map_id: mapId,
    }),
  ]);

  if (layersRes.error) {
    return {
      layers: [],
      pois: [],
      drawings: [],
      participants: [],
      error: formatMapError(layersRes.error, 'Unable to load map layers.'),
    };
  }
  if (poisRes.error) {
    return {
      layers: [],
      pois: [],
      drawings: [],
      participants: [],
      error: formatMapError(poisRes.error, 'Unable to load map POIs.'),
    };
  }
  if (drawingsRes.error) {
    return {
      layers: [],
      pois: [],
      drawings: [],
      participants: [],
      error: formatMapError(drawingsRes.error, 'Unable to load map drawings.'),
    };
  }

  const participants = participantsRes.error
    ? []
    : ((participantsRes.data ?? []) as Record<string, unknown>[]).map(mapGigParticipantRow);

  return {
    layers: ((layersRes.data ?? []) as Record<string, unknown>[]).map(mapLayerRow),
    pois: ((poisRes.data ?? []) as Record<string, unknown>[]).map(mapPoiRow),
    drawings: ((drawingsRes.data ?? []) as Record<string, unknown>[]).map(mapDrawingRow),
    participants,
  };
}

export async function joinCampaignMapGig(
  campaignId: string,
  poiId: string
): Promise<{ success: boolean; characterName?: string; error?: string }> {
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' };
  const { data, error } = await supabase.rpc('join_campaign_map_gig', {
    p_campaign_id: campaignId,
    p_poi_id: poiId,
  });
  if (error) {
    return { success: false, error: formatMapError(error, 'Unable to join Gig.') };
  }
  const obj = asRecord(data);
  return {
    success: true,
    characterName: typeof obj.character_name === 'string' ? obj.character_name : undefined,
  };
}

export async function leaveCampaignMapGig(
  campaignId: string,
  poiId: string,
  characterId?: string
): Promise<{ success: boolean; error?: string }> {
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' };
  const { error } = await supabase.rpc('leave_campaign_map_gig', {
    p_campaign_id: campaignId,
    p_poi_id: poiId,
    p_character_id: characterId ?? null,
  });
  if (error) {
    return { success: false, error: formatMapError(error, 'Unable to leave Gig.') };
  }
  return { success: true };
}

export async function completeCampaignMapGig(
  campaignId: string,
  poiId: string,
  ipAwards: Array<{ characterId: string; amountIp: number }>
): Promise<{
  success: boolean;
  rewardEb?: number;
  participantCount?: number;
  error?: string;
}> {
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' };
  const { data, error } = await supabase.rpc('complete_campaign_map_gig', {
    p_campaign_id: campaignId,
    p_poi_id: poiId,
    p_ip_awards: ipAwards.map((a) => ({
      character_id: a.characterId,
      amount_ip: Math.max(0, Math.floor(a.amountIp)),
    })),
  });
  if (error) {
    return { success: false, error: formatMapError(error, 'Unable to complete Gig.') };
  }
  const obj = asRecord(data);
  return {
    success: true,
    rewardEb: Number(obj.reward_eb ?? 0),
    participantCount: Number(obj.participant_count ?? 0),
  };
}

export async function updateMapLayerSettings(
  campaignId: string,
  layerId: string,
  updates: { isVisibleToPlayers?: boolean; isEnabled?: boolean; layerName?: string }
): Promise<{ layer?: CampaignMapLayerRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase client is not configured.' };
  const payload: Record<string, unknown> = {};
  if (typeof updates.isVisibleToPlayers === 'boolean') {
    payload.is_visible_to_players = updates.isVisibleToPlayers;
  }
  if (typeof updates.isEnabled === 'boolean') {
    payload.is_enabled = updates.isEnabled;
  }
  if (typeof updates.layerName === 'string' && updates.layerName.trim()) {
    payload.layer_name = updates.layerName.trim();
  }

  const { data, error } = await supabase
    .from('campaign_map_layers')
    .update(payload)
    .eq('id', layerId)
    .eq('campaign_id', campaignId)
    .select('*')
    .single();

  if (error || !data) {
    return { error: formatMapError(error, 'Failed updating layer settings.') };
  }
  return { layer: mapLayerRow(data as Record<string, unknown>) };
}

export async function createCustomMapLayer(
  campaignId: string,
  mapId: string,
  layerName: string,
  isVisibleToPlayers = true
): Promise<{ layer?: CampaignMapLayerRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase client is not configured.' };
  const cleanName = layerName.trim();
  if (!cleanName) return { error: 'Layer name is required.' };

  const { data, error } = await supabase
    .from('campaign_map_layers')
    .insert({
      campaign_id: campaignId,
      map_id: mapId,
      layer_name: cleanName,
      layer_type: 'custom',
      is_visible_to_players: isVisibleToPlayers,
      is_enabled: true,
      display_order: 100,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { error: formatMapError(error, 'Unable to create custom layer.') };
  }
  return { layer: mapLayerRow(data as Record<string, unknown>) };
}

export async function uploadMapPoiImage(
  campaignId: string,
  file: File
): Promise<{ publicUrl?: string; error?: string }> {
  if (!supabase) return { error: 'Supabase client is not configured.' };
  if (!ALLOWED_MAP_MIME_TYPES.has(file.type.toLowerCase())) {
    return { error: 'POI image must be PNG, JPEG, or WebP.' };
  }
  if (file.size > 10 * 1024 * 1024) {
    return { error: 'POI image must be 10 MB or smaller.' };
  }
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const objectPath = `campaigns/${campaignId}/pois/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from('map-poi-images')
    .upload(objectPath, file, { upsert: false, contentType: file.type });

  if (error) {
    return { error: `Failed uploading POI image: ${error.message}` };
  }
  const { data } = supabase.storage.from('map-poi-images').getPublicUrl(objectPath);
  return { publicUrl: data.publicUrl };
}

export interface SavePoiInput {
  mapId: string;
  layerId: string | null;
  name: string;
  description: string;
  category: MapPoiCategory;
  icon: string;
  xCoordinate: number;
  yCoordinate: number;
  isVisibleToPlayers: boolean;
  gmNotes: string;
  linkedFactionId?: string | null;
  linkedMissionId?: string | null;
  imageUrl?: string | null;
  additionalData: CampaignMapPoiAdditionalData;
}

export async function createCampaignMapPoi(
  campaignId: string,
  userId: string,
  input: SavePoiInput
): Promise<{ poi?: CampaignMapPoiRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase client is not configured.' };
  const cleanName = input.name.trim();
  if (!cleanName) return { error: 'POI name is required.' };

  const effectiveVisibility =
    input.category === 'gig' && input.additionalData.missionStatus === 'hidden'
      ? false
      : input.isVisibleToPlayers;

  const { data, error } = await supabase
    .from('campaign_map_pois')
    .insert({
      campaign_id: campaignId,
      map_id: input.mapId,
      layer_id: input.layerId,
      name: cleanName,
      description: input.description.trim(),
      category: input.category,
      icon: input.icon || 'pin',
      x_coordinate: Math.min(1, Math.max(0, input.xCoordinate)),
      y_coordinate: Math.min(1, Math.max(0, input.yCoordinate)),
      is_visible_to_players: effectiveVisibility,
      gm_notes: input.gmNotes.trim(),
      linked_faction_id: input.linkedFactionId || null,
      linked_mission_id: input.linkedMissionId || null,
      image_url: input.imageUrl?.trim() || null,
      additional_data: input.additionalData,
      created_by: userId,
    })
    .select(
      'id, campaign_id, map_id, layer_id, name, description, category, icon, x_coordinate, y_coordinate, is_visible_to_players, linked_mission_id, linked_faction_id, image_url, additional_data, created_by, created_at, updated_at'
    )
    .single();

  if (error || !data) {
    return { error: formatMapError(error, 'Failed creating POI.') };
  }

  return {
    poi: {
      ...mapPoiRow(data as Record<string, unknown>),
      gmNotes: input.gmNotes.trim(),
    },
  };
}

export async function updateCampaignMapPoi(
  campaignId: string,
  poiId: string,
  input: Partial<SavePoiInput>
): Promise<{ poi?: CampaignMapPoiRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase client is not configured.' };
  const payload: Record<string, unknown> = {};
  if (input.name !== undefined) payload.name = input.name.trim();
  if (input.description !== undefined) payload.description = input.description.trim();
  if (input.category !== undefined) payload.category = input.category;
  if (input.icon !== undefined) payload.icon = input.icon;
  if (input.layerId !== undefined) payload.layer_id = input.layerId;
  if (input.xCoordinate !== undefined) payload.x_coordinate = Math.min(1, Math.max(0, input.xCoordinate));
  if (input.yCoordinate !== undefined) payload.y_coordinate = Math.min(1, Math.max(0, input.yCoordinate));
  if (input.isVisibleToPlayers !== undefined) payload.is_visible_to_players = input.isVisibleToPlayers;
  if (input.gmNotes !== undefined) payload.gm_notes = input.gmNotes.trim();
  if (input.linkedFactionId !== undefined) payload.linked_faction_id = input.linkedFactionId || null;
  if (input.linkedMissionId !== undefined) payload.linked_mission_id = input.linkedMissionId || null;
  if (input.imageUrl !== undefined) payload.image_url = input.imageUrl?.trim() || null;
  if (input.additionalData !== undefined) {
    payload.additional_data = input.additionalData;
    if (input.category === 'gig' && input.additionalData.missionStatus === 'hidden') {
      payload.is_visible_to_players = false;
    }
  }

  const { data, error } = await supabase
    .from('campaign_map_pois')
    .update(payload)
    .eq('id', poiId)
    .eq('campaign_id', campaignId)
    .select(
      'id, campaign_id, map_id, layer_id, name, description, category, icon, x_coordinate, y_coordinate, is_visible_to_players, linked_mission_id, linked_faction_id, image_url, additional_data, created_by, created_at, updated_at'
    )
    .single();

  if (error || !data) {
    return { error: formatMapError(error, 'Failed updating POI.') };
  }

  const mapped = mapPoiRow(data as Record<string, unknown>);
  if (input.gmNotes !== undefined) {
    mapped.gmNotes = input.gmNotes.trim();
  }
  return { poi: mapped };
}

export async function deleteCampaignMapPoi(
  campaignId: string,
  poiId: string
): Promise<{ success: boolean; error?: string }> {
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' };
  const { error } = await supabase
    .from('campaign_map_pois')
    .delete()
    .eq('id', poiId)
    .eq('campaign_id', campaignId);

  if (error) {
    return { success: false, error: formatMapError(error, 'Failed deleting POI.') };
  }
  return { success: true };
}

export interface SaveDrawingInput {
  mapId: string;
  layerId: string | null;
  drawingType: MapDrawingType;
  drawingData: MapDrawingData;
  styleData: MapDrawingStyle;
  layerName: string;
  description: string;
  isVisibleToPlayers: boolean;
}

export async function createCampaignMapDrawing(
  campaignId: string,
  userId: string,
  input: SaveDrawingInput
): Promise<{ drawing?: CampaignMapDrawingRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase client is not configured.' };

  const { data, error } = await supabase
    .from('campaign_map_drawings')
    .insert({
      campaign_id: campaignId,
      map_id: input.mapId,
      layer_id: input.layerId,
      drawing_type: input.drawingType,
      drawing_data: input.drawingData,
      style_data: input.styleData,
      layer_name: input.layerName.trim() || 'Drawings',
      description: input.description.trim(),
      is_visible_to_players: input.isVisibleToPlayers,
      created_by: userId,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { error: formatMapError(error, 'Failed saving drawing.') };
  }
  return { drawing: mapDrawingRow(data as Record<string, unknown>) };
}

export async function updateCampaignMapDrawing(
  campaignId: string,
  drawingId: string,
  updates: Partial<SaveDrawingInput>
): Promise<{ drawing?: CampaignMapDrawingRecord; error?: string }> {
  if (!supabase) return { error: 'Supabase client is not configured.' };
  const payload: Record<string, unknown> = {};
  if (updates.layerId !== undefined) payload.layer_id = updates.layerId;
  if (updates.drawingData !== undefined) payload.drawing_data = updates.drawingData;
  if (updates.styleData !== undefined) payload.style_data = updates.styleData;
  if (updates.layerName !== undefined) payload.layer_name = updates.layerName.trim() || 'Drawings';
  if (updates.description !== undefined) payload.description = updates.description.trim();
  if (updates.isVisibleToPlayers !== undefined) payload.is_visible_to_players = updates.isVisibleToPlayers;

  const { data, error } = await supabase
    .from('campaign_map_drawings')
    .update(payload)
    .eq('id', drawingId)
    .eq('campaign_id', campaignId)
    .select('*')
    .single();

  if (error || !data) {
    return { error: formatMapError(error, 'Failed updating drawing.') };
  }
  return { drawing: mapDrawingRow(data as Record<string, unknown>) };
}

export async function deleteCampaignMapDrawing(
  campaignId: string,
  drawingId: string
): Promise<{ success: boolean; error?: string }> {
  if (!supabase) return { success: false, error: 'Supabase client is not configured.' };
  const { error } = await supabase
    .from('campaign_map_drawings')
    .delete()
    .eq('id', drawingId)
    .eq('campaign_id', campaignId);

  if (error) {
    return { success: false, error: formatMapError(error, 'Failed deleting drawing.') };
  }
  return { success: true };
}
