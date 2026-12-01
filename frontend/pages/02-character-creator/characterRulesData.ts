import {
  SkillEntry,
  WeaponItem,
  ArmorItem,
  ArmorSection,
  InventoryGearItem,
  InventoryAmmoItem,
  CompleteCharacter,
  CyberwareData
} from '../../types/character';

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
  { id: 'concentration', name: 'Concentration', stat: 'WILL', level: 0, category: 'Awareness' },
  { id: 'conceal_reveal', name: 'Conceal/Reveal Object', stat: 'INT', level: 0, category: 'Awareness' },
  { id: 'lip_reading', name: 'Lip Reading', stat: 'INT', level: 0, category: 'Awareness' },
  { id: 'perception', name: 'Perception', stat: 'INT', level: 0, category: 'Awareness' },
  { id: 'tracking', name: 'Tracking', stat: 'INT', level: 0, category: 'Awareness' },

  // Body Skills
  { id: 'athletics', name: 'Athletics', stat: 'DEX', level: 0, category: 'Body' },
  { id: 'contortionist', name: 'Contortionist', stat: 'DEX', level: 0, category: 'Body' },
  { id: 'dance', name: 'Dance', stat: 'DEX', level: 0, category: 'Body' },
  { id: 'endurance', name: 'Endurance', stat: 'WILL', level: 0, category: 'Body' },
  { id: 'resist_torture_drugs', name: 'Resist Torture/Drugs', stat: 'WILL', level: 0, category: 'Body' },
  { id: 'stealth', name: 'Stealth', stat: 'DEX', level: 0, category: 'Body' },

  // Control Skills
  { id: 'drive_land_vehicle', name: 'Drive Land Vehicle', stat: 'REF', level: 0, category: 'Control' },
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
  { id: 'education', name: 'Education', stat: 'INT', level: 0, category: 'Education' },
  { id: 'gamble', name: 'Gamble', stat: 'INT', level: 0, category: 'Education' },
  { id: 'lang_streetslang', name: 'Language (Streetslang)', stat: 'INT', level: 0, category: 'Education', canAddSubSkill: true, subSkillType: 'language' },
  { id: 'library_search', name: 'Library Search', stat: 'INT', level: 0, category: 'Education' },
  { id: 'local_expert_home', name: 'Local Expert (Your Home)', stat: 'INT', level: 0, category: 'Education', canAddSubSkill: true, subSkillType: 'local_expert' },
  { id: 'science', name: 'Science', stat: 'INT', level: 0, category: 'Education', isDoubleCost: true, canAddSubSkill: true, subSkillType: 'science' },
  { id: 'tactics', name: 'Tactics', stat: 'INT', level: 0, category: 'Education' },
  { id: 'wilderness_survival', name: 'Wilderness Survival', stat: 'INT', level: 0, category: 'Education' },

  // Fighting Skills
  { id: 'brawling', name: 'Brawling', stat: 'DEX', level: 0, category: 'Fighting' },
  { id: 'evasion', name: 'Evasion', stat: 'DEX', level: 0, category: 'Fighting' },
  { id: 'martial_arts', name: 'Martial Arts', stat: 'DEX', level: 0, isDoubleCost: true, category: 'Fighting' },
  { id: 'melee_weapon', name: 'Melee Weapon', stat: 'DEX', level: 0, category: 'Fighting' },

  // Performance Skills
  { id: 'acting', name: 'Acting', stat: 'COOL', level: 0, category: 'Performance' },
  { id: 'play_instrument', name: 'Play Instrument', stat: 'TECH', level: 0, category: 'Performance', canAddSubSkill: true, subSkillType: 'play_instrument' },

  // Ranged Weapon Skills
  { id: 'archery', name: 'Archery', stat: 'REF', level: 0, category: 'Ranged Weapon' },
  { id: 'autofire', name: 'Autofire', stat: 'REF', level: 0, isDoubleCost: true, category: 'Ranged Weapon' },
  { id: 'handgun', name: 'Handgun', stat: 'REF', level: 0, category: 'Ranged Weapon' },
  { id: 'heavy_weapons', name: 'Heavy Weapons', stat: 'REF', level: 0, isDoubleCost: true, category: 'Ranged Weapon' },
  { id: 'shoulder_arms', name: 'Shoulder Arms', stat: 'REF', level: 0, category: 'Ranged Weapon' },

  // Social Skills
  { id: 'bribery', name: 'Bribery', stat: 'COOL', level: 0, category: 'Social' },
  { id: 'conversation', name: 'Conversation', stat: 'EMP', level: 0, category: 'Social' },
  { id: 'human_perception', name: 'Human Perception', stat: 'EMP', level: 0, category: 'Social' },
  { id: 'interrogation', name: 'Interrogation', stat: 'COOL', level: 0, category: 'Social' },
  { id: 'persuasion', name: 'Persuasion', stat: 'COOL', level: 0, category: 'Social' },
  { id: 'personal_grooming', name: 'Personal Grooming', stat: 'COOL', level: 0, category: 'Social' },
  { id: 'streetwise', name: 'Streetwise', stat: 'COOL', level: 0, category: 'Social' },
  { id: 'trading', name: 'Trading', stat: 'COOL', level: 0, category: 'Social' },
  { id: 'wardrobe_style', name: 'Wardrobe & Style', stat: 'COOL', level: 0, category: 'Social' },

  // Technique Skills
  { id: 'air_vehicle_tech', name: 'Air Vehicle Tech', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'basic_tech', name: 'Basic Tech', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'cybertech', name: 'Cybertech', stat: 'TECH', level: 0, category: 'Technique' },
  { id: 'demolitions', name: 'Demolitions', stat: 'TECH', level: 0, isDoubleCost: true, category: 'Technique' },
  { id: 'electronics_sec_tech', name: 'Electronics/Security Tech', stat: 'TECH', level: 0, isDoubleCost: true, category: 'Technique' },
  { id: 'first_aid', name: 'First Aid', stat: 'TECH', level: 0, category: 'Technique' },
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

export const createEmptyCyberware = (): CyberwareData => ({
  cyberaudioSuite: {
    installed: false,
    name: 'Cyberaudio Suite',
    data: 'Auditory cortex hub for audio cybernetics.',
    slots: []
  },
  rightCybereye: {
    installed: false,
    name: 'Right Cybereye',
    data: 'Ocular implant socket for optic cyberware.',
    slots: []
  },
  leftCybereye: {
    installed: false,
    name: 'Left Cybereye',
    data: 'Ocular implant socket for optic cyberware.',
    slots: []
  },
  rightCyberarm: {
    installed: false,
    name: 'Right Cyberarm',
    data: 'Full cybernetic arm replacement.',
    slots: []
  },
  leftCyberarm: {
    installed: false,
    name: 'Left Cyberarm',
    data: 'Full cybernetic arm replacement.',
    slots: []
  },
  neuralLink: {
    installed: false,
    name: 'Neural Link',
    data: 'Spinal neural transmission interface.',
    slots: []
  },
  rightCyberleg: {
    installed: false,
    name: 'Right Cyberleg',
    data: 'Full cybernetic leg replacement.',
    slots: []
  },
  leftCyberleg: {
    installed: false,
    name: 'Left Cyberleg',
    data: 'Full cybernetic leg replacement.',
    slots: []
  },
  internalCyberware: [],
  externalCyberware: [],
  fashionware: [],
  borgware: []
});

