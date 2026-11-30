import { SkillEntry, WeaponItem, ArmorItem, CompleteCharacter } from '../../types/character';

export interface RoleInfo {
  id: string;
  name: string;
  ability: string;
  abilityDescription: string;
  description: string;
  statsTemplate: {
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
  };
}

export const CYBERPUNK_ROLES: RoleInfo[] = [
  {
    id: 'solo',
    name: 'Solo',
    ability: 'Combat Awareness',
    abilityDescription: 'Damage Soak, Deflection, Threat Detection, Precision Attack, Spot Weakness',
    description: 'Hired guns, bodyguards, and elite combat specialists who live and die by their edge.',
    statsTemplate: { INT: 6, REF: 8, DEX: 8, TECH: 4, COOL: 6, WILL: 7, LUCK: 5, MOVE: 6, BODY: 7, EMP: 5 }
  },
  {
    id: 'netrunner',
    name: 'Netrunner',
    ability: 'Interface',
    abilityDescription: 'Virtual hacking, Scanner, Backdoor, Cloak, Control, Eye-Dee, Pathfinder, Slide, Virus',
    description: 'Cybernetic masterminds traversing the perilous architecture of the Net.',
    statsTemplate: { INT: 8, REF: 7, DEX: 6, TECH: 7, COOL: 6, WILL: 6, LUCK: 6, MOVE: 6, BODY: 4, EMP: 6 }
  },
  {
    id: 'tech',
    name: 'Tech',
    ability: 'Maker',
    abilityDescription: 'Field Expertise, Upgrade Expertise, Fabrication Expertise, Invention Expertise',
    description: 'Renegade mechanics, inventors, and gearheads who jury-rig the dark future.',
    statsTemplate: { INT: 7, REF: 6, DEX: 7, TECH: 8, COOL: 5, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 }
  },
  {
    id: 'medtech',
    name: 'Medtech',
    ability: 'Medicine',
    abilityDescription: 'Surgery, Medical Tech, Pharmaceuticals, Cryosystem Operation',
    description: 'Street doctors, ripperdocs, and trauma surgeons keeping operants breathing.',
    statsTemplate: { INT: 8, REF: 6, DEX: 7, TECH: 8, COOL: 5, WILL: 6, LUCK: 5, MOVE: 5, BODY: 6, EMP: 6 }
  },
  {
    id: 'rockerboy',
    name: 'Rockerboy',
    ability: 'Charismatic Impact',
    abilityDescription: 'Rally crowds, sway venues, demand loyal assistance, inspire rebellion',
    description: 'Musical revolutionaries, rebel poets, and icons standing against corporate tyranny.',
    statsTemplate: { INT: 6, REF: 7, DEX: 6, TECH: 4, COOL: 8, WILL: 7, LUCK: 6, MOVE: 6, BODY: 5, EMP: 7 }
  },
  {
    id: 'fixer',
    name: 'Fixer',
    ability: 'Operator',
    abilityDescription: 'Contacts, Sourcing, Reach, Black Market Dealmaking',
    description: 'Smugglers, brokers, and underworld negotiators who know where the bodies are buried.',
    statsTemplate: { INT: 7, REF: 6, DEX: 6, TECH: 5, COOL: 8, WILL: 6, LUCK: 6, MOVE: 5, BODY: 5, EMP: 8 }
  },
  {
    id: 'nomad',
    name: 'Nomad',
    ability: 'Moto',
    abilityDescription: 'Family Vehicle Access, Speed/Armor/Living Upgrades, Pack Reinforcement',
    description: 'Road warriors, convoy protectors, and clan navigators owning the Badlands.',
    statsTemplate: { INT: 5, REF: 7, DEX: 7, TECH: 7, COOL: 6, WILL: 6, LUCK: 6, MOVE: 7, BODY: 7, EMP: 4 }
  },
  {
    id: 'lawman',
    name: 'Lawman',
    ability: 'Backup',
    abilityDescription: 'Call armed sector dispatch, squad cars, riot units, air support',
    description: 'Street judges and badge-carrying guns trying to hold the thin line of order.',
    statsTemplate: { INT: 6, REF: 7, DEX: 7, TECH: 5, COOL: 6, WILL: 7, LUCK: 5, MOVE: 6, BODY: 7, EMP: 6 }
  },
  {
    id: 'exec',
    name: 'Exec',
    ability: 'Teamwork',
    abilityDescription: 'Corporate Penthouse, High-Fashion Suits, Operative Minions & Bodyguards',
    description: 'Megacorp suits wielding unlimited wealth, private armies, and legal impunity.',
    statsTemplate: { INT: 7, REF: 6, DEX: 6, TECH: 4, COOL: 8, WILL: 7, LUCK: 6, MOVE: 5, BODY: 5, EMP: 8 }
  },
  {
    id: 'media',
    name: 'Media',
    ability: 'Credibility',
    abilityDescription: 'Investigative rumors, high-tier sources, exposé influence, credibility score',
    description: 'News jockeys and investigators fighting for truth in a sea of corporate propaganda.',
    statsTemplate: { INT: 8, REF: 6, DEX: 6, TECH: 5, COOL: 7, WILL: 6, LUCK: 6, MOVE: 6, BODY: 5, EMP: 7 }
  }
];

