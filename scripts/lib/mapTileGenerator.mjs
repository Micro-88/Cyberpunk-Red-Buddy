import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { createClient } from '@supabase/supabase-js';

export const DEFAULT_TILE_SIZE = 512;
export const DEFAULT_TILE_FORMAT = 'webp';
export const MAX_IMAGE_DIMENSION = 24000;
export const ALLOWED_INPUT_FORMATS = new Set(['png', 'jpeg', 'webp']);

/**
 * Loads key=value pairs from .env / .env.local into process.env if not already defined.
 */
export function loadLocalEnv(cwd = process.cwd()) {
  for (const fileName of ['.env', '.env.local']) {
    const filePath = path.join(cwd, fileName);
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let value = trimmed.slice(eqIdx + 1).trim();
      if (
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))
      ) {
        value = value.slice(1, -1);
      }
      if (!process.env[key]) {
        process.env[key] = value;
      }
    }
  }
}

export function createServiceSupabaseClient() {
  loadLocalEnv();
  const supabaseUrl = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!supabaseUrl) {
    throw new Error('Missing SUPABASE_URL / VITE_SUPABASE_URL environment variable.');
  }
  if (!serviceRoleKey) {
    throw new Error(
      'Missing SUPABASE_SERVICE_ROLE_KEY environment variable (required for verified map tile publishing).'
    );
  }
  const options = {
    auth: { persistSession: false, autoRefreshToken: false },
  };
  if (typeof globalThis.WebSocket === 'undefined') {
    options.realtime = {
      // Tiling scripts never subscribe to Realtime channels; avoid failing on Node 20 without global WebSocket
      transport: class DisabledRealtimeWebSocket {
        constructor() {
          throw new Error('Realtime WebSocket connections are disabled in map tiling scripts.');
        }
      },
    };
  }
  return createClient(supabaseUrl, serviceRoleKey, options);
}

export function computeExpectedPyramid(width, height, tileSize = DEFAULT_TILE_SIZE) {
  const maxDim = Math.max(width, height);
  const maxZoomLevel = Math.ceil(Math.log2(Math.max(1, maxDim)));
  const levels = [];
  for (let level = 0; level <= maxZoomLevel; level += 1) {
    const scale = Math.pow(0.5, maxZoomLevel - level);
    const levelWidth = Math.max(1, Math.ceil(width * scale));
    const levelHeight = Math.max(1, Math.ceil(height * scale));
    const cols = Math.ceil(levelWidth / tileSize);
    const rows = Math.ceil(levelHeight / tileSize);
    levels.push({ level, levelWidth, levelHeight, cols, rows });
  }
  return { maxZoomLevel, levels };
}

async function runWithConcurrency(items, concurrency, worker) {
  let cursor = 0;
  const runners = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (cursor < items.length) {
      const idx = cursor;
      cursor += 1;
      await worker(items[idx], idx);
    }
  });
  await Promise.all(runners);
}

async function uploadWithRetry(supabase, bucket, objectPath, buffer, contentType, maxAttempts = 3) {
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const { error } = await supabase.storage.from(bucket).upload(objectPath, buffer, {
      contentType,
      cacheControl: '31536000',
      upsert: true,
    });
    if (!error) return;
    lastError = error;
    await new Promise((resolve) => setTimeout(resolve, attempt * 350));
  }
  throw new Error(lastError?.message || `Failed uploading tile ${objectPath}`);
}

/**
 * Removes existing tile objects from Supabase Storage for a prefix (for cleanup on failure or replacement).
 */
