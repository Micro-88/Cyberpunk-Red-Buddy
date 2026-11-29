export interface LifepathCategoryInfo {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  rollDice: string;
  entries: {
    roll: number | string;
    name: string;
    description: string;
  }[];
}

export const LIFEPATHS_KNOWLEDGE_DATA: LifepathCategoryInfo[] = [
  {
    id: 'cultural_origins',
    title: '1. Cultural Origins & Languages',
    subtitle: 'Where you came from and your native tongue',
    description: 'In the Time of the Red, Night City is a melting pot of cultures from across the shattered globe. Your origin defines your mother tongue and cultural traditions.',
    rollDice: '1D10',
    entries: [
      { roll: 1, name: 'North American', description: 'Streetslang, English' },
      { roll: 2, name: 'South/Central American', description: 'Spanish, Portuguese' },
      { roll: 3, name: 'Western European', description: 'French, German, Italian, Spanish, English' },
      { roll: 4, name: 'Eastern European', description: 'Russian, Polish, Ukrainian, Czech, Romanian' },
      { roll: 5, name: 'Middle Eastern / North African', description: 'Arabic, Farsi, Hebrew, Turkish, Berber' },
      { roll: 6, name: 'Sub-Saharan African', description: 'Swahili, Yoruba, Zulu, Lingala, Hausa' },
      { roll: 7, name: 'South Asian', description: 'Hindi, Bengali, Urdu, Punjabi, Tamil' },
      { roll: 8, name: 'South East Asian', description: 'Tagalog, Vietnamese, Thai, Indonesian, Malay' },
      { roll: 9, name: 'East Asian', description: 'Japanese, Mandarin, Cantonese, Korean' },
      { roll: 10, name: 'Oceanian / Pacific Islander', description: 'Hawaiian, Maori, Samoan, Tahitian, Fijian' }
    ]
  },
  {
    id: 'personality',
    title: '2. Personality Traits',
    subtitle: 'How you carry yourself in the dark future',
    description: 'Life in Night City shapes your demeanor, from quiet paranoia to explosive street arrogance.',
    rollDice: '1D10',
    entries: [
      { roll: 1, name: 'Shy and secretive', description: 'Keeps to the shadows, avoids eye contact, speaks only when necessary.' },
      { roll: 2, name: 'Rebellious, antisocial, and violent', description: 'Ready to throw punches at any authority figure or corporate badge.' },
      { roll: 3, name: 'Arrogant, proud, and aloof', description: 'Looks down on everyone; convinced of personal tactical and mental superiority.' },
      { roll: 4, name: 'Moody, rash, and obsessive', description: 'Driven by erratic impulses and fixation on single dangerous goals.' },
      { roll: 5, name: 'Picky, fussy, and nervous', description: 'Constantly checking corners, wiping gear clean, paranoid of surveillance.' },
      { roll: 6, name: 'Stable, calm, and grounded', description: 'The rock in a firefight; keeps a cool head while buildings collapse.' },
      { roll: 7, name: 'Warm, friendly, and affectionate', description: 'A rare soul who still believes in genuine human connection.' },
      { roll: 8, name: 'Deceptive, erratic, and scheming', description: 'Always running an angle, smiling while pocketing your credentials.' },
      { roll: 9, name: 'Detached, intellectual, and logical', description: 'Views life through cold numbers, probabilities, and tactical odds.' },
      { roll: 10, name: 'Vengeful, bitter, and fierce', description: 'Nursing ancient grudges; will walk through fire to settle a debt.' }
    ]
  },
  {
    id: 'clothing_hair',
    title: '3. Clothing Style & Aesthetics',
    subtitle: 'Style over substance, attitude is everything',
    description: 'In Cyberpunk, how you look isn\'t vanity—it\'s your calling card and your shield.',
    rollDice: '1D10',
    entries: [
      { roll: 1, name: 'Generic Chic', description: 'Standard, colorful, modular street clothing; practical and mass-produced.' },
      { roll: 2, name: 'Leisurewear', description: 'Comfort, athletic styling, tracksuits, running shoes, breathable synthetic fabrics.' },
      { roll: 3, name: 'Urban Flash', description: 'Flashy, neon, edgy cyber-fashion with glowing LEDs and reflective fabrics.' },
      { roll: 4, name: 'Businesswear', description: 'Sharp executive pinstripes, tailored jackets, and subtle corporate power emblems.' },
      { roll: 5, name: 'High Fashion', description: 'Exclusive designer opulence, iridescent silks, and expensive imported tailoring.' },
      { roll: 6, name: 'Bohemian', description: 'Eclectic folk fabrics, vintage layered coats, handmade patches, and beads.' },
      { roll: 7, name: 'Bag Lady Chic', description: 'Scavenged, oversized mismatched layers, survivalist webbing, and weathered dusters.' },
      { roll: 8, name: 'Gang Colors', description: 'Emblazoned leather cuts, faction tags, spiked collars, and combat boots.' },
      { roll: 9, name: 'Nomad Leathers', description: 'Rugged combat hides, reinforced kneepads, dust goggles, and road patina.' },
      { roll: 10, name: 'Asia Pop', description: 'Bright anime aesthetics, holographic hairpins, cat-ear headsets, and cartoon graphics.' }
    ]
  },
  {
    id: 'valued_beliefs',
    title: '4. Core Values & Valued Person',
    subtitle: 'What keeps you moving when the bullets start flying',
    description: 'Everyone in Night City clings to something to keep from losing their humanity to the chrome.',
    rollDice: '1D10',
    entries: [
      { roll: 1, name: 'Money', description: 'Eurodollars are absolute security. With enough eddies, no one can touch you.' },
      { roll: 2, name: 'Honor', description: 'A word given is a bond kept. Without honor, you are just an animal with a gun.' },
      { roll: 3, name: 'Your Word', description: 'Trust in the dark future is scarce. Your reputation is your only true asset.' },
      { roll: 4, name: 'Honesty', description: 'Refusal to live a corporate lie. Speak truth even when staring down a barrel.' },
      { roll: 5, name: 'Knowledge', description: 'Data is the real currency of Night City. Knowing secrets keeps you alive.' },
      { roll: 6, name: 'Vengeance', description: 'Settling every blood score. No slight goes unpunished.' },
      { roll: 7, name: 'Love', description: 'Finding an authentic spark of human warmth amidst cold synthetic noise.' },
      { roll: 8, name: 'Power', description: 'Dominate or be trodden beneath corporate boots. Climb or die.' },
      { roll: 9, name: 'Family', description: 'Clan, pack, or crew before all else. Blood and chosen brothers.' },
      { roll: 10, name: 'Friendship', description: 'Having true backup who will drag your bleeding meat out of a firefight.' }
    ]
  },
  {
    id: 'family_background',
    title: '5. Original Family Background',
    subtitle: 'The caste you were born into',
    description: 'The social strata of your birth determined whether you had silver spoons or scavenged synth-paste.',
    rollDice: '1D10',
    entries: [
      { roll: 1, name: 'Corporate Executive Royalty', description: 'Raised in high-rise arcology penthouses with private security and private tutors.' },
      { roll: 2, name: 'Corporate Managers', description: 'Comfortable mid-tier salarymen living in guarded suburban enclaves.' },
      { roll: 3, name: 'Corporate Technicians / Laborers', description: 'Clocked-in grind in automated factories and bio-mass recycling vats.' },
      { roll: 4, name: 'Nomad Pack', description: 'Raised across roaring highway convoys, desert camps, and Badlands stars.' },
      { roll: 5, name: 'Gang Family', description: 'Born into street turf wars, gang oaths, and drive-by survival.' },
      { roll: 6, name: 'Combat Zone Scavengers', description: 'Salvaging bombed-out pre-war ruins for scraps and copper wire.' },
      { roll: 7, name: 'Urban Middle Class', description: 'Shop owners, freelance technicians, diner cooks, or street doctors.' },
      { roll: 8, name: 'Homeless Street Children', description: 'Grew up sleeping in subway ventilation grates and storm drains.' },
      { roll: 9, name: 'Edgerunner Legends', description: 'Parents were famous solos, netrunners, or techs whose names are spoken in the Afterlife.' },
      { roll: 10, name: 'Wandering Drifters', description: 'Never staying in one district or city for long; perpetual outsiders.' }
    ]
  },
  {
    id: 'family_crisis',
    title: '6. Family Crisis & Upheaval',
    subtitle: 'The tragedy that tore your early life apart',
    description: 'In Night City, peace never lasts. Almost every edgerunner carries the scar of a sudden family catastrophe.',
    rollDice: '1D10',
    entries: [
      { roll: 1, name: 'Corporate Betrayal & Debt', description: 'A megacorp liquidated your family\'s assets, leaving you penniless on the street.' },
      { roll: 2, name: 'Killed in Gang Crossfire', description: 'Stray automatic fire in a turf war claimed the lives of your loved ones.' },
      { roll: 3, name: 'Vanished into the Old Net', description: 'A relative jacked into an unmapped node and their brain was fried by rogue AI.' },
      { roll: 4, name: 'Imprisoned on Framed Charges', description: 'A corrupt police captain or corp exec needed a scapegoat and framed your family.' },
      { roll: 5, name: 'Neighborhood Foreclosed & Leveled', description: 'A megacorp bought the land deeds and bulldozed your home with zero warning.' },
      { roll: 6, name: 'Clan Feud Dispersal', description: 'Violent ideological dispute tore your family or nomad pack in half.' },
      { roll: 7, name: 'Assassination Contract', description: 'A professional Solo wiped out your family over an old debt or grudge.' },
      { roll: 8, name: 'Cyberpsycho Massacre', description: 'A chromed-out booster went berserk in your market, slaughtering your relatives.' },
      { roll: 9, name: 'Sold Out to Black Ops', description: 'A family member betrayed the rest to an Arasaka black-ops squad for a corporate visa.' },
      { roll: 10, name: 'Hunted by Syndicate', description: 'Your family is actively pursued by a major crime syndicate over unpaid loans.' }
    ]
  },
  {
    id: 'life_goals',
    title: '7. Primary Life Goal',
    subtitle: 'What you are willing to die for in the Afterlife',
    description: 'Every legendary edgerunner has an engine driving them forward into the line of fire.',
    rollDice: '1D10',
    entries: [
      { roll: 1, name: 'Clear Your Name & Avenge Family', description: 'Hunt down the conspirators who ruined your name and extract bloody justice.' },
      { roll: 2, name: 'Become an Afterlife Legend', description: 'Die with a drink named after you at the Afterlife bar: memorable, bold, and lethal.' },
      { roll: 3, name: 'Escape to Orbital Colonies', description: 'Save enough Eurodollars to buy a shuttle ticket off-planet to the Highrider stations.' },
      { roll: 4, name: 'Tear Down a Megacorporation', description: 'Infiltrate, sabotage, and bring about the total bankruptcy of a corporate giant.' },
      { roll: 5, name: 'Find a Missing Loved One', description: 'Track down a sibling, parent, or partner who vanished into the underbelly of the city.' },
      { roll: 6, name: 'Build Your Own Gang or Pack', description: 'Claim territory, rally loyal followers, and become an undisputed street warlord.' },
      { roll: 7, name: 'Invent Revolutionary Cyberware', description: 'Create an iconic piece of chrome or technology that changes humanity forever.' },
      { roll: 8, name: 'Survive & Retire Peacefully', description: 'Beat the odds of Night City and retire with your original organs and sanity intact.' },
      { roll: 9, name: 'Protect Your Community', description: 'Shield your neighborhood from corporate gentrification, scavengers, and boostergangs.' },
      { roll: 10, name: 'Burn Night City to the Ground', description: 'The city is rotten to the core; watch the towers crumble and let nature reclaim it.' }
    ]
  },
  {
    id: 'enemies',
    title: '8. Enemies & Vendettas',
    subtitle: 'Who wants to see you flatlined',
    description: 'In Night City, you aren\'t real until someone wants you dead. Your past actions created enemies who hold grudges.',
    rollDice: '1D10',
    entries: [
      { roll: 'Identity', name: 'Who is the Enemy?', description: 'Ex-friend, Ex-lover, Estranged relative, Rival in same role, Corporate executive, Gang lieutenant, Corrupt lawman.' },
      { roll: 'Cause', name: 'What Caused the Grudge?', description: 'You deserted or betrayed them, caused them public loss of face, stole a high-paying contract, stole their lover, or refused illegal orders.' },
      { roll: 'Forces', name: 'What Can They Throw at You?', description: 'Just themselves and a gun, a local street boostergang, a corporate black-ops hit team, or private military security.' },
      { roll: 'Outcome', name: 'If You Cross Paths...', description: 'They rip into you on sight, plan a quiet ambush, put an open bounty on your head, or frame you for murder with the police.' }
    ]
  }
];
