import { StashWeapon, WeaponClass, WeaponRarity, WeaponSpecs, ItemCategory } from './inventory';

export type StatKey = 'INT' | 'REF' | 'DEX' | 'TECH' | 'COOL' | 'WILL' | 'LUCK' | 'MOVE' | 'BODY' | 'EMP';

export interface CoreStats {
  INT: number;
  REF: number;
  DEX: number;
  TECH: number;
  COOL: number;
  WILL: number;
  LUCK: number;
  MOVE: number;
  BODY: number;
  EMP: number;
  currentLuck: number;
  currentHp: number;
  maxHp: number;
  seriouslyWounded: number;
  deathSave: number;
  humanity: number;
  maxHumanity: number;
  criticalInjuries: string;
  addictions: string;
}

export interface CharacterProfile {
  name: string;
  handle: string;
  role: string;
  roleAbility: string;
  roleAbilityRank: number;
  portraitUrl: string;
  notes: string;
}

export interface SkillEntry {
  id: string;
  name: string;
  stat: StatKey;
  level: number;
  isDoubleCost?: boolean;
  category: string;
  customDetail?: string;
  isCustom?: boolean;
  canAddSubSkill?: boolean;
  subSkillType?: 'language' | 'local_expert' | 'science' | 'play_instrument';
}

export interface WeaponItem {
  id: string;
  name: string;
  dmg: string;
  ammo: string;
  rof: number;
  notes: string;
  // Optional rich Weapon Stash fields preserved inside character_data.weapons
  type?: string;
  weaponClass?: WeaponClass;
  weightKg?: number;
  status?: 'Equipped' | 'Stashed';
  rarity?: WeaponRarity;
  specs?: WeaponSpecs;
  mods?: string[];
  attachments?: StashWeapon['attachments'];
  condition?: number;
}

export interface ArmorItem {
  name: string;
  sp: number;
  penalty: number;
}

export interface ArmorSection {
  head: ArmorItem;
  body: ArmorItem;
  shield: { name: string; sp: number };
}

export interface EnemyEntry {
  id: string;
  who: string;
  whatCausedIt: string;
  whatCanTheyThrow: string;
  whatsGonnaHappen: string;
}

export interface LifepathData {
  culturalOrigins: string;
  personality: string;
  clothingStyle: string;
  hairstyle: string;
  valueMost: string;
  feelingsAboutPeople: string;
  mostValuedPerson: string;
  mostValuedPossession: string;
  familyBackground: string;
  childhoodEnvironment: string;
  familyCrisis: string;
  lifeGoals: string;
  friends: string[];
  tragicLoveAffairs: string[];
  enemies: EnemyEntry[];
  roleSpecificLifepath: string;
  aliases: string;
  improvementPoints: number;
  reputation: number;
  reputationEvents: string;
}

export interface CyberwareOptionSlot {
  id: string;
  name: string;
  installed: boolean;
  humanityLoss: number;
  data: string;
}

export interface FoundationalCyberware {
  installed: boolean;
  name: string;
  data: string;
  slots: CyberwareOptionSlot[];
}

export interface CyberwareData {
  rightCybereye: FoundationalCyberware;
  leftCybereye: FoundationalCyberware;
  cyberaudioSuite: FoundationalCyberware;
  rightCyberarm: FoundationalCyberware;
  leftCyberarm: FoundationalCyberware;
  neuralLink: FoundationalCyberware;
  rightCyberleg: FoundationalCyberware;
  leftCyberleg: FoundationalCyberware;
  internalCyberware: CyberwareOptionSlot[];
  externalCyberware: CyberwareOptionSlot[];
  fashionware: CyberwareOptionSlot[];
  borgware: CyberwareOptionSlot[];
}

export interface InventoryGearItem {
  id: string;
  item: string;
  notes: string;
  // Optional rich Inventory Manager fields preserved inside character_data.inventory.gear
  category?: ItemCategory;
  type?: string;
  qty?: number;
  weightKg?: number;
  price?: number;
  isEquipped?: boolean;
  rarity?: WeaponRarity;
  specs?: WeaponSpecs;
  mods?: string[];
  condition?: number;
  iconType?: string;
}

export interface InventoryAmmoItem {
  id: string;
  type: string;
  qty: number;
}

export interface InventoryData {
  gear: InventoryGearItem[];
  ammo: InventoryAmmoItem[];
  cash: number;
  fashion: string;
  housingLocation: string;
  housingRent: string;
  lifestyle: string;
}

export interface CompleteCharacter {
  id: string;
  lastModified: string;
  profile: CharacterProfile;
  stats: CoreStats;
  skills: SkillEntry[];
  weapons: WeaponItem[];
  armor: ArmorSection;
  lifepath: LifepathData;
  cyberware: CyberwareData;
  inventory: InventoryData;
}