export const getStartingCyberwareForRole = (roleKey: string): CyberwareData => {
  const cw = createEmptyCyberware();
  const key = roleKey.toLowerCase().trim();

  switch (key) {
    case 'solo':
      cw.neuralLink = {
        installed: true,
        name: 'Neural Link',
        data: 'Spinal neural transmission interface.',
        slots: [
          { id: 'nl_sandevistan', name: 'Sandevistan Speedware', installed: true, humanityLoss: 7, data: '+2 Initiative for 1 minute when activated.' }
        ]
      };
      cw.externalCyberware = [
        { id: 'ext_subdermal_armor', name: 'Subdermal Armor', installed: true, humanityLoss: 14, data: 'SP 11 under-skin ballistic torso weave. No armor penalty.' }
      ];
      cw.fashionware = [
        { id: 'fsh_biomonitor', name: 'Biomonitor', installed: true, humanityLoss: 0, data: 'Subdermal LED vital telemetry readout.' },
        { id: 'fsh_chemskin', name: 'Chemskin', installed: true, humanityLoss: 0, data: 'Pigment-altering skin treatment.' }
      ];
      break;

    case 'netrunner':
      cw.neuralLink = {
        installed: true,
        name: 'Neural Link',
        data: 'Spinal neural transmission interface.',
        slots: [
          { id: 'nl_plugs', name: 'Interface Plugs', installed: true, humanityLoss: 7, data: 'Wrist-mounted cyber-cables for cyberdeck and vehicle jacks.' }
        ]
      };
      cw.rightCybereye = {
        installed: true,
        name: 'Right Cybereye',
        data: 'Ocular implant socket.',
        slots: [
          { id: 're_virtu_screen', name: 'Virtu Screen', installed: true, humanityLoss: 2, data: 'Direct retinal projection of cyberdeck cyberspace workspace.' }
        ]
      };
      cw.fashionware = [
        { id: 'fsh_biomonitor', name: 'Biomonitor', installed: true, humanityLoss: 0, data: 'Subdermal LED vital telemetry readout.' }
      ];
      break;

    case 'tech':
      cw.cyberaudioSuite = {
        installed: true,
        name: 'Cyberaudio Suite',
        data: 'Auditory cortex hub.',
        slots: [
          { id: 'ca_recorder', name: 'Audio Recorder', installed: true, humanityLoss: 2, data: 'Direct audio stream recording to internal memory chip.' }
        ]
      };
      cw.internalCyberware = [
        { id: 'int_nasal_filters', name: 'Nasal Filters', installed: true, humanityLoss: 2, data: 'Stops airborne toxins and tear gas (+2 to Resist Drugs/Torture).' }
      ];
      cw.rightCyberarm = {
        installed: true,
        name: 'Right Cyberarm',
        data: 'Militech heavy duty cyberarm.',
        slots: [
          { id: 'ra_tool_hand', name: 'Tool Hand', installed: true, humanityLoss: 3, data: 'Fingers contain screwdriver, wrench, soldering tip, pliers.' }
        ]
      };
      break;

    case 'medtech':
      cw.internalCyberware = [
        { id: 'int_biomonitor', name: 'Biomonitor', installed: true, humanityLoss: 0, data: 'Subdermal LED vital telemetry readout.' },
        { id: 'int_toxin_binders', name: 'Toxin Binders', installed: true, humanityLoss: 3, data: 'Hepatic micro-filters (+2 to resist poison/drugs).' }
      ];
      break;

    case 'rockerboy':
      cw.cyberaudioSuite = {
        installed: true,
        name: 'Cyberaudio Suite',
        data: 'Auditory cortex hub.',
        slots: [
          { id: 'ca_amplified', name: 'Amplified Hearing', installed: true, humanityLoss: 3, data: '+2 to Perception checks involving hearing.' },
          { id: 'ca_stress_analyzer', name: 'Voice Stress Analyzer', installed: true, humanityLoss: 3, data: '+2 to Human Perception and Interrogation checks.' }
        ]
      };
      cw.fashionware = [
        { id: 'fsh_chemskin', name: 'Chemskin', installed: true, humanityLoss: 0, data: 'Color-shifting chameleon pigments in skin.' }
      ];
      break;

    case 'media':
      cw.rightCybereye = {
        installed: true,
        name: 'Right Cybereye',
        data: 'Kiroshi Optics ocular implant.',
        slots: [
          { id: 're_anti_dazzle', name: 'Anti-Dazzle', installed: true, humanityLoss: 2, data: 'Immunity to flashbangs and blinding light flashes.' },
          { id: 're_low_light', name: 'Low Light / Infrared / UV Vision', installed: true, humanityLoss: 3, data: 'Full spectrum night-vision and thermal sight.' }
        ]
      };
      cw.internalCyberware = [
        { id: 'int_audio_recorder', name: 'Audio Recorder', installed: true, humanityLoss: 2, data: 'Sub-aural recording unit with memory storage.' }
      ];
      break;

    case 'lawman':
      cw.neuralLink = {
        installed: true,
        name: 'Neural Link',
        data: 'Spinal neural transmission interface.',
        slots: [
          { id: 'nl_chipware', name: 'Chipware Socket', installed: true, humanityLoss: 7, data: 'Neck socket for hot-swapping skill and memory chips.' },
          { id: 'nl_sandevistan', name: 'Sandevistan Speedware', installed: true, humanityLoss: 7, data: '+2 Initiative boost for 1 minute when engaged.' }
        ]
      };
      cw.internalCyberware = [
        { id: 'int_subdermal_armor', name: 'Subdermal Armor', installed: true, humanityLoss: 14, data: 'SP 11 flexible torso weave under the skin.' }
      ];
      break;

    case 'exec':
      cw.internalCyberware = [
        { id: 'int_subdermal_pocket', name: 'Subdermal Pocket', installed: true, humanityLoss: 2, data: 'Concealed 2x4 inch flesh cavity hidden beneath skin.' }
      ];
      cw.fashionware = [
        { id: 'fsh_biomonitor', name: 'Biomonitor', installed: true, humanityLoss: 0, data: 'LED vital telemetry on wrist or collarbone.' },
        { id: 'fsh_techhair', name: 'Techhair', installed: true, humanityLoss: 0, data: 'Color-changing fiber-optic hair filaments.' }
      ];
      break;

    case 'fixer':
      cw.neuralLink = {
        installed: true,
        name: 'Neural Link',
        data: 'Spinal neural transmission interface.',
        slots: [
          { id: 'nl_plugs', name: 'Interface Plugs', installed: true, humanityLoss: 7, data: 'Wrist-mounted cyber-cables for vehicle and weapon smart-links.' }
        ]
      };
      cw.cyberaudioSuite = {
        installed: true,
        name: 'Cyberaudio Suite',
        data: 'Auditory cortex hub.',
        slots: [
          { id: 'ca_amplified', name: 'Amplified Hearing', installed: true, humanityLoss: 3, data: '+2 to Perception for hearing whispers and conversations.' }
        ]
      };
      cw.internalCyberware = [
        { id: 'int_hidden_holster', name: 'Hidden Holster', installed: true, humanityLoss: 2, data: 'Concealed internal body cavity for weapon storage.' }
      ];
      break;

    case 'nomad':
      cw.neuralLink = {
        installed: true,
        name: 'Neural Link',
        data: 'Spinal neural transmission interface.',
        slots: [
          { id: 'nl_plugs', name: 'Interface Plugs', installed: true, humanityLoss: 7, data: 'Smart-link plugs for vehicle control link and smartguns.' }
        ]
      };
      cw.rightCybereye = {
        installed: true,
        name: 'Right Cybereye',
        data: 'Kiroshi Optics ocular implant.',
        slots: [
          { id: 're_teleoptics', name: 'TeleOptics', installed: true, humanityLoss: 2, data: 'Ocular telescopic zoom lens (+1 to hit at long ranges).' }
        ]
      };
      cw.externalCyberware = [
        { id: 'ext_subdermal_armor', name: 'Subdermal Armor', installed: true, humanityLoss: 14, data: 'SP 11 under-skin ballistic mesh.' }
      ];
      break;

    default:
      break;
  }

  return cw;
};

export interface RoleStartingLoadout {
  weapons: WeaponItem[];
  armor: ArmorSection;
  gear: InventoryGearItem[];
  ammo: InventoryAmmoItem[];
  fashion: string;
}

const lightArmorjack = (): ArmorItem => ({ name: 'Light Armorjack', sp: 11, penalty: 0 });
const noArmor = (): ArmorItem => ({ name: 'None', sp: 0, penalty: 0 });

/**
 * Returns Streetrat / Edgerunner starting Weapons & Armor (Cyberpunk RED Core Rulebook p.98,
 * "Fitted for the Future") and Starting Outfits & Gear (p.103) for a given Role.
 * Housing, Rent, and Lifestyle are intentionally left empty and cash is 500 eb.
 */
