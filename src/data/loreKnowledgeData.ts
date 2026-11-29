export interface HistoricalEra {
  id: string;
  period: string;
  title: string;
  subtitle: string;
  summary: string;
  keyEvents: string[];
  keyFigures: string[];
  majorFactions: string[];
  impactOnNightCity: string;
}

export const CYBERPUNK_HISTORICAL_ERAS: HistoricalEra[] = [
  {
    id: 'fall-of-the-towers',
    period: 'AUGUST 20, 2023',
    title: 'THE FALL OF THE TOWERS (NIGHT CITY HOLOCAUST)',
    subtitle: 'The 4th Corporate War Climax & The Arasaka Tower Detonation',
    summary: 'The cataclysmic climax of the 4th Corporate War. A joint Militech black-ops operation led by Morgan Blackhand and Johnny Silverhand infiltrated the 140-story Arasaka Headquarters in Night City to destroy the Soulkiller program and liberate the digitized consciousness of Alt Cunningham. The raid culminated in a 0.1-kiloton tactical thermonuclear explosion on the 120th floor, leveling the City Center, vaporizing half a million people, and shattering corporate hegemony forever.',
    keyEvents: [
      'Infiltration of Arasaka Tower: Strike Team Alpha (Johnny Silverhand, Spider Murphy, Rogue, Shaitan) and Strike Team Beta (Morgan Blackhand) breach the lower and upper sectors.',
      'Showdown in the Laboratory: Johnny Silverhand creates a distraction so Spider Murphy can download Alt Cunningham. Adam Smasher ambushes Johnny, bisecting him with autoshotgun fire.',
      'Soulkiller Extraction: Spider Murphy uploads Johnny’s digitized engram onto a blank datashard before fleeing into the elevator shafts.',
      'Roof Duel: Morgan Blackhand duels Adam Smasher on the crumbling tower roof as the countdown reaches zero.',
      'The Nuclear Blast: At 12:08 PM, the pocket SADM (Special Atomic Demolition Munition) detonates. The monolithic twin towers collapse inward, creating an incandescent shockwave that incinerates downtown Night City and liquefies the bay shoreline.'
    ],
    keyFigures: [
      'Johnny Silverhand (Legendary Rockerboy & leader of Strike Team Alpha)',
      'Morgan Blackhand (Militech PMC commander & legendary Solo)',
      'Adam Smasher (Arasaka cyborg enforcer who executed Johnny Silverhand)',
      'Alt Cunningham (Brilliant netrunner & creator of Soulkiller)',
      'Spider Murphy (Master netrunner who saved Johnny’s digital engram)',
      'Saburo Arasaka (Emperor of Arasaka Corporation)',
      'Kei Arasaka (CEO of Arasaka, forced to commit seppuku after the war)'
    ],
    majorFactions: [
      'Arasaka Corporation (Defending the tower and the Soulkiller database)',
      'Militech Arms International (Sponsoring and arming the covert strike team)',
      'Netwatch (Attempting to contain the spreading Net catastrophe)',
      'NCPD (Overwhelmed and eradicated during the blast)'
    ],
    impactOnNightCity: 'City Center was converted into the "Hot Zone"—a radioactive sea of glass, twisted rebar, and toxic dust. All corporate entities were expelled from municipal territory by presidential decree, leaving the city in anarchy.'
  },
  {
    id: 'the-datacrash',
    period: '2020 – 2022',
    title: 'THE DATACRASH & THE BIRTH OF THE BLACKWALL',
    subtitle: 'The Death of the Old Net by Rache Bartmoss',
    summary: 'Rache Bartmoss, the most brilliant and paranoid netrunner in human history, was killed when an orbital kinetic penetrator struck his cryogenic refrigeration apartment. Upon flatlining, his cyberware triggered a global dead-man’s switch that released the R.A.B.I.D.S. virus. The virus mutated military ICE, weaponized corporate databanks, and corrupted 78% of the global Internet, turning the Net into a lethal cyber-hell ruled by sentient rogue AIs.',
    keyEvents: [
      'Bartmoss Flatlines: The orbital strike confirms his death, releasing encrypted virus packages into every major telecom backbone simultaneously.',
      'The R.A.B.I.D.S. Explosion: Autonomous viral code spreads through undersea fiber lines, driving netrunners insane and mutating corporate defense nodes into bloodthirsty predatory AIs.',
      'Netwatch Physical Severing: In desperation, Netwatch physically cuts transatlantic and transpacific undersea data cables to stop cross-continental contagion.',
      'Construction of the Blackwall: In the 2030s, Netwatch cooperates with captive AI entities to build the Blackwall—a massive, sentient, opaque digital barrier partitioning the Old Net from humanity’s localized subnets.'
    ],
    keyFigures: [
      'Rache Bartmoss (Creator of the R.A.B.I.D.S. virus & author of the Bartmoss Guide to the Net)',
      'Spider Murphy (Bartmoss protégé who attempted to mitigate the disaster)',
      'Alt Cunningham (Rogue AI entity wandering beyond the Blackwall)',
      'Netwatch Director General Marcus Higgins'
    ],
    majorFactions: [
      'Netwatch (Global cyber-police who built and guard the Blackwall)',
      'Rogue AIs (Sentient military intelligences roaming the Old Net)',
      'Voodoo Boys (Pacifica netrunners dedicated to breaching the Blackwall)'
    ],
    impactOnNightCity: 'Global instantaneous communication vanished. Netrunning shifted from safe remote armchairs to dangerous physical onsite "field netrunning," where runners must physically jack into local access points.'
  },
  {
    id: 'time-of-the-red',
    period: '2023 – 2045+',
    title: 'THE TIME OF THE RED',
    subtitle: 'The Blood Skies, Supply Collapse & The Reclamation Era',
    summary: 'The signature era of Cyberpunk RED. Following the nuclear detonation in Night City, the destruction of orbital colonies, and scorched oil refineries in the Middle East, billions of tons of radioactive debris and sulfur particulate were lofted into the upper stratosphere. For over two decades, the sky glowed a brilliant, bruised crimson red at dawn and dusk. Humanity adapted to total supply chain collapse through grit, nomad caravans, and container architecture.',
    keyEvents: [
      'The Crimson Stratosphere: Particulate fallout creates vivid blood-red skies, acid rain, and perpetual dusk conditions across all coastal megalopolises.',
      'The Supply Chain Freeze: Global shipping stops. No overseas manufacturing. Electronics and food must be scavenged, recycled, or smuggled across the Badlands.',
      'The Nomad Golden Age: Nomad families (Aldecaldos, Jodes, Bloods) become the sole logistical lifeline of human civilization, running armed convoys across the lawless interior.',
      'Rebuilding from Cargo Containers: Night City citizens erect container stacks, tent cities, and fortified combat zones around the glowing perimeter of the Hot Zone.',
      'The Night Market Economy: Fixers and Techs create the street economy—temporary midnight bazaars where weapons, cyberware, and clean food are auctioned for raw gold, favors, and Eurodollars.'
    ],
    keyFigures: [
      'Juan Aldecaldo & Santiago (Nomad legends who organized the transport lifelines)',
      'Rogue Amendiares (Former mercenary turned Queen of Fixers at the Afterlife)',
      'Mayor Lucius Rhyne (Civic leader who navigated the reclamation)',
      'The Street Fixers (The new rulers of commerce and survival)'
    ],
    majorFactions: [
      'Nomad Families (Aldecaldos, Jodes, Metacorp)',
      'Independent Edgerunners (Mercenaries who handle dirty corporate work)',
      'NCPD (Underfunded and struggling to patrol container slums)',
      'Arasaka & Militech (Rebuilding their shattered strength in the shadows)'
    ],
    impactOnNightCity: 'Created the modern Edgerunner ethos: live fast, die young, chrome yourself, and trust your crew. Night City was reborn as an independent Free State, defiant against corporate reclamation.'
  }
];
