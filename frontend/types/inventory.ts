export type ItemCategory = 
  | 'all'
  | 'weapons'
  | 'armor'
  | 'cyberware'
  | 'consumables'
  | 'tools'
  | 'clothing'
  | 'ammunition'
  | 'vehicles'
  | 'gear'
  | 'other'
  | 'misc';

export type WeaponClass =
  | 'all'
  | 'pistol'
  | 'smg'
  | 'assault_rifle'
  | 'shotgun'
  | 'sniper'
  | 'melee'
  | 'heavy'
  | 'special';

export type WeaponRarity = 'Common' | 'Standard' | 'Rare' | 'Iconic' | 'Legendary';

export interface WeaponSpecs {
  damage?: string;
  range?: string;
  rof?: string;
  magazine?: number | string;
  caliber?: string;
  weight?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: ItemCategory;
  type: string;
  qty: number;
  weightKg: number;
  price?: number;
  isEquipped?: boolean;
  armorSlot?: 'head' | 'body';
  armorSp?: number;
  armorPenalty?: number;
  rarity?: WeaponRarity;
  description: string;
  specs?: WeaponSpecs;
  mods?: string[];
  condition?: number; // 0 to 100
  iconType?: string;
}

export interface QuickSlotItem {
  slot: number; // 1 to 6
  itemId: string;
  name: string;
  ammo?: string;
  count?: number;
  iconType: string;
}

export interface AttachmentSlot {
  type: 'muzzle' | 'optics' | 'underbarrel' | 'siderail' | 'magazine';
  installedId?: string;
  installedName?: string;
}

export interface WeaponAttachment {
  id: string;
  slot: 'muzzle' | 'optics' | 'underbarrel' | 'siderail' | 'magazine';
  name: string;
  perk: string;
}

export interface StashWeapon {
  id: string;
  name: string;
  type: string;
  weaponClass: WeaponClass;
  damage: string;
  ammo: string;
  weightKg: number;
  status: 'Equipped' | 'Stashed';
  rarity: WeaponRarity;
  description: string;
  specs: WeaponSpecs;
  mods: string[];
  attachments: {
    muzzle?: string;
    optics?: string;
    underbarrel?: string;
    siderail?: string;
    magazine?: string;
  };
  condition: number;
}

export type MarketplaceCategory =
  | 'weapons'
  | 'armor'
  | 'clothing'
  | 'gear'
  | 'cyberware'
  | 'consumables'
  | 'vehicles'
  | 'other';

export interface MarketplaceItem {
  id: string;
  name: string;
  category: MarketplaceCategory;
  type: string;
  price: number;
  description: string;
  image?: string;
  specs?: WeaponSpecs;
  requirements?: {
    skill?: string;
    ref?: number;
    tech?: number;
  };
  attachmentsSummary?: {
    muzzle?: string;
    optics?: string;
    underbarrel?: string;
    magazine?: string;
    siderail?: string;
  };
  detailsBullets?: string[];
}