export const getStartingLoadoutForRole = (roleKey: string): RoleStartingLoadout => {
  const key = roleKey.toLowerCase().trim();
  const uid = `${key}_${Date.now()}`;

  switch (key) {
    case 'rockerboy':
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Very Heavy Pistol',
            dmg: '4D6',
            ammo: '8 (VH Pistol)',
            rof: 1,
            notes: 'High-impact sidearm (p.98 Fitted for the Future).'
          },
          {
            id: `wpn_${uid}_2`,
            name: 'Heavy Melee Weapon',
            dmg: '3D6',
            ammo: '—',
            rof: 2,
            notes: 'Halves Armor SP (p.98 Fitted for the Future).'
          },
          {
            id: `wpn_${uid}_3`,
            name: 'Flashbang Grenade',
            dmg: '—',
            ammo: '1 (Thrown)',
            rof: 1,
            notes: 'Stun/blind radius; DV15 Resist Torture/Drugs (p.98).'
          },
          {
            id: `wpn_${uid}_4`,
            name: 'Teargas Grenade x2',
            dmg: '—',
            ammo: '2 (Thrown)',
            rof: 1,
            notes: 'Inflicts Damaged Eye on failed Resist Torture/Drugs (p.98).'
          }
        ],
        armor: { head: lightArmorjack(), body: lightArmorjack(), shield: noArmor() },
        ammo: [{ id: `ammo_${uid}_1`, type: 'Basic VH Pistol Ammo', qty: 50 }],
        gear: [
          { id: `gear_${uid}_1`, item: 'Agent', notes: 'Personal AI smartphone / holographic pocket terminal (p.103)' },
          { id: `gear_${uid}_2`, item: 'Computer / Music Deck', notes: 'Audio deck & mobile recording/editing rig (p.103)' },
          { id: `gear_${uid}_3`, item: 'Electric Guitar (or Instrument)', notes: 'Signature stage performance instrument (p.103)' },
          { id: `gear_${uid}_4`, item: 'Pocket Amplifier', notes: 'Rechargeable street amp supporting up to 2 instruments (p.103)' },
          { id: `gear_${uid}_5`, item: 'Flashlight', notes: '100m beam for 10 hours per charge (p.103)' },
          { id: `gear_${uid}_6`, item: 'Glow Paint', notes: 'Luminous spray/stage marking pigment (p.103)' }
        ],
        fashion: 'Urban Flash / Leisurewear: Flashy Jacket, Mirrorshades, Street Boots & Concert Gear (p.103)'
      };

    case 'solo':
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Assault Rifle',
            dmg: '5D6',
            ammo: '25 (Rifle)',
            rof: 1,
            notes: 'Primary tactical rifle, Autofire (x4) capable (p.98).'
          },
          {
            id: `wpn_${uid}_2`,
            name: 'Very Heavy Pistol',
            dmg: '4D6',
            ammo: '8 (VH Pistol)',
            rof: 1,
            notes: 'Backup sidearm (p.98 Fitted for the Future).'
          },
          {
            id: `wpn_${uid}_3`,
            name: 'Heavy Melee Weapon',
            dmg: '3D6',
            ammo: '—',
            rof: 2,
            notes: 'Combat knife/blade. Ignores half Armor SP (p.98).'
          }
        ],
        armor: { head: lightArmorjack(), body: lightArmorjack(), shield: noArmor() },
        ammo: [
          { id: `ammo_${uid}_1`, type: 'Basic Rifle Ammo', qty: 70 },
          { id: `ammo_${uid}_2`, type: 'Basic VH Pistol Ammo', qty: 30 }
        ],
        gear: [
          { id: `gear_${uid}_1`, item: 'Agent', notes: 'Personal AI smartphone / encrypted tac-link (p.103)' },
          { id: `gear_${uid}_2`, item: 'Carryall', notes: 'Rip-proof nylon tactical duffel bag (p.103)' },
          { id: `gear_${uid}_3`, item: 'Flashlight', notes: '100m tactical beam, 10 hrs per charge (p.103)' },
          { id: `gear_${uid}_4`, item: 'Tactical Webbing & Holsters', notes: 'Quick-access magazine pouches & rig (p.103)' }
        ],
        fashion: 'Leisurewear / Nomad Leathers: Combat Boots, Practical Tactical Jacket & Mirrorshades (p.103)'
      };

    case 'netrunner':
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Very Heavy Pistol',
            dmg: '4D6',
            ammo: '8 (VH Pistol)',
            rof: 1,
            notes: 'Compact self-defense handgun (p.98 Fitted for the Future).'
          }
        ],
        armor: { head: lightArmorjack(), body: lightArmorjack(), shield: noArmor() },
        ammo: [{ id: `ammo_${uid}_1`, type: 'Basic VH Pistol Ammo', qty: 50 }],
        gear: [
          { id: `gear_${uid}_1`, item: 'Cyberdeck (7 Slots)', notes: 'Standard hardware deck for NET Architecture runs (p.103)' },
          { id: `gear_${uid}_2`, item: 'Starting NET Programs', notes: 'SeeYa, Eraser, Sword, Worm, Vrizzbolt (p.103)' },
          { id: `gear_${uid}_3`, item: 'Agent', notes: 'Personal AI smartphone & CitiNet terminal (p.103)' },
          { id: `gear_${uid}_4`, item: 'Computer', notes: 'Portable terminal for off-grid data work (p.103)' },
          { id: `gear_${uid}_5`, item: 'Carryall', notes: 'Compact nylon gear pack (p.103)' }
        ],
        fashion: 'Urban Flash / Generic Chic: Neural-wired Jacket, Bodysuit & Dark Mirrorshades (p.103)'
      };

    case 'tech':
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Shotgun',
            dmg: '5D6',
            ammo: '4 (Shells)',
            rof: 1,
            notes: 'Heavy close-range defense firearm (p.98 Fitted for the Future).'
          },
          {
            id: `wpn_${uid}_2`,
            name: 'Flashbang Grenade',
            dmg: '—',
            ammo: '1 (Thrown)',
            rof: 1,
            notes: 'Stun/blind radius; DV15 Resist Torture/Drugs (p.98).'
          }
        ],
        armor: { head: lightArmorjack(), body: lightArmorjack(), shield: noArmor() },
        ammo: [
          { id: `ammo_${uid}_1`, type: 'Basic Shotgun Shells', qty: 50 },
          { id: `ammo_${uid}_2`, type: 'Basic VH Pistol Ammo', qty: 30 }
        ],
        gear: [
          { id: `gear_${uid}_1`, item: 'Agent', notes: 'Personal AI smartphone / schematic viewer (p.103)' },
          { id: `gear_${uid}_2`, item: 'Techtool', notes: 'All-in-one repair toolset for Tech checks (p.103)' },
          { id: `gear_${uid}_3`, item: 'Techscanner', notes: 'Handheld diagnostic scanner (+2 Tech checks) (p.103)' },
          { id: `gear_${uid}_4`, item: 'Anti-Smog Breathing Mask', notes: 'Filters airborne toxins, smoke, and teargas (p.103)' },
          { id: `gear_${uid}_5`, item: 'Duct Tape x5', notes: 'Field patch & jury-rigging adhesive rolls (p.103)' },
          { id: `gear_${uid}_6`, item: 'Flashlight', notes: '100m workshop & tunnel beam (p.103)' },
          { id: `gear_${uid}_7`, item: 'Road Flare x6', notes: 'Emergency illumination / signaling flares (p.103)' },
          { id: `gear_${uid}_8`, item: 'Carryall', notes: 'Reinforced tool & spare parts duffel (p.103)' }
        ],
        fashion: 'Bag Lady Chic / Generic Chic: Reinforced Coveralls, Utility Apron & Work Boots (p.103)'
      };

    case 'medtech':
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Shotgun',
            dmg: '5D6',
            ammo: '4 (Shells)',
            rof: 1,
            notes: 'Trauma-zone perimeter defense firearm (p.98).'
          },
          {
            id: `wpn_${uid}_2`,
            name: 'Flashbang Grenade',
            dmg: '—',
            ammo: '1 (Thrown)',
            rof: 1,
            notes: 'Non-lethal stun/distraction grenade (p.98).'
          },
          {
            id: `wpn_${uid}_3`,
            name: 'Teargas Grenade x2',
            dmg: '—',
            ammo: '2 (Thrown)',
            rof: 1,
            notes: 'Non-lethal crowd dispersion / extraction cover (p.98).'
          }
        ],
        armor: { head: lightArmorjack(), body: lightArmorjack(), shield: noArmor() },
        ammo: [{ id: `ammo_${uid}_1`, type: 'Basic Shotgun Shells', qty: 50 }],
        gear: [
          { id: `gear_${uid}_1`, item: 'Agent', notes: 'Personal AI smartphone / triage reference (p.103)' },
          { id: `gear_${uid}_2`, item: 'Medtech Bag', notes: 'Field surgical kit: scalpels, dermal stapler, spray-skin (p.103)' },
          { id: `gear_${uid}_3`, item: 'Medscanner', notes: 'Diagnostic scanner (+2 First Aid & Paramedic) (p.103)' },
          { id: `gear_${uid}_4`, item: 'Airhypo', notes: 'Pneumatic injector for pharmaceuticals & Speedheal (p.103)' },
          { id: `gear_${uid}_5`, item: 'Flashlight', notes: '100m examination & field light (p.103)' },
          { id: `gear_${uid}_6`, item: 'Carryall', notes: 'Sterile medical supply pack (p.103)' }
        ],
        fashion: 'Generic Chic / Leisurewear: Clean Clinical/Trauma Jacket, Sealed Gloves & Field Boots (p.103)'
      };

    case 'media':
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Heavy Pistol',
            dmg: '3D6',
            ammo: '8 (H Pistol)',
            rof: 2,
            notes: 'Concealable self-defense sidearm (p.98 Fitted for the Future).'
          }
        ],
        armor: { head: lightArmorjack(), body: lightArmorjack(), shield: noArmor() },
        ammo: [{ id: `ammo_${uid}_1`, type: 'Basic H Pistol Ammo', qty: 50 }],
        gear: [
          { id: `gear_${uid}_1`, item: 'Agent', notes: 'Personal AI smartphone / live feed uploader (p.103)' },
          { id: `gear_${uid}_2`, item: 'Audio Recorder', notes: 'Directional mic & digital field recorder (p.103)' },
          { id: `gear_${uid}_3`, item: 'Video Camera', notes: 'Low-light HD field camera / memory chip recorder (p.103)' },
          { id: `gear_${uid}_4`, item: 'Scrambler / Descrambler', notes: 'Encrypts transmissions & secures tip lines (p.103)' },
          { id: `gear_${uid}_5`, item: 'Disposable Cell Phone', notes: 'Anonymous burner comms for confidential sources (p.103)' },
          { id: `gear_${uid}_6`, item: 'Flashlight', notes: '100m investigation light (p.103)' },
          { id: `gear_${uid}_7`, item: 'Carryall', notes: 'Press satchel & camera bag (p.103)' }
        ],
        fashion: 'Generic Chic / Businesswear: Field Trenchcoat, Casual Slacks & Tinted Eyewear (p.103)'
      };

    case 'exec':
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Very Heavy Pistol',
            dmg: '4D6',
            ammo: '8 (VH Pistol)',
            rof: 1,
            notes: 'Executive personal defense sidearm (p.98 Fitted for the Future).'
          }
        ],
        armor: { head: noArmor(), body: lightArmorjack(), shield: noArmor() },
        ammo: [{ id: `ammo_${uid}_1`, type: 'Basic VH Pistol Ammo', qty: 50 }],
        gear: [
          { id: `gear_${uid}_1`, item: 'Agent', notes: 'Corporate-grade personal AI smartphone (p.103)' },
          { id: `gear_${uid}_2`, item: 'Radio Communicator', notes: '1-mile encrypted corporate earpiece (p.103)' },
          { id: `gear_${uid}_3`, item: 'Scrambler / Descrambler', notes: 'Secure line encryption unit (p.103)' },
          { id: `gear_${uid}_4`, item: 'Computer', notes: 'Encrypted executive workstation terminal (p.103)' },
          { id: `gear_${uid}_5`, item: 'Carryall', notes: 'Executive briefcase / carryall (p.103)' }
        ],
        fashion: 'Businesswear: Tailored Corporate Suit, Dress Coat, Designer Mirrorshades & Dress Shoes (p.103)'
      };

    case 'lawman':
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Assault Rifle',
            dmg: '5D6',
            ammo: '25 (Rifle)',
            rof: 1,
            notes: 'Patrol issue rifle, Autofire capable (p.98).'
          },
          {
            id: `wpn_${uid}_2`,
            name: 'Heavy Pistol',
            dmg: '3D6',
            ammo: '8 (H Pistol)',
            rof: 2,
            notes: 'Standard duty sidearm (p.98).'
          }
        ],
        armor: { head: lightArmorjack(), body: lightArmorjack(), shield: noArmor() },
        ammo: [
          { id: `ammo_${uid}_1`, type: 'Basic Rifle Ammo', qty: 100 },
          { id: `ammo_${uid}_2`, type: 'Basic H Pistol Ammo', qty: 50 }
        ],
        gear: [
          { id: `gear_${uid}_1`, item: 'Agent', notes: 'Encrypted badge/dispatch smartphone (p.103)' },
          { id: `gear_${uid}_2`, item: 'Radio Communicator', notes: '1-mile precinct tactical radio earpiece (p.103)' },
          { id: `gear_${uid}_3`, item: 'Handcuffs x2', notes: 'Heavy steel restraint cuffs (DV15 Contortionist) (p.103)' },
          { id: `gear_${uid}_4`, item: 'Flashlight', notes: 'Heavy-duty patrol flashlight (p.103)' },
          { id: `gear_${uid}_5`, item: 'Homing Tracer', notes: 'Tracking beacon & handheld receiver (p.103)' },
          { id: `gear_${uid}_6`, item: 'Road Flare x4', notes: 'Perimeter & traffic hazard flares (p.103)' }
        ],
        fashion: 'Businesswear / Generic Chic: Patrol Coat, Utility Belt & Steel-Toe Duty Boots (p.103)'
      };

    case 'fixer':
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Heavy Pistol',
            dmg: '3D6',
            ammo: '8 (H Pistol)',
            rof: 2,
            notes: 'Concealable Night Market street iron (p.98 Fitted for the Future).'
          },
          {
            id: `wpn_${uid}_2`,
            name: 'Light Melee Weapon',
            dmg: '1D6',
            ammo: '—',
            rof: 2,
            notes: 'Concealable blade; ignores half Armor SP (p.98).'
          }
        ],
        armor: { head: lightArmorjack(), body: lightArmorjack(), shield: noArmor() },
        ammo: [{ id: `ammo_${uid}_1`, type: 'Basic H Pistol Ammo', qty: 50 }],
        gear: [
          { id: `gear_${uid}_1`, item: 'Agent', notes: 'Personal AI smartphone / Midnight Market contact hub (p.103)' },
          { id: `gear_${uid}_2`, item: 'Disposable Cell Phone x2', notes: 'Untraceable dealmaker burner phones (p.103)' },
          { id: `gear_${uid}_3`, item: 'Bug Detector', notes: 'Detects hidden listening/tracking bugs within 2m (p.103)' },
          { id: `gear_${uid}_4`, item: 'Computer', notes: 'Inventory ledger & encrypted trade terminal (p.103)' },
          { id: `gear_${uid}_5`, item: 'Carryall', notes: 'Discrete cargo/goods duffel (p.103)' }
        ],
        fashion: 'Urban Flash / Businesswear: High-Style Coat, Mirrorshades & Street Footwear (p.103)'
      };

    case 'nomad':
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Heavy Pistol',
            dmg: '3D6',
            ammo: '8 (H Pistol)',
            rof: 2,
            notes: 'Reliable Badlands sidearm (p.98 Fitted for the Future).'
          },
          {
            id: `wpn_${uid}_2`,
            name: 'Heavy Melee Weapon',
            dmg: '3D6',
            ammo: '—',
            rof: 2,
            notes: 'Crowbar / heavy road blade; ignores half Armor SP (p.98).'
          }
        ],
        armor: { head: lightArmorjack(), body: lightArmorjack(), shield: noArmor() },
        ammo: [{ id: `ammo_${uid}_1`, type: 'Basic H Pistol Ammo', qty: 50 }],
        gear: [
          { id: `gear_${uid}_1`, item: 'Agent', notes: 'Personal AI smartphone / convoy tracker (p.103)' },
          { id: `gear_${uid}_2`, item: 'Radio Communicator x2', notes: 'Off-grid 1-mile convoy comms pair (p.103)' },
          { id: `gear_${uid}_3`, item: 'Inflatable Bed & Sleeping Bag', notes: 'Badlands road camp bedding (p.103)' },
          { id: `gear_${uid}_4`, item: 'Rope (60m)', notes: 'Heavy-duty utility & tow line (p.103)' },
          { id: `gear_${uid}_5`, item: 'Flashlight', notes: '100m rugged camp beam (p.103)' },
          { id: `gear_${uid}_6`, item: 'Duct Tape x4', notes: 'Road repair & emergency patch rolls (p.103)' },
          { id: `gear_${uid}_7`, item: 'Carryall', notes: 'Dust-sealed nomad travel pack (p.103)' }
        ],
        fashion: 'Nomad Leathers: Weathered Leather Jacket, Dust Scarf, Reinforced Denim & Riding Boots (p.103)'
      };

    default:
      return {
        weapons: [
          {
            id: `wpn_${uid}_1`,
            name: 'Heavy Pistol',
            dmg: '3D6',
            ammo: '8 (H Pistol)',
            rof: 2,
            notes: 'Standard street sidearm (p.98 Fitted for the Future).'
          }
        ],
        armor: { head: lightArmorjack(), body: lightArmorjack(), shield: noArmor() },
        ammo: [{ id: `ammo_${uid}_1`, type: 'Basic H Pistol Ammo', qty: 50 }],
        gear: [
          { id: `gear_${uid}_1`, item: 'Agent', notes: 'Personal AI smartphone / terminal (p.103)' },
          { id: `gear_${uid}_2`, item: 'Carryall', notes: 'Rip-proof nylon gear bag (p.103)' },
          { id: `gear_${uid}_3`, item: 'Flashlight', notes: '100m beam for 10 hrs/charge (p.103)' }
        ],
        fashion: 'Generic Chic: Street Jacket, Practical Trousers & Boots (p.103)'
      };
  }
};