export async function removeTilesByPrefix(supabase, tilePrefix) {
  const cleanPrefix = tilePrefix.replace(/^\/+|\/+$/g, '');
  if (!cleanPrefix) return;

  const queue = [cleanPrefix];
  const pathsToDelete = [];

  while (queue.length > 0) {
    const folder = queue.shift();
    let offset = 0;
    while (true) {
      const { data, error } = await supabase.storage.from('map-tiles').list(folder, {
        limit: 1000,
        offset,
      });
      if (error || !data || data.length === 0) break;
      for (const entry of data) {
        const fullPath = `${folder}/${entry.name}`;
        if (entry.id === null) {
          queue.push(fullPath);
        } else {
          pathsToDelete.push(fullPath);
        }
      }
      if (data.length < 1000) break;
      offset += 1000;
    }
  }

  for (let i = 0; i < pathsToDelete.length; i += 100) {
    const chunk = pathsToDelete.slice(i, i + 100);
    await supabase.storage.from('map-tiles').remove(chunk);
  }
}

/**
 * Generates Deep Zoom tiles via sharp/libvips, verifies all expected tiles exist,
 * uploads to Supabase Storage (`map-tiles`), and persists manifest rows in `campaign_map_tiles`.
 */
export async function generateAndUploadDziTiles({
  supabase,
  inputSource,
  tileStoragePrefix,
  ownerType,
  ownerId,
  tileSize = DEFAULT_TILE_SIZE,
  tileFormat = DEFAULT_TILE_FORMAT,
  onProgress,
}) {
  const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'cpr-map-tiler-'));
  const uploadedPaths = [];

  try {
    // Normalize orientation first into a raw lossless buffer if input has EXIF rotation
    const probe = sharp(inputSource, { limitInputPixels: false });
    const rawMeta = await probe.metadata();
    const formatLower = String(rawMeta.format || '').toLowerCase();
    if (!ALLOWED_INPUT_FORMATS.has(formatLower)) {
      throw new Error(`Unsupported image format "${rawMeta.format || 'unknown'}". Allowed: PNG, JPEG, WebP.`);
    }

    const rotatedBuffer = await sharp(inputSource, { limitInputPixels: false })
      .rotate()
      .toBuffer({ resolveWithObject: true });

    const width = Number(rotatedBuffer.info.width || 0);
    const height = Number(rotatedBuffer.info.height || 0);
    if (width <= 0 || height <= 0) {
      throw new Error('Uploaded image has invalid zero dimensions.');
    }
    if (width > MAX_IMAGE_DIMENSION || height > MAX_IMAGE_DIMENSION) {
      throw new Error(
        `Image dimensions ${width}x${height} exceed maximum allowed limit (${MAX_IMAGE_DIMENSION}px).`
      );
    }

    if (onProgress) await onProgress(15, `Cut pyramid ${width}x${height}`);

    const outPrefix = path.join(tempRoot, 'map');
    const encoder = sharp(rotatedBuffer.data, { limitInputPixels: false });
    if (tileFormat === 'webp') {
      encoder.webp({ quality: 86 });
    } else if (tileFormat === 'png') {
      encoder.png({ compressionLevel: 8 });
    } else {
      encoder.jpeg({ quality: 88 });
    }

    await encoder
      .tile({
        size: tileSize,
        overlap: 0,
        layout: 'dz',
        container: 'fs',
      })
      .toFile(outPrefix);

    const filesDir = path.join(tempRoot, 'map_files');
    const { maxZoomLevel, levels } = computeExpectedPyramid(width, height, tileSize);

    const tileJobs = [];
    for (const lvl of levels) {
      for (let x = 0; x < lvl.cols; x += 1) {
        for (let y = 0; y < lvl.rows; y += 1) {
          const localPath = path.join(filesDir, String(lvl.level), `${x}_${y}.${tileFormat}`);
          if (!fs.existsSync(localPath)) {
            throw new Error(
              `Missing generated tile at level=${lvl.level}, x=${x}, y=${y}. Tiling verification failed.`
            );
          }
          const stat = fs.statSync(localPath);
          if (stat.size <= 0) {
            throw new Error(`Empty tile generated at level=${lvl.level}, x=${x}, y=${y}.`);
          }
          tileJobs.push({
            zoomLevel: lvl.level,
            tileX: x,
            tileY: y,
            localPath,
            byteSize: stat.size,
            storagePath: `${tileStoragePrefix}/${lvl.level}/${x}_${y}.${tileFormat}`,
          });
        }
      }
    }

    if (tileJobs.length === 0) {
      throw new Error('Tile verification failed: zero tiles generated.');
    }

    // Clear any stale storage tiles at target prefix before publishing fresh tiles
    await removeTilesByPrefix(supabase, tileStoragePrefix);

    if (onProgress) await onProgress(25, `Uploading ${tileJobs.length} tiles`);

    const contentType =
      tileFormat === 'webp' ? 'image/webp' : tileFormat === 'png' ? 'image/png' : 'image/jpeg';

    let uploadedCount = 0;
    let lastReportedPct = 25;
    await runWithConcurrency(tileJobs, 12, async (job) => {
      const tileBuf = fs.readFileSync(job.localPath);
      await uploadWithRetry(supabase, 'map-tiles', job.storagePath, tileBuf, contentType, 3);
      uploadedPaths.push(job.storagePath);
      uploadedCount += 1;
      const pct = 25 + Math.floor((uploadedCount / tileJobs.length) * 65);
      if (pct >= lastReportedPct + 10 || uploadedCount === tileJobs.length) {
        lastReportedPct = pct;
        if (onProgress) {
          await onProgress(pct, `Uploaded ${uploadedCount}/${tileJobs.length} tiles`);
        }
      }
    });

    // Record verified manifest rows
    if (ownerType === 'default') {
      const { error: delErr } = await supabase
        .from('campaign_map_tiles')
        .delete()
        .eq('default_map_id', ownerId);
      if (delErr) throw new Error(`Failed clearing previous default tile manifest: ${delErr.message}`);
    } else {
      const { error: delErr } = await supabase
        .from('campaign_map_tiles')
        .delete()
        .eq('map_id', ownerId);
      if (delErr) throw new Error(`Failed clearing previous map tile manifest: ${delErr.message}`);
    }

    for (let i = 0; i < tileJobs.length; i += 250) {
      const batch = tileJobs.slice(i, i + 250).map((job) => ({
        ...(ownerType === 'default' ? { default_map_id: ownerId } : { map_id: ownerId }),
        zoom_level: job.zoomLevel,
        tile_x: job.tileX,
        tile_y: job.tileY,
        storage_path: job.storagePath,
        byte_size: job.byteSize,
      }));
      const { error: insErr } = await supabase.from('campaign_map_tiles').insert(batch);
      if (insErr) {
        throw new Error(`Failed recording tile manifest: ${insErr.message}`);
      }
    }

    if (onProgress) await onProgress(95, 'Verifying tile manifest');

    const verifyQuery = supabase
      .from('campaign_map_tiles')
      .select('id', { count: 'exact', head: true });
    const { count, error: countErr } =
      ownerType === 'default'
        ? await verifyQuery.eq('default_map_id', ownerId)
        : await verifyQuery.eq('map_id', ownerId);

    if (countErr) {
      throw new Error(`Tile manifest verification failed: ${countErr.message}`);
    }
    if ((count ?? 0) !== tileJobs.length) {
      throw new Error(
        `Tile verification count mismatch: expected ${tileJobs.length}, persisted ${count ?? 0}.`
      );
    }

    return {
      width,
      height,
      tileSize,
      maxZoomLevel,
      tileFormat,
      tileCount: tileJobs.length,
      tileStoragePath: tileStoragePrefix,
    };
  } catch (err) {
    // Cleanup incomplete tiles on failure
    if (uploadedPaths.length > 0) {
      for (let i = 0; i < uploadedPaths.length; i += 100) {
        await supabase.storage.from('map-tiles').remove(uploadedPaths.slice(i, i + 100));
      }
    }
    await removeTilesByPrefix(supabase, tileStoragePrefix).catch(() => {});
    if (ownerType === 'default') {
      await supabase.from('campaign_map_tiles').delete().eq('default_map_id', ownerId);
    } else {
      await supabase.from('campaign_map_tiles').delete().eq('map_id', ownerId);
    }
    throw err;
  } finally {
    fs.rmSync(tempRoot, { recursive: true, force: true });
  }
}
