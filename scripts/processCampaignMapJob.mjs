import {
  createServiceSupabaseClient,
  DEFAULT_TILE_FORMAT,
  DEFAULT_TILE_SIZE,
  generateAndUploadDziTiles,
} from './lib/mapTileGenerator.mjs';

function getArg(name) {
  const idx = process.argv.indexOf(name);
  if (idx !== -1 && process.argv[idx + 1]) return process.argv[idx + 1].trim();
  return '';
}

async function main() {
  const mapId = getArg('--map-id') || (process.env.MAP_ID || '').trim();
  const campaignId = getArg('--campaign-id') || (process.env.CAMPAIGN_ID || '').trim();
  const jobId = getArg('--job-id') || (process.env.JOB_ID || '').trim() || `job-${Date.now()}`;

  if (!mapId || !campaignId) {
    throw new Error('Usage: node scripts/processCampaignMapJob.mjs --map-id <uuid> --campaign-id <uuid>');
  }

  const supabase = createServiceSupabaseClient();

  const { data: mapRow, error: mapErr } = await supabase
    .from('campaign_maps')
    .select('*')
    .eq('id', mapId)
    .eq('campaign_id', campaignId)
    .single();

  if (mapErr || !mapRow) {
    throw new Error(`Campaign map ${mapId} not found in campaign ${campaignId}: ${mapErr?.message || ''}`);
  }

  if (mapRow.map_type !== 'custom') {
    throw new Error('Default shared maps cannot be reprocessed as custom campaign jobs.');
  }

  if (!mapRow.original_image_path) {
    throw new Error('Map has no original_image_path recorded in storage.');
  }

  // Prevent overlapping duplicate workers when an active recent job already owns the lock
  if (
    mapRow.processing_status === 'PROCESSING' &&
    mapRow.processing_job_id &&
    mapRow.processing_job_id !== jobId &&
    mapRow.processing_started_at &&
    Date.now() - Date.parse(mapRow.processing_started_at) < 15 * 60 * 1000
  ) {
    console.log(
      `Skipping duplicate run: map ${mapId} already being processed by job ${mapRow.processing_job_id}.`
    );
    return;
  }

  await supabase
    .from('campaign_maps')
    .update({
      processing_status: 'PROCESSING',
      processing_progress: 10,
      processing_error: null,
      processing_job_id: jobId,
      processing_started_at: new Date().toISOString(),
    })
    .eq('id', mapId);

  try {
    console.log(`Downloading original map image: ${mapRow.original_image_path}`);
    const { data: blobData, error: dlErr } = await supabase.storage
      .from('map-originals')
      .download(mapRow.original_image_path);

    if (dlErr || !blobData) {
      throw new Error(`Failed downloading original image from storage: ${dlErr?.message || 'Empty blob'}`);
    }

    const inputBuffer = Buffer.from(await blobData.arrayBuffer());
    const tileStoragePrefix = `campaigns/${campaignId}/maps/${mapId}`;

    const result = await generateAndUploadDziTiles({
      supabase,
      inputSource: inputBuffer,
      tileStoragePrefix,
      ownerType: 'custom',
      ownerId: mapId,
      tileSize: Number(mapRow.tile_size || DEFAULT_TILE_SIZE),
      tileFormat: String(mapRow.tile_format || DEFAULT_TILE_FORMAT),
      onProgress: async (pct, msg) => {
        console.log(`[${pct}%] ${msg}`);
        await supabase
          .from('campaign_maps')
          .update({ processing_progress: pct })
          .eq('id', mapId);
      },
    });

    const { error: readyErr } = await supabase
      .from('campaign_maps')
      .update({
        tile_storage_path: result.tileStoragePath,
        image_width: result.width,
        image_height: result.height,
        tile_size: result.tileSize,
        max_zoom_level: result.maxZoomLevel,
        tile_format: result.tileFormat,
        processing_status: 'READY',
        processing_progress: 100,
        processing_error: null,
      })
      .eq('id', mapId);

    if (readyErr) throw new Error(readyErr.message);

    console.log(
      `Map ${mapId} READY (${result.width}x${result.height}, ${result.tileCount} tiles at ${result.tileStoragePath}).`
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await supabase
      .from('campaign_maps')
      .update({
        processing_status: 'FAILED',
        processing_error: message,
      })
      .eq('id', mapId);
    throw err;
  }
}

main().catch((err) => {
  console.error('Map processing job failed:', err);
  process.exit(1);
});