export const DEFAULT_CHARACTER: CompleteCharacter = {
  id: 'character_new',
  lastModified: new Date().toISOString(),
  profile: {
    name: '',
    handle: '',
    role: '',
    roleAbility: '',
    roleAbilityRank: 0,
    portraitUrl: '',
    notes: ''
  },
  stats: {
    INT: 0,
    REF: 0,
    DEX: 0,
    TECH: 0,
    COOL: 0,
    WILL: 0,
    LUCK: 0,
    MOVE: 0,
    BODY: 0,
    EMP: 0,
    currentLuck: 0,
    maxHp: 0,
    currentHp: 0,
    seriouslyWounded: 0,
    deathSave: 0,
    humanity: 0,
    maxHumanity: 0,
    criticalInjuries: '',
    addictions: ''
  },
  skills: INITIAL_SKILLS.map(s => ({ ...s, level: 0 })),
  weapons: [],
  armor: {
    head: { name: '', sp: 0, penalty: 0 },
    body: { name: '', sp: 0, penalty: 0 },
    shield: { name: '', sp: 0 }
  },
  lifepath: {
    culturalOrigins: '',
    personality: '',
    clothingStyle: '',
    hairstyle: '',
    valueMost: '',
    feelingsAboutPeople: '',
    mostValuedPerson: '',
    mostValuedPossession: '',
    familyBackground: '',
    childhoodEnvironment: '',
    familyCrisis: '',
    lifeGoals: '',
    friends: [],
    tragicLoveAffairs: [],
    enemies: [],
    roleSpecificLifepath: '',
    aliases: '',
    improvementPoints: 0,
    reputation: 0,
    reputationEvents: ''
  },
  cyberware: createEmptyCyberware(),
  inventory: {
    gear: [],
    ammo: [],
    cash: 1000,
    fashion: '',
    housingLocation: '',
    housingRent: '',
    lifestyle: ''
  }
};

