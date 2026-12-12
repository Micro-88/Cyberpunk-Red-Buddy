// Generated from the project-supplied marketplace workbook.
import type { MarketplaceItemInput } from '../../types/campaign';

export const CORE_RULEBOOK_SEED_CATEGORIES = [
  { id: 'weapons', label: 'Weapons' },
  { id: 'armor', label: 'Armor' },
  { id: 'cyberware', label: 'Cyberware' },
  { id: 'clothing_fashion', label: 'Clothing and Fashion' },
  { id: 'gear_general', label: 'Gear and General Equipment' },
  { id: 'ammunition_accessories', label: 'Ammunition and Accessories' },
  { id: 'medical_consumables', label: 'Medical and Consumable Items' },
  { id: 'miscellaneous', label: 'Miscellaneous Equipment' },
] as const;

export type CoreRulebookSeedCategoryId =
  (typeof CORE_RULEBOOK_SEED_CATEGORIES)[number]['id'];

export type MarketShelfCategory =
  | 'food_drugs'
  | 'personal_electronics'
  | 'weapons_armor'
  | 'cyberware'
  | 'clothing_fashionware'
  | 'survival_gear';

export interface ImportedShelfRule {
  sourceKey: string;
  rollMin: number;
  rollMax: number;
  category: MarketShelfCategory;
  resultText: string;
  matchKind: 'specific' | 'generic' | 'gm_choice' | 'none';
  itemName: string | null;
  priceMin: number | null;
  priceMax: number | null;
  matchData: Record<string, unknown>;
}

export interface CoreRulebookCatalogItem extends MarketplaceItemInput {
  sourceId: string;
  seedCategory: CoreRulebookSeedCategoryId;
}

export interface CoreRulebookImportIssue {
  sheet: string;
  row: number;
  reason: string;
}

