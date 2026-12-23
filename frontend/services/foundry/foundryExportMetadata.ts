import { CampaignEdition } from '../../types/campaign';
import { FoundryBuddyFlags } from './foundryTypes';

export const FOUNDRY_TARGET_VERSION = '12' as const;
export const FOUNDRY_TARGET_SYSTEM_ID = 'cyberpunk-red-core' as const;
export const FOUNDRY_EXPORT_FORMAT_VERSION = '1.0.0' as const;
export const FOUNDRY_BUDDY_NAMESPACE = 'cyberpunk-red-buddy' as const;

const SNAPSHOT_HISTORY_PREFIX = 'cpr_buddy_foundry_snapshots_v1_';

export interface StoredSnapshotRecord {
  snapshotId: string;
  snapshotVersion: number;
  exportedAt: string;
  characterUpdatedAt: string | null;
}

/**
 * Generates a deterministic 16-character alphanumeric Foundry VTT document ID
 * so embedded items and container references (`installedItems.list`, `externalData`)
 * remain consistent across validation and re-inspection.
 */
export function makeFoundryId(seedInput: string): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < seedInput.length; i += 1) {
    const code = seedInput.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (code + i), 0x85ebca6b) >>> 0;
  }

  let out = '';
  let stateA = h1 || 135792468;
  let stateB = h2 || 246813579;
  for (let idx = 0; idx < 16; idx += 1) {
    stateA = (Math.imul(stateA ^ (stateB >>> 7), 0x45d9f3b) + idx + 1) >>> 0;
    stateB = (Math.imul(stateB ^ (stateA >>> 5), 0x27d4eb2f) + idx * 3 + 7) >>> 0;
    const pick = ((stateA ^ stateB) >>> 0) % alphabet.length;
    out += alphabet[pick];
  }
  return out;
}

export function getStoredSnapshotHistory(characterId: string): StoredSnapshotRecord[] {
  if (!characterId || typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(`${SNAPSHOT_HISTORY_PREFIX}${characterId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredSnapshotRecord[]) : [];
  } catch {
    return [];
  }
}

export function peekNextSnapshotVersion(characterId: string): number {
  const history = getStoredSnapshotHistory(characterId);
  if (history.length === 0) return 1;
  const maxVer = history.reduce((max, rec) => Math.max(max, Number(rec.snapshotVersion || 0)), 0);
  return maxVer + 1;
}

export function createSnapshotId(characterId: string, version: number, timestampIso: string): string {
  const compactTs = timestampIso.replace(/[-:.TZ]/g, '').slice(0, 14);
  const shortChar = (characterId || 'char').replace(/[^a-zA-Z0-9]/g, '').slice(0, 8) || 'char';
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 6)
      : Math.random().toString(36).slice(2, 8);
  return `snap-${shortChar}-v${version}-${compactTs}-${rand}`;
}

/**
 * Records a downloaded snapshot revision locally for quick "previous snapshot" tracking.
 * Strictly client-side history only — never alters Supabase character records.
 */
export function recordDownloadedSnapshot(metadata: FoundryBuddyFlags): void {
  if (typeof window === 'undefined' || !window.localStorage || !metadata.sourceCharacterId) {
    return;
  }
  try {
    const existing = getStoredSnapshotHistory(metadata.sourceCharacterId);
    const next: StoredSnapshotRecord[] = [
      {
        snapshotId: metadata.snapshotId,
        snapshotVersion: metadata.snapshotVersion,
        exportedAt: metadata.exportedAt,
        characterUpdatedAt: metadata.characterLastModified,
      },
      ...existing.filter((item) => item.snapshotId !== metadata.snapshotId),
    ].slice(0, 20);
    window.localStorage.setItem(
      `${SNAPSHOT_HISTORY_PREFIX}${metadata.sourceCharacterId}`,
      JSON.stringify(next)
    );
  } catch {
    // Ignore browser quota issues cleanly
  }
}

export function buildFoundryExportMetadata(params: {
  sourceCharacterId: string;
  campaignId: string;
  campaignName: string;
  campaignEdition: CampaignEdition;
  characterType: 'pc' | 'npc';
  characterLastModified: string | null;
  snapshotVersion?: number;
  exportedAt?: string;
  unsupportedItemsCount?: number;
  preservedInNotesCount?: number;
}): FoundryBuddyFlags {
  const exportedAt = params.exportedAt || new Date().toISOString();
  const snapshotVersion =
    typeof params.snapshotVersion === 'number' && params.snapshotVersion > 0
      ? params.snapshotVersion
      : peekNextSnapshotVersion(params.sourceCharacterId);

  return {
    sourceSystem: 'cyberpunk-red-buddy',
    sourceCharacterId: params.sourceCharacterId,
    campaignId: params.campaignId,
    campaignName: params.campaignName,
    campaignEdition: params.campaignEdition,
    characterType: params.characterType,
    snapshotId: createSnapshotId(params.sourceCharacterId, snapshotVersion, exportedAt),
    snapshotVersion,
    exportedAt,
    exportFormatVersion: FOUNDRY_EXPORT_FORMAT_VERSION,
    targetFoundryVersion: FOUNDRY_TARGET_VERSION,
    targetSystemId: FOUNDRY_TARGET_SYSTEM_ID,
    targetSystemCompatibility: 'fvtt-cyberpunk-red-core v12-last (0.92.x)',
    characterLastModified: params.characterLastModified,
    syncModel: 'manual_one_way',
    notes: {
      unsupportedItemsCount: params.unsupportedItemsCount ?? 0,
      preservedInNotesCount: params.preservedInNotesCount ?? 0,
    },
  };
}

export function sanitizeExportFilename(characterName: string, snapshotVersion: number): string {
  const safeSlug =
    characterName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'edgerunner';
  return `fvtt-cpr-${safeSlug}-v${snapshotVersion}.json`;
}