// ==========================================
// SUB-SKILL SPECIALTY PRESETS
// ==========================================
export const SUB_SKILL_PRESETS = {
  language: [
    'Japanese', 'Spanish', 'Cantonese', 'Mandarin', 'Russian',
    'French', 'German', 'Korean', 'Italian', 'Arabic', 'Portuguese', 'Tagalog'
  ],
  local_expert: [
    'Watson', 'Heywood', 'City Center', 'Westbrook', 'Pacifica',
    'Santo Domingo', 'Night City Suburbs', 'Badlands', 'South Night City'
  ],
  science: [
    'Chemistry', 'Biology', 'Physics', 'Cybernetics', 'Mathematics',
    'Geology', 'Metallurgy', 'Neuroscience', 'Zoology', 'Nanotechnology'
  ],
  play_instrument: [
    'Electric Guitar', 'Bass Guitar', 'Synthesizer / Keyboards',
    'Drums', 'Vocals', 'Saxophone', 'Violin', 'DJ Turntables'
  ]
};

// ==========================================
// STREETRAT STAT TABLES (Cyberpunk RED Core Book, pp. 54-73)
// 1d10 Roll (1-10) per Role -> Core Stats
// ==========================================
export const STREETRAT_STAT_TABLES: Record<string, { INT: number; REF: number; DEX: number; TECH: number; COOL: number; WILL: number; LUCK: number; MOVE: number; BODY: number; EMP: number }[]> = {
  solo: [
    { INT: 6, REF: 7, DEX: 7, TECH: 3, COOL: 8, WILL: 6, LUCK: 5, MOVE: 5, BODY: 7, EMP: 4 },
    { INT: 4, REF: 8, DEX: 8, TECH: 4, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 4 },
    { INT: 5, REF: 8, DEX: 7, TECH: 4, COOL: 6, WILL: 6, LUCK: 6, MOVE: 6, BODY: 6, EMP: 4 },
    { INT: 5, REF: 7, DEX: 8, TECH: 4, COOL: 6, WILL: 6, LUCK: 6, MOVE: 6, BODY: 6, EMP: 4 },
    { INT: 6, REF: 8, DEX: 7, TECH: 4, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 4 },
    { INT: 6, REF: 8, DEX: 8, TECH: 4, COOL: 5, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 4 },
    { INT: 5, REF: 8, DEX: 8, TECH: 4, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 4 },
    { INT: 5, REF: 8, DEX: 7, TECH: 4, COOL: 7, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 4 },
    { INT: 6, REF: 8, DEX: 8, TECH: 4, COOL: 6, WILL: 6, LUCK: 5, MOVE: 5, BODY: 6, EMP: 4 },
    { INT: 5, REF: 8, DEX: 8, TECH: 4, COOL: 6, WILL: 6, LUCK: 6, MOVE: 5, BODY: 6, EMP: 4 }
  ],
  netrunner: [
    { INT: 7, REF: 5, DEX: 8, TECH: 7, COOL: 7, WILL: 4, LUCK: 8, MOVE: 7, BODY: 3, EMP: 4 },
    { INT: 8, REF: 6, DEX: 7, TECH: 7, COOL: 6, WILL: 4, LUCK: 7, MOVE: 6, BODY: 4, EMP: 4 },
    { INT: 7, REF: 6, DEX: 7, TECH: 7, COOL: 6, WILL: 5, LUCK: 7, MOVE: 6, BODY: 4, EMP: 4 },
    { INT: 8, REF: 5, DEX: 7, TECH: 7, COOL: 6, WILL: 5, LUCK: 7, MOVE: 6, BODY: 4, EMP: 4 },
    { INT: 7, REF: 6, DEX: 7, TECH: 8, COOL: 6, WILL: 4, LUCK: 7, MOVE: 6, BODY: 4, EMP: 4 },
    { INT: 7, REF: 6, DEX: 8, TECH: 7, COOL: 6, WILL: 4, LUCK: 7, MOVE: 6, BODY: 4, EMP: 4 },
    { INT: 8, REF: 6, DEX: 7, TECH: 7, COOL: 6, WILL: 4, LUCK: 8, MOVE: 6, BODY: 4, EMP: 4 },
    { INT: 7, REF: 6, DEX: 7, TECH: 7, COOL: 7, WILL: 4, LUCK: 7, MOVE: 6, BODY: 4, EMP: 4 },
    { INT: 8, REF: 6, DEX: 7, TECH: 7, COOL: 6, WILL: 5, LUCK: 7, MOVE: 6, BODY: 4, EMP: 4 },
    { INT: 7, REF: 6, DEX: 7, TECH: 8, COOL: 6, WILL: 5, LUCK: 7, MOVE: 6, BODY: 4, EMP: 4 }
  ],
  tech: [
    { INT: 6, REF: 7, DEX: 7, TECH: 8, COOL: 4, WILL: 4, LUCK: 5, MOVE: 5, BODY: 7, EMP: 6 },
    { INT: 7, REF: 6, DEX: 6, TECH: 7, COOL: 5, WILL: 3, LUCK: 7, MOVE: 7, BODY: 5, EMP: 5 },
    { INT: 8, REF: 6, DEX: 5, TECH: 7, COOL: 5, WILL: 4, LUCK: 7, MOVE: 7, BODY: 5, EMP: 7 },
    { INT: 7, REF: 8, DEX: 7, TECH: 8, COOL: 4, WILL: 4, LUCK: 6, MOVE: 5, BODY: 6, EMP: 7 },
    { INT: 6, REF: 6, DEX: 7, TECH: 6, COOL: 4, WILL: 3, LUCK: 7, MOVE: 7, BODY: 6, EMP: 6 },
    { INT: 8, REF: 7, DEX: 5, TECH: 6, COOL: 3, WILL: 3, LUCK: 7, MOVE: 6, BODY: 6, EMP: 7 },
    { INT: 8, REF: 6, DEX: 7, TECH: 8, COOL: 4, WILL: 4, LUCK: 7, MOVE: 6, BODY: 7, EMP: 6 },
    { INT: 8, REF: 8, DEX: 7, TECH: 8, COOL: 5, WILL: 4, LUCK: 6, MOVE: 5, BODY: 6, EMP: 6 },
    { INT: 6, REF: 6, DEX: 7, TECH: 8, COOL: 3, WILL: 3, LUCK: 5, MOVE: 7, BODY: 7, EMP: 7 },
    { INT: 8, REF: 8, DEX: 5, TECH: 6, COOL: 4, WILL: 4, LUCK: 6, MOVE: 5, BODY: 6, EMP: 6 }
  ],
  medtech: [
    { INT: 7, REF: 5, DEX: 6, TECH: 7, COOL: 5, WILL: 3, LUCK: 8, MOVE: 5, BODY: 5, EMP: 7 },
    { INT: 6, REF: 7, DEX: 7, TECH: 7, COOL: 4, WILL: 4, LUCK: 6, MOVE: 7, BODY: 7, EMP: 7 },
    { INT: 6, REF: 5, DEX: 5, TECH: 8, COOL: 5, WILL: 3, LUCK: 8, MOVE: 5, BODY: 7, EMP: 8 },
    { INT: 8, REF: 7, DEX: 6, TECH: 8, COOL: 3, WILL: 5, LUCK: 6, MOVE: 6, BODY: 5, EMP: 7 },
    { INT: 6, REF: 7, DEX: 5, TECH: 7, COOL: 5, WILL: 5, LUCK: 8, MOVE: 7, BODY: 6, EMP: 8 },
    { INT: 8, REF: 5, DEX: 5, TECH: 8, COOL: 5, WILL: 5, LUCK: 6, MOVE: 6, BODY: 5, EMP: 6 },
    { INT: 8, REF: 6, DEX: 5, TECH: 8, COOL: 5, WILL: 4, LUCK: 8, MOVE: 5, BODY: 7, EMP: 7 },
    { INT: 6, REF: 5, DEX: 7, TECH: 7, COOL: 3, WILL: 5, LUCK: 8, MOVE: 5, BODY: 5, EMP: 8 },
    { INT: 6, REF: 6, DEX: 7, TECH: 7, COOL: 5, WILL: 4, LUCK: 6, MOVE: 6, BODY: 5, EMP: 6 },
    { INT: 8, REF: 7, DEX: 6, TECH: 6, COOL: 3, WILL: 4, LUCK: 8, MOVE: 7, BODY: 6, EMP: 7 }
  ],
  rockerboy: [
    { INT: 7, REF: 6, DEX: 6, TECH: 5, COOL: 6, WILL: 8, LUCK: 7, MOVE: 7, BODY: 3, EMP: 8 },
    { INT: 3, REF: 7, DEX: 7, TECH: 7, COOL: 7, WILL: 6, LUCK: 7, MOVE: 7, BODY: 5, EMP: 8 },
    { INT: 4, REF: 5, DEX: 7, TECH: 7, COOL: 6, WILL: 6, LUCK: 7, MOVE: 7, BODY: 5, EMP: 8 },
    { INT: 4, REF: 5, DEX: 7, TECH: 7, COOL: 6, WILL: 8, LUCK: 7, MOVE: 6, BODY: 3, EMP: 8 },
    { INT: 3, REF: 7, DEX: 7, TECH: 7, COOL: 6, WILL: 8, LUCK: 6, MOVE: 5, BODY: 4, EMP: 7 },
    { INT: 5, REF: 6, DEX: 7, TECH: 5, COOL: 7, WILL: 8, LUCK: 5, MOVE: 7, BODY: 3, EMP: 7 },
    { INT: 5, REF: 6, DEX: 6, TECH: 7, COOL: 7, WILL: 8, LUCK: 7, MOVE: 6, BODY: 3, EMP: 6 },
    { INT: 5, REF: 7, DEX: 7, TECH: 5, COOL: 6, WILL: 6, LUCK: 6, MOVE: 6, BODY: 4, EMP: 8 },
    { INT: 3, REF: 5, DEX: 5, TECH: 6, COOL: 7, WILL: 8, LUCK: 7, MOVE: 5, BODY: 5, EMP: 7 },
    { INT: 4, REF: 5, DEX: 6, TECH: 5, COOL: 8, WILL: 8, LUCK: 7, MOVE: 6, BODY: 4, EMP: 7 }
  ],
  media: [
    { INT: 6, REF: 6, DEX: 5, TECH: 5, COOL: 8, WILL: 7, LUCK: 5, MOVE: 7, BODY: 5, EMP: 7 },
    { INT: 8, REF: 7, DEX: 7, TECH: 3, COOL: 6, WILL: 6, LUCK: 6, MOVE: 5, BODY: 6, EMP: 8 },
    { INT: 6, REF: 7, DEX: 7, TECH: 5, COOL: 6, WILL: 8, LUCK: 5, MOVE: 5, BODY: 5, EMP: 6 },
    { INT: 7, REF: 6, DEX: 6, TECH: 5, COOL: 8, WILL: 6, LUCK: 5, MOVE: 7, BODY: 6, EMP: 6 },
    { INT: 6, REF: 8, DEX: 5, TECH: 5, COOL: 8, WILL: 5, LUCK: 5, MOVE: 6, BODY: 6, EMP: 5 },
    { INT: 7, REF: 8, DEX: 6, TECH: 5, COOL: 8, WILL: 5, LUCK: 4, MOVE: 8, BODY: 5, EMP: 7 },
    { INT: 8, REF: 6, DEX: 5, TECH: 8, COOL: 5, WILL: 4, LUCK: 8, MOVE: 5, BODY: 7, EMP: 7 },
    { INT: 8, REF: 6, DEX: 5, TECH: 7, COOL: 7, WILL: 3, LUCK: 5, MOVE: 8, BODY: 5, EMP: 5 },
    { INT: 6, REF: 6, DEX: 7, TECH: 7, COOL: 5, WILL: 4, LUCK: 6, MOVE: 6, BODY: 5, EMP: 6 },
    { INT: 8, REF: 7, DEX: 6, TECH: 6, COOL: 3, WILL: 4, LUCK: 8, MOVE: 7, BODY: 6, EMP: 7 }
  ],
  exec: [
    { INT: 7, REF: 6, DEX: 6, TECH: 5, COOL: 7, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 6, REF: 7, DEX: 6, TECH: 5, COOL: 7, WILL: 7, LUCK: 5, MOVE: 6, BODY: 6, EMP: 5 },
    { INT: 8, REF: 6, DEX: 6, TECH: 5, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 7, REF: 7, DEX: 6, TECH: 4, COOL: 7, WILL: 6, LUCK: 5, MOVE: 7, BODY: 5, EMP: 6 },
    { INT: 7, REF: 6, DEX: 7, TECH: 5, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 6, REF: 7, DEX: 7, TECH: 4, COOL: 7, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 7, REF: 6, DEX: 6, TECH: 6, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 8, REF: 6, DEX: 5, TECH: 5, COOL: 7, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 6, REF: 7, DEX: 6, TECH: 5, COOL: 7, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 7, REF: 7, DEX: 6, TECH: 5, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 }
  ],
  lawman: [
    { INT: 6, REF: 7, DEX: 6, TECH: 5, COOL: 6, WILL: 7, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 6, REF: 7, DEX: 7, TECH: 4, COOL: 6, WILL: 7, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 7, REF: 7, DEX: 6, TECH: 5, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 6, REF: 8, DEX: 6, TECH: 5, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 6, REF: 7, DEX: 6, TECH: 5, COOL: 7, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 7, REF: 7, DEX: 6, TECH: 5, COOL: 6, WILL: 7, LUCK: 5, MOVE: 6, BODY: 6, EMP: 5 },
    { INT: 6, REF: 7, DEX: 7, TECH: 5, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 7, REF: 6, DEX: 6, TECH: 5, COOL: 7, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 6, REF: 7, DEX: 6, TECH: 5, COOL: 6, WILL: 7, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 },
    { INT: 7, REF: 7, DEX: 6, TECH: 5, COOL: 6, WILL: 6, LUCK: 5, MOVE: 6, BODY: 6, EMP: 6 }
  ],
  fixer: [
    { INT: 6, REF: 6, DEX: 6, TECH: 5, COOL: 8, WILL: 6, LUCK: 5, MOVE: 6, BODY: 5, EMP: 7 },
    { INT: 7, REF: 6, DEX: 6, TECH: 5, COOL: 8, WILL: 6, LUCK: 5, MOVE: 6, BODY: 5, EMP: 6 },
    { INT: 6, REF: 7, DEX: 6, TECH: 5, COOL: 8, WILL: 5, LUCK: 5, MOVE: 6, BODY: 5, EMP: 7 },
    { INT: 7, REF: 6, DEX: 6, TECH: 5, COOL: 8, WILL: 5, LUCK: 5, MOVE: 6, BODY: 5, EMP: 7 },
    { INT: 6, REF: 6, DEX: 7, TECH: 5, COOL: 8, WILL: 5, LUCK: 5, MOVE: 6, BODY: 5, EMP: 7 },
    { INT: 6, REF: 6, DEX: 6, TECH: 6, COOL: 8, WILL: 5, LUCK: 5, MOVE: 6, BODY: 5, EMP: 7 },
    { INT: 7, REF: 6, DEX: 6, TECH: 5, COOL: 8, WILL: 6, LUCK: 5, MOVE: 6, BODY: 5, EMP: 6 },
    { INT: 6, REF: 7, DEX: 6, TECH: 5, COOL: 8, WILL: 6, LUCK: 5, MOVE: 6, BODY: 5, EMP: 6 },
    { INT: 7, REF: 6, DEX: 6, TECH: 5, COOL: 8, WILL: 5, LUCK: 5, MOVE: 6, BODY: 5, EMP: 7 },
    { INT: 6, REF: 6, DEX: 7, TECH: 5, COOL: 8, WILL: 6, LUCK: 5, MOVE: 6, BODY: 5, EMP: 6 }
  ],
  nomad: [
    { INT: 6, REF: 7, DEX: 7, TECH: 5, COOL: 5, WILL: 6, LUCK: 5, MOVE: 8, BODY: 6, EMP: 5 },
    { INT: 6, REF: 8, DEX: 6, TECH: 5, COOL: 5, WILL: 6, LUCK: 5, MOVE: 8, BODY: 6, EMP: 5 },
    { INT: 6, REF: 7, DEX: 7, TECH: 5, COOL: 6, WILL: 5, LUCK: 5, MOVE: 8, BODY: 6, EMP: 5 },
    { INT: 6, REF: 7, DEX: 7, TECH: 5, COOL: 5, WILL: 6, LUCK: 5, MOVE: 8, BODY: 6, EMP: 5 },
    { INT: 6, REF: 8, DEX: 6, TECH: 5, COOL: 6, WILL: 5, LUCK: 5, MOVE: 8, BODY: 6, EMP: 5 },
    { INT: 6, REF: 7, DEX: 7, TECH: 6, COOL: 5, WILL: 5, LUCK: 5, MOVE: 8, BODY: 6, EMP: 5 },
    { INT: 6, REF: 8, DEX: 7, TECH: 5, COOL: 5, WILL: 5, LUCK: 5, MOVE: 8, BODY: 6, EMP: 5 },
    { INT: 6, REF: 7, DEX: 7, TECH: 5, COOL: 6, WILL: 6, LUCK: 5, MOVE: 7, BODY: 6, EMP: 5 },
    { INT: 6, REF: 8, DEX: 6, TECH: 5, COOL: 5, WILL: 6, LUCK: 5, MOVE: 8, BODY: 6, EMP: 5 },
    { INT: 6, REF: 7, DEX: 7, TECH: 5, COOL: 5, WILL: 6, LUCK: 5, MOVE: 8, BODY: 6, EMP: 5 }
  ]
};

