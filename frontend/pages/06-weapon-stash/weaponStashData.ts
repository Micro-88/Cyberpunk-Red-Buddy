import { StashWeapon, WeaponAttachment, WeaponClass } from '../../types/inventory';

export const WEAPON_CLASSES: { id: WeaponClass; label: string; icon: string }[] = [
  { id: 'all', label: 'ALL WEAPONS', icon: '⚔️' },
  { id: 'pistol', label: 'PISTOL', icon: '🔫' },
  { id: 'smg', label: 'SMG', icon: '⚡' },
  { id: 'assault_rifle', label: 'ASSAULT RIFLE', icon: '🎯' },
  { id: 'shotgun', label: 'SHOTGUN', icon: '💥' },
  { id: 'sniper', label: 'SNIPER', icon: '🔭' },
  { id: 'melee', label: 'MELEE', icon: '🗡️' },
  { id: 'heavy', label: 'HEAVY', icon: '💣' },
  { id: 'special', label: 'SPECIAL', icon: '✨' }
];

export const INITIAL_STASH_WEAPONS: StashWeapon[] = [
  {
    id: 'arasaka-1204',
    name: 'Arasaka 1204',
    type: 'Pistol',
    weaponClass: 'pistol',
    damage: '4d6',
    ammo: '12/12',
    weightKg: 1.2,
    status: 'Equipped',
    rarity: 'Rare',
    description: 'The Arasaka 1204 is a reliable and widely used sidearm, favored for its balance of power, accuracy, and ease of maintenance.',
    specs: {
      damage: '4d6',
      range: 'Medium',
      rof: 'Semi-Auto',
      magazine: 12,
      caliber: '9mm',
      weight: '1.2 kg'
    },
    mods: ['Smart Link', 'Suppressor'],
    attachments: {
      muzzle: 'Suppressor',
      optics: undefined,
      underbarrel: undefined,
      siderail: undefined,
      magazine: 'Extended Mag'
    },
    condition: 85
  },
  {
    id: 'combat-knife',
    name: 'Combat Knife',
    type: 'Melee',
    weaponClass: 'melee',
    damage: '2d6',
    ammo: '-',
    weightKg: 0.5,
    status: 'Stashed',
    rarity: 'Common',
    description: 'Titanium-alloy tactical trench knife with micro-serrated serrations along spine.',
    specs: {
      damage: '2d6',
      range: 'Melee',
      rof: '2',
      weight: '0.5 kg'
    },
    mods: ['Mono-edged'],
    attachments: {},
    condition: 92
  },
  {
    id: 'katana',
    name: 'Katana',
    type: 'Melee',
    weaponClass: 'melee',
    damage: '2d8',
    ammo: '-',
    weightKg: 1.1,
    status: 'Stashed',
    rarity: 'Rare',
    description: 'Arasaka ceremonial carbon-fiber katana with an ionized edge that cuts through chrome chassis.',
    specs: {
      damage: '2d8',
      range: 'Melee',
      rof: '2',
      weight: '1.1 kg'
    },
    mods: ['Ionized Edge'],
    attachments: {},
    condition: 98
  },
  {
    id: 'kagami-r7',
    name: 'Kagami R-7',
    type: 'SMG',
    weaponClass: 'smg',
    damage: '2d6',
    ammo: '30/30',
    weightKg: 1.5,
    status: 'Stashed',
    rarity: 'Standard',
    description: 'High-cyclic compact SMG. Spits lead at 1,100 rounds per minute in close quarter firefights.',
    specs: {
      damage: '2d6',
      range: 'Close',
      rof: 'Auto / 3',
      magazine: 30,
      caliber: '9mm',
      weight: '1.5 kg'
    },
    mods: ['Extended Mag'],
    attachments: {
      magazine: 'Extended Mag'
    },
    condition: 90
  },
  {
    id: 'militech-m10af',
    name: 'Militech M-10AF',
    type: 'Assault Rifle',
    weaponClass: 'assault_rifle',
    damage: '5d6',
    ammo: '30/30',
    weightKg: 3.5,
    status: 'Stashed',
    rarity: 'Rare',
    description: 'Standard issue Militech infantry combat rifle. Renowned for stopping power and modular receiver.',
    specs: {
      damage: '5d6',
      range: 'Long',
      rof: 'Semi / Burst',
      magazine: 30,
      caliber: '5.56 NATO',
      weight: '3.5 kg'
    },
    mods: ['Heavy Barrel'],
    attachments: {
      optics: 'Holographic Sight'
    },
    condition: 88
  },
  {
    id: 'db2-satara',
    name: 'DB-2 Satara',
    type: 'Shotgun',
    weaponClass: 'shotgun',
    damage: '3d6',
    ammo: '2/2',
    weightKg: 4.0,
    status: 'Stashed',
    rarity: 'Standard',
    description: 'Electromagnetic double-barrel tech shotgun. Charged slug pierces cover before tearing targets apart.',
    specs: {
      damage: '3d6',
      range: 'Close',
      rof: '2',
      magazine: 2,
      caliber: '12 Gauge Tech',
      weight: '4.0 kg'
    },
    mods: ['Magnetic Choke'],
    attachments: {},
    condition: 82
  },
  {
    id: 'overwatch',
    name: 'Overwatch',
    type: 'Sniper Rifle',
    weaponClass: 'sniper',
    damage: '5d6',
    ammo: '4/4',
    weightKg: 4.8,
    status: 'Stashed',
    rarity: 'Iconic',
    description: 'Custom silenced anti-materiel sniper rifle favored by top Nomad marksmen in the Badlands.',
    specs: {
      damage: '5d6',
      range: 'Extreme',
      rof: 'Bolt-Action',
      magazine: 4,
      caliber: '.50 Cal',
      weight: '4.8 kg'
    },
    mods: ['Integral Suppressor', 'Smart Scope'],
    attachments: {
      muzzle: 'Suppressor',
      optics: 'High-Mag Scope'
    },
    condition: 95
  },
  {
    id: 'tsunami-nekomata',
    name: 'Tsunami Nekomata',
    type: 'Heavy Weapon',
    weaponClass: 'heavy',
    damage: '4d6',
    ammo: '10/10',
    weightKg: 5.2,
    status: 'Stashed',
    rarity: 'Iconic',
    description: 'Break-action rail sniper manufactured by Tsunami Arms. Kinetic accelerator vaporizes targets through concrete.',
    specs: {
      damage: '4d6',
      range: 'Extreme',
      rof: 'Semi-Auto',
      magazine: 10,
      caliber: 'Rail Slug',
      weight: '5.2 kg'
    },
    mods: ['Capacitor Boost'],
    attachments: {},
    condition: 91
  }
];

export const AVAILABLE_ATTACHMENTS: WeaponAttachment[] = [
  { id: 'suppressor', slot: 'muzzle', name: 'Suppressor', perk: '+1 Stealth' },
  { id: 'compensator', slot: 'muzzle', name: 'Compensator', perk: '+1 Accuracy' },
  { id: 'flash-hider', slot: 'muzzle', name: 'Flash Hider', perk: '+1 Stealth' },
  { id: 'brake', slot: 'muzzle', name: 'Brake', perk: '+1 Recoil' },
  { id: 'extended-mag', slot: 'magazine', name: 'Extended Mag', perk: '+6 Ammo' },
  { id: 'drum-mag', slot: 'magazine', name: 'Drum Mag', perk: '+12 Ammo' },
  { id: 'holo-sight', slot: 'optics', name: 'Holo Sight', perk: '+1 Crit' },
  { id: 'thermal-scope', slot: 'optics', name: 'Thermal Scope', perk: 'Thermal Vision' },
  { id: 'angled-grip', slot: 'underbarrel', name: 'Angled Grip', perk: '+1 Handling' },
  { id: 'laser-sight', slot: 'siderail', name: 'Laser Sight', perk: '+1 Hip Fire' }
];
