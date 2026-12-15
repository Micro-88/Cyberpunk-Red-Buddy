import { CompleteCharacter } from './character';
import { CyberneticEffectDefinition, HomebrewCyberneticDefinition } from './cybernetics';

export type CampaignRole = 'gm' | 'player';

export type CampaignEdition = 'cyberpunk_red_2040s' | 'cyberpunk_edgerunners_2070s';

export type CampaignCharacterType = 'pc' | 'npc';

export interface CampaignSummary {
  id: string;
  name: string;
  description: string | null;
  edition: CampaignEdition;
  joinCode: string | null;
  createdAt: string | null;
  createdBy: string | null;
  gmName: string | null;
  role: CampaignRole;
  joinedAt: string | null;
}

export interface CreateCampaignResult {
  campaign?: CampaignSummary;
  error?: string;
}

export interface JoinCampaignResult {
  success: boolean;
  campaignId?: string;
  alreadyMember?: boolean;
  error?: string;
}

export interface CrewActiveCharacterSummary {
  characterId: string;
  characterName: string;
  role: string;
  handle: string;
  portraitUrl: string;
  currentHp: number | null;
  maxHp: number | null;
}

export interface CampaignMemberRecord {
  userId: string;
  campaignId: string;
  role: CampaignRole;
  username: string;
  displayName: string | null;
  avatarUrl: string | null;
  joinedAt: string | null;
  createdAt: string | null;
  activeCharacter?: CampaignCharacterRecord | null;
  activeCrewCharacter?: CrewActiveCharacterSummary | null;
}

export interface CampaignCharacterRecord {
  id: string;
  campaignId: string;
  ownerUserId: string;
  characterName: string;
  characterType: CampaignCharacterType;
  characterData: CompleteCharacter;
  createdAt: string | null;
  updatedAt: string | null;
}

export type MarketplaceCategoryKey =
  | 'weapons'
  | 'armor'
  | 'clothing'
  | 'gear'
  | 'cyberware'
  | 'consumables'
  | 'vehicles'
  | 'other';

export interface CampaignMarketplaceItemData {
  category?: MarketplaceCategoryKey;
  catalogSourceId?: string;
  catalogSeedCategory?: string;
  dlcSource?: string;
  nmiSection?: string;
  nmiSubsection?: string;
  sourceBook?: string;
  priceTier?: string;
  costNote?: string;
  marketShelfCategory?: string;
  graphicId?: string;
  rarity?: string;
  weightKg?: number;
  // Weapons
  damage?: string;
  weaponType?: string;
  magazineCapacity?: string | number;
  range?: string;
  rof?: string | number;
  caliber?: string;
  availableAttachments?: string[];
  requirements?: {
    skill?: string;
    ref?: number;
    tech?: number;
  };
  // Armor
  stoppingPower?: number;
  armorType?: string;
  armorPenalty?: number;
  // Cyberware
  humanityLoss?: string | number;
  installationRequirement?: string;
  cyberwareSlot?: string;
  bodySystem?: string;
  isHomebrew?: boolean;
  homebrew?: HomebrewCyberneticDefinition;
  effects?: CyberneticEffectDefinition[];
  // Vehicles / Consumables / Gear / Clothing / Other
  topSpeed?: string;
  seats?: string | number;
  effect?: string;
  duration?: string;
  style?: string;
  customProperties?: Record<string, string>;
  specs?: Record<string, string | number>;
  detailsBullets?: string[];
}

export interface CampaignMarketplaceItem {
  id: string;
  campaignId: string;
  itemName: string;
  itemType: string;
  category: MarketplaceCategoryKey;
  description: string;
  price: number;
  sourcePrice?: number;
  itemData: CampaignMarketplaceItemData;
  imageUrl: string | null;
  isAvailable: boolean;
  createdBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface MarketplaceItemInput {
  itemName: string;
  itemType: string;
  category: MarketplaceCategoryKey;
  description: string;
  price: number;
  itemData: CampaignMarketplaceItemData;
  imageUrl: string | null;
  isAvailable: boolean;
}

export interface CampaignMarketplacePurchase {
  id: string;
  campaignId: string;
  itemId: string | null;
  characterId: string | null;
  buyerUserId: string;
  buyerName?: string;
  characterName?: string;
  itemSnapshot: {
    id?: string;
    item_name?: string;
    item_type?: string;
    category?: string;
    description?: string;
    price?: number;
    image_url?: string | null;
    character_name?: string;
    item_data?: CampaignMarketplaceItemData;
  };
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  purchasedAt: string | null;
}