export const INITIAL_SKILLS: SkillEntry[] = [
  // Awareness Skills
  { id: 'concentration', name: 'Concentration', stat: 'WILL', level: 2, category: 'Awareness' },
  { id: 'conceal_reveal', name: 'Conceal/Reveal Object', stat: 'INT', level: 0, category: 'Awareness' },
  { id: 'lip_reading', name: 'Lip Reading', stat: 'INT', level: 0, category: 'Awareness' },
  { id: 'perception', name: 'Perception', stat: 'INT', level: 2, category: 'Awareness' },
  { id: 'tracking', name: 'Tracking', stat: 'INT', level: 0, category: 'Awareness' },

  // Body Skills
  { id: 'athletics', name: 'Athletics', stat: 'DEX', level: 2, category: 'Body' },
  { id: 'contortionist', name: 'Contortionist', stat: 'DEX', level: 0, category: 'Body' },
  { id: 'dance', name: 'Dance', stat: 'DEX', level: 0, category: 'Body' },
  { id: 'endurance', name: 'Endurance', stat: 'WILL', level: 0, category: 'Body' },
  { id: 'resist_torture_drugs', name: 'Resist Torture/Drugs', stat: 'WILL', level: 0, category: 'Body' },
  { id: 'stealth', name: 'Stealth', stat: 'DEX', level: 2, category: 'Body' },

  // Control Skills
  { id: 'drive_land_vehicle', name: 'Drive Land Vehicle', stat: 'REF', level: 1, category: 'Control' },
  { id: 'pilot_air_vehicle', name: 'Pilot Air Vehicle', stat: 'REF', level: 0, isDoubleCost: true, category: 'Control' },
  { id: 'pilot_sea_vehicle', name: 'Pilot Sea Vehicle', stat: 'REF', level: 0, category: 'Control' },
  { id: 'riding', name: 'Riding', stat: 'REF', level: 0, category: 'Control' },

  // Education Skills
  { id: 'accounting', name: 'Accounting', stat: 'INT', level: 0, category: 'Education' },
  { id: 'animal_handling', name: 'Animal Handling', stat: 'INT', level: 0, category: 'Education' },
  { id: 'bureaucracy', name: 'Bureaucracy', stat: 'INT', level: 0, category: 'Education' },
  { id: 'business', name: 'Business', stat: 'INT', level: 0, category: 'Education' },
  { id: 'composition', name: 'Composition', stat: 'INT', level: 0, category: 'Education' },
  { id: 'criminology', name: 'Criminology', stat: 'INT', level: 0, category: 'Education' },
  { id: 'cryptography', name: 'Cryptography', stat: 'INT', level: 0, category: 'Education' },
  { id: 'deduction', name: 'Deduction', stat: 'INT', level: 0, category: 'Education' },
  { id: 'education', name: 'Education', stat: 'INT', level: 2, category: 'Education' },
  { id: 'gamble', name: 'Gamble', stat: 'INT', level: 0, category: 'Education' },
  { id: 'lang_streetslang', name: 'Language (Streetslang)', stat: 'INT', level: 4, category: 'Education' },
  { id: 'lang_other', name: 'Language (Additional)', stat: 'INT', level: 0, category: 'Education' },
  { id: 'library_search', name: 'Library Search', stat: 'INT', level: 0, category: 'Education' },
  { id: 'local_expert_home', name: 'Local Expert (Your Home)', stat: 'INT', level: 2, category: 'Education' },
  { id: 'local_expert_other', name: 'Local Expert (Additional)', stat: 'INT', level: 0, category: 'Education' },
  { id: 'science', name: 'Science', stat: 'INT', level: 0, category: 'Education' },
  { id: 'tactics', name: 'Tactics', stat: 'INT', level: 0, category: 'Education' },
  { id: 'wilderness_survival', name: 'Wilderness Survival', stat: 'INT', level: 0, category: 'Education' },

  // Fighting Skills
  { id: 'brawling', name: 'Brawling', stat: 'DEX', level: 2, category: 'Fighting' },
  { id: 'evasion', name: 'Evasion', stat: 'DEX', level: 2, category: 'Fighting' },
  { id: 'martial_arts', name: 'Martial Arts', stat: 'DEX', level: 0, isDoubleCost: true, category: 'Fighting' },
  { id: 'melee_weapon', name: 'Melee Weapon', stat: 'DEX', level: 1, category: 'Fighting' },

  // Performance Skills
  { id: 'acting', name: 'Acting', stat: 'COOL', level: 0, category: 'Performance' },
  { id: 'play_instrument', name: 'Play Instrument', stat: 'TECH', level: 0, category: 'Performance' },

  // Ranged Weapon Skills
  { id: 'archery', name: 'Archery', stat: 'REF', level: 0, category: 'Ranged Weapon' },
  { id: 'autofire', name: 'Autofire', stat: 'REF', level: 0, isDoubleCost: true, category: 'Ranged Weapon' },
  { id: 'handgun', name: 'Handgun', stat: 'REF', level: 2, category: 'Ranged Weapon' },
  { id: 'heavy_weapons', name: 'Heavy Weapons', stat: 'REF', level: 0, isDoubleCost: true, category: 'Ranged Weapon' },
  { id: 'shoulder_arms', name: 'Shoulder Arms', stat: 'REF', level: 0, category: 'Ranged Weapon' },

  // Social Skills
  { id: 'bribery', name: 'Bribery', stat: 'COOL', level: 0, category: 'Social' },
  { id: 'conversation', name: 'Conversation', stat: 'EMP', level: 2, category: 'Social' },
  { id: 'human_perception', name: 'Human Perception', stat: 'EMP', level: 2, category: 'Social' },
  { id: 'interrogation', name: 'Interrogation', stat: 'COOL', level: 0, category: 'Social' },
  { id: 'persuasion', name: 'Persuasion', stat: 'COOL', level: 2, category: 'Social' },
  { id: 'personal_grooming', name: 'Personal Grooming', stat: 'COOL', level: 0, category: 'Social' },
  { id: 'streetwise', name: 'Streetwise', stat: 'COOL', level: 1, category: 'Social' },
  { id: 'trading', name: 'Trading', stat: 'COOL', level: 0, category: 'Social' },
  { id: 'wardrobe_style', name: 'Wardrobe & Style', stat: 'COOL', level: 0, category: 'Social' },

  // Technique Skills
  { id: 'air_vehicle_tech', name: 'Air Vehicle Tech', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'basic_tech', name: 'Basic Tech', stat: 'TECH', level: 1, category: 'Technique' },
  { id: 'cybertech', name: 'Cybertech', stat: 'TECH', level: 1, category: 'Technique' },
  { id: 'demolitions', name: 'Demolitions', stat: 'TECH', level: 0, isDoubleCost: true, category: 'Technique' },
  { id: 'electronics_sec_tech', name: 'Electronics/Security Tech', stat: 'TECH', level: 0, isDoubleCost: true, category: 'Technique' },
  { id: 'first_aid', name: 'First Aid', stat: 'TECH', level: 2, category: 'Technique' },
  { id: 'forgery', name: 'Forgery', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'land_vehicle_tech', name: 'Land Vehicle Tech', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'paint_draw_sculpt', name: 'Paint/Draw/Sculpt', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'paramedic', name: 'Paramedic', stat: 'TECH', level: 0, isDoubleCost: true, category: 'Technique' },
  { id: 'photography_film', name: 'Photography/Film', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'pick_lock', name: 'Pick Lock', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'pick_pocket', name: 'Pick Pocket', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'sea_vehicle_tech', name: 'Sea Vehicle Tech', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'weaponstech', name: 'Weaponstech', stat: 'TECH', level: 0, category: 'Technique' }
];

