import { campaignQueryClient } from '../campaigns/campaignQueryClient';
import { campaignQueryKeys } from '../campaigns/campaignQueryKeys';
import { invalidateCachedDomain } from './campaignCache';

export async function invalidateCharacterCaches(
  campaignId: string,
  characterId?: string | null
): Promise<void> {
  if (!campaignId) return;
  await Promise.all([
    invalidateCachedDomain(campaignId, 'gm-dashboard-summary'),
    invalidateCachedDomain(campaignId, 'gm-character-summaries'),
    invalidateCachedDomain(campaignId, 'gm-characters-full'),
    invalidateCachedDomain(campaignId, 'player-characters'),
    invalidateCachedDomain(campaignId, 'active-character'),
    characterId
      ? invalidateCachedDomain(campaignId, 'character-by-id', characterId)
      : Promise.resolve(),
  ]);

  await Promise.all([
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'gm-dashboard-summary'] }),
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'gm-character-summaries'] }),
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'gm-characters-full'] }),
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'player-characters'] }),
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'active-character'] }),
    characterId
      ? campaignQueryClient.invalidateQueries({
          queryKey: campaignQueryKeys.characterById(campaignId, characterId),
        })
      : Promise.resolve(),
  ]);
}

export async function invalidateInventoryCaches(
  campaignId: string,
  characterId?: string | null
): Promise<void> {
  await invalidateCharacterCaches(campaignId, characterId);
  if (characterId) {
    await invalidateCachedDomain(campaignId, 'cybernetics-assets', characterId);
    await campaignQueryClient.invalidateQueries({
      queryKey: campaignQueryKeys.cyberneticsAssets(campaignId, characterId),
    });
  }
}

export async function invalidateCurrencyCaches(
  campaignId: string,
  characterId?: string | null
): Promise<void> {
  await invalidateCharacterCaches(campaignId, characterId);
  await invalidateCachedDomain(campaignId, 'marketplace-purchases');
  await campaignQueryClient.invalidateQueries({
    queryKey: ['campaign', campaignId, 'marketplace-purchases'],
  });
}

export async function invalidateMarketplaceCaches(campaignId: string): Promise<void> {
  if (!campaignId) return;
  await Promise.all([
    invalidateCachedDomain(campaignId, 'marketplace-24h'),
    invalidateCachedDomain(campaignId, 'marketplace-catalog'),
    invalidateCachedDomain(campaignId, 'marketplace-purchases'),
    invalidateCachedDomain(campaignId, 'gm-dashboard-summary'),
  ]);
  await Promise.all([
    campaignQueryClient.invalidateQueries({ queryKey: campaignQueryKeys.marketplace24h(campaignId) }),
    campaignQueryClient.invalidateQueries({ queryKey: campaignQueryKeys.marketplaceCatalog(campaignId) }),
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'marketplace-purchases'] }),
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'gm-dashboard-summary'] }),
  ]);
}

export async function invalidateFactionCaches(campaignId: string): Promise<void> {
  if (!campaignId) return;
  await Promise.all([
    invalidateCachedDomain(campaignId, 'factions-hybrid'),
    invalidateCachedDomain(campaignId, 'gm-dashboard-summary'),
  ]);
  await Promise.all([
    campaignQueryClient.invalidateQueries({ queryKey: campaignQueryKeys.factionsHybrid(campaignId) }),
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'gm-dashboard-summary'] }),
  ]);
}

export async function invalidateMapCaches(campaignId: string): Promise<void> {
  if (!campaignId) return;
  await invalidateCachedDomain(campaignId, 'campaign-maps');
  await campaignQueryClient.invalidateQueries({ queryKey: campaignQueryKeys.campaignMaps(campaignId) });
}

export async function invalidateDowntimeCaches(campaignId: string): Promise<void> {
  if (!campaignId) return;
  await Promise.all([
    invalidateCachedDomain(campaignId, 'gm-downtime-bundle'),
    invalidateCachedDomain(campaignId, 'gm-dashboard-summary'),
    invalidateCachedDomain(campaignId, 'downtime-state'),
  ]);
  await Promise.all([
    campaignQueryClient.invalidateQueries({ queryKey: campaignQueryKeys.gmDowntimeBundle(campaignId) }),
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'gm-dashboard-summary'] }),
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'downtime-state'] }),
  ]);
}

export async function invalidatePlayerTradeCaches(
  campaignId: string,
  initiatorCharacterId?: string | null,
  recipientCharacterId?: string | null
): Promise<void> {
  if (!campaignId) return;
  await Promise.all([
    invalidateCachedDomain(campaignId, 'player-trades'),
    invalidateCachedDomain(campaignId, 'trade-recipients'),
    invalidateInventoryCaches(campaignId, initiatorCharacterId),
    recipientCharacterId && recipientCharacterId !== initiatorCharacterId
      ? invalidateInventoryCaches(campaignId, recipientCharacterId)
      : Promise.resolve(),
  ]);
  await Promise.all([
    campaignQueryClient.invalidateQueries({ queryKey: ['campaign', campaignId, 'player-trades'] }),
    campaignQueryClient.invalidateQueries({ queryKey: campaignQueryKeys.tradeRecipients(campaignId) }),
  ]);
}
