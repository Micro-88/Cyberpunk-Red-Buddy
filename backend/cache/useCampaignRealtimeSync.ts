import { useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../supabaseClient';
import {
  invalidateCharacterCaches,
  invalidateCurrencyCaches,
  invalidateDowntimeCaches,
  invalidateFactionCaches,
  invalidateMapCaches,
  invalidateMarketplaceCaches,
  invalidatePlayerTradeCaches,
} from './cacheInvalidation';

/**
 * Subscribes to ONE multiplexed campaign-scoped Supabase Realtime channel when
 * a user is inside an active campaign, keeping multi-player sessions in sync
 * via targeted React Query + IndexedDB invalidations.
 */
export function useCampaignRealtimeSync(
  campaignId?: string | null,
  userId?: string | null,
  isGuest?: boolean
): void {
  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase || !campaignId || !userId || isGuest) {
      return;
    }

    const scheduleDomain = (key: string, fn: () => Promise<void>) => {
      if (timersRef.current[key]) {
        clearTimeout(timersRef.current[key]);
      }
      timersRef.current[key] = setTimeout(() => {
        delete timersRef.current[key];
        void fn();
      }, 280);
    };

    const filter = `campaign_id=eq.${campaignId}`;
    const channel = supabase
      .channel(`campaign-rt-${campaignId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campaign_characters', filter },
        (payload) => {
          const rec = (payload.new || payload.old || {}) as Record<string, unknown>;
          const charId = typeof rec.id === 'string' ? rec.id : undefined;
          scheduleDomain(`char-${charId || 'all'}`, () => invalidateCharacterCaches(campaignId, charId));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campaign_member_active_characters', filter },
        () => scheduleDomain('active-chars', () => invalidateCharacterCaches(campaignId))
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'gm_currency_transactions', filter },
        (payload) => {
          const rec = (payload.new || {}) as Record<string, unknown>;
          const charId = typeof rec.character_id === 'string' ? rec.character_id : undefined;
          scheduleDomain(`curr-${charId || 'all'}`, () => invalidateCurrencyCaches(campaignId, charId));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campaign_marketplace_24h_markets', filter },
        () => scheduleDomain('mkt-24h', () => invalidateMarketplaceCaches(campaignId))
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campaign_marketplace_purchases', filter },
        () => scheduleDomain('mkt-purch', () => invalidateMarketplaceCaches(campaignId))
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campaign_factions', filter },
        () => scheduleDomain('factions', () => invalidateFactionCaches(campaignId))
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campaign_map_pois', filter },
        () => scheduleDomain('map', () => invalidateMapCaches(campaignId))
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'character_downtime_states', filter },
        () => scheduleDomain('downtime', () => invalidateDowntimeCaches(campaignId))
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'character_healing_states', filter },
        (payload) => {
          const rec = (payload.new || {}) as Record<string, unknown>;
          const charId = typeof rec.character_id === 'string' ? rec.character_id : undefined;
          scheduleDomain(`heal-${charId || 'all'}`, () => invalidateCharacterCaches(campaignId, charId));
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'campaign_player_trades', filter },
        (payload) => {
          const rec = (payload.new || payload.old || {}) as Record<string, unknown>;
          const initId =
            typeof rec.initiator_character_id === 'string' ? rec.initiator_character_id : undefined;
          const recId =
            typeof rec.recipient_character_id === 'string' ? rec.recipient_character_id : undefined;
          scheduleDomain('player-trades', () =>
            invalidatePlayerTradeCaches(campaignId, initId, recId)
          );
        }
      )
      .subscribe();

    return () => {
      Object.values(timersRef.current).forEach(clearTimeout);
      timersRef.current = {};
      void supabase?.removeChannel(channel);
    };
  }, [campaignId, isGuest, userId]);
}
