export const campaignQueryKeys = {
  playerCharacters: (campaignId: string, userId: string) =>
    ['campaign', campaignId, 'player-characters', userId] as const,
  activeCharacter: (campaignId: string, userId: string, role: string) =>
    ['campaign', campaignId, 'active-character', userId, role] as const,
  downtimeState: (campaignId: string, characterId: string, userId: string) =>
    ['campaign', campaignId, 'downtime-state', userId, characterId] as const,
  marketplacePurchases: (campaignId: string, userId: string, role: string) =>
    ['campaign', campaignId, 'marketplace-purchases', userId, role] as const,
};
