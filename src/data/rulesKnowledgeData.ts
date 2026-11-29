export interface DifficultyValueEntry {
  dv: number;
  label: string;
  description: string;
  example: string;
}

export const DIFFICULTY_VALUES_TABLE: DifficultyValueEntry[] = [
  { dv: 9, label: 'Simple', description: 'Tasks that anyone can accomplish with minimal focus.', example: 'Driving down an empty street, opening a basic door latch, finding a popular club in City Center.' },
  { dv: 13, label: 'Everyday', description: 'Standard tasks where trained people succeed most of the time.', example: 'First aid on a minor wound, hotwiring a consumer sedan, picking a cheap padlock.' },
  { dv: 15, label: 'Difficult', description: 'Challenging tasks requiring professional skill and concentration.', example: 'Fixing an engine under hostile fire, bypassing an electronic keycard reader, spotting a hidden sniper.' },
  { dv: 17, label: 'Professional', description: 'Feats performed by seasoned specialists at peak form.', example: 'Field surgery to stop arterial bleeding, cracking a secure corporate terminal, extreme vehicle stunt.' },
  { dv: 21, label: 'Heroic', description: 'Legendary feats that make local news and street legends.', example: 'Sniping an AV pilot through cockpit glass in a dust storm, outrunning an NCPD interceptor.' },
  { dv: 24, label: 'Incredible', description: 'Near-miraculous feats pushed to the outer limits of human capability.', example: 'Disarming a dirty nuclear device with 10 seconds on the timer, hacking an Arasaka black ICE node blind.' },
  { dv: 29, label: 'Legendary', description: 'Feats whispered in the Afterlife for decades.', example: 'Dodging a point-blank railgun blast, single-handedly overriding a military sub-orbital command station.' }
];

export interface CoreStatGuide {
  stat: string;
  fullName: string;
  description: string;
  usedFor: string;
}

export const CORE_STATS_GUIDE: CoreStatGuide[] = [
  { stat: 'INT', fullName: 'Intelligence', description: 'Raw mental power, deductive acuity, memory, and perception.', usedFor: 'Education, Deduction, Tactics, Netrunning analysis, Library Search.' },
  { stat: 'REF', fullName: 'Reflexes', description: 'Reaction speed, hand-eye coordination, and physical agility.', usedFor: 'Initiative, Ranged Weapons (Handgun, Shoulder Arms, Heavy Weapons), Driving.' },
  { stat: 'DEX', fullName: 'Dexterity', description: 'Athletic coordination, stealth, balance, and fine motor skills.', usedFor: 'Melee Weapons, Brawling, Martial Arts, Evasion (Dodging), Stealth, Athletics.' },
  { stat: 'TECH', fullName: 'Technique', description: 'Mechanical aptitude, electronic skill, manual dexterity, and surgery.', usedFor: 'Basic Tech, Cybertech, First Aid, Paramedic, Weapon Smithing, Pick Lock.' },
  { stat: 'COOL', fullName: 'Cool', description: 'Street grit, willpower under pressure, social poise, and intimidation.', usedFor: 'Persuasion, Interrogation, Streetwise, Intimidation, Trading.' },
  { stat: 'WILL', fullName: 'Willpower', description: 'Mental fortitude, courage, determination, and psychic pain tolerance.', usedFor: 'Concentration, Resist Torture/Drugs, Hit Points calculation.' },
  { stat: 'LUCK', fullName: 'Luck', description: 'Fortune and fate. Points spent 1-for-1 BEFORE rolling to boost any test.', usedFor: 'Boosting critical skill checks. Refills to maximum each session.' },
  { stat: 'MOVE', fullName: 'Movement', description: 'Running speed, leap distance, and tactical agility in meters per round.', usedFor: 'Combat movement (1 MOVE = 2 meters/yards per Move Action), jumping.' },
  { stat: 'BODY', fullName: 'Body Type', description: 'Raw muscle mass, skeletal density, damage resistance, and health.', usedFor: 'Hit Points calculation, Death Saves, carrying capacity, melee bonus.' },
  { stat: 'EMP', fullName: 'Empathy', description: 'Human connection, emotional resonance, and resistance to cyberpsychosis.', usedFor: 'Humanity (EMP x 10), Conversation, Human Perception, Social insight.' }
];

export interface CharacterCreationMethod {
  name: string;
  type: string;
  summary: string;
  pros: string;
}

export const CHARACTER_CREATION_METHODS: CharacterCreationMethod[] = [
  {
    name: 'STREETRATS (Templates)',
    type: 'Fastest Pick & Play',
    summary: 'Choose your Role and pick one of the official pre-calculated role stat charts. Every stat and core skill is pre-balanced for immediate play.',
    pros: 'Ready in 5 minutes. Mathematically sound, zero risk of invalid builds. Perfect for newcomers.'
  },
  {
    name: 'EDGERUNNERS (Fast & Dirty)',
    type: 'Randomized 1D10 Tables',
    summary: 'Roll a 1D10 on your Role’s dedicated Stat allocation table to randomly assign stat arrays. Gives unique street character quirks.',
    pros: 'Surprising strengths and flaws that force creative roleplaying.'
  },
  {
    name: 'COMPLETE PACKAGE (Point Buy)',
    type: 'Total Player Customization',
    summary: 'Spend 62 Stat Points freely across all 10 stats (min 2, max 8). Then spend 86 Skill Points across your chosen role and street skills (max 6 starting skill level).',
    pros: '100% fine-tuned optimization for veterans and specific character concepts.'
  }
];