// ==========================================
// STREETRAT SKILL PACKAGES (86 Skill Points each)
// ==========================================
export const STREETRAT_SKILL_PACKAGES: Record<string, Record<string, number>> = {
  solo: {
    athletics: 2, brawling: 2, concentration: 2, conversation: 2, education: 2,
    evasion: 6, first_aid: 6, human_perception: 2, lang_streetslang: 2,
    local_expert_home: 2, perception: 6, persuasion: 2, stealth: 2,
    autofire: 6, handgun: 6, interrogation: 6, melee_weapon: 6,
    resist_torture_drugs: 6, shoulder_arms: 6, tactics: 6
  },
  netrunner: {
    athletics: 2, brawling: 2, concentration: 2, conceal_reveal: 6, conversation: 2,
    cryptography: 6, cybertech: 6, education: 2, evasion: 6, first_aid: 2,
    handgun: 6, human_perception: 2, lang_streetslang: 2, library_search: 2,
    local_expert_home: 2, perception: 6, persuasion: 2, stealth: 6,
    electronics_sec_tech: 6
  },
  tech: {
    athletics: 2, basic_tech: 6, brawling: 2, concentration: 2, conversation: 2,
    cybertech: 6, education: 2, electronics_sec_tech: 6, evasion: 2, first_aid: 6,
    handgun: 6, human_perception: 2, land_vehicle_tech: 2, lang_streetslang: 2,
    library_search: 2, local_expert_home: 2, perception: 2, persuasion: 2,
    science: 6, stealth: 2, weaponstech: 6
  },
  medtech: {
    athletics: 2, brawling: 2, concentration: 6, conversation: 2, cybertech: 6,
    deduction: 4, education: 6, evasion: 6, first_aid: 2, handgun: 6,
    human_perception: 2, lang_streetslang: 2, local_expert_home: 2,
    paramedic: 6, perception: 6, persuasion: 2, resist_torture_drugs: 4,
    science: 6, stealth: 2
  },
  rockerboy: {
    athletics: 2, brawling: 6, composition: 6, concentration: 2, conversation: 2,
    education: 2, evasion: 6, first_aid: 6, handgun: 6, human_perception: 6,
    lang_streetslang: 2, local_expert_home: 4, melee_weapon: 6, perception: 2,
    persuasion: 6, play_instrument: 6, resist_torture_drugs: 4, stealth: 2
  },
  media: {
    athletics: 2, brawling: 2, concentration: 2, conversation: 6, deduction: 6,
    education: 2, evasion: 6, first_aid: 2, handgun: 6, human_perception: 6,
    lang_streetslang: 2, library_search: 6, local_expert_home: 2, perception: 6,
    persuasion: 6, photography_film: 6, resist_torture_drugs: 6, stealth: 2,
    streetwise: 6
  },
  exec: {
    athletics: 2, brawling: 2, bureaucracy: 6, business: 6, composition: 2,
    concentration: 2, conversation: 2, criminology: 4, deduction: 6, education: 6,
    evasion: 6, first_aid: 2, handgun: 6, human_perception: 6, lang_streetslang: 2,
    local_expert_home: 2, perception: 4, persuasion: 6, stealth: 2, tactics: 6
  },
  lawman: {
    athletics: 2, brawling: 6, concentration: 4, conversation: 2, criminology: 6,
    deduction: 6, education: 2, evasion: 6, first_aid: 2, handgun: 6,
    human_perception: 2, interrogation: 6, lang_streetslang: 2, local_expert_home: 2,
    perception: 4, persuasion: 2, resist_torture_drugs: 6, shoulder_arms: 6,
    stealth: 2, tracking: 6
  },
  fixer: {
    athletics: 2, brawling: 2, bribery: 6, business: 6, conceal_reveal: 6,
    concentration: 2, conversation: 6, education: 2, evasion: 6, first_aid: 2,
    forgery: 6, handgun: 6, human_perception: 6, lang_streetslang: 2,
    local_expert_home: 2, perception: 4, persuasion: 6, stealth: 2,
    streetwise: 6, trading: 6
  },
  nomad: {
    animal_handling: 4, athletics: 2, brawling: 6, concentration: 2, conversation: 2,
    drive_land_vehicle: 6, education: 2, evasion: 6, first_aid: 6, handgun: 6,
    human_perception: 2, lang_streetslang: 2, local_expert_home: 2, melee_weapon: 6,
    perception: 4, persuasion: 4, resist_torture_drugs: 4, stealth: 4,
    tracking: 4, land_vehicle_tech: 6, wilderness_survival: 6
  }
};

