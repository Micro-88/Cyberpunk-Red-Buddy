import { InventoryGearItem, WeaponItem } from '../types/character';
import { InventoryItem, ItemCategory, StashWeapon, WeaponClass } from '../types/inventory';

function inferWeaponClass(nameOrType: string): WeaponClass {
  const lower = nameOrType.toLowerCase();
  if (lower.includes('sniper')) return 'sniper';
  if (lower.includes('shotgun')) return 'shotgun';
  if (lower.includes('assault') || lower.includes('rifle')) return 'assault_rifle';
  if (lower.includes('smg') || lower.includes('submachine')) return 'smg';
  if (lower.includes('melee') || lower.includes('blade') || lower.includes('knife') || lower.includes('katana') || lower.includes('sword')) return 'melee';
  if (lower.includes('heavy') || lower.includes('launcher') || lower.includes('rail')) return 'heavy';
  if (lower.includes('pistol') || lower.includes('revolver')) return 'pistol';
  return 'special';
}

function inferWeaponTypeLabel(weaponClass: WeaponClass): string {
  switch (weaponClass) {
    case 'pistol': return 'Pistol';
    case 'smg': return 'SMG';
    case 'assault_rifle': return 'Assault Rifle';
    case 'shotgun': return 'Shotgun';
    case 'sniper': return 'Sniper Rifle';
    case 'melee': return 'Melee';
    case 'heavy': return 'Heavy Weapon';
    default: return 'Special Weapon';
  }
}

export function weaponItemToStashWeapon(w: WeaponItem): StashWeapon {
  const weaponClass = w.weaponClass || inferWeaponClass(`${w.type || ''} ${w.name}`);
  const typeLabel = w.type || inferWeaponTypeLabel(weaponClass);
  const damage = w.dmg || w.specs?.damage || '2d6';

  return {
    id: w.id,
    name: w.name,
    type: typeLabel,
    weaponClass,
    damage,
    ammo: w.ammo || '-',
    weightKg: typeof w.weightKg === 'number' ? w.weightKg : 1.0,
    status: w.status || 'Equipped',
    rarity: w.rarity || 'Standard',
    description: w.notes || '',
    specs: {
      damage,
      rof: String(w.rof || 1),
      weight: `${typeof w.weightKg === 'number' ? w.weightKg : 1.0} kg`,
      ...(w.specs || {}),
    },
    mods: Array.isArray(w.mods) ? w.mods : [],
    attachments: w.attachments ? { ...w.attachments } : {},
    condition: typeof w.condition === 'number' ? w.condition : 100,
  };
}

export function stashWeaponToWeaponItem(sw: StashWeapon): WeaponItem {
  const parsedRof = parseInt(String(sw.specs?.rof || '1'), 10);
  return {
    id: sw.id,
    name: sw.name,
    dmg: sw.damage,
    ammo: sw.ammo,
    rof: Number.isFinite(parsedRof) && parsedRof > 0 ? parsedRof : 1,
    notes: sw.description,
    type: sw.type,
    weaponClass: sw.weaponClass,
    weightKg: sw.weightKg,
    status: sw.status,
    rarity: sw.rarity,
    specs: {
      ...sw.specs,
      damage: sw.damage,
      weight: `${sw.weightKg} kg`,
    },
    mods: [...sw.mods],
    attachments: { ...sw.attachments },
    condition: sw.condition,
  };
}

const VALID_CATEGORIES: ItemCategory[] = [
  'weapons',
  'armor',
  'cyberware',
  'consumables',
  'tools',
  'clothing',
  'misc',
];

export function gearItemToInventoryItem(g: InventoryGearItem): InventoryItem {
  const category: ItemCategory =
    g.category && VALID_CATEGORIES.includes(g.category) ? g.category : 'misc';

  return {
    id: g.id,
    name: g.item,
    category,
    type: g.type || (category === 'misc' ? 'Gear' : category.charAt(0).toUpperCase() + category.slice(1)),
    qty: typeof g.qty === 'number' ? g.qty : 1,
    weightKg: typeof g.weightKg === 'number' ? g.weightKg : 0.5,
    price: typeof g.price === 'number' ? g.price : undefined,
    isEquipped: Boolean(g.isEquipped),
    rarity: g.rarity || 'Standard',
    description: g.notes || '',
    specs: g.specs ? { ...g.specs } : undefined,
    mods: Array.isArray(g.mods) ? g.mods : [],
    condition: typeof g.condition === 'number' ? g.condition : 100,
    iconType: g.iconType || category,
  };
}

export function inventoryItemToGearItem(item: InventoryItem): InventoryGearItem {
  return {
    id: item.id,
    item: item.name,
    notes: item.description,
    category: item.category,
    type: item.type,
    qty: item.qty,
    weightKg: item.weightKg,
    price: item.price,
    isEquipped: item.isEquipped,
    rarity: item.rarity,
    specs: item.specs ? { ...item.specs } : undefined,
    mods: item.mods ? [...item.mods] : [],
    condition: item.condition,
    iconType: item.iconType,
  };
}
