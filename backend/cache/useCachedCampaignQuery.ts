import { useCallback, useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient, type QueryKey } from '@tanstack/react-query';
import {
  readCachedEntry,
  recordPerfEvent,
  writeCachedEntry,
} from './campaignCache';

interface UseCachedCampaignQueryOptions<T> {
  queryKey: QueryKey;
  userId: string;
  campaignId: string;
  domain: string;
  entityId?: string;
  enabled?: boolean;
  staleTimeMs?: number;
  idbTtlMs?: number;
  fetcher: () => Promise<T>;
}

/**
 * Stale-while-revalidate query hook backed by both React Query in-memory cache
 * and persistent IndexedDB snapshots scoped to `(userId, campaignId, domain)`.
 */
export function useCachedCampaignQuery<T>({
  queryKey,
  userId,
  campaignId,
  domain,
  entityId = 'all',
  enabled = true,
  staleTimeMs = 25_000,
  idbTtlMs = 5 * 60_000,
  fetcher,
}: UseCachedCampaignQueryOptions<T>) {
  const queryClient = useQueryClient();
  const [hydratedSnapshot, setHydratedSnapshot] = useState<T | undefined>(() =>
    queryClient.getQueryData<T>(queryKey)
  );
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  useEffect(() => {
    let active = true;
    const existing = queryClient.getQueryData<T>(queryKey);
    if (existing !== undefined) {
      setHydratedSnapshot(existing);
      return;
    }
    if (!enabled || !userId || !campaignId) {
      setHydratedSnapshot(undefined);
      return;
    }

    void readCachedEntry<T>(userId, campaignId, domain, entityId, true).then(({ entry }) => {
      if (!active || !entry) return;
      setHydratedSnapshot(entry.data);
      // Seed React Query cache only if still empty so fresher server data never gets overwritten
      if (queryClient.getQueryData<T>(queryKey) === undefined) {
        queryClient.setQueryData(queryKey, entry.data);
      }
    });

    return () => {
      active = false;
    };
  }, [campaignId, domain, enabled, entityId, queryClient, JSON.stringify(queryKey), userId]);

  const query = useQuery<T>({
    queryKey,
    enabled: Boolean(enabled && userId && campaignId),
    staleTime: staleTimeMs,
    retry: false,
    queryFn: async () => {
      const start = performance.now();
      const result = await fetcherRef.current();
      const elapsed = performance.now() - start;
      recordPerfEvent(domain, 'fetch', elapsed);
      await writeCachedEntry(userId, campaignId, domain, result, idbTtlMs, entityId);
      return result;
    },
  });

  const refresh = useCallback(async () => {
    return query.refetch();
  }, [query.refetch]);

  return {
    data: query.data ?? hydratedSnapshot,
    isLoading: query.isLoading && hydratedSnapshot === undefined,
    isFetching: query.isFetching,
    error: query.error instanceof Error ? query.error.message : null,
    refresh,
  };
}