// ==========================================
// CHARACTER BUILDER ENGINES (Streetrat & Edgerunner)
// ==========================================
export const calculateDerivedStats = (core: { INT: number; REF: number; DEX: number; TECH: number; COOL: number; WILL: number; LUCK: number; MOVE: number; BODY: number; EMP: number }) => {
  const maxHp = 10 + 5 * Math.ceil((core.BODY + core.WILL) / 2);
  const humanity = core.EMP * 10;
  return {
    ...core,
    currentHp: maxHp,
    maxHp,
    seriouslyWounded: Math.ceil(maxHp / 2),
    deathSave: core.BODY,
    humanity,
    maxHumanity: humanity,
    currentLuck: core.LUCK,
    criticalInjuries: '',
    addictions: ''
  };
};

export const rollStreetratCharacter = (roleName?: string, culturalOrigin?: string) => {
  const normRole = (roleName || 'Solo').toLowerCase().trim();
  const matchedRole = CYBERPUNK_ROLES.find(r => r.name.toLowerCase() === normRole) || CYBERPUNK_ROLES[0];
  const roleKey = matchedRole.id.toLowerCase();

  const statTable = STREETRAT_STAT_TABLES[roleKey] || STREETRAT_STAT_TABLES.solo;
  const rollIndex = Math.floor(Math.random() * 10); // 0-9 (representing 1-10 roll)
  const rolledStats = statTable[rollIndex];
  const fullStats = calculateDerivedStats(rolledStats);

  const skillPackage = STREETRAT_SKILL_PACKAGES[roleKey] || STREETRAT_SKILL_PACKAGES.solo;

  // Clone initial skills and apply package
  const skills: SkillEntry[] = INITIAL_SKILLS.map(s => {
    const level = skillPackage[s.id] !== undefined ? skillPackage[s.id] : 0;
    return { ...s, level };
  });

  // Add the 4 cultural language points specified by CP Red rules
  const culturalLangName = culturalOrigin || 'Native Language';
  skills.push({
    id: `lang_cultural_${Date.now()}`,
    name: `Language (${culturalLangName})`,
    stat: 'INT',
    level: 4,
    category: 'Education',
    isCustom: true
  });

  const loadout = getStartingLoadoutForRole(roleKey);

  return {
    roll: rollIndex + 1,
    role: matchedRole.name,
    roleAbility: matchedRole.ability,
    roleAbilityRank: 4,
    stats: fullStats,
    skills,
    weapons: loadout.weapons,
    armor: loadout.armor,
    gear: loadout.gear,
    ammo: loadout.ammo,
    fashion: loadout.fashion,
    cyberware: getStartingCyberwareForRole(roleKey),
    cash: 500
  };
};

