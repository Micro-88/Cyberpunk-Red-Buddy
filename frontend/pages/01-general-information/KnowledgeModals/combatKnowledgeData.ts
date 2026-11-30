export interface RangeDvEntry {
  weaponType: string;
  range0_6: number | string;
  range7_12: number | string;
  range13_25: number | string;
  range26_50: number | string;
  range51_100: number | string;
  range100plus: number | string;
  damage: string;
  rof: number | string;
  notes: string;
}

export const FRIDAY_NIGHT_RANGE_DVS: RangeDvEntry[] = [
  { weaponType: 'Pistol (Medium / Heavy)', range0_6: 13, range7_12: 15, range13_25: 20, range26_50: 25, range51_100: 30, range100plus: '-', damage: '2D6 - 3D6', rof: 2, notes: 'Ideal for point-blank indoor corridors; drops off rapidly past 25m.' },
  { weaponType: 'Very Heavy Pistol', range0_6: 13, range7_12: 15, range13_25: 20, range26_50: 25, range51_100: 30, range100plus: '-', damage: '4D6', rof: 1, notes: 'Heavy hand cannon (e.g. Malorian 3516). Punches clean through light vests.' },
  { weaponType: 'SMG (Single Shot / Burst)', range0_6: 15, range7_12: 13, range13_25: 15, range26_50: 20, range51_100: 25, range100plus: '-', damage: '2D6', rof: 1, notes: 'Optimal sweet spot at 7-12m. Can perform 3-round burst autofire.' },
  { weaponType: 'Shotgun (Slug)', range0_6: 13, range7_12: 15, range13_25: 20, range26_50: 25, range51_100: 30, range100plus: '-', damage: '5D6', rof: 1, notes: 'Single heavy solid round. High stopping power at close range.' },
  { weaponType: 'Shotgun (Shell / Buckshot)', range0_6: 13, range7_12: '-', range13_25: '-', range26_50: '-', range51_100: '-', range100plus: '-', damage: '3D6', rof: 1, notes: 'Fires into a 3x3 meter area! All targets inside must beat DV 13 or take 3D6 damage.' },
  { weaponType: 'Assault Rifle', range0_6: 17, range7_12: 16, range13_25: 15, range26_50: 17, range51_100: 20, range100plus: 25, damage: '5D6', rof: 1, notes: 'Supreme battlefield versatility. Highly effective out to 50 meters.' },
  { weaponType: 'Sniper Rifle', range0_6: 30, range7_12: 25, range13_25: 20, range26_50: 16, range51_100: 16, range100plus: 17, damage: '5D6', rof: 1, notes: 'Terrible at point-blank (DV 30), but deadly and easy to hit at 50-100m+.' },
  { weaponType: 'Rocket Launcher / Grenade', range0_6: 16, range7_12: 15, range13_25: 15, range26_50: 17, range51_100: 20, range100plus: 25, damage: '8D6 / 6D6', rof: 1, notes: '10x10 meter blast radius. Destroys soft cover instantly.' }
];

export interface CriticalInjuryEntry {
  roll: number;
  injury: string;
  effect: string;
  quickFix: string;
  treatment: string;
}

export const CRITICAL_INJURIES_TABLE: CriticalInjuryEntry[] = [
  { roll: 2, injury: 'Dismembered Arm', effect: 'Arm is blown clean off! Immediately drop anything held in that arm. Cannot hold 2-handed items.', quickFix: 'None. Requires bionic replacement.', treatment: 'Surgery DV 17 + Cyberarm installation' },
  { roll: 3, injury: 'Broken Ribs', effect: 'At the end of every turn you take a Move Action, suffer 2 damage straight to HP.', quickFix: 'Paramedic DV 13', treatment: 'Surgery DV 13' },
  { roll: 4, injury: 'Collapsed Lung', effect: '-2 to MOVE (minimum 1). Cannot take Run actions.', quickFix: 'Paramedic DV 15', treatment: 'Surgery DV 15' },
  { roll: 5, injury: 'Torn Muscle', effect: '-2 to all attacks made with that limb.', quickFix: 'First Aid DV 13', treatment: 'Surgery DV 13' },
  { roll: 6, injury: 'Foreign Object Lodged', effect: 'Taking a Move action causes 1 HP direct damage.', quickFix: 'First Aid DV 11', treatment: 'Paramedic DV 11' },
  { roll: 7, injury: 'Spinal Injury', effect: 'Next turn, you cannot take any Move action at all.', quickFix: 'Paramedic DV 15', treatment: 'Surgery DV 17' },
  { roll: 8, injury: 'Cracked Skull', effect: 'All Aimed Shots to your head deal triple damage instead of double.', quickFix: 'Paramedic DV 15', treatment: 'Surgery DV 15' },
  { roll: 9, injury: 'Brain Damage', effect: '-2 to all INT, WILL, and TECH checks until repaired.', quickFix: 'None.', treatment: 'Surgery DV 17' },
  { roll: 10, injury: 'Dismembered Leg', effect: 'Leg is severed! MOVE is reduced to 1. Cannot take Run actions. -2 to Evasion.', quickFix: 'None.', treatment: 'Surgery DV 17 + Cyberleg' },
  { roll: 11, injury: 'Lost Eye', effect: '-2 to all Ranged Weapon attacks and sight-based Perception checks.', quickFix: 'None.', treatment: 'Surgery DV 15 + Cyberoptic' },
  { roll: 12, injury: 'Internal Bleeding', effect: 'Suffer 2 direct HP damage at the start of every combat turn.', quickFix: 'Paramedic DV 15', treatment: 'Surgery DV 17' }
];

export interface ArmorTierEntry {
  type: string;
  sp: number;
  penalty: string;
  typicalCost: string;
}

export const ARMOR_TIERS_TABLE: ArmorTierEntry[] = [
  { type: 'Leathers / Kevlar Vest', sp: 4, penalty: 'None', typicalCost: '50 eb' },
  { type: 'Light Armor Jacket', sp: 11, penalty: 'None (Standard Edgerunner Gear)', typicalCost: '100 eb' },
  { type: 'Medium Armor Jacket', sp: 12, penalty: '-2 to REF, DEX, and MOVE', typicalCost: '100 eb' },
  { type: 'Heavy Armor Jacket', sp: 13, penalty: '-2 to REF, DEX, and MOVE', typicalCost: '500 eb' },
  { type: 'Flak Vest / Pants', sp: 15, penalty: '-4 to REF, DEX, and MOVE', typicalCost: '500 eb' },
  { type: 'MetalGear™ Full Exo-Suit', sp: 18, penalty: '-4 to REF, DEX, and MOVE', typicalCost: '1,000 eb' }
];
