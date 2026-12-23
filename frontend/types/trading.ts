export type PlayerTradeMode = 'item_for_item' | 'item_for_eb' | 'eb_for_eb' | 'give';

export type PlayerTradeStatus = 'pending' | 'accepted' | 'declined' | 'cancelled';

export type TradeAssetKind = 'weapon' | 'gear' | 'ammo' | 'cyberware';

export interface TradeAssetSelection {
  kind: TradeAssetKind;
  id: string;
  name: string;
  category: string;
  qty: number;
  summary?: string;
}

export interface CampaignTradeRecipient {
  characterId: string;
  characterName: string;
  characterHandle: string;
  characterRole: string;
  portraitUrl: string;
  ownerUserId: string;
  ownerDisplayName: string;
  isActiveForOwner: boolean;
  isOwnCharacter: boolean;
  cash: number;
}

export interface TradeableCatalogResponse {
  characterId: string;
  characterName: string;
  cash: number;
  items: TradeAssetSelection[];
}

export interface PlayerTradeRecord {
  id: string;
  campaignId: string;
  initiatorUserId: string;
  initiatorCharacterId: string;
  initiatorCharacterName: string;
  initiatorCharacterHandle: string;
  initiatorPortraitUrl: string;
  initiatorOwnerName: string;
  recipientUserId: string;
  recipientCharacterId: string;
  recipientCharacterName: string;
  recipientCharacterHandle: string;
  recipientPortraitUrl: string;
  recipientOwnerName: string;
  tradeMode: PlayerTradeMode;
  status: PlayerTradeStatus;
  offeredEb: number;
  requestedEb: number;
  offeredItems: TradeAssetSelection[];
  requestedItems: TradeAssetSelection[];
  note: string;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
