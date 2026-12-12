import { InventoryItem, QuickSlotItem } from '../../types/inventory';

export const INITIAL_INVENTORY_ITEMS: InventoryItem[] = [
  {
    id: 'arasaka-1204',
    name: 'Arasaka 1204',
    category: 'weapons',
    type: 'Pistol',
    qty: 1,
    weightKg: 1.2,
    isEquipped: true,
    rarity: 'Standard',
    description: 'The Arasaka 1204 is a reliable and widely used sidearm, favored for its balance of power, accuracy, and ease of maintenance.',
    specs: {
      damage: '4D6',
      range: 'Medium',
      rof: 'Semi-Auto',
      magazine: 12,
      caliber: '9mm',
      weight: '1.2 kg'
    },
    mods: ['Smart Link', 'Suppressor'],
    condition: 85,
    iconType: 'weapon'
  },
  {
    id: 'combat-knife',
    name: 'Combat Knife',
    category: 'weapons',
    type: 'Melee',
    qty: 1,
    weightKg: 0.5,
    isEquipped: true,
    rarity: 'Common',
    description: 'Standard military mono-edge trench knife. Silent, sharp, and cuts through synthetic fibers with surgical precision.',
    specs: {
      damage: '2D6',
      range: 'Close',
      rof: '2',
      weight: '0.5 kg'
    },
    mods: ['Mono-edged Blade'],
    condition: 92,
    iconType: 'melee'
  },
  {
    id: 'katana',
    name: 'Katana',
    category: 'weapons',
    type: 'Melee',
    qty: 1,
    weightKg: 1.1,
    isEquipped: false,
    rarity: 'Rare',
    description: 'High-frequency vibration katana forged from high-tensile carbon alloy. Slice limbs with grace.',
    specs: {
      damage: '2D8',
      range: 'Close',
      rof: '2',
      weight: '1.1 kg'
    },
    mods: ['High-Frequency Edge'],
    condition: 98,
    iconType: 'melee'
  },
  {
    id: 'tactical-vest',
    name: 'Tactical Vest',
    category: 'armor',
    type: 'Armor',
    qty: 1,
    weightKg: 2.5,
    isEquipped: true,
    rarity: 'Standard',
    description: 'Reinforced aramid ballistic vest providing torso protection against standard handgun and shotgun fire.',
    specs: {
      damage: 'SP 11',
      weight: '2.5 kg'
    },
    mods: ['Thermal Lining'],
    condition: 80,
    iconType: 'armor'
  },
  {
    id: 'smart-glasses',
    name: 'Smart Glasses',
    category: 'cyberware',
    type: 'Cyberware',
    qty: 1,
    weightKg: 0.3,
    isEquipped: true,
    rarity: 'Rare',
    description: 'External HUD eyewear with biometric scanning, low-light thermal imaging, and wireless smart-gun telemetry.',
    specs: {
      range: '50m Sensor',
      weight: '0.3 kg'
    },
    mods: ['Low-Light / UV', 'Target Analysis'],
    condition: 100,
    iconType: 'cyberware'
  },
  {
    id: 'medkit',
    name: 'Medkit',
    category: 'consumables',
    type: 'Consumable',
    qty: 3,
    weightKg: 0.5,
    isEquipped: false,
    rarity: 'Common',
    description: 'Trauma Team standard emergency medical field kit. Contains coagulant foam, bio-monitors, and sterile stim-patches.',
    specs: {
      damage: '+10 HP',
      rof: 'Single Use',
      weight: '0.5 kg'
    },
    mods: ['Rapid Coagulant'],
    condition: 100,
    iconType: 'consumable'
  },
  {
    id: 'stamina-booster',
    name: 'Stamina Booster',
    category: 'consumables',
    type: 'Consumable',
    qty: 2,
    weightKg: 0.2,
    isEquipped: false,
    rarity: 'Standard',
    description: 'Adrenaline and glucose cocktail injected directly into the bloodstream. Increases MOVE and reaction times for 1 hour.',
    specs: {
      damage: '+2 MOVE',
      rof: 'Single Use',
      weight: '0.2 kg'
    },
    mods: ['Synthetic Epinephrine'],
    condition: 100,
    iconType: 'consumable'
  },
  {
    id: 'lockpick-set',
    name: 'Lockpick Set',
    category: 'tools',
    type: 'Tool',
    qty: 1,
    weightKg: 0.3,
    isEquipped: false,
    rarity: 'Common',
    description: 'Precision mechanical lockpicks and bypass pins for analog and electronic lock cylinders.',
    specs: {
      damage: '+1 Pick Lock',
      weight: '0.3 kg'
    },
    mods: ['Tension Wrench Set'],
    condition: 90,
    iconType: 'tool'
  },
  {
    id: 'moto-jacket',
    name: 'Moto Jacket',
    category: 'clothing',
    type: 'Clothing',
    qty: 1,
    weightKg: 1.0,
    isEquipped: false,
    rarity: 'Common',
    description: 'Heavy synthetic leather armored jacket with internal Kevlar weave. Classic street nomad styling.',
    specs: {
      damage: 'SP 4',
      weight: '1.0 kg'
    },
    mods: ['Weatherproofing'],
    condition: 75,
    iconType: 'clothing'
  },
  {
    id: 'chip',
    name: 'Chip',
    category: 'misc',
    type: 'Misc',
    qty: 5,
    weightKg: 0.1,
    isEquipped: false,
    rarity: 'Standard',
    description: 'Encrypted flash storage shards with military-grade partition locking. Contains confidential Night City databanks.',
    specs: {
      range: 'Data Shard',
      weight: '0.1 kg'
    },
    mods: ['256-bit Encryption'],
    condition: 100,
    iconType: 'misc'
  }
];

export const INITIAL_QUICK_SLOTS: QuickSlotItem[] = [
  { slot: 1, itemId: 'arasaka-1204', name: 'Arasaka 1204', ammo: '12/12', iconType: 'weapon' },
  { slot: 2, itemId: 'combat-knife', name: 'Combat Knife', iconType: 'melee' },
  { slot: 3, itemId: 'medkit', name: 'Medkit', count: 3, iconType: 'consumable' },
  { slot: 4, itemId: 'stamina-booster', name: 'Stamina Booster', count: 2, iconType: 'consumable' },
  { slot: 5, itemId: 'smart-glasses', name: 'Smart Glasses', iconType: 'cyberware' },
  { slot: 6, itemId: 'chip', name: 'Chip', count: 5, iconType: 'misc' }
];

export const CATEGORY_COUNTS: { id: string; label: string; count: number; icon: string }[] = [
  { id: 'all', label: 'All Items', count: 42, icon: '📦' },
  { id: 'weapons', label: 'Weapons', count: 8, icon: '🔫' },
  { id: 'armor', label: 'Armor', count: 4, icon: '🛡️' },
  { id: 'cyberware', label: 'Cyberware', count: 6, icon: '🧠' },
  { id: 'consumables', label: 'Consumables', count: 7, icon: '💊' },
  { id: 'tools', label: 'Tools', count: 5, icon: '🔧' },
  { id: 'clothing', label: 'Clothing', count: 6, icon: '🧥' },
  { id: 'ammunition', label: 'Ammunition', count: 0, icon: '◉' },
  { id: 'vehicles', label: 'Vehicles', count: 0, icon: '🚗' },
  { id: 'gear', label: 'General Gear', count: 0, icon: '🎒' },
  { id: 'other', label: 'Other', count: 0, icon: '💾' },
  { id: 'misc', label: 'Miscellaneous', count: 6, icon: '💾' }
];