export const CORE_RULEBOOK_MARKETPLACE_CATALOG: CoreRulebookCatalogItem[] = [
  {
    "itemName": "Bayonet",
    "itemType": "Weapon Attachments",
    "category": "gear",
    "description": "eligibility: All Non-Exotic Ranged Weapons fired with Shoulder Arms Skill | rules / effect: Can also function as a Light Melee Weapon when wielded; cannot be concealed while attached.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Weapon_Attachments:bayonet",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "attachment": "Bayonet",
        "eligibility": "All Non-Exotic Ranged Weapons fired with Shoulder Arms Skill"
      },
      "customProperties": {
        "eligibility": "All Non-Exotic Ranged Weapons fired with Shoulder Arms Skill"
      }
    },
    "sourceId": "workbook:Weapon_Attachments:bayonet",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Drum Magazine",
    "itemType": "Weapon Attachments",
    "category": "gear",
    "description": "eligibility: All Non-Exotic Ranged Weapons except Bows/Crossbows | rules / effect: Capacity uses Drum value on Clip Chart; only one clip attached at a time; cannot be concealed.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Weapon_Attachments:drum-magazine",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "attachment": "Drum Magazine",
        "eligibility": "All Non-Exotic Ranged Weapons except Bows/Crossbows"
      },
      "customProperties": {
        "eligibility": "All Non-Exotic Ranged Weapons except Bows/Crossbows"
      }
    },
    "sourceId": "workbook:Weapon_Attachments:drum-magazine",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Extended Magazine",
    "itemType": "Weapon Attachments",
    "category": "gear",
    "description": "eligibility: All Non-Exotic Ranged Weapons except Bows/Crossbows | rules / effect: Capacity uses Extended value on Clip Chart; only one clip attached at a time; cannot be concealed.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Weapon_Attachments:extended-magazine",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "attachment": "Extended Magazine",
        "eligibility": "All Non-Exotic Ranged Weapons except Bows/Crossbows"
      },
      "customProperties": {
        "eligibility": "All Non-Exotic Ranged Weapons except Bows/Crossbows"
      }
    },
    "sourceId": "workbook:Weapon_Attachments:extended-magazine",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Grenade Launcher Underbarrel",
    "itemType": "Weapon Attachments",
    "category": "gear",
    "description": "eligibility: All Non-Exotic Ranged Weapons fired with Shoulder Arms Skill | rules / effect: Can be used as a Grenade Launcher with one grenade in magazine; requires 2 Attachment Slots; cannot be concealed.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Weapon_Attachments:grenade-launcher-underbarrel",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "attachment": "Grenade Launcher Underbarrel",
        "eligibility": "All Non-Exotic Ranged Weapons fired with Shoulder Arms Skill"
      },
      "customProperties": {
        "eligibility": "All Non-Exotic Ranged Weapons fired with Shoulder Arms Skill"
      }
    },
    "sourceId": "workbook:Weapon_Attachments:grenade-launcher-underbarrel",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Infrared Nightvision Scope",
    "itemType": "Weapon Attachments",
    "category": "gear",
    "description": "eligibility: All Non-Exotic Ranged Weapons | rules / effect: Reduces penalties from darkness, smoke, fog, etc. to 0; cannot identify specific details such as exact meat or cyberware.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Weapon_Attachments:infrared-nightvision-scope",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "attachment": "Infrared Nightvision Scope",
        "eligibility": "All Non-Exotic Ranged Weapons"
      },
      "customProperties": {
        "eligibility": "All Non-Exotic Ranged Weapons"
      }
    },
    "sourceId": "workbook:Weapon_Attachments:infrared-nightvision-scope",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Shotgun Underbarrel",
    "itemType": "Weapon Attachments",
    "category": "gear",
    "description": "eligibility: All Non-Exotic Ranged Weapons fired with Shoulder Arms Skill | rules / effect: Can be used as a Shotgun with only 2 shots in its magazine; requires 2 Attachment Slots; cannot be concealed.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Weapon_Attachments:shotgun-underbarrel",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "attachment": "Shotgun Underbarrel",
        "eligibility": "All Non-Exotic Ranged Weapons fired with Shoulder Arms Skill"
      },
      "customProperties": {
        "eligibility": "All Non-Exotic Ranged Weapons fired with Shoulder Arms Skill"
      }
    },
    "sourceId": "workbook:Weapon_Attachments:shotgun-underbarrel",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Smartgun Link",
    "itemType": "Weapon Attachments",
    "category": "gear",
    "description": "eligibility: All Non-Exotic Ranged Weapons | rules / effect: Installation/uninstallation takes an hour; requires Smartgun Link-capable weapon and Neural Link plus Interface Plugs or Subdermal Grip; requires 2 Attachment Slots.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Weapon_Attachments:smartgun-link",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "attachment": "Smartgun Link",
        "eligibility": "All Non-Exotic Ranged Weapons"
      },
      "customProperties": {
        "eligibility": "All Non-Exotic Ranged Weapons"
      }
    },
    "sourceId": "workbook:Weapon_Attachments:smartgun-link",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Sniping Scope",
    "itemType": "Weapon Attachments",
    "category": "gear",
    "description": "eligibility: All Non-Exotic Ranged Weapons | rules / effect: Allows detail at up to 800m/yds; at 51m/yds or farther with aimed shot, add +1 to Check; does not stack with TeleOptics Cyberware.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Weapon_Attachments:sniping-scope",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "attachment": "Sniping Scope",
        "eligibility": "All Non-Exotic Ranged Weapons"
      },
      "customProperties": {
        "eligibility": "All Non-Exotic Ranged Weapons"
      }
    },
    "sourceId": "workbook:Weapon_Attachments:sniping-scope",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Basic Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: Standard ammunition; no special features.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:basic-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Basic Ammunition",
        "ammo types available": "All except Grenades and Rockets"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:basic-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Armor-Piercing Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: When used, ablates armor by 2 instead of 1.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:armor-piercing-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Armor-Piercing Ammunition",
        "ammo types available": "All except Shotgun Shells"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:armor-piercing-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Biotoxin Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: On hit, target makes DV15 Resist Torture/Drugs Check; failure deals 3d6 damage directly to HP.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:biotoxin-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Biotoxin Ammunition",
        "ammo types available": "Arrows and Grenades only"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:biotoxin-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "EMP Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: On hit, target makes DV15 Cybertech Check; failure disables cyberware/electronics for 1 minute.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:emp-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "EMP Ammunition",
        "ammo types available": "Grenades only"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:emp-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Expansive Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: Foreign Object Critical Injury also triggers another Critical Injury roll; second injury has no Bonus Damage.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:expansive-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Expansive Ammunition",
        "ammo types available": "Arrows, Bullets, and Slugs"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:expansive-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Flashbang Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: On hit, target makes DV15 Resist Torture/Drugs Check; failure causes Damaged Eye and Damaged Ear Critical Injuries for next minute.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:flashbang-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Flashbang Ammunition",
        "ammo types available": "Grenades only"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:flashbang-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Incendiary Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: Deals 2 damage directly to HP at end of target's turn until target uses an Action to put out flames; does not stack.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:incendiary-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Incendiary Ammunition",
        "ammo types available": "Arrows, Bullets, Grenades, Shotgun Shells"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:incendiary-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Poison Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: On hit, target makes DV13 Resist Torture/Drugs Check; failure deals 2d6 damage directly to HP.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:poison-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Poison Ammunition",
        "ammo types available": "Arrows and Grenades only"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:poison-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Rubber Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: Cannot cause Critical Injury or ablate armor; if it would reduce target below 1 HP, leaves target at 1 HP.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:rubber-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Rubber Ammunition",
        "ammo types available": "Arrows, Bullets, Slugs"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:rubber-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Sleep Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: On hit, target makes DV13 Resist Torture/Drugs Check; failure causes sleep/unconsciousness for 1 minute or until woken.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:sleep-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Sleep Ammunition",
        "ammo types available": "Arrows and Grenades"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:sleep-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Smart Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: Requires Targeting Scope Cyberware; special smart-fire rules apply.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:smart-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Smart Ammunition",
        "ammo types available": "Arrows, Bullets, Rockets"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:smart-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Smoke Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: Obscures a 10m/yd area with smoke for 1 minute; typical obscured-task penalty is -4.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:smoke-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Smoke Ammunition",
        "ammo types available": "Grenades only"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:smoke-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Teargas Ammunition",
    "itemType": "Ammunition",
    "category": "consumables",
    "description": "rules / effect: On hit, target makes DV13 Resist Torture/Drugs Check; failure causes Damaged Eye Critical Injury for next minute.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Ammunition:teargas-ammunition",
      "catalogSeedCategory": "ammunition_accessories",
      "specs": {
        "ammunition type": "Teargas Ammunition",
        "ammo types available": "Grenades only"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Ammunition:teargas-ammunition",
    "seedCategory": "ammunition_accessories"
  },
  {
    "itemName": "Leathers",
    "itemType": "Armor",
    "category": "armor",
    "description": "Armor",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "armor",
      "catalogSourceId": "workbook:Armor:leathers",
      "catalogSeedCategory": "armor",
      "specs": {
        "armor type": "Leathers",
        "damage stopping power (sp)": "4",
        "armor penalty (minimum 0)": "None"
      },
      "customProperties": {},
      "armorType": "Armor",
      "stoppingPower": 4
    },
    "sourceId": "workbook:Armor:leathers",
    "seedCategory": "armor"
  },
  {
    "itemName": "Kevlar",
    "itemType": "Armor",
    "category": "armor",
    "description": "Armor",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "armor",
      "catalogSourceId": "workbook:Armor:kevlar",
      "catalogSeedCategory": "armor",
      "specs": {
        "armor type": "Kevlar",
        "damage stopping power (sp)": "7",
        "armor penalty (minimum 0)": "None"
      },
      "customProperties": {},
      "armorType": "Armor",
      "stoppingPower": 7
    },
    "sourceId": "workbook:Armor:kevlar",
    "seedCategory": "armor"
  },
  {
    "itemName": "Light Armorjack",
    "itemType": "Armor",
    "category": "armor",
    "description": "Armor",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "armor",
      "catalogSourceId": "workbook:Armor:light-armorjack",
      "catalogSeedCategory": "armor",
      "specs": {
        "armor type": "Light Armorjack",
        "damage stopping power (sp)": "11",
        "armor penalty (minimum 0)": "None"
      },
      "customProperties": {},
      "armorType": "Armor",
      "stoppingPower": 11
    },
    "sourceId": "workbook:Armor:light-armorjack",
    "seedCategory": "armor"
  },
  {
    "itemName": "Bodyweight Suit",
    "itemType": "Armor",
    "category": "armor",
    "description": "Armor",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "armor",
      "catalogSourceId": "workbook:Armor:bodyweight-suit",
      "catalogSeedCategory": "armor",
      "specs": {
        "armor type": "Bodyweight Suit",
        "damage stopping power (sp)": "11",
        "armor penalty (minimum 0)": "None"
      },
      "customProperties": {},
      "armorType": "Armor",
      "stoppingPower": 11
    },
    "sourceId": "workbook:Armor:bodyweight-suit",
    "seedCategory": "armor"
  },
  {
    "itemName": "Medium Armorjack",
    "itemType": "Armor",
    "category": "armor",
    "description": "Armor",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "armor",
      "catalogSourceId": "workbook:Armor:medium-armorjack",
      "catalogSeedCategory": "armor",
      "specs": {
        "armor type": "Medium Armorjack",
        "damage stopping power (sp)": "12",
        "armor penalty (minimum 0)": "-2 REF, DEX, and MOVE"
      },
      "customProperties": {},
      "armorType": "Armor",
      "stoppingPower": 12
    },
    "sourceId": "workbook:Armor:medium-armorjack",
    "seedCategory": "armor"
  },
  {
    "itemName": "Heavy Armorjack",
    "itemType": "Armor",
    "category": "armor",
    "description": "Armor",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "armor",
      "catalogSourceId": "workbook:Armor:heavy-armorjack",
      "catalogSeedCategory": "armor",
      "specs": {
        "armor type": "Heavy Armorjack",
        "damage stopping power (sp)": "13",
        "armor penalty (minimum 0)": "-2 REF, DEX, and MOVE"
      },
      "customProperties": {},
      "armorType": "Armor",
      "stoppingPower": 13
    },
    "sourceId": "workbook:Armor:heavy-armorjack",
    "seedCategory": "armor"
  },
  {
    "itemName": "Flak",
    "itemType": "Armor",
    "category": "armor",
    "description": "Armor",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "armor",
      "catalogSourceId": "workbook:Armor:flak",
      "catalogSeedCategory": "armor",
      "specs": {
        "armor type": "Flak",
        "damage stopping power (sp)": "15",
        "armor penalty (minimum 0)": "-4 REF, DEX, and MOVE"
      },
      "customProperties": {},
      "armorType": "Armor",
      "stoppingPower": 15
    },
    "sourceId": "workbook:Armor:flak",
    "seedCategory": "armor"
  },
  {
    "itemName": "Metalgear",
    "itemType": "Armor",
    "category": "armor",
    "description": "Armor",
    "price": 5000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "armor",
      "catalogSourceId": "workbook:Armor:metalgear",
      "catalogSeedCategory": "armor",
      "specs": {
        "armor type": "Metalgear",
        "damage stopping power (sp)": "18",
        "armor penalty (minimum 0)": "-4 REF, DEX, and MOVE"
      },
      "customProperties": {},
      "armorType": "Armor",
      "stoppingPower": 18
    },
    "sourceId": "workbook:Armor:metalgear",
    "seedCategory": "armor"
  },
  {
    "itemName": "Bulletproof Shield",
    "itemType": "Armor",
    "category": "armor",
    "description": "Armor",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "armor",
      "catalogSourceId": "workbook:Armor:bulletproof-shield",
      "catalogSeedCategory": "armor",
      "specs": {
        "armor type": "Bulletproof Shield",
        "damage stopping power (sp)": "10 HP",
        "armor penalty (minimum 0)": "None; always takes up one arm"
      },
      "customProperties": {},
      "armorType": "Armor",
      "stoppingPower": 10
    },
    "sourceId": "workbook:Armor:bulletproof-shield",
    "seedCategory": "armor"
  },
  {
    "itemName": "Agent",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:agent",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:agent",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Airhypo",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:airhypo",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:airhypo",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Anti-Smog Breathing Mask",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:anti-smog-breathing-mask",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:anti-smog-breathing-mask",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Audio Recorder",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:audio-recorder",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:audio-recorder",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Auto Level Dampening Ear Protectors",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:auto-level-dampening-ear-protectors",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:auto-level-dampening-ear-protectors",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Binoculars",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:binoculars",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:binoculars",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Braindance Viewer",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:braindance-viewer",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:braindance-viewer",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Bug Detector",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:bug-detector",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:bug-detector",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Carryall",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:carryall",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:carryall",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Chemical Analyzer",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:chemical-analyzer",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:chemical-analyzer",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Computer",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:computer",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:computer",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Cryopump",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 5000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:cryopump",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:cryopump",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Cryotank",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 5000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:cryotank",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:cryotank",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Cyberdeck (Excellent Quality)",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:cyberdeck-excellent-quality",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:cyberdeck-excellent-quality",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Cyberdeck (Poor Quality)",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:cyberdeck-poor-quality",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:cyberdeck-poor-quality",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Cyberdeck (Standard Quality)",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:cyberdeck-standard-quality",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:cyberdeck-standard-quality",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Disposable Cell Phone",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:disposable-cell-phone",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:disposable-cell-phone",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Drum Synthesizer",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:drum-synthesizer",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:drum-synthesizer",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Duct Tape",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:duct-tape",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:duct-tape",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Flashlight",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:flashlight",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:flashlight",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Food Stick",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the Core Rulebook gear table.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Master_Gear:food-stick",
      "catalogSeedCategory": "medical_consumables",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:food-stick",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Glow Paint",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:glow-paint",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:glow-paint",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Glow Stick",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:glow-stick",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:glow-stick",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Grapple Gun",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:grapple-gun",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:grapple-gun",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Handcuffs",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:handcuffs",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:handcuffs",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Homing Tracer",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:homing-tracer",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:homing-tracer",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Inflatable Bed & Sleep-bag",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:inflatable-bed-sleep-bag",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:inflatable-bed-sleep-bag",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Kibble Pack",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the Core Rulebook gear table.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Master_Gear:kibble-pack",
      "catalogSeedCategory": "medical_consumables",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:kibble-pack",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Linear Frame B (Beta)",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 5000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:linear-frame-b-beta",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:linear-frame-b-beta",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Linear Frame Σ (Sigma)",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:linear-frame-sigma",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:linear-frame-sigma",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Lock Picking Set",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:lock-picking-set",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:lock-picking-set",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Medscanner",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:medscanner",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:medscanner",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Medtech Bag",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:medtech-bag",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:medtech-bag",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Memory Chips",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:memory-chips",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:memory-chips",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "MRE",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:mre",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:mre",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Personal CarePak",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:personal-carepak",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:personal-carepak",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Pocket Amplifier",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:pocket-amplifier",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:pocket-amplifier",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Radar Detector",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:radar-detector",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:radar-detector",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Radio Communicator",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:radio-communicator",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:radio-communicator",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Radio Scanner/Music Player",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:radio-scanner-music-player",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:radio-scanner-music-player",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Road Flare",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:road-flare",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:road-flare",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Rope (60m/yds)",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:rope-60m-yds",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:rope-60m-yds",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Scrambler/Descrambler",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:scrambler-descrambler",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:scrambler-descrambler",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Smart Glasses",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:smart-glasses",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:smart-glasses",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Tech Bag",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:tech-bag",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:tech-bag",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Techscanner",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:techscanner",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:techscanner",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Techtool",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:techtool",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:techtool",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Tent & Camping Equipment",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:tent-camping-equipment",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:tent-camping-equipment",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Vial of Biotoxin",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:vial-of-biotoxin",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:vial-of-biotoxin",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Vial of Poison",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:vial-of-poison",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:vial-of-poison",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Video Camera",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:video-camera",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:video-camera",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Virtuality Goggles",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Master Gear",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:virtuality-goggles",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:virtuality-goggles",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Black Lace",
    "itemType": "Street Drugs",
    "category": "consumables",
    "description": "primary effect duration: 24 Hours | secondary effect dv: 17",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Street_Drugs:black-lace",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "drug": "Black Lace"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Street_Drugs:black-lace",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Blue Glass",
    "itemType": "Street Drugs",
    "category": "consumables",
    "description": "primary effect duration: 4 Hours | secondary effect dv: 15",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Street_Drugs:blue-glass",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "drug": "Blue Glass"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Street_Drugs:blue-glass",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Boost",
    "itemType": "Street Drugs",
    "category": "consumables",
    "description": "primary effect duration: 24 Hours | secondary effect dv: 17",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Street_Drugs:boost",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "drug": "Boost"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Street_Drugs:boost",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Smash",
    "itemType": "Street Drugs",
    "category": "consumables",
    "description": "primary effect duration: 4 Hours | secondary effect dv: 15",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Street_Drugs:smash",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "drug": "Smash"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Street_Drugs:smash",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Synthcoke",
    "itemType": "Street Drugs",
    "category": "consumables",
    "description": "primary effect duration: 4 Hours | secondary effect dv: 15",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:Street_Drugs:synthcoke",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "drug": "Synthcoke"
      },
      "customProperties": {}
    },
    "sourceId": "workbook:Street_Drugs:synthcoke",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Biomonitor",
    "itemType": "Fashionware",
    "category": "cyberware",
    "description": "Fashionware",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:biomonitor",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Fashionware",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "0 (N/A)"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "0 (N/A)",
      "cyberwareSlot": "Fashionware"
    },
    "sourceId": "workbook:Cyberware_Catalog:biomonitor",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Chemskin",
    "itemType": "Fashionware",
    "category": "cyberware",
    "description": "Fashionware",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:chemskin",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Fashionware",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "0 (N/A)"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "0 (N/A)",
      "cyberwareSlot": "Fashionware"
    },
    "sourceId": "workbook:Cyberware_Catalog:chemskin",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "EMP Threading",
    "itemType": "Fashionware",
    "category": "cyberware",
    "description": "Fashionware",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:emp-threading",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Fashionware",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "0 (N/A)"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "0 (N/A)",
      "cyberwareSlot": "Fashionware"
    },
    "sourceId": "workbook:Cyberware_Catalog:emp-threading",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Light Tattoo",
    "itemType": "Fashionware",
    "category": "cyberware",
    "description": "Fashionware",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:light-tattoo",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Fashionware",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "0 (N/A)"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "0 (N/A)",
      "cyberwareSlot": "Fashionware"
    },
    "sourceId": "workbook:Cyberware_Catalog:light-tattoo",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Shift Tacts",
    "itemType": "Fashionware",
    "category": "cyberware",
    "description": "Fashionware",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:shift-tacts",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Fashionware",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "0 (N/A)"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "0 (N/A)",
      "cyberwareSlot": "Fashionware"
    },
    "sourceId": "workbook:Cyberware_Catalog:shift-tacts",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Skinwatch",
    "itemType": "Fashionware",
    "category": "cyberware",
    "description": "Fashionware",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:skinwatch",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Fashionware",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "0 (N/A)"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "0 (N/A)",
      "cyberwareSlot": "Fashionware"
    },
    "sourceId": "workbook:Cyberware_Catalog:skinwatch",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Techhair",
    "itemType": "Fashionware",
    "category": "cyberware",
    "description": "Fashionware",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:techhair",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Fashionware",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "0 (N/A)"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "0 (N/A)",
      "cyberwareSlot": "Fashionware"
    },
    "sourceId": "workbook:Cyberware_Catalog:techhair",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Neural Link",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:neural-link",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:neural-link",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Braindance Recorder",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:braindance-recorder",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:braindance-recorder",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Chipware Socket",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:chipware-socket",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:chipware-socket",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Interface Plugs",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:interface-plugs",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:interface-plugs",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Kerenzikov",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:kerenzikov",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "Clinic",
        "hl": "14",
        "humanity loss": "4d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "4d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:kerenzikov",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Sandevistan",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:sandevistan",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:sandevistan",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Chemical Analyzer",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:chemical-analyzer",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "N/A",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "N/A"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:chemical-analyzer",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Memory Chip",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:memory-chip",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "N/A",
        "hl": "0",
        "humanity loss": "N/A"
      },
      "customProperties": {
        "install location": "N/A"
      },
      "humanityLoss": "N/A",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:memory-chip",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Olfactory Boost",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:olfactory-boost",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "N/A",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "N/A"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:olfactory-boost",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Pain Editor",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:pain-editor",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "N/A",
        "hl": "14",
        "humanity loss": "4d6"
      },
      "customProperties": {
        "install location": "N/A"
      },
      "humanityLoss": "4d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:pain-editor",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Skill Chip",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:skill-chip",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "N/A",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "N/A"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:skill-chip",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Tactile Boost",
    "itemType": "Neuralware",
    "category": "cyberware",
    "description": "Neuralware",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:tactile-boost",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Neuralware",
        "install location": "N/A",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "N/A"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Neuralware"
    },
    "sourceId": "workbook:Cyberware_Catalog:tactile-boost",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Cybereye",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:cybereye",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:cybereye",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Anti-Dazzle",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:anti-dazzle",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Mall",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:anti-dazzle",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Chyron",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:chyron",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Mall",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:chyron",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Color Shift",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:color-shift",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Mall",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:color-shift",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Dartgun",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:dartgun",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Clinic",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:dartgun",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Image Enhance",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:image-enhance",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Mall",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:image-enhance",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Low Light/Infrared/UV",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:low-light-infrared-uv",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Mall",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:low-light-infrared-uv",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "MicroOptics",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:microoptics",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Clinic",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:microoptics",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "MicroVideo",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:microvideo",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Clinic",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:microvideo",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Radiation Detector",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:radiation-detector",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:radiation-detector",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Targeting Scope",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:targeting-scope",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:targeting-scope",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "TeleOptics",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:teleoptics",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:teleoptics",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Virtuality",
    "itemType": "Cyberoptics",
    "category": "cyberware",
    "description": "Cyberoptics",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:virtuality",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberoptics",
        "install location": "Mall",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberoptics"
    },
    "sourceId": "workbook:Cyberware_Catalog:virtuality",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Cyberaudio Suite",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:cyberaudio-suite",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:cyberaudio-suite",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Amplified Hearing",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:amplified-hearing",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Mall",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:amplified-hearing",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Audio Recorder",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:audio-recorder",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Clinic",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:audio-recorder",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Bug Detector",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:bug-detector",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Mall",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:bug-detector",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Homing Tracer",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:homing-tracer",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Clinic",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:homing-tracer",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Internal Agent",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:internal-agent",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Mall",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:internal-agent",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Level Damper",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:level-damper",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Mall",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:level-damper",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Radio Communicator",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:radio-communicator",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Mall",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:radio-communicator",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Radio Scanner/Music Player",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:radio-scanner-music-player",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Clinic",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:radio-scanner-music-player",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Radar Detector",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:radar-detector",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Clinic",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:radar-detector",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Scrambler/Descrambler",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:scrambler-descrambler",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Mall",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:scrambler-descrambler",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Voice Stress Analyzer",
    "itemType": "Cyberaudio",
    "category": "cyberware",
    "description": "Cyberaudio",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:voice-stress-analyzer",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberaudio",
        "install location": "Mall",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberaudio"
    },
    "sourceId": "workbook:Cyberware_Catalog:voice-stress-analyzer",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "AudioVox",
    "itemType": "Internal Body",
    "category": "cyberware",
    "description": "Internal Body",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:audiovox",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Internal Body",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Internal Body"
    },
    "sourceId": "workbook:Cyberware_Catalog:audiovox",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Contraceptive Implant",
    "itemType": "Internal Body",
    "category": "cyberware",
    "description": "Internal Body",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:contraceptive-implant",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Internal Body",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "N/A"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "N/A",
      "cyberwareSlot": "Internal Body"
    },
    "sourceId": "workbook:Cyberware_Catalog:contraceptive-implant",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Enhanced Antibodies",
    "itemType": "Internal Body",
    "category": "cyberware",
    "description": "Internal Body",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:enhanced-antibodies",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Internal Body",
        "install location": "Mall",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Internal Body"
    },
    "sourceId": "workbook:Cyberware_Catalog:enhanced-antibodies",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Hidden Holster",
    "itemType": "External Body",
    "category": "cyberware",
    "description": "External Body",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:hidden-holster",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "External Body",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "External Body"
    },
    "sourceId": "workbook:Cyberware_Catalog:hidden-holster",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Skin Weave",
    "itemType": "External Body",
    "category": "cyberware",
    "description": "External Body",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:skin-weave",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "External Body",
        "install location": "Hospital",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Hospital"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "External Body"
    },
    "sourceId": "workbook:Cyberware_Catalog:skin-weave",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Subdermal Armor",
    "itemType": "External Body",
    "category": "cyberware",
    "description": "External Body",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:subdermal-armor",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "External Body",
        "install location": "Hospital",
        "hl": "14",
        "humanity loss": "4d6"
      },
      "customProperties": {
        "install location": "Hospital"
      },
      "humanityLoss": "4d6",
      "cyberwareSlot": "External Body"
    },
    "sourceId": "workbook:Cyberware_Catalog:subdermal-armor",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Subdermal Pocket",
    "itemType": "External Body",
    "category": "cyberware",
    "description": "External Body",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:subdermal-pocket",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "External Body",
        "install location": "Clinic",
        "hl": "1",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "External Body"
    },
    "sourceId": "workbook:Cyberware_Catalog:subdermal-pocket",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Cyberarm",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:cyberarm",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Hospital",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Hospital"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:cyberarm",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Standard Hand",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:standard-hand",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:standard-hand",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Big Knucks",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:big-knucks",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:big-knucks",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Cyberdeck",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:cyberdeck",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:cyberdeck",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Grapple Hand",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:grapple-hand",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:grapple-hand",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Medscanner",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:medscanner",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:medscanner",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Popup Grenade Launcher",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:popup-grenade-launcher",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:popup-grenade-launcher",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Popup Melee Weapon",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:popup-melee-weapon",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:popup-melee-weapon",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Popup Shield",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:popup-shield",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:popup-shield",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Popup Ranged Weapon",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:popup-ranged-weapon",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:popup-ranged-weapon",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Quick Change Mount",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:quick-change-mount",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:quick-change-mount",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Rippers",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:rippers",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:rippers",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Scratchers",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:scratchers",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Mall",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:scratchers",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Shoulder Cam",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:shoulder-cam",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:shoulder-cam",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Slice 'N Dice",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:slice-n-dice",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:slice-n-dice",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Subdermal Grip",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:subdermal-grip",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:subdermal-grip",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Techscanner",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:techscanner",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:techscanner",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Tool Hand",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:tool-hand",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:tool-hand",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Wolvers",
    "itemType": "Cyberlimbs",
    "category": "cyberware",
    "description": "Cyberlimbs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:wolvers",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlimbs",
        "install location": "Clinic",
        "hl": "7",
        "humanity loss": "2d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "2d6",
      "cyberwareSlot": "Cyberlimbs"
    },
    "sourceId": "workbook:Cyberware_Catalog:wolvers",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Cyberleg",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:cyberleg",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Hospital",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Hospital"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:cyberleg",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Standard Foot",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:standard-foot",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Clinic",
        "hl": "2",
        "humanity loss": "1d6/2 Round up"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6/2 Round up",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:standard-foot",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Grip Foot",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:grip-foot",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:grip-foot",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Jump Booster",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:jump-booster",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:jump-booster",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Skate Foot",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:skate-foot",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:skate-foot",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Talon Foot",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:talon-foot",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:talon-foot",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Web Foot",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:web-foot",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:web-foot",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Hardened Shielding",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:hardened-shielding",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Clinic",
        "hl": "3",
        "humanity loss": "1d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "1d6",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:hardened-shielding",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Plastic Covering",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:plastic-covering",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "N/A"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "N/A",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:plastic-covering",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Redskin Covering",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:redskin-covering",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "N/A"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "N/A",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:redskin-covering",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Superchrome Covering",
    "itemType": "Cyberlegs",
    "category": "cyberware",
    "description": "Cyberlegs",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:superchrome-covering",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Cyberlegs",
        "install location": "Mall",
        "hl": "0",
        "humanity loss": "N/A"
      },
      "customProperties": {
        "install location": "Mall"
      },
      "humanityLoss": "N/A",
      "cyberwareSlot": "Cyberlegs"
    },
    "sourceId": "workbook:Cyberware_Catalog:superchrome-covering",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Artificial Shoulder Mount",
    "itemType": "Borgware",
    "category": "cyberware",
    "description": "Borgware",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:artificial-shoulder-mount",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Borgware",
        "install location": "Hospital",
        "hl": "14",
        "humanity loss": "4d6"
      },
      "customProperties": {
        "install location": "Hospital"
      },
      "humanityLoss": "4d6",
      "cyberwareSlot": "Borgware"
    },
    "sourceId": "workbook:Cyberware_Catalog:artificial-shoulder-mount",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Implanted Linear Frame Σ (Sigma)",
    "itemType": "Borgware",
    "category": "cyberware",
    "description": "Borgware",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:implanted-linear-frame-sigma",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Borgware",
        "install location": "Hospital",
        "hl": "14",
        "humanity loss": "4d6"
      },
      "customProperties": {
        "install location": "Hospital"
      },
      "humanityLoss": "4d6",
      "cyberwareSlot": "Borgware"
    },
    "sourceId": "workbook:Cyberware_Catalog:implanted-linear-frame-sigma",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Implanted Linear Frame B (Beta)",
    "itemType": "Borgware",
    "category": "cyberware",
    "description": "Borgware",
    "price": 5000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:implanted-linear-frame-b-beta",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Borgware",
        "install location": "Hospital",
        "hl": "14",
        "humanity loss": "4d6"
      },
      "customProperties": {
        "install location": "Hospital"
      },
      "humanityLoss": "4d6",
      "cyberwareSlot": "Borgware"
    },
    "sourceId": "workbook:Cyberware_Catalog:implanted-linear-frame-b-beta",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "MultiOptic Mount",
    "itemType": "Borgware",
    "category": "cyberware",
    "description": "Borgware",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:multioptic-mount",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Borgware",
        "install location": "Hospital",
        "hl": "14",
        "humanity loss": "4d6"
      },
      "customProperties": {
        "install location": "Hospital"
      },
      "humanityLoss": "4d6",
      "cyberwareSlot": "Borgware"
    },
    "sourceId": "workbook:Cyberware_Catalog:multioptic-mount",
    "seedCategory": "cyberware"
  },
  {
    "itemName": "Sensor Array",
    "itemType": "Borgware",
    "category": "cyberware",
    "description": "Borgware",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "cyberware",
      "catalogSourceId": "workbook:Cyberware_Catalog:sensor-array",
      "catalogSeedCategory": "cyberware",
      "specs": {
        "cyberware category": "Borgware",
        "install location": "Clinic",
        "hl": "14",
        "humanity loss": "4d6"
      },
      "customProperties": {
        "install location": "Clinic"
      },
      "humanityLoss": "4d6",
      "cyberwareSlot": "Borgware"
    },
    "sourceId": "workbook:Cyberware_Catalog:sensor-array",
    "seedCategory": "cyberware"
  },
  {
    "sourceId": "workbook:Fashion:bag-lady-chic-bottoms",
    "seedCategory": "clothing_fashion",
    "itemName": "Bag Lady Chic Bottoms",
    "itemType": "Bottoms",
    "category": "clothing",
    "description": "Style: Bag Lady Chic; item type: bottoms.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bag-lady-chic-bottoms",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bag Lady Chic",
      "specs": {
        "style": "Bag Lady Chic",
        "garmentType": "bottoms",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bag-lady-chic-top",
    "seedCategory": "clothing_fashion",
    "itemName": "Bag Lady Chic Top",
    "itemType": "Top",
    "category": "clothing",
    "description": "Style: Bag Lady Chic; item type: top.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bag-lady-chic-top",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bag Lady Chic",
      "specs": {
        "style": "Bag Lady Chic",
        "garmentType": "top",
        "priceTier": "Cheap"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bag-lady-chic-jacket",
    "seedCategory": "clothing_fashion",
    "itemName": "Bag Lady Chic Jacket",
    "itemType": "Jacket",
    "category": "clothing",
    "description": "Style: Bag Lady Chic; item type: jacket.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bag-lady-chic-jacket",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bag Lady Chic",
      "specs": {
        "style": "Bag Lady Chic",
        "garmentType": "jacket",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bag-lady-chic-footwear",
    "seedCategory": "clothing_fashion",
    "itemName": "Bag Lady Chic Footwear",
    "itemType": "Footwear",
    "category": "clothing",
    "description": "Style: Bag Lady Chic; item type: footwear.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bag-lady-chic-footwear",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bag Lady Chic",
      "specs": {
        "style": "Bag Lady Chic",
        "garmentType": "footwear",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bag-lady-chic-jewelry",
    "seedCategory": "clothing_fashion",
    "itemName": "Bag Lady Chic Jewelry",
    "itemType": "Jewelry",
    "category": "clothing",
    "description": "Style: Bag Lady Chic; item type: jewelry.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bag-lady-chic-jewelry",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bag Lady Chic",
      "specs": {
        "style": "Bag Lady Chic",
        "garmentType": "jewelry",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bag-lady-chic-mirrorshades",
    "seedCategory": "clothing_fashion",
    "itemName": "Bag Lady Chic Mirrorshades",
    "itemType": "Mirrorshades",
    "category": "clothing",
    "description": "Style: Bag Lady Chic; item type: mirrorshades.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bag-lady-chic-mirrorshades",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bag Lady Chic",
      "specs": {
        "style": "Bag Lady Chic",
        "garmentType": "mirrorshades",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bag-lady-chic-glasses",
    "seedCategory": "clothing_fashion",
    "itemName": "Bag Lady Chic Glasses",
    "itemType": "Glasses",
    "category": "clothing",
    "description": "Style: Bag Lady Chic; item type: glasses.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bag-lady-chic-glasses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bag Lady Chic",
      "specs": {
        "style": "Bag Lady Chic",
        "garmentType": "glasses",
        "priceTier": "Cheap"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bag-lady-chic-contact-lenses",
    "seedCategory": "clothing_fashion",
    "itemName": "Bag Lady Chic Contact Lenses",
    "itemType": "Contact Lenses",
    "category": "clothing",
    "description": "Style: Bag Lady Chic; item type: contact lenses.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bag-lady-chic-contact-lenses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bag Lady Chic",
      "specs": {
        "style": "Bag Lady Chic",
        "garmentType": "contact lenses",
        "priceTier": "Cheap"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bag-lady-chic-hats",
    "seedCategory": "clothing_fashion",
    "itemName": "Bag Lady Chic Hats",
    "itemType": "Hats",
    "category": "clothing",
    "description": "Style: Bag Lady Chic; item type: hats.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bag-lady-chic-hats",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bag Lady Chic",
      "specs": {
        "style": "Bag Lady Chic",
        "garmentType": "hats",
        "priceTier": "Cheap"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:gang-colors-bottoms",
    "seedCategory": "clothing_fashion",
    "itemName": "Gang Colors Bottoms",
    "itemType": "Bottoms",
    "category": "clothing",
    "description": "Style: Gang Colors; item type: bottoms.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:gang-colors-bottoms",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Gang Colors",
      "specs": {
        "style": "Gang Colors",
        "garmentType": "bottoms",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:gang-colors-top",
    "seedCategory": "clothing_fashion",
    "itemName": "Gang Colors Top",
    "itemType": "Top",
    "category": "clothing",
    "description": "Style: Gang Colors; item type: top.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:gang-colors-top",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Gang Colors",
      "specs": {
        "style": "Gang Colors",
        "garmentType": "top",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:gang-colors-jacket",
    "seedCategory": "clothing_fashion",
    "itemName": "Gang Colors Jacket",
    "itemType": "Jacket",
    "category": "clothing",
    "description": "Style: Gang Colors; item type: jacket.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:gang-colors-jacket",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Gang Colors",
      "specs": {
        "style": "Gang Colors",
        "garmentType": "jacket",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:gang-colors-footwear",
    "seedCategory": "clothing_fashion",
    "itemName": "Gang Colors Footwear",
    "itemType": "Footwear",
    "category": "clothing",
    "description": "Style: Gang Colors; item type: footwear.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:gang-colors-footwear",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Gang Colors",
      "specs": {
        "style": "Gang Colors",
        "garmentType": "footwear",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:gang-colors-jewelry",
    "seedCategory": "clothing_fashion",
    "itemName": "Gang Colors Jewelry",
    "itemType": "Jewelry",
    "category": "clothing",
    "description": "Style: Gang Colors; item type: jewelry.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:gang-colors-jewelry",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Gang Colors",
      "specs": {
        "style": "Gang Colors",
        "garmentType": "jewelry",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:gang-colors-mirrorshades",
    "seedCategory": "clothing_fashion",
    "itemName": "Gang Colors Mirrorshades",
    "itemType": "Mirrorshades",
    "category": "clothing",
    "description": "Style: Gang Colors; item type: mirrorshades.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:gang-colors-mirrorshades",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Gang Colors",
      "specs": {
        "style": "Gang Colors",
        "garmentType": "mirrorshades",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:gang-colors-glasses",
    "seedCategory": "clothing_fashion",
    "itemName": "Gang Colors Glasses",
    "itemType": "Glasses",
    "category": "clothing",
    "description": "Style: Gang Colors; item type: glasses.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:gang-colors-glasses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Gang Colors",
      "specs": {
        "style": "Gang Colors",
        "garmentType": "glasses",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:gang-colors-contact-lenses",
    "seedCategory": "clothing_fashion",
    "itemName": "Gang Colors Contact Lenses",
    "itemType": "Contact Lenses",
    "category": "clothing",
    "description": "Style: Gang Colors; item type: contact lenses.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:gang-colors-contact-lenses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Gang Colors",
      "specs": {
        "style": "Gang Colors",
        "garmentType": "contact lenses",
        "priceTier": "Cheap"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:gang-colors-hats",
    "seedCategory": "clothing_fashion",
    "itemName": "Gang Colors Hats",
    "itemType": "Hats",
    "category": "clothing",
    "description": "Style: Gang Colors; item type: hats.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:gang-colors-hats",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Gang Colors",
      "specs": {
        "style": "Gang Colors",
        "garmentType": "hats",
        "priceTier": "Cheap"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:generic-chic-bottoms",
    "seedCategory": "clothing_fashion",
    "itemName": "Generic Chic Bottoms",
    "itemType": "Bottoms",
    "category": "clothing",
    "description": "Style: Generic Chic; item type: bottoms.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:generic-chic-bottoms",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Generic Chic",
      "specs": {
        "style": "Generic Chic",
        "garmentType": "bottoms",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:generic-chic-top",
    "seedCategory": "clothing_fashion",
    "itemName": "Generic Chic Top",
    "itemType": "Top",
    "category": "clothing",
    "description": "Style: Generic Chic; item type: top.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:generic-chic-top",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Generic Chic",
      "specs": {
        "style": "Generic Chic",
        "garmentType": "top",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:generic-chic-jacket",
    "seedCategory": "clothing_fashion",
    "itemName": "Generic Chic Jacket",
    "itemType": "Jacket",
    "category": "clothing",
    "description": "Style: Generic Chic; item type: jacket.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:generic-chic-jacket",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Generic Chic",
      "specs": {
        "style": "Generic Chic",
        "garmentType": "jacket",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:generic-chic-footwear",
    "seedCategory": "clothing_fashion",
    "itemName": "Generic Chic Footwear",
    "itemType": "Footwear",
    "category": "clothing",
    "description": "Style: Generic Chic; item type: footwear.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:generic-chic-footwear",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Generic Chic",
      "specs": {
        "style": "Generic Chic",
        "garmentType": "footwear",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:generic-chic-jewelry",
    "seedCategory": "clothing_fashion",
    "itemName": "Generic Chic Jewelry",
    "itemType": "Jewelry",
    "category": "clothing",
    "description": "Style: Generic Chic; item type: jewelry.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:generic-chic-jewelry",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Generic Chic",
      "specs": {
        "style": "Generic Chic",
        "garmentType": "jewelry",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:generic-chic-mirrorshades",
    "seedCategory": "clothing_fashion",
    "itemName": "Generic Chic Mirrorshades",
    "itemType": "Mirrorshades",
    "category": "clothing",
    "description": "Style: Generic Chic; item type: mirrorshades.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:generic-chic-mirrorshades",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Generic Chic",
      "specs": {
        "style": "Generic Chic",
        "garmentType": "mirrorshades",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:generic-chic-glasses",
    "seedCategory": "clothing_fashion",
    "itemName": "Generic Chic Glasses",
    "itemType": "Glasses",
    "category": "clothing",
    "description": "Style: Generic Chic; item type: glasses.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:generic-chic-glasses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Generic Chic",
      "specs": {
        "style": "Generic Chic",
        "garmentType": "glasses",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:generic-chic-contact-lenses",
    "seedCategory": "clothing_fashion",
    "itemName": "Generic Chic Contact Lenses",
    "itemType": "Contact Lenses",
    "category": "clothing",
    "description": "Style: Generic Chic; item type: contact lenses.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:generic-chic-contact-lenses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Generic Chic",
      "specs": {
        "style": "Generic Chic",
        "garmentType": "contact lenses",
        "priceTier": "Cheap"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:generic-chic-hats",
    "seedCategory": "clothing_fashion",
    "itemName": "Generic Chic Hats",
    "itemType": "Hats",
    "category": "clothing",
    "description": "Style: Generic Chic; item type: hats.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:generic-chic-hats",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Generic Chic",
      "specs": {
        "style": "Generic Chic",
        "garmentType": "hats",
        "priceTier": "Cheap"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bohemian-bottoms",
    "seedCategory": "clothing_fashion",
    "itemName": "Bohemian Bottoms",
    "itemType": "Bottoms",
    "category": "clothing",
    "description": "Style: Bohemian; item type: bottoms.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bohemian-bottoms",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bohemian",
      "specs": {
        "style": "Bohemian",
        "garmentType": "bottoms",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bohemian-top",
    "seedCategory": "clothing_fashion",
    "itemName": "Bohemian Top",
    "itemType": "Top",
    "category": "clothing",
    "description": "Style: Bohemian; item type: top.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bohemian-top",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bohemian",
      "specs": {
        "style": "Bohemian",
        "garmentType": "top",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bohemian-jacket",
    "seedCategory": "clothing_fashion",
    "itemName": "Bohemian Jacket",
    "itemType": "Jacket",
    "category": "clothing",
    "description": "Style: Bohemian; item type: jacket.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bohemian-jacket",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bohemian",
      "specs": {
        "style": "Bohemian",
        "garmentType": "jacket",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bohemian-footwear",
    "seedCategory": "clothing_fashion",
    "itemName": "Bohemian Footwear",
    "itemType": "Footwear",
    "category": "clothing",
    "description": "Style: Bohemian; item type: footwear.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bohemian-footwear",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bohemian",
      "specs": {
        "style": "Bohemian",
        "garmentType": "footwear",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bohemian-jewelry",
    "seedCategory": "clothing_fashion",
    "itemName": "Bohemian Jewelry",
    "itemType": "Jewelry",
    "category": "clothing",
    "description": "Style: Bohemian; item type: jewelry.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bohemian-jewelry",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bohemian",
      "specs": {
        "style": "Bohemian",
        "garmentType": "jewelry",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bohemian-mirrorshades",
    "seedCategory": "clothing_fashion",
    "itemName": "Bohemian Mirrorshades",
    "itemType": "Mirrorshades",
    "category": "clothing",
    "description": "Style: Bohemian; item type: mirrorshades.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bohemian-mirrorshades",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bohemian",
      "specs": {
        "style": "Bohemian",
        "garmentType": "mirrorshades",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bohemian-glasses",
    "seedCategory": "clothing_fashion",
    "itemName": "Bohemian Glasses",
    "itemType": "Glasses",
    "category": "clothing",
    "description": "Style: Bohemian; item type: glasses.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bohemian-glasses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bohemian",
      "specs": {
        "style": "Bohemian",
        "garmentType": "glasses",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bohemian-contact-lenses",
    "seedCategory": "clothing_fashion",
    "itemName": "Bohemian Contact Lenses",
    "itemType": "Contact Lenses",
    "category": "clothing",
    "description": "Style: Bohemian; item type: contact lenses.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bohemian-contact-lenses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bohemian",
      "specs": {
        "style": "Bohemian",
        "garmentType": "contact lenses",
        "priceTier": "Cheap"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:bohemian-hats",
    "seedCategory": "clothing_fashion",
    "itemName": "Bohemian Hats",
    "itemType": "Hats",
    "category": "clothing",
    "description": "Style: Bohemian; item type: hats.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:bohemian-hats",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Bohemian",
      "specs": {
        "style": "Bohemian",
        "garmentType": "hats",
        "priceTier": "Cheap"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:leisurewear-bottoms",
    "seedCategory": "clothing_fashion",
    "itemName": "Leisurewear Bottoms",
    "itemType": "Bottoms",
    "category": "clothing",
    "description": "Style: Leisurewear; item type: bottoms.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:leisurewear-bottoms",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Leisurewear",
      "specs": {
        "style": "Leisurewear",
        "garmentType": "bottoms",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:leisurewear-top",
    "seedCategory": "clothing_fashion",
    "itemName": "Leisurewear Top",
    "itemType": "Top",
    "category": "clothing",
    "description": "Style: Leisurewear; item type: top.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:leisurewear-top",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Leisurewear",
      "specs": {
        "style": "Leisurewear",
        "garmentType": "top",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:leisurewear-jacket",
    "seedCategory": "clothing_fashion",
    "itemName": "Leisurewear Jacket",
    "itemType": "Jacket",
    "category": "clothing",
    "description": "Style: Leisurewear; item type: jacket.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:leisurewear-jacket",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Leisurewear",
      "specs": {
        "style": "Leisurewear",
        "garmentType": "jacket",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:leisurewear-footwear",
    "seedCategory": "clothing_fashion",
    "itemName": "Leisurewear Footwear",
    "itemType": "Footwear",
    "category": "clothing",
    "description": "Style: Leisurewear; item type: footwear.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:leisurewear-footwear",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Leisurewear",
      "specs": {
        "style": "Leisurewear",
        "garmentType": "footwear",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:leisurewear-jewelry",
    "seedCategory": "clothing_fashion",
    "itemName": "Leisurewear Jewelry",
    "itemType": "Jewelry",
    "category": "clothing",
    "description": "Style: Leisurewear; item type: jewelry.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:leisurewear-jewelry",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Leisurewear",
      "specs": {
        "style": "Leisurewear",
        "garmentType": "jewelry",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:leisurewear-mirrorshades",
    "seedCategory": "clothing_fashion",
    "itemName": "Leisurewear Mirrorshades",
    "itemType": "Mirrorshades",
    "category": "clothing",
    "description": "Style: Leisurewear; item type: mirrorshades.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:leisurewear-mirrorshades",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Leisurewear",
      "specs": {
        "style": "Leisurewear",
        "garmentType": "mirrorshades",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:leisurewear-glasses",
    "seedCategory": "clothing_fashion",
    "itemName": "Leisurewear Glasses",
    "itemType": "Glasses",
    "category": "clothing",
    "description": "Style: Leisurewear; item type: glasses.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:leisurewear-glasses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Leisurewear",
      "specs": {
        "style": "Leisurewear",
        "garmentType": "glasses",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:leisurewear-contact-lenses",
    "seedCategory": "clothing_fashion",
    "itemName": "Leisurewear Contact Lenses",
    "itemType": "Contact Lenses",
    "category": "clothing",
    "description": "Style: Leisurewear; item type: contact lenses.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:leisurewear-contact-lenses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Leisurewear",
      "specs": {
        "style": "Leisurewear",
        "garmentType": "contact lenses",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:leisurewear-hats",
    "seedCategory": "clothing_fashion",
    "itemName": "Leisurewear Hats",
    "itemType": "Hats",
    "category": "clothing",
    "description": "Style: Leisurewear; item type: hats.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:leisurewear-hats",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Leisurewear",
      "specs": {
        "style": "Leisurewear",
        "garmentType": "hats",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:nomad-leathers-bottoms",
    "seedCategory": "clothing_fashion",
    "itemName": "Nomad Leathers Bottoms",
    "itemType": "Bottoms",
    "category": "clothing",
    "description": "Style: Nomad Leathers; item type: bottoms.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:nomad-leathers-bottoms",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Nomad Leathers",
      "specs": {
        "style": "Nomad Leathers",
        "garmentType": "bottoms",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:nomad-leathers-top",
    "seedCategory": "clothing_fashion",
    "itemName": "Nomad Leathers Top",
    "itemType": "Top",
    "category": "clothing",
    "description": "Style: Nomad Leathers; item type: top.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:nomad-leathers-top",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Nomad Leathers",
      "specs": {
        "style": "Nomad Leathers",
        "garmentType": "top",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:nomad-leathers-jacket",
    "seedCategory": "clothing_fashion",
    "itemName": "Nomad Leathers Jacket",
    "itemType": "Jacket",
    "category": "clothing",
    "description": "Style: Nomad Leathers; item type: jacket.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:nomad-leathers-jacket",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Nomad Leathers",
      "specs": {
        "style": "Nomad Leathers",
        "garmentType": "jacket",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:nomad-leathers-footwear",
    "seedCategory": "clothing_fashion",
    "itemName": "Nomad Leathers Footwear",
    "itemType": "Footwear",
    "category": "clothing",
    "description": "Style: Nomad Leathers; item type: footwear.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:nomad-leathers-footwear",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Nomad Leathers",
      "specs": {
        "style": "Nomad Leathers",
        "garmentType": "footwear",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:nomad-leathers-jewelry",
    "seedCategory": "clothing_fashion",
    "itemName": "Nomad Leathers Jewelry",
    "itemType": "Jewelry",
    "category": "clothing",
    "description": "Style: Nomad Leathers; item type: jewelry.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:nomad-leathers-jewelry",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Nomad Leathers",
      "specs": {
        "style": "Nomad Leathers",
        "garmentType": "jewelry",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:nomad-leathers-mirrorshades",
    "seedCategory": "clothing_fashion",
    "itemName": "Nomad Leathers Mirrorshades",
    "itemType": "Mirrorshades",
    "category": "clothing",
    "description": "Style: Nomad Leathers; item type: mirrorshades.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:nomad-leathers-mirrorshades",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Nomad Leathers",
      "specs": {
        "style": "Nomad Leathers",
        "garmentType": "mirrorshades",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:nomad-leathers-glasses",
    "seedCategory": "clothing_fashion",
    "itemName": "Nomad Leathers Glasses",
    "itemType": "Glasses",
    "category": "clothing",
    "description": "Style: Nomad Leathers; item type: glasses.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:nomad-leathers-glasses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Nomad Leathers",
      "specs": {
        "style": "Nomad Leathers",
        "garmentType": "glasses",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:nomad-leathers-contact-lenses",
    "seedCategory": "clothing_fashion",
    "itemName": "Nomad Leathers Contact Lenses",
    "itemType": "Contact Lenses",
    "category": "clothing",
    "description": "Style: Nomad Leathers; item type: contact lenses.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:nomad-leathers-contact-lenses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Nomad Leathers",
      "specs": {
        "style": "Nomad Leathers",
        "garmentType": "contact lenses",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:nomad-leathers-hats",
    "seedCategory": "clothing_fashion",
    "itemName": "Nomad Leathers Hats",
    "itemType": "Hats",
    "category": "clothing",
    "description": "Style: Nomad Leathers; item type: hats.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:nomad-leathers-hats",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Nomad Leathers",
      "specs": {
        "style": "Nomad Leathers",
        "garmentType": "hats",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:asia-pop-bottoms",
    "seedCategory": "clothing_fashion",
    "itemName": "Asia Pop Bottoms",
    "itemType": "Bottoms",
    "category": "clothing",
    "description": "Style: Asia Pop; item type: bottoms.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:asia-pop-bottoms",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Asia Pop",
      "specs": {
        "style": "Asia Pop",
        "garmentType": "bottoms",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:asia-pop-top",
    "seedCategory": "clothing_fashion",
    "itemName": "Asia Pop Top",
    "itemType": "Top",
    "category": "clothing",
    "description": "Style: Asia Pop; item type: top.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:asia-pop-top",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Asia Pop",
      "specs": {
        "style": "Asia Pop",
        "garmentType": "top",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:asia-pop-jacket",
    "seedCategory": "clothing_fashion",
    "itemName": "Asia Pop Jacket",
    "itemType": "Jacket",
    "category": "clothing",
    "description": "Style: Asia Pop; item type: jacket.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:asia-pop-jacket",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Asia Pop",
      "specs": {
        "style": "Asia Pop",
        "garmentType": "jacket",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:asia-pop-footwear",
    "seedCategory": "clothing_fashion",
    "itemName": "Asia Pop Footwear",
    "itemType": "Footwear",
    "category": "clothing",
    "description": "Style: Asia Pop; item type: footwear.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:asia-pop-footwear",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Asia Pop",
      "specs": {
        "style": "Asia Pop",
        "garmentType": "footwear",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:asia-pop-jewelry",
    "seedCategory": "clothing_fashion",
    "itemName": "Asia Pop Jewelry",
    "itemType": "Jewelry",
    "category": "clothing",
    "description": "Style: Asia Pop; item type: jewelry.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:asia-pop-jewelry",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Asia Pop",
      "specs": {
        "style": "Asia Pop",
        "garmentType": "jewelry",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:asia-pop-mirrorshades",
    "seedCategory": "clothing_fashion",
    "itemName": "Asia Pop Mirrorshades",
    "itemType": "Mirrorshades",
    "category": "clothing",
    "description": "Style: Asia Pop; item type: mirrorshades.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:asia-pop-mirrorshades",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Asia Pop",
      "specs": {
        "style": "Asia Pop",
        "garmentType": "mirrorshades",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:asia-pop-glasses",
    "seedCategory": "clothing_fashion",
    "itemName": "Asia Pop Glasses",
    "itemType": "Glasses",
    "category": "clothing",
    "description": "Style: Asia Pop; item type: glasses.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:asia-pop-glasses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Asia Pop",
      "specs": {
        "style": "Asia Pop",
        "garmentType": "glasses",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:asia-pop-contact-lenses",
    "seedCategory": "clothing_fashion",
    "itemName": "Asia Pop Contact Lenses",
    "itemType": "Contact Lenses",
    "category": "clothing",
    "description": "Style: Asia Pop; item type: contact lenses.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:asia-pop-contact-lenses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Asia Pop",
      "specs": {
        "style": "Asia Pop",
        "garmentType": "contact lenses",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:asia-pop-hats",
    "seedCategory": "clothing_fashion",
    "itemName": "Asia Pop Hats",
    "itemType": "Hats",
    "category": "clothing",
    "description": "Style: Asia Pop; item type: hats.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:asia-pop-hats",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Asia Pop",
      "specs": {
        "style": "Asia Pop",
        "garmentType": "hats",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:urban-flash-bottoms",
    "seedCategory": "clothing_fashion",
    "itemName": "Urban Flash Bottoms",
    "itemType": "Bottoms",
    "category": "clothing",
    "description": "Style: Urban Flash; item type: bottoms.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:urban-flash-bottoms",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Urban Flash",
      "specs": {
        "style": "Urban Flash",
        "garmentType": "bottoms",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:urban-flash-top",
    "seedCategory": "clothing_fashion",
    "itemName": "Urban Flash Top",
    "itemType": "Top",
    "category": "clothing",
    "description": "Style: Urban Flash; item type: top.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:urban-flash-top",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Urban Flash",
      "specs": {
        "style": "Urban Flash",
        "garmentType": "top",
        "priceTier": "Everyday"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:urban-flash-jacket",
    "seedCategory": "clothing_fashion",
    "itemName": "Urban Flash Jacket",
    "itemType": "Jacket",
    "category": "clothing",
    "description": "Style: Urban Flash; item type: jacket.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:urban-flash-jacket",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Urban Flash",
      "specs": {
        "style": "Urban Flash",
        "garmentType": "jacket",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:urban-flash-footwear",
    "seedCategory": "clothing_fashion",
    "itemName": "Urban Flash Footwear",
    "itemType": "Footwear",
    "category": "clothing",
    "description": "Style: Urban Flash; item type: footwear.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:urban-flash-footwear",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Urban Flash",
      "specs": {
        "style": "Urban Flash",
        "garmentType": "footwear",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:urban-flash-jewelry",
    "seedCategory": "clothing_fashion",
    "itemName": "Urban Flash Jewelry",
    "itemType": "Jewelry",
    "category": "clothing",
    "description": "Style: Urban Flash; item type: jewelry.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:urban-flash-jewelry",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Urban Flash",
      "specs": {
        "style": "Urban Flash",
        "garmentType": "jewelry",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:urban-flash-mirrorshades",
    "seedCategory": "clothing_fashion",
    "itemName": "Urban Flash Mirrorshades",
    "itemType": "Mirrorshades",
    "category": "clothing",
    "description": "Style: Urban Flash; item type: mirrorshades.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:urban-flash-mirrorshades",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Urban Flash",
      "specs": {
        "style": "Urban Flash",
        "garmentType": "mirrorshades",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:urban-flash-glasses",
    "seedCategory": "clothing_fashion",
    "itemName": "Urban Flash Glasses",
    "itemType": "Glasses",
    "category": "clothing",
    "description": "Style: Urban Flash; item type: glasses.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:urban-flash-glasses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Urban Flash",
      "specs": {
        "style": "Urban Flash",
        "garmentType": "glasses",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:urban-flash-contact-lenses",
    "seedCategory": "clothing_fashion",
    "itemName": "Urban Flash Contact Lenses",
    "itemType": "Contact Lenses",
    "category": "clothing",
    "description": "Style: Urban Flash; item type: contact lenses.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:urban-flash-contact-lenses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Urban Flash",
      "specs": {
        "style": "Urban Flash",
        "garmentType": "contact lenses",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:urban-flash-hats",
    "seedCategory": "clothing_fashion",
    "itemName": "Urban Flash Hats",
    "itemType": "Hats",
    "category": "clothing",
    "description": "Style: Urban Flash; item type: hats.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:urban-flash-hats",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Urban Flash",
      "specs": {
        "style": "Urban Flash",
        "garmentType": "hats",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:businesswear-bottoms",
    "seedCategory": "clothing_fashion",
    "itemName": "Businesswear Bottoms",
    "itemType": "Bottoms",
    "category": "clothing",
    "description": "Style: Businesswear; item type: bottoms.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:businesswear-bottoms",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Businesswear",
      "specs": {
        "style": "Businesswear",
        "garmentType": "bottoms",
        "priceTier": "Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:businesswear-top",
    "seedCategory": "clothing_fashion",
    "itemName": "Businesswear Top",
    "itemType": "Top",
    "category": "clothing",
    "description": "Style: Businesswear; item type: top.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:businesswear-top",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Businesswear",
      "specs": {
        "style": "Businesswear",
        "garmentType": "top",
        "priceTier": "Costly"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:businesswear-jacket",
    "seedCategory": "clothing_fashion",
    "itemName": "Businesswear Jacket",
    "itemType": "Jacket",
    "category": "clothing",
    "description": "Style: Businesswear; item type: jacket.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:businesswear-jacket",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Businesswear",
      "specs": {
        "style": "Businesswear",
        "garmentType": "jacket",
        "priceTier": "Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:businesswear-footwear",
    "seedCategory": "clothing_fashion",
    "itemName": "Businesswear Footwear",
    "itemType": "Footwear",
    "category": "clothing",
    "description": "Style: Businesswear; item type: footwear.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:businesswear-footwear",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Businesswear",
      "specs": {
        "style": "Businesswear",
        "garmentType": "footwear",
        "priceTier": "Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:businesswear-jewelry",
    "seedCategory": "clothing_fashion",
    "itemName": "Businesswear Jewelry",
    "itemType": "Jewelry",
    "category": "clothing",
    "description": "Style: Businesswear; item type: jewelry.",
    "price": 5000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:businesswear-jewelry",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Businesswear",
      "specs": {
        "style": "Businesswear",
        "garmentType": "jewelry",
        "priceTier": "Luxury"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:businesswear-mirrorshades",
    "seedCategory": "clothing_fashion",
    "itemName": "Businesswear Mirrorshades",
    "itemType": "Mirrorshades",
    "category": "clothing",
    "description": "Style: Businesswear; item type: mirrorshades.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:businesswear-mirrorshades",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Businesswear",
      "specs": {
        "style": "Businesswear",
        "garmentType": "mirrorshades",
        "priceTier": "Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:businesswear-glasses",
    "seedCategory": "clothing_fashion",
    "itemName": "Businesswear Glasses",
    "itemType": "Glasses",
    "category": "clothing",
    "description": "Style: Businesswear; item type: glasses.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:businesswear-glasses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Businesswear",
      "specs": {
        "style": "Businesswear",
        "garmentType": "glasses",
        "priceTier": "Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:businesswear-contact-lenses",
    "seedCategory": "clothing_fashion",
    "itemName": "Businesswear Contact Lenses",
    "itemType": "Contact Lenses",
    "category": "clothing",
    "description": "Style: Businesswear; item type: contact lenses.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:businesswear-contact-lenses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Businesswear",
      "specs": {
        "style": "Businesswear",
        "garmentType": "contact lenses",
        "priceTier": "Premium"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:businesswear-hats",
    "seedCategory": "clothing_fashion",
    "itemName": "Businesswear Hats",
    "itemType": "Hats",
    "category": "clothing",
    "description": "Style: Businesswear; item type: hats.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:businesswear-hats",
      "catalogSeedCategory": "clothing_fashion",
      "style": "Businesswear",
      "specs": {
        "style": "Businesswear",
        "garmentType": "hats",
        "priceTier": "Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:high-fashion-bottoms",
    "seedCategory": "clothing_fashion",
    "itemName": "High Fashion Bottoms",
    "itemType": "Bottoms",
    "category": "clothing",
    "description": "Style: High Fashion; item type: bottoms.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:high-fashion-bottoms",
      "catalogSeedCategory": "clothing_fashion",
      "style": "High Fashion",
      "specs": {
        "style": "High Fashion",
        "garmentType": "bottoms",
        "priceTier": "Very Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:high-fashion-top",
    "seedCategory": "clothing_fashion",
    "itemName": "High Fashion Top",
    "itemType": "Top",
    "category": "clothing",
    "description": "Style: High Fashion; item type: top.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:high-fashion-top",
      "catalogSeedCategory": "clothing_fashion",
      "style": "High Fashion",
      "specs": {
        "style": "High Fashion",
        "garmentType": "top",
        "priceTier": "Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:high-fashion-jacket",
    "seedCategory": "clothing_fashion",
    "itemName": "High Fashion Jacket",
    "itemType": "Jacket",
    "category": "clothing",
    "description": "Style: High Fashion; item type: jacket.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:high-fashion-jacket",
      "catalogSeedCategory": "clothing_fashion",
      "style": "High Fashion",
      "specs": {
        "style": "High Fashion",
        "garmentType": "jacket",
        "priceTier": "Very Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:high-fashion-footwear",
    "seedCategory": "clothing_fashion",
    "itemName": "High Fashion Footwear",
    "itemType": "Footwear",
    "category": "clothing",
    "description": "Style: High Fashion; item type: footwear.",
    "price": 3000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:high-fashion-footwear",
      "catalogSeedCategory": "clothing_fashion",
      "style": "High Fashion",
      "specs": {
        "style": "High Fashion",
        "garmentType": "footwear",
        "priceTier": "Luxury"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:high-fashion-jewelry",
    "seedCategory": "clothing_fashion",
    "itemName": "High Fashion Jewelry",
    "itemType": "Jewelry",
    "category": "clothing",
    "description": "Style: High Fashion; item type: jewelry.",
    "price": 30000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:high-fashion-jewelry",
      "catalogSeedCategory": "clothing_fashion",
      "style": "High Fashion",
      "specs": {
        "style": "High Fashion",
        "garmentType": "jewelry",
        "priceTier": "Luxury"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:high-fashion-mirrorshades",
    "seedCategory": "clothing_fashion",
    "itemName": "High Fashion Mirrorshades",
    "itemType": "Mirrorshades",
    "category": "clothing",
    "description": "Style: High Fashion; item type: mirrorshades.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:high-fashion-mirrorshades",
      "catalogSeedCategory": "clothing_fashion",
      "style": "High Fashion",
      "specs": {
        "style": "High Fashion",
        "garmentType": "mirrorshades",
        "priceTier": "Very Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:high-fashion-glasses",
    "seedCategory": "clothing_fashion",
    "itemName": "High Fashion Glasses",
    "itemType": "Glasses",
    "category": "clothing",
    "description": "Style: High Fashion; item type: glasses.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:high-fashion-glasses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "High Fashion",
      "specs": {
        "style": "High Fashion",
        "garmentType": "glasses",
        "priceTier": "Very Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:high-fashion-contact-lenses",
    "seedCategory": "clothing_fashion",
    "itemName": "High Fashion Contact Lenses",
    "itemType": "Contact Lenses",
    "category": "clothing",
    "description": "Style: High Fashion; item type: contact lenses.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:high-fashion-contact-lenses",
      "catalogSeedCategory": "clothing_fashion",
      "style": "High Fashion",
      "specs": {
        "style": "High Fashion",
        "garmentType": "contact lenses",
        "priceTier": "Very Expensive"
      }
    }
  },
  {
    "sourceId": "workbook:Fashion:high-fashion-hats",
    "seedCategory": "clothing_fashion",
    "itemName": "High Fashion Hats",
    "itemType": "Hats",
    "category": "clothing",
    "description": "Style: High Fashion; item type: hats.",
    "price": 5000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "clothing",
      "catalogSourceId": "workbook:Fashion:high-fashion-hats",
      "catalogSeedCategory": "clothing_fashion",
      "style": "High Fashion",
      "specs": {
        "style": "High Fashion",
        "garmentType": "hats",
        "priceTier": "Luxury"
      }
    }
  },
  {
    "itemName": "Canned Goods",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:canned-goods",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Canned Goods"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:canned-goods",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Packaged Goods",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:packaged-goods",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Packaged Goods"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:packaged-goods",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Frozen Goods",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:frozen-goods",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Frozen Goods"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:frozen-goods",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Bags of Grain",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:bags-of-grain",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Bags of Grain"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:bags-of-grain",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Bag of Prepak",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:bag-of-prepak",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Bag of Prepak",
        "costTier": "Everyday"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:bag-of-prepak",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Poor Quality Alcohol",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:poor-quality-alcohol",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Poor Quality Alcohol",
        "costTier": "Cheap"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:poor-quality-alcohol",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Alcohol",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:alcohol",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Alcohol",
        "costTier": "Everyday"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:alcohol",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Excellent Quality Alcohol",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:excellent-quality-alcohol",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Excellent Quality Alcohol",
        "costTier": "Premium"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:excellent-quality-alcohol",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "MEAT",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 10,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:meat",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "MEAT",
        "costTier": "Cheap"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:meat",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Live Chicken",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:live-chicken",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Live Chicken",
        "costTier": "Costly"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:live-chicken",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Live Fish",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 30,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:live-fish",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Live Fish",
        "costTier": "Costly"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:live-fish",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Fresh Fruit",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:fresh-fruit",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Fresh Fruit",
        "costTier": "Costly"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:fresh-fruit",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Fresh Vegetables",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:fresh-vegetables",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Fresh Vegetables",
        "costTier": "Costly"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:fresh-vegetables",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Root Vegetables",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:root-vegetables",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Root Vegetables",
        "costTier": "Everyday"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:root-vegetables",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Live Pig",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:live-pig",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Live Pig",
        "costTier": "Premium"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:live-pig",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Exotic Fruits",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:exotic-fruits",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Exotic Fruits",
        "costTier": "Premium"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:exotic-fruits",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Exotic Vegetables",
    "itemType": "Food and Drink",
    "category": "consumables",
    "description": "Roleplay food and drink item from the 24-hour market table.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "consumables",
      "catalogSourceId": "workbook:OnShelves_0_100:food:exotic-vegetables",
      "catalogSeedCategory": "medical_consumables",
      "specs": {
        "sourceWorksheet": "OnShelves_0_100",
        "marketResult": "Exotic Vegetables",
        "costTier": "Premium"
      }
    },
    "sourceId": "workbook:OnShelves_0_100:food:exotic-vegetables",
    "seedCategory": "medical_consumables"
  },
  {
    "itemName": "Poor Quality Medium Pistol",
    "itemType": "Medium Pistol",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-medium-pistol",
      "catalogSeedCategory": "weapons",
      "damage": "2d6",
      "weaponType": "Medium Pistol",
      "magazineCapacity": "12 (Medium Pistol)",
      "rof": 2,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Dai Lung Streetmaster",
        "Hands Required": "1",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "50",
        "Type Cost Tier": "Costly",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-medium-pistol",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Medium Pistol",
    "itemType": "Medium Pistol",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-medium-pistol",
      "catalogSeedCategory": "weapons",
      "damage": "2d6",
      "weaponType": "Medium Pistol",
      "magazineCapacity": "12 (Medium Pistol)",
      "rof": 2,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Federated Arms X-9mm",
        "Hands Required": "1",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "50",
        "Type Cost Tier": "Costly",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-medium-pistol",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Medium Pistol",
    "itemType": "Medium Pistol",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-medium-pistol",
      "catalogSeedCategory": "weapons",
      "damage": "2d6",
      "weaponType": "Medium Pistol",
      "magazineCapacity": "12 (Medium Pistol)",
      "rof": 2,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Militech 'Avenger'",
        "Hands Required": "1",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "50",
        "Type Cost Tier": "Costly",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-medium-pistol",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Heavy Pistol",
    "itemType": "Heavy Pistol",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-heavy-pistol",
      "catalogSeedCategory": "weapons",
      "damage": "3d6",
      "weaponType": "Heavy Pistol",
      "magazineCapacity": "8 (Heavy Pistol)",
      "rof": 2,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Dai Lung Magnum",
        "Hands Required": "1",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-heavy-pistol",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Heavy Pistol",
    "itemType": "Heavy Pistol",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-heavy-pistol",
      "catalogSeedCategory": "weapons",
      "damage": "3d6",
      "weaponType": "Heavy Pistol",
      "magazineCapacity": "8 (Heavy Pistol)",
      "rof": 2,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Morenzi Arms 'Mi-11'",
        "Hands Required": "1",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-heavy-pistol",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Heavy Pistol",
    "itemType": "Heavy Pistol",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-heavy-pistol",
      "catalogSeedCategory": "weapons",
      "damage": "3d6",
      "weaponType": "Heavy Pistol",
      "magazineCapacity": "8 (Heavy Pistol)",
      "rof": 2,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Nova 'Cityhunter'",
        "Hands Required": "1",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-heavy-pistol",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Very Heavy Pistol",
    "itemType": "Very Heavy Pistol",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-very-heavy-pistol",
      "catalogSeedCategory": "weapons",
      "damage": "4d6",
      "weaponType": "Very Heavy Pistol",
      "magazineCapacity": "8 (VH Pistol)",
      "rof": 1,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Federated Arms 'Super Chief'",
        "Hands Required": "1",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-very-heavy-pistol",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Very Heavy Pistol",
    "itemType": "Very Heavy Pistol",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-very-heavy-pistol",
      "catalogSeedCategory": "weapons",
      "damage": "4d6",
      "weaponType": "Very Heavy Pistol",
      "magazineCapacity": "8 (VH Pistol)",
      "rof": 1,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Stemeyer P-35",
        "Hands Required": "1",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-very-heavy-pistol",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Very Heavy Pistol",
    "itemType": "Very Heavy Pistol",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-very-heavy-pistol",
      "catalogSeedCategory": "weapons",
      "damage": "4d6",
      "weaponType": "Very Heavy Pistol",
      "magazineCapacity": "8 (VH Pistol)",
      "rof": 1,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Militech 'Boomer Buster'",
        "Hands Required": "1",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-very-heavy-pistol",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality SMG",
    "itemType": "SMG",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-smg",
      "catalogSeedCategory": "weapons",
      "damage": "2d6",
      "weaponType": "SMG",
      "magazineCapacity": "30 (SMG)",
      "rof": 1,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Federated Arms Tech-Assault III",
        "Hands Required": "1",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "Autofire (3); Suppressive Fire"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-smg",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality SMG",
    "itemType": "SMG",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-smg",
      "catalogSeedCategory": "weapons",
      "damage": "2d6",
      "weaponType": "SMG",
      "magazineCapacity": "30 (SMG)",
      "rof": 1,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Militech 'Mini-Gat'",
        "Hands Required": "1",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "Autofire (3); Suppressive Fire"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-smg",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality SMG",
    "itemType": "SMG",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-smg",
      "catalogSeedCategory": "weapons",
      "damage": "2d6",
      "weaponType": "SMG",
      "magazineCapacity": "30 (SMG)",
      "rof": 1,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Arasaka 'Minami 10'",
        "Hands Required": "1",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "Autofire (3); Suppressive Fire"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-smg",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Heavy SMG",
    "itemType": "Heavy SMG",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-heavy-smg",
      "catalogSeedCategory": "weapons",
      "damage": "3d6",
      "weaponType": "Heavy SMG",
      "magazineCapacity": "40 (Heavy SMG)",
      "rof": 1,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Chadran Arms 'City Reaper'",
        "Hands Required": "1",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "Autofire (3); Suppressive Fire"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-heavy-smg",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Heavy SMG",
    "itemType": "Heavy SMG",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-heavy-smg",
      "catalogSeedCategory": "weapons",
      "damage": "3d6",
      "weaponType": "Heavy SMG",
      "magazineCapacity": "40 (Heavy SMG)",
      "rof": 1,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Stemeyer SMG-21",
        "Hands Required": "1",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "Autofire (3); Suppressive Fire"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-heavy-smg",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Heavy SMG",
    "itemType": "Heavy SMG",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-heavy-smg",
      "catalogSeedCategory": "weapons",
      "damage": "3d6",
      "weaponType": "Heavy SMG",
      "magazineCapacity": "40 (Heavy SMG)",
      "rof": 1,
      "requirements": {
        "skill": "Handgun"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Militech 'Hiper'",
        "Hands Required": "1",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "Autofire (3); Suppressive Fire"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-heavy-smg",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Shotgun",
    "itemType": "Shotgun",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-shotgun",
      "catalogSeedCategory": "weapons",
      "damage": "5d6",
      "weaponType": "Shotgun",
      "magazineCapacity": "4 (Shotgun)",
      "rof": 1,
      "requirements": {
        "skill": "Shoulder Arms"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "GunMart 'Home Defender'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "Shotgun Shell"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-shotgun",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Shotgun",
    "itemType": "Shotgun",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-shotgun",
      "catalogSeedCategory": "weapons",
      "damage": "5d6",
      "weaponType": "Shotgun",
      "magazineCapacity": "4 (Shotgun)",
      "rof": 1,
      "requirements": {
        "skill": "Shoulder Arms"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Arasaka 'Rapid Assault'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "Shotgun Shell"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-shotgun",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Shotgun",
    "itemType": "Shotgun",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-shotgun",
      "catalogSeedCategory": "weapons",
      "damage": "5d6",
      "weaponType": "Shotgun",
      "magazineCapacity": "4 (Shotgun)",
      "rof": 1,
      "requirements": {
        "skill": "Shoulder Arms"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Militech 'Bulldog'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "Shotgun Shell"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-shotgun",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Assault Rifle",
    "itemType": "Assault Rifle",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-assault-rifle",
      "catalogSeedCategory": "weapons",
      "damage": "5d6",
      "weaponType": "Assault Rifle",
      "magazineCapacity": "25 (Rifle)",
      "rof": 1,
      "requirements": {
        "skill": "Shoulder Arms"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Chadran Arms 'Jungle Reaper'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-assault-rifle",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Assault Rifle",
    "itemType": "Assault Rifle",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-assault-rifle",
      "catalogSeedCategory": "weapons",
      "damage": "5d6",
      "weaponType": "Assault Rifle",
      "magazineCapacity": "25 (Rifle)",
      "rof": 1,
      "requirements": {
        "skill": "Shoulder Arms"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Militech 'Ronin'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-assault-rifle",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Assault Rifle",
    "itemType": "Assault Rifle",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-assault-rifle",
      "catalogSeedCategory": "weapons",
      "damage": "5d6",
      "weaponType": "Assault Rifle",
      "magazineCapacity": "25 (Rifle)",
      "rof": 1,
      "requirements": {
        "skill": "Shoulder Arms"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Militech 'Dragon'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-assault-rifle",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Sniper Rifle",
    "itemType": "Sniper Rifle",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-sniper-rifle",
      "catalogSeedCategory": "weapons",
      "damage": "5d6",
      "weaponType": "Sniper Rifle",
      "magazineCapacity": "4 (Rifle)",
      "rof": 1,
      "requirements": {
        "skill": "Shoulder Arms"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "GunMart 'Sniper-Spcl'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-sniper-rifle",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Sniper Rifle",
    "itemType": "Sniper Rifle",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-sniper-rifle",
      "catalogSeedCategory": "weapons",
      "damage": "5d6",
      "weaponType": "Sniper Rifle",
      "magazineCapacity": "4 (Rifle)",
      "rof": 1,
      "requirements": {
        "skill": "Shoulder Arms"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Kendachi 'Long Rifle'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-sniper-rifle",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Sniper Rifle",
    "itemType": "Sniper Rifle",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-sniper-rifle",
      "catalogSeedCategory": "weapons",
      "damage": "5d6",
      "weaponType": "Sniper Rifle",
      "magazineCapacity": "4 (Rifle)",
      "rof": 1,
      "requirements": {
        "skill": "Shoulder Arms"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Arasaka WSSA Sniper System",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "None"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-sniper-rifle",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Bows & Crossbows",
    "itemType": "Bows & Crossbows",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-bows-crossbows",
      "catalogSeedCategory": "weapons",
      "damage": "4d6",
      "weaponType": "Bows & Crossbows",
      "magazineCapacity": "N/A (Arrow)",
      "rof": 1,
      "requirements": {
        "skill": "Archery"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "No brand example listed",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "Arrows"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-bows-crossbows",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Bows & Crossbows",
    "itemType": "Bows & Crossbows",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-bows-crossbows",
      "catalogSeedCategory": "weapons",
      "damage": "4d6",
      "weaponType": "Bows & Crossbows",
      "magazineCapacity": "N/A (Arrow)",
      "rof": 1,
      "requirements": {
        "skill": "Archery"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "No brand example listed",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "Arrows"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-bows-crossbows",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Bows & Crossbows",
    "itemType": "Bows & Crossbows",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-bows-crossbows",
      "catalogSeedCategory": "weapons",
      "damage": "4d6",
      "weaponType": "Bows & Crossbows",
      "magazineCapacity": "N/A (Arrow)",
      "rof": 1,
      "requirements": {
        "skill": "Archery"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "No brand example listed",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium",
        "Alternative Fire Modes / Special Features": "Arrows"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-bows-crossbows",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Grenade Launcher",
    "itemType": "Grenade Launcher",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-grenade-launcher",
      "catalogSeedCategory": "weapons",
      "damage": "6d6",
      "weaponType": "Grenade Launcher",
      "magazineCapacity": "2 (Grenade)",
      "rof": 1,
      "requirements": {
        "skill": "Heavy Weapons"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Towa Manufacturing Type-6",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "Explosive"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-grenade-launcher",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Grenade Launcher",
    "itemType": "Grenade Launcher",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-grenade-launcher",
      "catalogSeedCategory": "weapons",
      "damage": "6d6",
      "weaponType": "Grenade Launcher",
      "magazineCapacity": "2 (Grenade)",
      "rof": 1,
      "requirements": {
        "skill": "Heavy Weapons"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Militech 'Mini-Grenade'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "Explosive"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-grenade-launcher",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Grenade Launcher",
    "itemType": "Grenade Launcher",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-grenade-launcher",
      "catalogSeedCategory": "weapons",
      "damage": "6d6",
      "weaponType": "Grenade Launcher",
      "magazineCapacity": "2 (Grenade)",
      "rof": 1,
      "requirements": {
        "skill": "Heavy Weapons"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Tsunami Arms Type-18",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "Explosive"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-grenade-launcher",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Rocket Launcher",
    "itemType": "Rocket Launcher",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-rocket-launcher",
      "catalogSeedCategory": "weapons",
      "damage": "8d6",
      "weaponType": "Rocket Launcher",
      "magazineCapacity": "1 (Rocket)",
      "rof": 1,
      "requirements": {
        "skill": "Heavy Weapons"
      },
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Towa Manufacturing Type-8",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "Explosive"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-rocket-launcher",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Rocket Launcher",
    "itemType": "Rocket Launcher",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-rocket-launcher",
      "catalogSeedCategory": "weapons",
      "damage": "8d6",
      "weaponType": "Rocket Launcher",
      "magazineCapacity": "1 (Rocket)",
      "rof": 1,
      "requirements": {
        "skill": "Heavy Weapons"
      },
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Militech 'Urban'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "Explosive"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-rocket-launcher",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Rocket Launcher",
    "itemType": "Rocket Launcher",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-rocket-launcher",
      "catalogSeedCategory": "weapons",
      "damage": "8d6",
      "weaponType": "Rocket Launcher",
      "magazineCapacity": "1 (Rocket)",
      "rof": 1,
      "requirements": {
        "skill": "Heavy Weapons"
      },
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Militech 'Nether'",
        "Hands Required": "2",
        "Concealable": "No",
        "Type Base Cost (eb)": "500",
        "Type Cost Tier": "Expensive",
        "Alternative Fire Modes / Special Features": "Explosive"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-rocket-launcher",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Light Melee Weapon",
    "itemType": "Light Melee Weapon",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-light-melee-weapon",
      "catalogSeedCategory": "weapons",
      "damage": "1d6",
      "weaponType": "Light Melee Weapon",
      "rof": 2,
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Combat Knife; Longsword",
        "Hands Required": "Varies by type",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "50",
        "Type Cost Tier": "Costly"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-light-melee-weapon",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Light Melee Weapon",
    "itemType": "Light Melee Weapon",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-light-melee-weapon",
      "catalogSeedCategory": "weapons",
      "damage": "1d6",
      "weaponType": "Light Melee Weapon",
      "rof": 2,
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Combat Knife; Longsword",
        "Hands Required": "Varies by type",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "50",
        "Type Cost Tier": "Costly"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-light-melee-weapon",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Light Melee Weapon",
    "itemType": "Light Melee Weapon",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-light-melee-weapon",
      "catalogSeedCategory": "weapons",
      "damage": "1d6",
      "weaponType": "Light Melee Weapon",
      "rof": 2,
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Combat Knife; Longsword",
        "Hands Required": "Varies by type",
        "Concealable": "Yes",
        "Type Base Cost (eb)": "50",
        "Type Cost Tier": "Costly"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-light-melee-weapon",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Medium Melee Weapon",
    "itemType": "Medium Melee Weapon",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 20,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-medium-melee-weapon",
      "catalogSeedCategory": "weapons",
      "damage": "2d6",
      "weaponType": "Medium Melee Weapon",
      "rof": 2,
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Baseball Bat; Cattle Prod; Machete",
        "Hands Required": "Varies by type",
        "Concealable": "No",
        "Type Base Cost (eb)": "50",
        "Type Cost Tier": "Costly"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-medium-melee-weapon",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Medium Melee Weapon",
    "itemType": "Medium Melee Weapon",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-medium-melee-weapon",
      "catalogSeedCategory": "weapons",
      "damage": "2d6",
      "weaponType": "Medium Melee Weapon",
      "rof": 2,
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Baseball Bat; Cattle Prod; Machete",
        "Hands Required": "Varies by type",
        "Concealable": "No",
        "Type Base Cost (eb)": "50",
        "Type Cost Tier": "Costly"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-medium-melee-weapon",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Medium Melee Weapon",
    "itemType": "Medium Melee Weapon",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-medium-melee-weapon",
      "catalogSeedCategory": "weapons",
      "damage": "2d6",
      "weaponType": "Medium Melee Weapon",
      "rof": 2,
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Baseball Bat; Cattle Prod; Machete",
        "Hands Required": "Varies by type",
        "Concealable": "No",
        "Type Base Cost (eb)": "50",
        "Type Cost Tier": "Costly"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-medium-melee-weapon",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Poor Quality Heavy Melee Weapon",
    "itemType": "Heavy Melee Weapon",
    "category": "weapons",
    "description": "Malfunctions on a Critical Failure (roll of 1 on d10 Attack Check); clearing requires an Action.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:poor-quality-heavy-melee-weapon",
      "catalogSeedCategory": "weapons",
      "damage": "3d6",
      "weaponType": "Heavy Melee Weapon",
      "rof": 2,
      "customProperties": {
        "Quality": "Poor",
        "Brand Example": "Lead Pipe; Sword; Spiked Bat",
        "Hands Required": "Varies by type",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:poor-quality-heavy-melee-weapon",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Standard Quality Heavy Melee Weapon",
    "itemType": "Heavy Melee Weapon",
    "category": "weapons",
    "description": "No quality modifier stated in the source.",
    "price": 100,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:standard-quality-heavy-melee-weapon",
      "catalogSeedCategory": "weapons",
      "damage": "3d6",
      "weaponType": "Heavy Melee Weapon",
      "rof": 2,
      "customProperties": {
        "Quality": "Standard",
        "Brand Example": "Lead Pipe; Sword; Spiked Bat",
        "Hands Required": "Varies by type",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:standard-quality-heavy-melee-weapon",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Excellent Quality Heavy Melee Weapon",
    "itemType": "Heavy Melee Weapon",
    "category": "weapons",
    "description": "+1 to the Attack Check when attacking with this weapon.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "weapons",
      "catalogSourceId": "workbook:Weapon_Seed_List:excellent-quality-heavy-melee-weapon",
      "catalogSeedCategory": "weapons",
      "damage": "3d6",
      "weaponType": "Heavy Melee Weapon",
      "rof": 2,
      "customProperties": {
        "Quality": "Excellent",
        "Brand Example": "Lead Pipe; Sword; Spiked Bat",
        "Hands Required": "Varies by type",
        "Concealable": "No",
        "Type Base Cost (eb)": "100",
        "Type Cost Tier": "Premium"
      }
    },
    "sourceId": "workbook:Weapon_Seed_List:excellent-quality-heavy-melee-weapon",
    "seedCategory": "weapons"
  },
  {
    "itemName": "Electric Guitar",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Workbook-priced alternative for the Electric Guitar or another Instrument market result.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:electric-guitar-or-another-instrument:electric-guitar",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:electric-guitar-or-another-instrument:electric-guitar",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Other Instrument",
    "itemType": "Master Gear",
    "category": "gear",
    "description": "Workbook-priced alternative for the Electric Guitar or another Instrument market result.",
    "price": 500,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:Master_Gear:electric-guitar-or-another-instrument:other-instrument",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:Master_Gear:electric-guitar-or-another-instrument:other-instrument",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Microphone",
    "itemType": "Personal Electronics",
    "category": "gear",
    "description": "Roleplay item named and priced by the On Shelves workbook; no extra mechanics are encoded.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:OnShelves_0_100:personal_electronics:microphone",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:OnShelves_0_100:personal_electronics:microphone",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Radiation Suit",
    "itemType": "Survival Gear",
    "category": "gear",
    "description": "Roleplay item named and priced by the On Shelves workbook; no extra mechanics are encoded.",
    "price": 1000,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:OnShelves_0_100:survival_gear:radiation-suit",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:OnShelves_0_100:survival_gear:radiation-suit",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Sword",
    "itemType": "Survival Gear",
    "category": "gear",
    "description": "Roleplay item named and priced by the On Shelves workbook; no extra mechanics are encoded.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:OnShelves_0_100:survival_gear:sword-or-axe:sword",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:OnShelves_0_100:survival_gear:sword-or-axe:sword",
    "seedCategory": "gear_general"
  },
  {
    "itemName": "Axe",
    "itemType": "Survival Gear",
    "category": "gear",
    "description": "Roleplay item named and priced by the On Shelves workbook; no extra mechanics are encoded.",
    "price": 50,
    "imageUrl": null,
    "isAvailable": true,
    "itemData": {
      "category": "gear",
      "catalogSourceId": "workbook:OnShelves_0_100:survival_gear:sword-or-axe:axe",
      "catalogSeedCategory": "gear_general",
      "specs": {},
      "customProperties": {}
    },
    "sourceId": "workbook:OnShelves_0_100:survival_gear:sword-or-axe:axe",
    "seedCategory": "gear_general"
  }
];

export const CORE_RULEBOOK_MARKETPLACE_SHELF_RULES: ImportedShelfRule[] = [
  {
    "sourceKey": "OnShelves_0_100:3:food_drugs",
    "rollMin": 1,
    "rollMax": 5,
    "category": "food_drugs",
    "resultText": "Canned Goods",
    "matchKind": "specific",
    "itemName": "Canned Goods",
    "priceMin": 10,
    "priceMax": 10,
    "matchData": {
      "itemTypes": [
        "Canned Goods"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:3:personal_electronics",
    "rollMin": 1,
    "rollMax": 5,
    "category": "personal_electronics",
    "resultText": "Agent",
    "matchKind": "specific",
    "itemName": "Agent",
    "priceMin": 100,
    "priceMax": 100,
    "matchData": {
      "itemTypes": [
        "Agent"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:agent"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:3:weapons_armor",
    "rollMin": 1,
    "rollMax": 5,
    "category": "weapons_armor",
    "resultText": "Medium Pistol",
    "matchKind": "specific",
    "itemName": "Medium Pistol",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Medium Pistol"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:3:cyberware",
    "rollMin": 1,
    "rollMax": 5,
    "category": "cyberware",
    "resultText": "Cybereye",
    "matchKind": "specific",
    "itemName": "Cybereye",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Cybereye"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:3:clothing_fashionware",
    "rollMin": 1,
    "rollMax": 5,
    "category": "clothing_fashionware",
    "resultText": "Bag Lady Chic",
    "matchKind": "specific",
    "itemName": "Bag Lady Chic",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Bag Lady Chic"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:3:survival_gear",
    "rollMin": 1,
    "rollMax": 5,
    "category": "survival_gear",
    "resultText": "Anti-Smog Breathing Mask",
    "matchKind": "specific",
    "itemName": "Anti-Smog Breathing Mask",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Anti-Smog Breathing Mask"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:anti-smog-breathing-mask"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:4:food_drugs",
    "rollMin": 6,
    "rollMax": 10,
    "category": "food_drugs",
    "resultText": "Packaged Goods",
    "matchKind": "specific",
    "itemName": "Packaged Goods",
    "priceMin": 10,
    "priceMax": 10,
    "matchData": {
      "itemTypes": [
        "Packaged Goods"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:4:personal_electronics",
    "rollMin": 6,
    "rollMax": 10,
    "category": "personal_electronics",
    "resultText": "Programs or Hardware of 100eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 100,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:4:weapons_armor",
    "rollMin": 6,
    "rollMax": 10,
    "category": "weapons_armor",
    "resultText": "Heavy Pistol or Very Heavy Pistol",
    "matchKind": "specific",
    "itemName": "Heavy Pistol or Very Heavy Pistol",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Heavy Pistol",
        "Very Heavy Pistol"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:4:cyberware",
    "rollMin": 6,
    "rollMax": 10,
    "category": "cyberware",
    "resultText": "Cyberaudio Suite",
    "matchKind": "specific",
    "itemName": "Cyberaudio Suite",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Cyberaudio Suite"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:4:clothing_fashionware",
    "rollMin": 6,
    "rollMax": 10,
    "category": "clothing_fashionware",
    "resultText": "Gang Colors",
    "matchKind": "specific",
    "itemName": "Gang Colors",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Gang Colors"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:4:survival_gear",
    "rollMin": 6,
    "rollMax": 10,
    "category": "survival_gear",
    "resultText": "Auto Level Dampening Ear Protectors",
    "matchKind": "specific",
    "itemName": "Auto Level Dampening Ear Protectors",
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {
      "itemTypes": [
        "Auto Level Dampening Ear Protectors"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:auto-level-dampening-ear-protectors"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:5:food_drugs",
    "rollMin": 11,
    "rollMax": 15,
    "category": "food_drugs",
    "resultText": "Frozen Goods",
    "matchKind": "specific",
    "itemName": "Frozen Goods",
    "priceMin": 10,
    "priceMax": 10,
    "matchData": {
      "itemTypes": [
        "Frozen Goods"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:5:personal_electronics",
    "rollMin": 11,
    "rollMax": 15,
    "category": "personal_electronics",
    "resultText": "Audio Recorder",
    "matchKind": "specific",
    "itemName": "Audio Recorder",
    "priceMin": 100,
    "priceMax": 100,
    "matchData": {
      "itemTypes": [
        "Audio Recorder"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:audio-recorder"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:5:weapons_armor",
    "rollMin": 11,
    "rollMax": 15,
    "category": "weapons_armor",
    "resultText": "SMG",
    "matchKind": "specific",
    "itemName": "SMG",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "SMG"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:5:cyberware",
    "rollMin": 11,
    "rollMax": 15,
    "category": "cyberware",
    "resultText": "Neural Link",
    "matchKind": "specific",
    "itemName": "Neural Link",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Neural Link"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:5:clothing_fashionware",
    "rollMin": 11,
    "rollMax": 15,
    "category": "clothing_fashionware",
    "resultText": "Generic Chic",
    "matchKind": "specific",
    "itemName": "Generic Chic",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Generic Chic"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:5:survival_gear",
    "rollMin": 11,
    "rollMax": 15,
    "category": "survival_gear",
    "resultText": "Binoculars",
    "matchKind": "specific",
    "itemName": "Binoculars",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Binoculars"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:binoculars"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:6:food_drugs",
    "rollMin": 16,
    "rollMax": 20,
    "category": "food_drugs",
    "resultText": "Bags of Grain",
    "matchKind": "specific",
    "itemName": "Bags of Grain",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Bags of Grain"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:6:personal_electronics",
    "rollMin": 16,
    "rollMax": 20,
    "category": "personal_electronics",
    "resultText": "Bug Detector",
    "matchKind": "specific",
    "itemName": "Bug Detector",
    "priceMin": 500,
    "priceMax": 500,
    "matchData": {
      "itemTypes": [
        "Bug Detector"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:bug-detector"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:6:weapons_armor",
    "rollMin": 16,
    "rollMax": 20,
    "category": "weapons_armor",
    "resultText": "Heavy SMG",
    "matchKind": "specific",
    "itemName": "Heavy SMG",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Heavy SMG"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:6:cyberware",
    "rollMin": 16,
    "rollMax": 20,
    "category": "cyberware",
    "resultText": "Cyberarm",
    "matchKind": "specific",
    "itemName": "Cyberarm",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Cyberarm"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:6:clothing_fashionware",
    "rollMin": 16,
    "rollMax": 20,
    "category": "clothing_fashionware",
    "resultText": "Bohemian",
    "matchKind": "specific",
    "itemName": "Bohemian",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Bohemian"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:6:survival_gear",
    "rollMin": 16,
    "rollMax": 20,
    "category": "survival_gear",
    "resultText": "Carryall",
    "matchKind": "specific",
    "itemName": "Carryall",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Carryall"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:carryall"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:7:food_drugs",
    "rollMin": 21,
    "rollMax": 25,
    "category": "food_drugs",
    "resultText": "Kibble Pack",
    "matchKind": "specific",
    "itemName": "Kibble Pack",
    "priceMin": 10,
    "priceMax": 10,
    "matchData": {
      "itemTypes": [
        "Kibble Pack"
      ],
      "itemCategories": [
        "gear"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:7:personal_electronics",
    "rollMin": 21,
    "rollMax": 25,
    "category": "personal_electronics",
    "resultText": "Chemical Analyzer",
    "matchKind": "specific",
    "itemName": "Chemical Analyzer",
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {
      "itemTypes": [
        "Chemical Analyzer"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:chemical-analyzer"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:7:weapons_armor",
    "rollMin": 21,
    "rollMax": 25,
    "category": "weapons_armor",
    "resultText": "Shotgun",
    "matchKind": "specific",
    "itemName": "Shotgun",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Shotgun"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:7:cyberware",
    "rollMin": 21,
    "rollMax": 25,
    "category": "cyberware",
    "resultText": "Cyberleg",
    "matchKind": "specific",
    "itemName": "Cyberleg",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Cyberleg"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:7:clothing_fashionware",
    "rollMin": 21,
    "rollMax": 25,
    "category": "clothing_fashionware",
    "resultText": "Leisurewear",
    "matchKind": "specific",
    "itemName": "Leisurewear",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Leisurewear"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:7:survival_gear",
    "rollMin": 21,
    "rollMax": 25,
    "category": "survival_gear",
    "resultText": "Flashlight",
    "matchKind": "specific",
    "itemName": "Flashlight",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Flashlight"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:flashlight"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:8:food_drugs",
    "rollMin": 26,
    "rollMax": 30,
    "category": "food_drugs",
    "resultText": "Bag of Prepak",
    "matchKind": "specific",
    "itemName": "Bag of Prepak",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Bag of Prepak"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:8:personal_electronics",
    "rollMin": 26,
    "rollMax": 30,
    "category": "personal_electronics",
    "resultText": "Computer",
    "matchKind": "specific",
    "itemName": "Computer",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Computer"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:computer"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:8:weapons_armor",
    "rollMin": 26,
    "rollMax": 30,
    "category": "weapons_armor",
    "resultText": "Assault Rifle",
    "matchKind": "specific",
    "itemName": "Assault Rifle",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Assault Rifle"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:8:cyberware",
    "rollMin": 26,
    "rollMax": 30,
    "category": "cyberware",
    "resultText": "External Cyberware of exactly 1,000eb",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:8:clothing_fashionware",
    "rollMin": 26,
    "rollMax": 30,
    "category": "clothing_fashionware",
    "resultText": "Nomad Leathers",
    "matchKind": "specific",
    "itemName": "Nomad Leathers",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Nomad Leathers"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:8:survival_gear",
    "rollMin": 26,
    "rollMax": 30,
    "category": "survival_gear",
    "resultText": "Duct Tape",
    "matchKind": "specific",
    "itemName": "Duct Tape",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Duct Tape"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:duct-tape"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:9:food_drugs",
    "rollMin": 31,
    "rollMax": 35,
    "category": "food_drugs",
    "resultText": "Street Drug of 20eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 20,
    "matchData": {
      "itemType": "Street Drugs",
      "sourceIdPrefix": "workbook:Street_Drugs:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:9:personal_electronics",
    "rollMin": 31,
    "rollMax": 35,
    "category": "personal_electronics",
    "resultText": "Cyberdeck",
    "matchKind": "specific",
    "itemName": "Cyberdeck (Standard Quality)",
    "priceMin": 500,
    "priceMax": 500,
    "matchData": {
      "itemTypes": [
        "Cyberdeck (Standard Quality)"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:cyberdeck-standard-quality"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:9:weapons_armor",
    "rollMin": 31,
    "rollMax": 35,
    "category": "weapons_armor",
    "resultText": "Sniper Rifle",
    "matchKind": "specific",
    "itemName": "Sniper Rifle",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Sniper Rifle"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:9:cyberware",
    "rollMin": 31,
    "rollMax": 35,
    "category": "cyberware",
    "resultText": "External Cyberware of 500eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 500,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:9:clothing_fashionware",
    "rollMin": 31,
    "rollMax": 35,
    "category": "clothing_fashionware",
    "resultText": "Asia Pop",
    "matchKind": "specific",
    "itemName": "Asia Pop",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Asia Pop"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:9:survival_gear",
    "rollMin": 31,
    "rollMax": 35,
    "category": "survival_gear",
    "resultText": "Inflatable Bed & Sleep-bag",
    "matchKind": "specific",
    "itemName": "Inflatable Bed & Sleep-bag",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Inflatable Bed & Sleep-bag"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:inflatable-bed-sleep-bag"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:10:food_drugs",
    "rollMin": 36,
    "rollMax": 40,
    "category": "food_drugs",
    "resultText": "Poor Quality Alcohol",
    "matchKind": "specific",
    "itemName": "Poor Quality Alcohol",
    "priceMin": 10,
    "priceMax": 10,
    "matchData": {
      "itemTypes": [
        "Poor Quality Alcohol"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:10:personal_electronics",
    "rollMin": 36,
    "rollMax": 40,
    "category": "personal_electronics",
    "resultText": "Disposable Cellphone",
    "matchKind": "specific",
    "itemName": "Disposable Cell Phone",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Disposable Cell Phone"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:disposable-cell-phone"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:10:weapons_armor",
    "rollMin": 36,
    "rollMax": 40,
    "category": "weapons_armor",
    "resultText": "Bows or Crossbows",
    "matchKind": "specific",
    "itemName": "Bows or Crossbows",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Bows & Crossbows"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:10:cyberware",
    "rollMin": 36,
    "rollMax": 40,
    "category": "cyberware",
    "resultText": "Internal Cyberware of exactly 1,000eb",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:10:clothing_fashionware",
    "rollMin": 36,
    "rollMax": 40,
    "category": "clothing_fashionware",
    "resultText": "Urban Flash",
    "matchKind": "specific",
    "itemName": "Urban Flash",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Urban Flash"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:10:survival_gear",
    "rollMin": 36,
    "rollMax": 40,
    "category": "survival_gear",
    "resultText": "Lock Picking Set",
    "matchKind": "specific",
    "itemName": "Lock Picking Set",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Lock Picking Set"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:lock-picking-set"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:11:food_drugs",
    "rollMin": 41,
    "rollMax": 45,
    "category": "food_drugs",
    "resultText": "Alcohol",
    "matchKind": "specific",
    "itemName": "Alcohol",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Alcohol"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:11:personal_electronics",
    "rollMin": 41,
    "rollMax": 45,
    "category": "personal_electronics",
    "resultText": "Electric Guitar or Other Instrument",
    "matchKind": "specific",
    "itemName": "Electric Guitar or Other Instrument",
    "priceMin": 500,
    "priceMax": 500,
    "matchData": {
      "itemTypes": [
        "Electric Guitar",
        "Other Instrument"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:electric-guitar-or-another-instrument:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:11:weapons_armor",
    "rollMin": 41,
    "rollMax": 45,
    "category": "weapons_armor",
    "resultText": "Grenade Launcher or Rocket Launcher",
    "matchKind": "specific",
    "itemName": "Grenade Launcher or Rocket Launcher",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Grenade Launcher",
        "Rocket Launcher"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:11:cyberware",
    "rollMin": 41,
    "rollMax": 45,
    "category": "cyberware",
    "resultText": "Internal Cyberware of 500eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 500,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:11:clothing_fashionware",
    "rollMin": 41,
    "rollMax": 45,
    "category": "clothing_fashionware",
    "resultText": "Businesswear",
    "matchKind": "specific",
    "itemName": "Businesswear",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Businesswear"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:11:survival_gear",
    "rollMin": 41,
    "rollMax": 45,
    "category": "survival_gear",
    "resultText": "Road Flare",
    "matchKind": "specific",
    "itemName": "Road Flare",
    "priceMin": 10,
    "priceMax": 10,
    "matchData": {
      "itemTypes": [
        "Road Flare"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:road-flare"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:12:food_drugs",
    "rollMin": 46,
    "rollMax": 50,
    "category": "food_drugs",
    "resultText": "Excellent Quality Alcohol",
    "matchKind": "specific",
    "itemName": "Excellent Quality Alcohol",
    "priceMin": 100,
    "priceMax": 100,
    "matchData": {
      "itemTypes": [
        "Excellent Quality Alcohol"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:12:personal_electronics",
    "rollMin": 46,
    "rollMax": 50,
    "category": "personal_electronics",
    "resultText": "Programs or Hardware of exactly 500eb",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 500,
    "priceMax": 500,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:12:weapons_armor",
    "rollMin": 46,
    "rollMax": 50,
    "category": "weapons_armor",
    "resultText": "Ammunition of 500eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 500,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:12:cyberware",
    "rollMin": 46,
    "rollMax": 50,
    "category": "cyberware",
    "resultText": "Cybereye Option of exactly 1,000eb",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:12:clothing_fashionware",
    "rollMin": 46,
    "rollMax": 50,
    "category": "clothing_fashionware",
    "resultText": "High Fashion",
    "matchKind": "specific",
    "itemName": "High Fashion",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "High Fashion"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:12:survival_gear",
    "rollMin": 46,
    "rollMax": 50,
    "category": "survival_gear",
    "resultText": "Medtech Bag",
    "matchKind": "specific",
    "itemName": "Medtech Bag",
    "priceMin": 100,
    "priceMax": 100,
    "matchData": {
      "itemTypes": [
        "Medtech Bag"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:medtech-bag"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:13:food_drugs",
    "rollMin": 51,
    "rollMax": 55,
    "category": "food_drugs",
    "resultText": "MEAT",
    "matchKind": "specific",
    "itemName": "MEAT",
    "priceMin": 10,
    "priceMax": 10,
    "matchData": {
      "itemTypes": [
        "MEAT"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:13:personal_electronics",
    "rollMin": 51,
    "rollMax": 55,
    "category": "personal_electronics",
    "resultText": "Microphone",
    "matchKind": "specific",
    "itemName": "Microphone",
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {
      "itemTypes": [
        "Microphone"
      ],
      "sourceIdPrefix": "workbook:OnShelves_0_100:personal_electronics:microphone"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:13:weapons_armor",
    "rollMin": 51,
    "rollMax": 55,
    "category": "weapons_armor",
    "resultText": "A Single Exotic Weapon of GM's choice",
    "matchKind": "gm_choice",
    "itemName": null,
    "priceMin": null,
    "priceMax": null,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:13:cyberware",
    "rollMin": 51,
    "rollMax": 55,
    "category": "cyberware",
    "resultText": "Cybereye Option of 500eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 500,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:13:clothing_fashionware",
    "rollMin": 51,
    "rollMax": 55,
    "category": "clothing_fashionware",
    "resultText": "Dinosaur",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemCategories": [
        "clothing"
      ],
      "sourceIdPrefix": "workbook:Fashion:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:13:survival_gear",
    "rollMin": 51,
    "rollMax": 55,
    "category": "survival_gear",
    "resultText": "Tent and Camping Equipment",
    "matchKind": "specific",
    "itemName": "Tent & Camping Equipment",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Tent & Camping Equipment"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:tent-camping-equipment"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:14:food_drugs",
    "rollMin": 56,
    "rollMax": 60,
    "category": "food_drugs",
    "resultText": "Live Chicken",
    "matchKind": "specific",
    "itemName": "Live Chicken",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Live Chicken"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:14:personal_electronics",
    "rollMin": 56,
    "rollMax": 60,
    "category": "personal_electronics",
    "resultText": "Homing Tracer",
    "matchKind": "specific",
    "itemName": "Homing Tracer",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Homing Tracer"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:homing-tracer"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:14:weapons_armor",
    "rollMin": 56,
    "rollMax": 60,
    "category": "weapons_armor",
    "resultText": "Light Melee Weapon",
    "matchKind": "specific",
    "itemName": "Light Melee Weapon",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Light Melee Weapon"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:14:cyberware",
    "rollMin": 56,
    "rollMax": 60,
    "category": "cyberware",
    "resultText": "Cyberaudio Option of exactly 1,000eb",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:14:clothing_fashionware",
    "rollMin": 56,
    "rollMax": 60,
    "category": "clothing_fashionware",
    "resultText": "ChemSkin",
    "matchKind": "specific",
    "itemName": "ChemSkin",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "ChemSkin"
      ],
      "itemCategories": [
        "cyberware"
      ],
      "sourceIdPrefix": "workbook:Cyberware_Catalog:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:14:survival_gear",
    "rollMin": 56,
    "rollMax": 60,
    "category": "survival_gear",
    "resultText": "Rope (60m/yds)",
    "matchKind": "specific",
    "itemName": "Rope (60m/yds)",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Rope (60m/yds)"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:rope-60m-yds"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:15:food_drugs",
    "rollMin": 61,
    "rollMax": 65,
    "category": "food_drugs",
    "resultText": "Live Fish",
    "matchKind": "specific",
    "itemName": "Live Fish",
    "priceMin": 30,
    "priceMax": 30,
    "matchData": {
      "itemTypes": [
        "Live Fish"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:15:personal_electronics",
    "rollMin": 61,
    "rollMax": 65,
    "category": "personal_electronics",
    "resultText": "Radio Communicator",
    "matchKind": "specific",
    "itemName": "Radio Communicator",
    "priceMin": 100,
    "priceMax": 100,
    "matchData": {
      "itemTypes": [
        "Radio Communicator"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:radio-communicator"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:15:weapons_armor",
    "rollMin": 61,
    "rollMax": 65,
    "category": "weapons_armor",
    "resultText": "Medium Melee Weapon",
    "matchKind": "specific",
    "itemName": "Medium Melee Weapon",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Medium Melee Weapon"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:15:cyberware",
    "rollMin": 61,
    "rollMax": 65,
    "category": "cyberware",
    "resultText": "Cyberaudio Option of 500eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 500,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:15:clothing_fashionware",
    "rollMin": 61,
    "rollMax": 65,
    "category": "clothing_fashionware",
    "resultText": "EMP Threading",
    "matchKind": "specific",
    "itemName": "EMP Threading",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "EMP Threading"
      ],
      "itemCategories": [
        "cyberware"
      ],
      "sourceIdPrefix": "workbook:Cyberware_Catalog:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:15:survival_gear",
    "rollMin": 61,
    "rollMax": 65,
    "category": "survival_gear",
    "resultText": "Survival Gear item",
    "matchKind": "specific",
    "itemName": "Survival Gear item",
    "priceMin": 10,
    "priceMax": 10,
    "matchData": {
      "itemTypes": [
        "Food Stick",
        "Glow Stick",
        "Kibble Pack",
        "Memory Chips",
        "MRE",
        "Road Flare"
      ],
      "itemCategories": [
        "gear",
        "consumables"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:16:food_drugs",
    "rollMin": 66,
    "rollMax": 70,
    "category": "food_drugs",
    "resultText": "Fresh Fruit",
    "matchKind": "specific",
    "itemName": "Fresh Fruit",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Fresh Fruit"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:16:personal_electronics",
    "rollMin": 66,
    "rollMax": 70,
    "category": "personal_electronics",
    "resultText": "Techscanner",
    "matchKind": "specific",
    "itemName": "Techscanner",
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {
      "itemTypes": [
        "Techscanner"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:techscanner"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:16:weapons_armor",
    "rollMin": 66,
    "rollMax": 70,
    "category": "weapons_armor",
    "resultText": "Heavy Melee Weapon",
    "matchKind": "specific",
    "itemName": "Heavy Melee Weapon",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Heavy Melee Weapon"
      ],
      "sourceIdPrefix": "workbook:Weapon_Seed_List:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:16:cyberware",
    "rollMin": 66,
    "rollMax": 70,
    "category": "cyberware",
    "resultText": "Neuralware Option of exactly 1,000eb",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:16:clothing_fashionware",
    "rollMin": 66,
    "rollMax": 70,
    "category": "clothing_fashionware",
    "resultText": "Light Tattoo",
    "matchKind": "specific",
    "itemName": "Light Tattoo",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Light Tattoo"
      ],
      "itemCategories": [
        "cyberware"
      ],
      "sourceIdPrefix": "workbook:Cyberware_Catalog:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:16:survival_gear",
    "rollMin": 66,
    "rollMax": 70,
    "category": "survival_gear",
    "resultText": "Personal CarePak",
    "matchKind": "specific",
    "itemName": "Personal CarePak",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Personal CarePak"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:personal-carepak"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:17:food_drugs",
    "rollMin": 71,
    "rollMax": 75,
    "category": "food_drugs",
    "resultText": "Fresh Vegetables",
    "matchKind": "specific",
    "itemName": "Fresh Vegetables",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Fresh Vegetables"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:17:personal_electronics",
    "rollMin": 71,
    "rollMax": 75,
    "category": "personal_electronics",
    "resultText": "Smart Glasses",
    "matchKind": "specific",
    "itemName": "Smart Glasses",
    "priceMin": 500,
    "priceMax": 500,
    "matchData": {
      "itemTypes": [
        "Smart Glasses"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:smart-glasses"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:17:weapons_armor",
    "rollMin": 71,
    "rollMax": 75,
    "category": "weapons_armor",
    "resultText": "Very Heavy Melee Weapon",
    "matchKind": "specific",
    "itemName": "Very Heavy Melee Weapon",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Very Heavy Melee Weapon"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:17:cyberware",
    "rollMin": 71,
    "rollMax": 75,
    "category": "cyberware",
    "resultText": "Neuralware Option of 500eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 500,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:17:clothing_fashionware",
    "rollMin": 71,
    "rollMax": 75,
    "category": "clothing_fashionware",
    "resultText": "Silk Tech",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemCategories": [
        "clothing"
      ],
      "sourceIdPrefix": "workbook:Fashion:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:17:survival_gear",
    "rollMin": 71,
    "rollMax": 75,
    "category": "survival_gear",
    "resultText": "Radiation Suit",
    "matchKind": "specific",
    "itemName": "Radiation Suit",
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {
      "itemTypes": [
        "Radiation Suit"
      ],
      "sourceIdPrefix": "workbook:OnShelves_0_100:survival_gear:radiation-suit"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:18:food_drugs",
    "rollMin": 76,
    "rollMax": 80,
    "category": "food_drugs",
    "resultText": "Root Vegetables",
    "matchKind": "specific",
    "itemName": "Root Vegetables",
    "priceMin": 20,
    "priceMax": 20,
    "matchData": {
      "itemTypes": [
        "Root Vegetables"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:18:personal_electronics",
    "rollMin": 76,
    "rollMax": 80,
    "category": "personal_electronics",
    "resultText": "Radar Detector",
    "matchKind": "specific",
    "itemName": "Radar Detector",
    "priceMin": 500,
    "priceMax": 500,
    "matchData": {
      "itemTypes": [
        "Radar Detector"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:radar-detector"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:18:weapons_armor",
    "rollMin": 76,
    "rollMax": 80,
    "category": "weapons_armor",
    "resultText": "Armor of 100eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 100,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:18:cyberware",
    "rollMin": 76,
    "rollMax": 80,
    "category": "cyberware",
    "resultText": "Cyberlimb Option of exactly 1,000eb",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:18:clothing_fashionware",
    "rollMin": 76,
    "rollMax": 80,
    "category": "clothing_fashionware",
    "resultText": "Glowshirts",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemCategories": [
        "clothing"
      ],
      "sourceIdPrefix": "workbook:Fashion:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:18:survival_gear",
    "rollMin": 76,
    "rollMax": 80,
    "category": "survival_gear",
    "resultText": "Road Flare",
    "matchKind": "specific",
    "itemName": "Road Flare",
    "priceMin": 10,
    "priceMax": 10,
    "matchData": {
      "itemTypes": [
        "Road Flare"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:road-flare"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:19:food_drugs",
    "rollMin": 81,
    "rollMax": 85,
    "category": "food_drugs",
    "resultText": "Live Pig",
    "matchKind": "specific",
    "itemName": "Live Pig",
    "priceMin": 100,
    "priceMax": 100,
    "matchData": {
      "itemTypes": [
        "Live Pig"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:19:personal_electronics",
    "rollMin": 81,
    "rollMax": 85,
    "category": "personal_electronics",
    "resultText": "Scrambler/Descrambler",
    "matchKind": "specific",
    "itemName": "Scrambler/Descrambler",
    "priceMin": 500,
    "priceMax": 500,
    "matchData": {
      "itemTypes": [
        "Scrambler/Descrambler"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:scrambler-descrambler"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:19:weapons_armor",
    "rollMin": 81,
    "rollMax": 85,
    "category": "weapons_armor",
    "resultText": "Armor of exactly 500eb",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 500,
    "priceMax": 500,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:19:cyberware",
    "rollMin": 81,
    "rollMax": 85,
    "category": "cyberware",
    "resultText": "Cyberlimb Option of 500eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 500,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:19:clothing_fashionware",
    "rollMin": 81,
    "rollMax": 85,
    "category": "clothing_fashionware",
    "resultText": "Techie",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemCategories": [
        "clothing"
      ],
      "sourceIdPrefix": "workbook:Fashion:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:19:survival_gear",
    "rollMin": 81,
    "rollMax": 85,
    "category": "survival_gear",
    "resultText": "Grapple Gun",
    "matchKind": "specific",
    "itemName": "Grapple Gun",
    "priceMin": 100,
    "priceMax": 100,
    "matchData": {
      "itemTypes": [
        "Grapple Gun"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:grapple-gun"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:20:food_drugs",
    "rollMin": 86,
    "rollMax": 90,
    "category": "food_drugs",
    "resultText": "Exotic Fruits",
    "matchKind": "specific",
    "itemName": "Exotic Fruits",
    "priceMin": 100,
    "priceMax": 100,
    "matchData": {
      "itemTypes": [
        "Exotic Fruits"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:20:personal_electronics",
    "rollMin": 86,
    "rollMax": 90,
    "category": "personal_electronics",
    "resultText": "Radio Scanner/Music Player",
    "matchKind": "specific",
    "itemName": "Radio Scanner/Music Player",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Radio Scanner/Music Player"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:radio-scanner-music-player"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:20:weapons_armor",
    "rollMin": 86,
    "rollMax": 90,
    "category": "weapons_armor",
    "resultText": "Armor of exactly 1,000eb",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:20:cyberware",
    "rollMin": 86,
    "rollMax": 90,
    "category": "cyberware",
    "resultText": "Fashionware of GM's Choice",
    "matchKind": "gm_choice",
    "itemName": null,
    "priceMin": null,
    "priceMax": null,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:20:clothing_fashionware",
    "rollMin": 86,
    "rollMax": 90,
    "category": "clothing_fashionware",
    "resultText": "Generic Chic",
    "matchKind": "specific",
    "itemName": "Generic Chic",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Generic Chic"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:20:survival_gear",
    "rollMin": 86,
    "rollMax": 90,
    "category": "survival_gear",
    "resultText": "Tech Bag",
    "matchKind": "specific",
    "itemName": "Tech Bag",
    "priceMin": 500,
    "priceMax": 500,
    "matchData": {
      "itemTypes": [
        "Tech Bag"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:tech-bag"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:21:food_drugs",
    "rollMin": 91,
    "rollMax": 95,
    "category": "food_drugs",
    "resultText": "Exotic Vegetables",
    "matchKind": "specific",
    "itemName": "Exotic Vegetables",
    "priceMin": 100,
    "priceMax": 100,
    "matchData": {
      "itemTypes": [
        "Exotic Vegetables"
      ]
    }
  },
  {
    "sourceKey": "OnShelves_0_100:21:personal_electronics",
    "rollMin": 91,
    "rollMax": 95,
    "category": "personal_electronics",
    "resultText": "Braindance Viewer",
    "matchKind": "specific",
    "itemName": "Braindance Viewer",
    "priceMin": 1000,
    "priceMax": 1000,
    "matchData": {
      "itemTypes": [
        "Braindance Viewer"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:braindance-viewer"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:21:weapons_armor",
    "rollMin": 91,
    "rollMax": 95,
    "category": "weapons_armor",
    "resultText": "Weapon Attachments of 100eb or less",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": null,
    "priceMax": 100,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:21:cyberware",
    "rollMin": 91,
    "rollMax": 95,
    "category": "cyberware",
    "resultText": "Borgware of GM's Choice",
    "matchKind": "gm_choice",
    "itemName": null,
    "priceMin": null,
    "priceMax": null,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:21:clothing_fashionware",
    "rollMin": 91,
    "rollMax": 95,
    "category": "clothing_fashionware",
    "resultText": "Leisurewear",
    "matchKind": "specific",
    "itemName": "Leisurewear",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Leisurewear"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:21:survival_gear",
    "rollMin": 91,
    "rollMax": 95,
    "category": "survival_gear",
    "resultText": "Sword or Axe",
    "matchKind": "specific",
    "itemName": "Sword or Axe",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Sword",
        "Axe"
      ],
      "sourceIdPrefix": "workbook:OnShelves_0_100:survival_gear:sword-or-axe:",
      "randomSingleMatch": true
    }
  },
  {
    "sourceKey": "OnShelves_0_100:22:food_drugs",
    "rollMin": 96,
    "rollMax": 100,
    "category": "food_drugs",
    "resultText": "Street Drug of exactly 50eb",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemType": "Street Drugs",
      "randomSingleMatch": true,
      "sourceIdPrefix": "workbook:Street_Drugs:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:22:personal_electronics",
    "rollMin": 96,
    "rollMax": 100,
    "category": "personal_electronics",
    "resultText": "Virtuality Goggles",
    "matchKind": "specific",
    "itemName": "Virtuality Goggles",
    "priceMin": 100,
    "priceMax": 100,
    "matchData": {
      "itemTypes": [
        "Virtuality Goggles"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:virtuality-goggles"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:22:weapons_armor",
    "rollMin": 96,
    "rollMax": 100,
    "category": "weapons_armor",
    "resultText": "Weapon Attachments of 500eb or higher",
    "matchKind": "generic",
    "itemName": null,
    "priceMin": 500,
    "priceMax": 500,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:22:cyberware",
    "rollMin": 96,
    "rollMax": 100,
    "category": "cyberware",
    "resultText": "Any Cyberware of GM's Choice",
    "matchKind": "gm_choice",
    "itemName": null,
    "priceMin": null,
    "priceMax": null,
    "matchData": {}
  },
  {
    "sourceKey": "OnShelves_0_100:22:clothing_fashionware",
    "rollMin": 96,
    "rollMax": 100,
    "category": "clothing_fashionware",
    "resultText": "Gang Colors",
    "matchKind": "specific",
    "itemName": "Gang Colors",
    "priceMin": null,
    "priceMax": null,
    "matchData": {
      "itemTypes": [
        "Gang Colors"
      ],
      "sourceIdPrefix": "workbook:Fashion:"
    }
  },
  {
    "sourceKey": "OnShelves_0_100:22:survival_gear",
    "rollMin": 96,
    "rollMax": 100,
    "category": "survival_gear",
    "resultText": "Airhypo",
    "matchKind": "specific",
    "itemName": "Airhypo",
    "priceMin": 50,
    "priceMax": 50,
    "matchData": {
      "itemTypes": [
        "Airhypo"
      ],
      "sourceIdPrefix": "workbook:Master_Gear:airhypo"
    }
  }
];

export const CORE_RULEBOOK_IMPORT_ISSUES: CoreRulebookImportIssue[] = [
  {
    "sheet": "Weapon_Seed_List",
    "row": 49,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Weapon_Seed_List",
    "row": 54,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Weapon_Attachments",
    "row": 12,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Weapon_Attachments",
    "row": 17,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Ammunition",
    "row": 17,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Ammunition",
    "row": 22,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 18,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 23,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Armor",
    "row": 13,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Armor",
    "row": 18,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Master_Gear",
    "row": 57,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Master_Gear",
    "row": 62,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Street_Drugs",
    "row": 9,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Street_Drugs",
    "row": 14,
    "reason": "Item has no parseable non-negative price."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Air Pistol: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Battleglove: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Constitution Arms Hurricane Assault Weapon: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Dartgun: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Flamethrower: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Kendachi Mono-Three: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Malorian Arms 3516: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Microwaver: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Militech 'Cowboy' U-56 Grenade Launcher: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Rhinemetall EMG-86 Railgun: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Shrieker: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Stun Baton: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Stun Gun: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Exotic_Weapons",
    "row": 0,
    "reason": "Tsunami Arms Helix: no verified damage value is available in the workbook."
  },
  {
    "sheet": "Weapon_Seed_List",
    "row": 0,
    "reason": "Poor Quality Very Heavy Melee Weapon: source cost and generated price are inconsistent; no verified price can be selected."
  },
  {
    "sheet": "Weapon_Seed_List",
    "row": 0,
    "reason": "Standard Quality Very Heavy Melee Weapon: source cost and generated price are inconsistent; no verified price can be selected."
  },
  {
    "sheet": "Weapon_Seed_List",
    "row": 0,
    "reason": "Excellent Quality Very Heavy Melee Weapon: source cost and generated price are inconsistent; no verified price can be selected."
  }
];