export const LIFEPATH_TABLES = {
  culturalOrigins: [
    'North American',
    'South/Central American',
    'Western European',
    'Eastern European',
    'Middle Eastern/North African',
    'Sub-Saharan African',
    'South Asian',
    'South East Asian',
    'East Asian',
    'Oceanian/Pacific Islander'
  ],
  personalities: [
    'Shy and secretive',
    'Rebellious, antisocial, and violent',
    'Arrogant, proud, and aloof',
    'Moody, rash, and obsessive',
    'Picky, fussy, and nervous',
    'Stable, calm, and grounded',
    'Warm, friendly, and affectionate',
    'Deceptive, erratic, and scheming',
    'Detached, intellectual, and logical',
    'Vengeful, bitter, and fierce'
  ],
  clothingStyles: [
    'Generic Chic (Standard, colorful modular fashion)',
    'Leisurewear (Comfort, athletic styling)',
    'Urban Flash (Flashy, neon, edgy cyber-fashion)',
    'Businesswear (Sharp executive pinstripes and tailored jackets)',
    'High Fashion (Exclusive designer opulence)',
    'Bohemian (Eclectic folk fabrics and vintage layered coats)',
    'Bag Lady Chic (Pungent, mismatched scavenged survivalist)',
    'Gang Colors (Emblazoned cuts, tags, and spiked leather)',
    'Nomad Leathers (Rugged combat hide with road-dust patina)',
    'Asia Pop (Bright anime aesthetics, holographic hairpins)'
  ],
  hairstyles: [
    'Mohawk (Neon dyed, spiked)',
    'Long and ratty dreadlocks',
    'Short and cropped military buzzcut',
    'Wild and unruly cyber-curls',
    'Bald with scalp chrome plating',
    'Striped and dyed asymmetrical bob',
    'Dreadlocks with fiber-optic weave',
    'Faded pompadour with chrome side clips',
    'Long and luxurious curtain braid',
    'Ponytail with integrated interface ports'
  ],
  valueMost: [
    'Money (Eurodollars are absolute security)',
    'Honor (A word given is a bond kept)',
    'Your word (Trust in the dark future is scarce)',
    'Honesty (Refusal to live a corporate lie)',
    'Knowledge (Data is the real currency of Night City)',
    'Vengeance (Settling every blood score)',
    'Love (Finding connection amid synthetic noise)',
    'Power (Dominate or be trodden beneath jackboots)',
    'Family (Clan, pack, or crew before all else)',
    'Friendship (Having true backup when shooting starts)'
  ],
  feelingsAboutPeople: [
    'I stay neutral; you do your thing, I do mine',
    'I like almost everyone until they give me a reason not to',
    'I hate almost everyone; meatbags are inherently treacherous',
    'People are tools; use them, discard them, upgrade',
    'Every person is a potential customer or asset',
    'Everyone is hiding a blade behind their back',
    'I only trust my tight-knit crew',
    'People are tragic victims of corporate power',
    'I feel compassion for anyone struggling in the street',
    'Humans are obsolete; chrome is the future'
  ],
  mostValuedPerson: [
    'A parent who sacrificed everything for you',
    'A brother or sister who stood by your side',
    'A lover who showed you real vulnerability',
    'A mentor who taught you how to survive Night City',
    'Yourself (You cannot afford to value anyone higher)',
    'A pet or combat cyber-hound',
    'A teacher or priest from childhood',
    'A former partner who died taking a bullet for you',
    'A street kid or orphan you look out for',
    'Nobody (Attachments are lethal vulnerabilities)'
  ],
  mostValuedPossession: [
    'A custom firearm passed down through family',
    'A vintage musical instrument from before the War',
    'A rare piece of military cyberware you modified',
    'A worn photograph or holographic memory shard',
    'A classic pre-war automobile or motorcycle',
    'A lucky medallion, bullet casing, or tarot talisman',
    'An encrypted cyberdeck loaded with contraband ICE',
    'A battered leather duster jacket with custom stitch work',
    'A family heirloom ring recovered from a Combat Zone',
    'A high-tech wrist Agent with personalized AI assistant'
  ],
  familyBackgrounds: [
    'Corporate Executive royalty (Raised in arcology penthouses)',
    'Corporate Managers (Comfortable mid-tier salarymen)',
    'Corporate Technicians/Laborers (Clocked-in grind in factories)',
    'Nomad Pack (Raised across highway convoys and Badlands camps)',
    'Gang Family (Born into street turf wars and gang loyalty)',
    'Combat Zone Scavengers (Salvaging ruins for synth-protein)',
    'Urban Middle Class (Storeowners, technicians, or freelancers)',
    'Homeless Street Children (Grew up in subway tubes and alleys)',
    'Edgerunner Legends (Parents were famous solos or runners)',
    'Wandering Drifters (Never staying in one district for long)'
  ],
  childhoodEnvironments: [
    'Ran on the streets with a childhood boostergang',
    'Raised in the pristine, guarded luxury of an executive arcology',
    'In a crowded, decaying suburban tenement apartment',
    'In a lawless, burnt-out sector of the central Combat Zone',
    'Constantly on the move in a Nomad convoy across North America',
    'In a bio-dome corporate farming commune',
    'In a corporate research facility under observation',
    'In a refugee shantytown on the outskirts of Night City',
    'In an underground abandoned subway transit colony',
    'In a high-security police precinct or military base'
  ],
  familyCrises: [
    'Your family lost everything through corporate betrayal and debt',
    'Your parents were killed in a gang war crossfire',
    'A family member vanished without trace into the Old Net',
    'Your family was imprisoned or exiled on trumped-up charges',
    'A megacorp foreclosed your neighborhood and leveled your home',
    'Your family split apart over irreconcilable clan feud',
    'An assassin targeted your family for debts or past deeds',
    'A cyberpsycho massacre claimed your closest relatives',
    'One of your parents sold out the family to an Arasaka black ops unit',
    'Your family is currently hunted by a notorious fixer syndicate'
  ],
  lifeGoals: [
    'Clear your name and avenge your family honor',
    'Become an undisputed Edgerunner legend in the Afterlife',
    'Accumulate enough Eurodollars to buy a ticket to the orbital colonies',
    'Tear down a specific megacorporation from the inside',
    'Find the missing person who meant everything to you',
    'Carve out your own sovereign gang or nomad clan',
    'Invent a revolutionary piece of tech or cyberware',
    'Survive long enough to retire peacefully with all limbs intact',
    'Save your neighborhood from corporate gentrification',
    'Burn Night City to the ground and start fresh'
  ],
  friends: [
    'Like an older sibling who always watches your flank',
    'A former mentor who taught you your role ability',
    'A lover or ex who remains fiercely loyal',
    'A partner or fixer who knows all the right connections',
    'A street doctor who stitches you up without asking questions',
    'A corporate insider feeding you secret operational telemetry',
    'A fellow rookie edgerunner you grew up with',
    'A grateful client whose life you once saved'
  ],
  tragicLoveAffairs: [
    'Your lover died in a corporate raid meant for you',
    'Your lover vanished into the Net after probing the Blackwall',
    'Your lover was revealed to be an undercover corp operative',
    'Your lover chose corporate promotion and abandoned you completely',
    'A rival gang kidnapped your lover, and their fate remains unknown',
    'Your lover went full cyberpsycho and had to be put down',
    'Your rival assassinated your lover to punish your ambitions',
    'You had to leave them behind to protect them from your enemies'
  ],
  enemies: [
    { id: 'en_1', who: 'Ex-friend or partner', whatCausedIt: 'Betrayal over a split gig reward', whatCanTheyThrow: 'Local gang muscle and street snitches', whatsGonnaHappen: 'Kill you without hesitation' },
    { id: 'en_2', who: 'Corporate Executive', whatCausedIt: 'You witnessed something you were not meant to see', whatCanTheyThrow: 'Militech private military strike team', whatsGonnaHappen: 'Ruin your life and frame you for murder' },
    { id: 'en_3', who: 'Gang Booster', whatCausedIt: 'You killed their sibling in self-defense', whatCanTheyThrow: 'Drive-by shooters with heavy automatic weapons', whatsGonnaHappen: 'Hunt you through the Combat Zone' },
    { id: 'en_4', who: 'Rival Edgerunner', whatCausedIt: 'Professional jealousy and competing contracts', whatCanTheyThrow: 'Netrunner counter-ice and precision ambushes', whatsGonnaHappen: 'Humiliate and destroy your reputation' }
  ],
  roleSpecificBackstories: {
    solo: 'Solo Code: You maintain strict personal rules. Do you protect the innocent, only work for the highest bidder, or refuse to take civilian lives?',
    netrunner: 'Netrunner Origin: Did you learn in a corporate virtual crèche, construct your first deck from scavenged scrap, or survive an early encounter with Black ICE?',
    tech: 'Masterwork Invention: What is the dream prototype you are secretly building in your garage workshop?',
    medtech: 'Hippocratic Clause: Why did you leave corporate medical clinics to stitch up bloodied edgerunners in back alleys?',
    rockerboy: 'The Movement: What injustice triggered your first protest concert, and which megacorp is trying to ban your music?',
    fixer: 'The Territory: What unique black-market pipeline do you control, and which rival syndicate wants to take your turf?',
    nomad: 'Clan Loyalty: Which clan in the Aldecaldos, Jodes, or Wraiths raised you, and what custom vehicle did you inherit?',
    lawman: 'The Badge: Are you an honest cop trying to clean up Night City or a cynical badge who knows when to look away?',
    exec: 'The Corner Office: Which division of Arasaka, Militech, or Petrochem sponsored your apartment, and who is scheming to replace you?',
    media: 'The Big Story: What explosive leak are you chasing that could blow the roof off City Hall?'
  }
};

