export const campaignQueryKeys = {
  campaignRoot: (campaignId: string) => ['campaign', campaignId] as const,
  playerCharacters: (campaignId: string, userId: string) =>
    ['campaign', campaignId, 'player-characters', userId] as const,
  activeCharacter: (campaignId: string, userId: string, role: string) =>
    ['campaign', campaignId, 'active-character', userId, role] as const,
  downtimeState: (campaignId: string, characterId: string, userId: string) =>
    ['campaign', campaignId, 'downtime-state', userId, characterId] as const,
  gmDashboardSummary: (campaignId: string, userId: string) =>
    ['campaign', campaignId, 'gm-dashboard-summary', userId] as const,
  gmCharacterSummaries: (campaignId: string, userId: string) =>
    ['campaign', campaignId, 'gm-character-summaries', userId] as const,
  gmCharactersFull: (campaignId: string, userId: string) =>
    ['campaign', campaignId, 'gm-characters-full', userId] as const,
  characterById: (campaignId: string, characterId: string) =>
    ['campaign', campaignId, 'character-by-id', characterId] as const,
  campaignMembers: (campaignId: string) =>
    ['campaign', campaignId, 'members'] as const,
  cyberneticsAssets: (campaignId: string, characterId: string) =>
    ['campaign', campaignId, 'cybernetics-assets', characterId] as const,
  marketplace24h: (campaignId: string) =>
    ['campaign', campaignId, 'marketplace-24h'] as const,
  marketplaceCatalog: (campaignId: string) =>
    ['campaign', campaignId, 'marketplace-catalog'] as const,
  marketplacePurchases: (campaignId: string, userId: string, role: string) =>
    ['campaign', campaignId, 'marketplace-purchases', userId, role] as const,
  factionsHybrid: (campaignId: string) =>
    ['campaign', campaignId, 'factions-hybrid'] as const,
  campaignMaps: (campaignId: string) =>
    ['campaign', campaignId, 'maps'] as const,
  gmDowntimeBundle: (campaignId: string) =>
    ['campaign', campaignId, 'gm-downtime-bundle'] as const,
  playerTrades: (campaignId: string, userId: string) =>
    ['campaign', campaignId, 'player-trades', userId] as const,
  tradeRecipients: (campaignId: string) =>
    ['campaign', campaignId, 'trade-recipients'] as const,
  campaignTour: (campaignId: string, userId: string, role: string) =>
    ['campaign', campaignId, 'tour', userId, role] as const,
};
