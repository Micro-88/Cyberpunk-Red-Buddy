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
  'ammunition',
  'vehicles',
  'gear',
  'other',
  'misc',
];

export function inferInventoryCategory(g: InventoryGearItem): ItemCategory {
  const text = `${g.type || ''} ${g.item}`.toLowerCase();
  if (/\b(ammo|ammunition)\b/.test(text)) return 'ammunition';
  if (/\b(vehicle|motorcycle|motorbike|groundcar|aerodyne|rotorcraft|gyrocopter)\b/.test(text)) {
    return 'vehicles';
  }
  if (g.category && g.category !== 'misc' && g.category !== 'gear' && VALID_CATEGORIES.includes(g.category)) {
    return g.category;
  }
  if (/\b(armor|armour|armorjack|helmet|body armor|head armor|flak jacket)\b|\[SP\s*\d+\]/i.test(`${text} ${g.notes}`)) {
    return 'armor';
  }
  if (/\b(cyberware|cybernetic|implant)\b|\[HL\s*[\d.]+\]/i.test(`${text} ${g.notes}`)) {
    return 'cyberware';
  }
  if (/\b(consumable|pharmaceutical|medication)\b/.test(text)) return 'consumables';
  if (/\b(clothing|fashion|apparel)\b/.test(text)) return 'clothing';
  if (g.category === 'gear') return 'gear';
  if (g.category && VALID_CATEGORIES.includes(g.category)) return g.category;
  return 'misc';
}

export function inferArmorSlot(g: InventoryGearItem): 'head' | 'body' | null {
  if (g.armorSlot) return g.armorSlot;
  const text = `${g.type || ''} ${g.item}`.toLowerCase();
  if (/\b(head|helmet|helm|mask)\b/.test(text)) return 'head';
  if (/\b(body|jacket|armorjack|armor jack|vest|torso|flak)\b/.test(text)) return 'body';
  return null;
}

export function getArmorStoppingPower(g: InventoryGearItem): number | null {
  if (typeof g.armorSp === 'number') return g.armorSp;
  const sources = [g.notes, g.specs?.damage || ''];
  for (const source of sources) {
    const match = source.match(/\bSP\s*[:=]?\s*(\d+)\b/i);
    if (match) return Number(match[1]);
  }
  return null;
}

export function gearItemToInventoryItem(g: InventoryGearItem): InventoryItem {
  const category = inferInventoryCategory(g);

  return {
    id: g.id,
    name: g.item,
    category,
    type: g.type || (category === 'misc' ? 'Gear' : category.charAt(0).toUpperCase() + category.slice(1)),
    qty: typeof g.qty === 'number' ? g.qty : 1,
    weightKg: typeof g.weightKg === 'number' ? g.weightKg : 0.5,
    price: typeof g.price === 'number' ? g.price : undefined,
    isEquipped: Boolean(g.isEquipped),
    armorSlot: g.armorSlot,
    armorSp: g.armorSp,
    armorPenalty: g.armorPenalty,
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
    armorSlot: item.armorSlot,
    armorSp: item.armorSp,
    armorPenalty: item.armorPenalty,
    rarity: item.rarity,
    specs: item.specs ? { ...item.specs } : undefined,
    mods: item.mods ? [...item.mods] : [],
    condition: item.condition,
    iconType: item.iconType,
  };
}