export const PRESET_WEAPONS: WeaponItem[] = [
  { id: 'malorian', name: 'Malorian Arms 3516', dmg: '4D6', ammo: '8 (HVY Pstl)', rof: 1, notes: 'Iconic custom hand-cannon. Explosive muzzle blast, armor piercing.' },
  { id: 'crusher', name: 'Militech Crusher', dmg: '5D6', ammo: '12 (Shotgun)', rof: 1, notes: 'Devastating close-quarters point-defense powerhouse.' },
  { id: 'nue', name: 'Tsunami Nue', dmg: '2D6', ammo: '16 (Med Pstl)', rof: 2, notes: 'Precision match-grade operative sidearm with match trigger.' },
  { id: 'katana', name: 'Mono-Katana', dmg: '4D6', ammo: '—', rof: 2, notes: 'Very Heavy Melee. Monofilament micro-edge cuts armor clean.' },
  { id: 'arasaka_rifle', name: 'Arasaka WSSA Assault Rifle', dmg: '5D6', ammo: '30 (Rifle)', rof: 1, notes: 'Standard corp issue. Autofire compatible (DV table).' },
  { id: 'heavy_pistol', name: 'Dai Lung Streetmaster Heavy Pistol', dmg: '3D6', ammo: '8 (HVY Pstl)', rof: 2, notes: 'Cheap, reliable street iron available everywhere.' }
];

