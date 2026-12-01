import {
  MarketplaceCategoryKey,
  MarketplaceItemInput,
} from '../../types/campaign';

export const MARKETPLACE_CATEGORIES: {
  id: MarketplaceCategoryKey;
  label: string;
  icon: string;
}[] = [
  { id: 'weapons', label: 'WEAPONS', icon: '🔫' },
  { id: 'armor', label: 'ARMOR', icon: '🛡️' },
  { id: 'clothing', label: 'CLOTHING', icon: '🧥' },
  { id: 'gear', label: 'GEAR', icon: '🧰' },
  { id: 'cyberware', label: 'CYBERWARE', icon: '🦾' },
  { id: 'consumables', label: 'CONSUMABLES', icon: '💊' },
  { id: 'vehicles', label: 'VEHICLES', icon: '🚗' },
  { id: 'other', label: 'OTHER', icon: '📦' },
];

export const MARKETPLACE_GRAPHIC_PRESETS: {
  id: string;
  label: string;
  category: MarketplaceCategoryKey;
}[] = [
  { id: 'malorian-arms-3516', label: 'Heavy Pistol Vector', category: 'weapons' },
  { id: 'arasaka-1204', label: 'Arasaka Pistol Vector', category: 'weapons' },
  { id: 'militech-m10af', label: 'Assault Rifle / SMG Vector', category: 'weapons' },
  { id: 'kendachi-monosword', label: 'Katana / Monosword Vector', category: 'weapons' },
  { id: 'combat-knife', label: 'Combat Knife Vector', category: 'weapons' },
  { id: 'tactical-vest', label: 'Body Armor / Vest Vector', category: 'armor' },
  { id: 'moto-jacket', label: 'Streetwear / Jacket Vector', category: 'clothing' },
  { id: 'backpack', label: 'Carryall / Backpack Vector', category: 'gear' },
  { id: 'lockpick', label: 'Tech Tools / Lockpick Vector', category: 'gear' },
  { id: 'smart-glasses', label: 'Cyberoptics / Smart Glasses Vector', category: 'cyberware' },
  { id: 'stamina-booster', label: 'Bio-Booster / Stim Vector', category: 'consumables' },
  { id: 'medkit', label: 'Trauma Medkit Vector', category: 'consumables' },
  { id: 'yaiba-kusanagi', label: 'Sport Moto / Vehicle Vector', category: 'vehicles' },
  { id: 'data-chip', label: 'Data Shard / Misc Vector', category: 'other' },
];

