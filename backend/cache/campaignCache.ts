/**
 * Tiered client-side cache:
 * - IndexedDB (`cpr_buddy_cache_v1`) for structured campaign & character datasets (SWR)
 * - In-memory Map for synchronous instant reads
 * - LocalStorage ONLY for small UI preferences (collapsed sidebar, active tab prefs)
 * Never stores auth tokens or exposes cross-user / cross-campaign records.
 */

const IDB_NAME = 'cpr_buddy_cache_v1';
const IDB_STORE = 'entries';
const IDB_VERSION = 1;
const UI_PREF_PREFIX = 'cpr_ui_pref_v1_';

export interface CachedPayload<T = unknown> {
  key: string;
  userId: string;
  campaignId: string;
  domain: string;
  data: T;
  updatedAt: number;
  ttlMs: number;
}

export interface PerfMetricSample {
  domain: string;
  cacheHits: number;
  cacheMisses: number;
  networkFetches: number;
  invalidations: number;
  lastLoadMs: number;
  avgLoadMs: number;
  lastUpdatedAt: string;
}

const memCache = new Map<string, CachedPayload<unknown>>();
const perfStatsMap = new Map<string, PerfMetricSample & { totalMs: number }>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function openCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, IDB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          const store = db.createObjectStore(IDB_STORE, { keyPath: 'key' });
          store.createIndex('by_user', 'userId', { unique: false });
          store.createIndex('by_campaign', 'campaignId', { unique: false });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

export function buildScopedCacheKey(
  userId: string,
  campaignId: string,
  domain: string,
  entityId: string = 'all'
): string {
  return `u:${userId || 'anon'}:c:${campaignId || 'global'}:${domain}:${entityId}`;
}

export function recordPerfEvent(
  domain: string,
  kind: 'hit' | 'miss' | 'fetch' | 'invalidate',
  durationMs?: number
): void {
  const existing = perfStatsMap.get(domain) ?? {
    domain,
    cacheHits: 0,
    cacheMisses: 0,
    networkFetches: 0,
    invalidations: 0,
    lastLoadMs: 0,
    avgLoadMs: 0,
    totalMs: 0,
    lastUpdatedAt: new Date().toISOString(),
  };

  if (kind === 'hit') existing.cacheHits += 1;
  if (kind === 'miss') existing.cacheMisses += 1;
  if (kind === 'invalidate') existing.invalidations += 1;
  if (kind === 'fetch') {
    existing.networkFetches += 1;
    if (typeof durationMs === 'number' && Number.isFinite(durationMs)) {
      existing.lastLoadMs = Math.round(durationMs);
      existing.totalMs += existing.lastLoadMs;
      existing.avgLoadMs = Math.round(existing.totalMs / existing.networkFetches);
    }
  }
  existing.lastUpdatedAt = new Date().toISOString();
  perfStatsMap.set(domain, existing);

  if (typeof window !== 'undefined') {
    (window as unknown as Record<string, unknown>).__CPR_PERF_METRICS__ = getPerfMetricsSnapshot();
  }
}

export function getPerfMetricsSnapshot(): PerfMetricSample[] {
  return Array.from(perfStatsMap.values()).map(({ totalMs: _t, ...sample }) => sample);
}

export async function readCachedEntry<T>(
  userId: string,
  campaignId: string,
  domain: string,
  entityId: string = 'all',
  allowStale: boolean = true
): Promise<{ entry: CachedPayload<T> | null; isFresh: boolean }> {
  const key = buildScopedCacheKey(userId, campaignId, domain, entityId);
  const now = Date.now();

  const mem = memCache.get(key) as CachedPayload<T> | undefined;
  if (mem) {
    const isFresh = now - mem.updatedAt <= mem.ttlMs;
    if (isFresh || allowStale) {
      recordPerfEvent(domain, 'hit');
      return { entry: mem, isFresh };
    }
  }

  const db = await openCacheDb();
  if (!db) {
    recordPerfEvent(domain, 'miss');
    return { entry: null, isFresh: false };
  }

  const row = await new Promise<CachedPayload<T> | null>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as CachedPayload<T>) ?? null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  if (!row) {
    recordPerfEvent(domain, 'miss');
    return { entry: null, isFresh: false };
  }

  memCache.set(key, row);
  const isFresh = now - row.updatedAt <= row.ttlMs;
  if (!isFresh && !allowStale) {
    recordPerfEvent(domain, 'miss');
    return { entry: null, isFresh: false };
  }

  recordPerfEvent(domain, 'hit');
  return { entry: row, isFresh };
}

export async function writeCachedEntry<T>(
  userId: string,
  campaignId: string,
  domain: string,
  data: T,
  ttlMs: number = 60_000,
  entityId: string = 'all'
): Promise<void> {
  if (!userId || !campaignId) return;
  const key = buildScopedCacheKey(userId, campaignId, domain, entityId);
  const payload: CachedPayload<T> = {
    key,
    userId,
    campaignId,
    domain,
    data,
    updatedAt: Date.now(),
    ttlMs,
  };
  memCache.set(key, payload);

  const db = await openCacheDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(payload);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function invalidateCachedDomain(
  campaignId: string,
  domain?: string,
  entityId?: string
): Promise<void> {
  if (domain) {
    recordPerfEvent(domain, 'invalidate');
  }

  const keysToRemove: string[] = [];
  for (const [key, val] of memCache.entries()) {
    if (val.campaignId !== campaignId) continue;
    if (domain && val.domain !== domain) continue;
    if (entityId && !key.endsWith(`:${entityId}`)) continue;
    keysToRemove.push(key);
  }
  for (const k of keysToRemove) {
    memCache.delete(k);
  }

  const db = await openCacheDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const index = store.index('by_campaign');
      const req = index.openCursor(IDBKeyRange.only(campaignId));
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) return;
        const val = cursor.value as CachedPayload;
        const domainMatches = !domain || val.domain === domain;
        const entityMatches = !entityId || val.key.endsWith(`:${entityId}`);
        if (domainMatches && entityMatches) {
          cursor.delete();
        }
        cursor.continue();
      };
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function clearUserPersistentCache(userId?: string | null): Promise<void> {
  if (!userId) {
    memCache.clear();
  } else {
    for (const [k, v] of memCache.entries()) {
      if (v.userId === userId) memCache.delete(k);
    }
  }

  const db = await openCacheDb();
  if (!db) return;

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      if (!userId) {
        store.clear();
      } else {
        const index = store.index('by_user');
        const req = index.openCursor(IDBKeyRange.only(userId));
        req.onsuccess = () => {
          const cursor = req.result;
          if (!cursor) return;
          cursor.delete();
          cursor.continue();
        };
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// LocalStorage small UI preferences helpers
export function readUiPreference<T>(userId: string | undefined, key: string, fallback: T): T {
  if (!userId || typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(`${UI_PREF_PREFIX}${userId}_${key}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeUiPreference<T>(userId: string | undefined, key: string, value: T): void {
  if (!userId || typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(`${UI_PREF_PREFIX}${userId}_${key}`, JSON.stringify(value));
  } catch {
    // Ignore quota limits
  }
}