export const PRESET_ARMORS: Record<string, ArmorItem> = {
  none: { name: 'None', sp: 0, penalty: 0 },
  kevlar: { name: 'Kevlar Vest', sp: 7, penalty: 0 },
  light_armor_jacket: { name: 'Light Armor Jacket', sp: 11, penalty: 0 },
  bodyweight_suit: { name: 'Bodyweight Suit', sp: 11, penalty: 0 },
  medium_armor_jacket: { name: 'Medium Armor Jacket', sp: 12, penalty: -2 },
  heavy_armor_jacket: { name: 'Heavy Armor Jacket', sp: 13, penalty: -2 },
  flak: { name: 'Flak Vest', sp: 15, penalty: -4 },
  metalgear: { name: 'MetalGear™ Exosuit', sp: 18, penalty: -4 },
  bulletproof_shield: { name: 'Bulletproof Shield', sp: 10, penalty: 0 }
};

export const DEFAULT_CHARACTER: CompleteCharacter = {
  id: 'raven_cruz',
  lastModified: new Date().toISOString(),
  profile: {
    name: 'Raven Cruz',
    handle: 'VEX // PHANTOM',
    role: 'Solo',
    roleAbility: 'Combat Awareness',
    roleAbilityRank: 4,
    portraitUrl: '',
    notes: 'Ex-Militech black ops specialist operating out of Watson. Known for surgical precision and high-caliber ordinance.'
  },
  stats: {
    INT: 6,
    REF: 8,
    DEX: 8,
    TECH: 5,
    COOL: 6,
    WILL: 7,
    LUCK: 6,
    MOVE: 6,
    BODY: 7,
    EMP: 6,
    currentLuck: 6,
    maxHp: 45,
    currentHp: 45,
    seriouslyWounded: 23,
    deathSave: 7,
    humanity: 60,
    maxHumanity: 60,
    criticalInjuries: 'None',
    addictions: 'None'
  },
  skills: INITIAL_SKILLS,
  weapons: [
    PRESET_WEAPONS[0],
    PRESET_WEAPONS[1],
    PRESET_WEAPONS[3]
  ],
  armor: {
    head: { name: 'Kevlar Cap', sp: 7, penalty: 0 },
    body: { name: 'Light Armor Jacket', sp: 11, penalty: 0 },
    shield: { name: 'Bulletproof Shield', sp: 10 }
  },
  lifepath: {
    culturalOrigins: 'North American',
    personality: 'Stable, calm, and grounded',
    clothingStyle: 'Urban Flash (Flashy, neon, edgy cyber-fashion)',
    hairstyle: 'Short and cropped military buzzcut',
    valueMost: 'Your word (Trust in the dark future is scarce)',
    feelingsAboutPeople: 'I only trust my tight-knit crew',
    mostValuedPerson: 'A brother or sister who stood by your side',
    mostValuedPossession: 'A custom firearm passed down through family',
    familyBackground: 'Corporate Executive royalty (Raised in arcology penthouses)',
    childhoodEnvironment: 'Ran on the streets with a childhood boostergang',
    familyCrisis: 'Your family lost everything through corporate betrayal and debt',
    lifeGoals: 'Become an undisputed Edgerunner legend in the Afterlife',
    friends: ['A former mentor who taught you your role ability', 'A street doctor who stitches you up'],
    tragicLoveAffairs: ['Your lover died in a corporate raid meant for you'],
    enemies: [LIFEPATH_TABLES.enemies[0], LIFEPATH_TABLES.enemies[1]],
    roleSpecificLifepath: 'Solo Code: Refuses civilian casualties; takes payment only upon verified target neutralisation.',
    aliases: 'Ghost, Vex, Cruz',
    improvementPoints: 120,
    reputation: 3,
    reputationEvents: 'Survived the Watson dock ambush and rescued an Arasaka defector.'
  },
  cyberware: {
    rightCybereye: {
      installed: true,
      name: 'Right Cybereye (Kiroshi Optics v4)',
      data: 'Standard foundational ocular mount with HUD interface.',
      slots: [
        { id: 'rc_1', name: 'Targeting Scope (+1 to Ranged Weapon actions)', installed: true, humanityLoss: 3, data: 'Micro-reticle precision overlay' },
        { id: 'rc_2', name: 'Low Light / Infrared Vision', installed: true, humanityLoss: 2, data: 'Full thermal spectrum tracking' },
        { id: 'rc_3', name: 'Empty Slot', installed: false, humanityLoss: 0, data: 'Open expansion option' }
      ]
    },
    leftCybereye: {
      installed: true,
      name: 'Left Cybereye (Kiroshi Optics v4)',
      data: 'Standard foundational ocular mount with biometric recorder.',
      slots: [
        { id: 'lc_1', name: 'Virtu & Micro-Video Recorder', installed: true, humanityLoss: 2, data: 'Direct neuro-capture memory recorder' },
        { id: 'lc_2', name: 'Dartgun Implant', installed: false, humanityLoss: 2, data: 'Concealed micro-dart launcher' },
        { id: 'lc_3', name: 'Empty Slot', installed: false, humanityLoss: 0, data: 'Open expansion option' }
      ]
    },
    cyberaudioSuite: {
      installed: true,
      name: 'Cyberaudio Suite',
      data: 'Auditory cortex processing hub with encrypted radio link.',
      slots: [
        { id: 'ca_1', name: 'Internal Radio Communicator', installed: true, humanityLoss: 2, data: 'Sub-vocal trans-receiver with crew crypto' },
        { id: 'ca_2', name: 'Amplified Hearing (+2 Perception for audio)', installed: true, humanityLoss: 3, data: 'Micro-acoustic sensor diaphragm' },
        { id: 'ca_3', name: 'Level Damper (Immune to sound flashbangs)', installed: true, humanityLoss: 2, data: 'Instant acoustic compression gate' }
      ]
    },
    rightCyberarm: {
      installed: true,
      name: 'Right Cyberarm (Militech Heavy Duty)',
      data: 'Reinforced carbon-fiber armature with quick-swap ports.',
      slots: [
        { id: 'ra_1', name: 'Pop-Up Heavy Pistol (Concealed Malorian)', installed: true, humanityLoss: 7, data: 'Forearm hydraulic deployment mechanism' },
        { id: 'ra_2', name: 'Big Knucks (+2 Brawling impact dmg)', installed: true, humanityLoss: 3, data: 'Pneumatic reinforced knuckles' },
        { id: 'ra_3', name: 'Empty Slot', installed: false, humanityLoss: 0, data: 'Open option slot' }
      ]
    },
    leftCyberarm: {
      installed: false,
      name: 'Left Cyberarm (Standard Meat)',
      data: 'Natural limb with subdermal interface wiring.',
      slots: [
        { id: 'la_1', name: 'Empty Slot', installed: false, humanityLoss: 0, data: '' },
        { id: 'la_2', name: 'Empty Slot', installed: false, humanityLoss: 0, data: '' },
        { id: 'la_3', name: 'Empty Slot', installed: false, humanityLoss: 0, data: '' }
      ]
    },
    neuralLink: {
      installed: true,
      name: 'Neural Link Hub',
      data: 'Spinal nervous system interface for cyberware control.',
      slots: [
        { id: 'nl_1', name: 'Kerenzikov Speedware (+2 to Initiative)', installed: true, humanityLoss: 14, data: 'Pre-reflex neurological booster' },
        { id: 'nl_2', name: 'Interface Plugs', installed: true, humanityLoss: 7, data: 'Wrist-mounted neural cables for vehicle/gun link' },
        { id: 'nl_3', name: 'Chipware Socket', installed: true, humanityLoss: 7, data: 'Slot for datachips and skillware MRAM' }
      ]
    },
    rightCyberleg: {
      installed: false,
      name: 'Right Cyberleg (Natural Meat)',
      data: 'Natural limb with tendon shock dampeners.',
      slots: [
        { id: 'rl_1', name: 'Empty Slot', installed: false, humanityLoss: 0, data: '' },
        { id: 'rl_2', name: 'Empty Slot', installed: false, humanityLoss: 0, data: '' },
        { id: 'rl_3', name: 'Empty Slot', installed: false, humanityLoss: 0, data: '' }
      ]
    },
    leftCyberleg: {
      installed: false,
      name: 'Left Cyberleg (Natural Meat)',
      data: 'Natural limb with tendon shock dampeners.',
      slots: [
        { id: 'll_1', name: 'Empty Slot', installed: false, humanityLoss: 0, data: '' },
        { id: 'll_2', name: 'Empty Slot', installed: false, humanityLoss: 0, data: '' },
        { id: 'll_3', name: 'Empty Slot', installed: false, humanityLoss: 0, data: '' }
      ]
    },
    internalCyberware: [
      { id: 'int_1', name: 'Subdermal Pocket', installed: true, humanityLoss: 2, data: 'Concealed 2x4 inch hidden flesh pocket' },
      { id: 'int_2', name: 'Toxin Binders (+2 resist poison/drugs)', installed: true, humanityLoss: 3, data: 'Hepatic micro-filters' }
    ],
    externalCyberware: [
      { id: 'ext_1', name: 'Subdermal Armor (SP 11 on torso)', installed: true, humanityLoss: 14, data: 'Woven ballistic mesh under skin' }
    ],
    fashionware: [
      { id: 'fsh_1', name: 'Biomonitor', installed: true, humanityLoss: 0, data: 'Subdermal LED vital telemetry readout' },
      { id: 'fsh_2', name: 'Light Tattoo', installed: true, humanityLoss: 0, data: 'Shifting crimson neon cyber-tattoos on neck' }
    ],
    borgware: []
  },
  inventory: {
    gear: [
      { id: 'g_1', item: 'Agent (Smartphone AI)', notes: 'Voice-assisted cellular communicator with encrypted link' },
      { id: 'g_2', item: 'Trauma Team Silver Card', notes: 'Guaranteed 7-minute medical extraction response' },
      { id: 'g_3', item: 'Medtech First Aid Pack', notes: 'Air-hypo, 2x Speedheal injectors, suture gun, antiseptic' },
      { id: 'g_4', item: 'Carryall Bag & Flashlight', notes: 'Heavy weather-resistant ballistic nylon bag' }
    ],
    ammo: [
      { id: 'a_1', type: 'Heavy Pistol Ammo', qty: 64 },
      { id: 'a_2', type: 'Shotgun Shells', qty: 24 },
      { id: 'a_3', type: 'Rifle Standard Ammo', qty: 90 }
    ],
    cash: 1850,
    fashion: 'Urban Flash leather duster, combat boots, tactical cargo pants, tinted HUD shades',
    housingLocation: 'Watson // Kabuki Upper Level Studio',
    housingRent: '1,200 eb / month',
    lifestyle: 'Good Food (Synthetic fresh vegetables, clean real meat once a week)'
  }
};