export const rollEdgerunnerCharacter = (roleName?: string, culturalOrigin?: string) => {
  const normRole = (roleName || 'Solo').toLowerCase().trim();
  const matchedRole = CYBERPUNK_ROLES.find(r => r.name.toLowerCase() === normRole) || CYBERPUNK_ROLES[0];
  const roleKey = matchedRole.id.toLowerCase();

  // Edgerunner rolls 1d10 on stat table
  const statTable = STREETRAT_STAT_TABLES[roleKey] || STREETRAT_STAT_TABLES.solo;
  const rollIndex = Math.floor(Math.random() * 10);
  const rolledStats = statTable[rollIndex];
  const fullStats = calculateDerivedStats(rolledStats);

  // Edgerunner fast-build: starts from role package and randomizes levels (2-6) around the 86 point budget
  const skillPackage = STREETRAT_SKILL_PACKAGES[roleKey] || STREETRAT_SKILL_PACKAGES.solo;
  const skillIds = Object.keys(skillPackage);

  // Mandatory basic skills always get at least 2
  const mandatoryBasic = ['athletics', 'brawling', 'concentration', 'conversation', 'education', 'evasion', 'first_aid', 'human_perception', 'lang_streetslang', 'local_expert_home', 'perception', 'persuasion', 'stealth'];

  const allocated: Record<string, number> = {};
  skillIds.forEach(id => {
    allocated[id] = mandatoryBasic.includes(id) ? 2 : 1;
  });

  let pointsRemaining = 86 - 4 - Object.values(allocated).reduce((a, b) => a + b, 0); // 4 reserved for cultural language

  // Randomly distribute remaining points up to max 6
  let attempts = 0;
  while (pointsRemaining > 0 && attempts < 500) {
    attempts++;
    const randomId = skillIds[Math.floor(Math.random() * skillIds.length)];
    if ((allocated[randomId] || 0) < 6) {
      allocated[randomId] = (allocated[randomId] || 0) + 1;
      pointsRemaining--;
    }
  }

  const skills: SkillEntry[] = INITIAL_SKILLS.map(s => {
    const level = allocated[s.id] !== undefined ? allocated[s.id] : 0;
    return { ...s, level };
  });

  // Cultural language
  const culturalLangName = culturalOrigin || 'Native Language';
  skills.push({
    id: `lang_cultural_${Date.now()}`,
    name: `Language (${culturalLangName})`,
    stat: 'INT',
    level: 4,
    category: 'Education',
    isCustom: true
  });

  const loadout = getStartingLoadoutForRole(roleKey);

  return {
    roll: rollIndex + 1,
    role: matchedRole.name,
    roleAbility: matchedRole.ability,
    roleAbilityRank: 4,
    stats: fullStats,
    skills,
    weapons: loadout.weapons,
    armor: loadout.armor,
    gear: loadout.gear,
    ammo: loadout.ammo,
    fashion: loadout.fashion,
    cyberware: getStartingCyberwareForRole(roleKey),
    cash: 500
  };
};