export const MARKETPLACE_QUICK_TEMPLATES: MarketplaceItemInput[] = [
  {
    itemName: 'Malorian Arms 3516',
    itemType: 'Very Heavy Pistol',
    category: 'weapons',
    price: 1200,
    description: 'High-impact custom handgun favored by Solos and Night City legends.',
    imageUrl: null,
    isAvailable: true,
    itemData: {
      category: 'weapons',
      graphicId: 'malorian-arms-3516',
      rarity: 'Iconic',
      weightKg: 1.5,
      damage: '4D6',
      weaponType: 'Very Heavy Pistol',
      magazineCapacity: 8,
      range: 'Medium (0-25m)',
      rof: 1,
      caliber: '12mm',
      availableAttachments: ['Smartgun Link', 'Extended Magazine', 'Snub Barrel'],
      requirements: { skill: 'Handgun', ref: 7, tech: 5 },
    },
  },
  {
    itemName: 'Militech M-10AF Assault Rifle',
    itemType: 'Assault Rifle',
    category: 'weapons',
    price: 500,
    description: 'Standard-issue Night City tactical rifle capable of Autofire bursts.',
    imageUrl: null,
    isAvailable: true,
    itemData: {
      category: 'weapons',
      graphicId: 'militech-m10af',
      rarity: 'Standard',
      weightKg: 3.5,
      damage: '5D6',
      weaponType: 'Assault Rifle',
      magazineCapacity: 25,
      range: 'Long (0-400m)',
      rof: 1,
      caliber: '5.56mm',
      availableAttachments: ['Holo Sight', 'Drum Magazine', 'Underbarrel Grenade Launcher'],
      requirements: { skill: 'Shoulder Arms', ref: 6, tech: 4 },
    },
  },
  {
    itemName: 'Light Armorjack',
    itemType: 'Body Armor',
    category: 'armor',
    price: 100,
    description: 'Lightweight Kevlar and plastic composite weave offering SP 11 without mobility penalty.',
    imageUrl: null,
    isAvailable: true,
    itemData: {
      category: 'armor',
      graphicId: 'tactical-vest',
      rarity: 'Standard',
      weightKg: 2.5,
      stoppingPower: 11,
      armorType: 'Body Armor',
      armorPenalty: 0,
    },
  },
  {
    itemName: 'Urban Flash Moto Jacket',
    itemType: 'Urban Flash Jacket',
    category: 'clothing',
    price: 150,
    description: 'LED-lined synthetic street jacket popular on the Neon Night Market circuit.',
    imageUrl: null,
    isAvailable: true,
    itemData: {
      category: 'clothing',
      graphicId: 'moto-jacket',
      rarity: 'Standard',
      weightKg: 1.2,
      style: 'Urban Flash',
      customProperties: { Durability: 'Synthetic PVC weave', Style: 'Urban Flash' },
    },
  },
  {
    itemName: 'Kirama Cyberdeck (7 Slots)',
    itemType: 'Cyberdeck',
    category: 'gear',
    price: 500,
    description: 'Portable Netrunner cyberdeck with 7 hardware/program slots and Net link port.',
    imageUrl: null,
    isAvailable: true,
    itemData: {
      category: 'gear',
      graphicId: 'lockpick',
      rarity: 'Standard',
      weightKg: 1.0,
      effect: '7 Program / Hardware Slots for NET Architectures',
      customProperties: { Slots: '7', Interface: 'Neural Link Plug' },
    },
  },
  {
    itemName: 'Sandevistan Speedware',
    itemType: 'Neuralware',
    category: 'cyberware',
    price: 500,
    description: 'Spinal reflex accelerator providing +3 to Initiative rolls for 1 minute.',
    imageUrl: null,
    isAvailable: true,
    itemData: {
      category: 'cyberware',
      graphicId: 'smart-glasses',
      rarity: 'Rare',
      weightKg: 0.3,
      humanityLoss: '7 (2D6)',
      installationRequirement: 'Neural Link & Clinic / Ripperdoc',
      cyberwareSlot: 'Neural Link',
      effect: '+3 Initiative for 1 minute (1 hr cooldown)',
    },
  },
  {
    itemName: 'Speedheal Injector',
    itemType: 'Pharmaceutical / Stim',
    category: 'consumables',
    price: 100,
    description: 'Trauma Team rapid cellular-repair airhypo injection restoring BODY+WILL HP.',
    imageUrl: null,
    isAvailable: true,
    itemData: {
      category: 'consumables',
      graphicId: 'stamina-booster',
      rarity: 'Common',
      weightKg: 0.2,
      effect: 'Restores BODY + WILL HP once per day',
      duration: 'Instantaneous',
    },
  },
  {
    itemName: 'Yaiba Kusanagi CT-3X',
    itemType: 'Superbike',
    category: 'vehicles',
    price: 25000,
    description: 'High-speed twin-rotor sport motorcycle built for Night City expressways.',
    imageUrl: null,
    isAvailable: true,
    itemData: {
      category: 'vehicles',
      graphicId: 'yaiba-kusanagi',
      rarity: 'Rare',
      weightKg: 220,
      topSpeed: '240 km/h (150 mph)',
      seats: 2,
      customProperties: { SDP: '35', Speed: '40 MOVE (Combat)' },
    },
  },
  {
    itemName: 'Encrypted Data Shard',
    itemType: 'Data / Contraband',
    category: 'other',
    price: 200,
    description: 'Biometrically locked corporate memory chip containing black-market coordinates.',
    imageUrl: null,
    isAvailable: true,
    itemData: {
      category: 'other',
      graphicId: 'data-chip',
      rarity: 'Standard',
      weightKg: 0.1,
      customProperties: { Encryption: 'DV15 Cryptography', Capacity: '10 TB' },
    },
  },
];

export function resolveGraphicIdForItem(
  itemName: string,
  category: MarketplaceCategoryKey,
  explicitGraphicId?: string
): string {
  if (explicitGraphicId && explicitGraphicId.trim()) {
    return explicitGraphicId.trim();
  }
  const lower = itemName.toLowerCase();
  if (lower.includes('malorian')) return 'malorian-arms-3516';
  if (lower.includes('arasaka')) return 'arasaka-1204';
  if (lower.includes('katana') || lower.includes('monosword') || lower.includes('sword')) return 'kendachi-monosword';
  if (lower.includes('knife') || lower.includes('dagger')) return 'combat-knife';
  if (lower.includes('rifle') || lower.includes('smg') || lower.includes('shotgun')) return 'militech-m10af';
  if (lower.includes('pistol')) return 'malorian-arms-3516';
  if (lower.includes('medkit') || lower.includes('medtech') || lower.includes('trauma')) return 'medkit';
  if (lower.includes('glasses') || lower.includes('optic')) return 'smart-glasses';

  switch (category) {
    case 'weapons':
      return 'malorian-arms-3516';
    case 'armor':
      return 'tactical-vest';
    case 'clothing':
      return 'moto-jacket';
    case 'gear':
      return 'backpack';
    case 'cyberware':
      return 'smart-glasses';
    case 'consumables':
      return 'stamina-booster';
    case 'vehicles':
      return 'yaiba-kusanagi';
    default:
      return 'data-chip';
  }
}
