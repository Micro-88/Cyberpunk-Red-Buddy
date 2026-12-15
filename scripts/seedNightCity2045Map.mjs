import fs from 'node:fs';
import path from 'node:path';
import {
  createServiceSupabaseClient,
  DEFAULT_TILE_FORMAT,
  DEFAULT_TILE_SIZE,
  generateAndUploadDziTiles,
} from './lib/mapTileGenerator.mjs';

const DEFAULT_ATLAS_PATH = path.resolve(
  process.cwd(),
  'Design Inspire/Night-City-2045-Atlas-Maps-1.01/Night City 2045 Atlas Maps/Night City 2045 Atlas w District Names.jpg'
);

function parseCliFileArg() {
  const idx = process.argv.indexOf('--file');
  if (idx !== -1 && process.argv[idx + 1]) {
    return path.resolve(process.cwd(), process.argv[idx + 1]);
  }
  return DEFAULT_ATLAS_PATH;
}

async function main() {
  const sourcePath = parseCliFileArg();
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Night City 2045 source image not found at: ${sourcePath}`);
  }

  const supabase = createServiceSupabaseClient();

  const { data: defRow, error: fetchErr } = await supabase
    .from('default_maps')
    .select('*')
    .eq('slug', 'night-city-2045')
    .single();

  if (fetchErr || !defRow) {
    throw new Error(
      `default_maps row "night-city-2045" missing. Run backend/database/campaign_maps_migration.sql first. (${fetchErr?.message || ''})`
    );
  }

  console.log(`Seeding default Night City 2045 tiles from: ${sourcePath}`);

  await supabase
    .from('default_maps')
    .update({ processing_status: 'PROCESSING', processing_error: null })
    .eq('id', defRow.id);

  try {
    const result = await generateAndUploadDziTiles({
      supabase,
      inputSource: sourcePath,
      tileStoragePrefix: 'default/night-city-2045',
      ownerType: 'default',
      ownerId: defRow.id,
      tileSize: DEFAULT_TILE_SIZE,
      tileFormat: DEFAULT_TILE_FORMAT,
      onProgress: async (pct, msg) => {
        console.log(`[${pct}%] ${msg}`);
      },
    });

    const { error: updErr } = await supabase
      .from('default_maps')
      .update({
        tile_storage_path: result.tileStoragePath,
        image_width: result.width,
        image_height: result.height,
        tile_size: result.tileSize,
        max_zoom_level: result.maxZoomLevel,
        tile_format: result.tileFormat,
        processing_status: 'READY',
        processing_error: null,
      })
      .eq('id', defRow.id);

    if (updErr) throw new Error(updErr.message);

    // Sync any existing campaign_maps rows referencing this default map
    const { error: syncErr } = await supabase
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
      .eq('default_map_id', defRow.id);

    if (syncErr) throw new Error(syncErr.message);

    console.log(
      `Done! Night City 2045 (${result.width}x${result.height}, levels 0..${result.maxZoomLevel}, ${result.tileCount} tiles) is READY in Supabase Storage.`
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await supabase
      .from('default_maps')
      .update({ processing_status: 'FAILED', processing_error: msg })
      .eq('id', defRow.id);
    throw err;
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
