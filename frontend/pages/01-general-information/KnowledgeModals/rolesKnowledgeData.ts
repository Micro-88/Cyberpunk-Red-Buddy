import { CampaignEdition } from '../../../types/campaign';

export interface RoleDetailedInfo {
  id: string;
  name: string;
  tagline: string;
  badgeColor: string;
  quote: string;
  generalDescription: string;
  roleAbilityName: string;
  roleAbilityDescription: string;
  roleAbilityMechanics: {
    title: string;
    details: string;
  }[];
  keySkills: {
    name: string;
    stat: string;
    description: string;
  }[];
  roleLifepathQuestions: {
    question: string;
    options: string[];
  }[];
}

export const ROLES_KNOWLEDGE_DATA: RoleDetailedInfo[] = [
  {
    id: 'rockerboy',
    name: 'Rockerboy',
    tagline: 'Rebel Rockers & Street Prophets',
    badgeColor: '#ff003c',
    quote: '"If you can\'t say it with words, say it with feedback. If they won\'t listen, make them bleed from their ears."',
    generalDescription: 'Rockerboys are the musical revolutionaries, street poets, performance artists, and culture warriors of the Dark Future. Armed with charisma, raw talent, and an unyielding hatred of authority, they use words and melodies to shake people awake and inspire mass rebellions against megacorporations and corrupt rulers.',
    roleAbilityName: 'Charismatic Impact',
    roleAbilityDescription: 'Charismatic Impact allows the Rockerboy to sway and command crowds, turn hostile audiences into loyal followers, and rally fans to stand up against corporate tyranny or law enforcement.',
    roleAbilityMechanics: [
      {
        title: 'Rank 1-2: Single Admirer',
        details: 'The Rockerboy can charm a single fan or small clique into doing small favors, buying drinks, giving rides, or providing basic temporary shelter.'
      },
      {
        title: 'Rank 3-4: Local Club / Gang Clique',
        details: 'Can influence a packed club audience or small street gang. Fans will stand up for the Rockerboy in arguments and spread their music across screamsheets.'
      },
      {
        title: 'Rank 5-6: Venue Riot & Disruption',
        details: 'Can incite hundreds of people to demand venue access, stage-dive into security, or peacefully blockade a corporate building entrance.'
      },
      {
        title: 'Rank 7-8: Loyal Zealots & Bodyguards',
        details: 'Fans are willing to physically put themselves in harm\'s way to shield the Rockerboy from arrest, gunfire, or corporate strike teams.'
      },
      {
        title: 'Rank 9-10: Cultural Revolutionary Icon',
        details: 'A legendary figure whose broadcasts or performances can spark city-wide riots, shut down entire corporate districts, and inspire revolutions.'
      }
    ],
    keySkills: [
      { name: 'Composition', stat: 'TECH', description: 'Writing revolutionary songs, lyrics, and stirring speeches.' },
      { name: 'Play Instrument', stat: 'TECH', description: 'Mastery of cyber-guitars, synths, or traditional acoustics.' },
      { name: 'Persuasion', stat: 'COOL', description: 'Convincing individuals and crowds to adopt your ideals.' },
      { name: 'Human Perception', stat: 'EMP', description: 'Reading an audience\'s mood, emotional vulnerability, and hostility.' },
      { name: 'Streetwise', stat: 'COOL', description: 'Navigating underground venue scenes and black-market music circuits.' },
      { name: 'Wardrobe & Style', stat: 'COOL', description: 'Crafting an iconic, unforgettable visual persona.' }
    ],
    roleLifepathQuestions: [
      {
        question: 'What kind of Rockerboy are you?',
        options: [
          'Musician (Guitarist, Vocalist, Synth Master)',
          'Slam Poet / Street Spoken-Word Artist',
          'Political Rebel / Underground Preacher',
          'Stand-Up Satirist / Gonzo Media Performer',
          'Braindance Subversion Producer'
        ]
      },
      {
        question: 'Are you a Solo Act or in a Group?',
        options: [
          'Solo Artist: You answer to no one and carry the spotlight alone.',
          'Frontperson of a tightly knit underground band.',
          'Guest Contributor who hops between street crews.',
          'Ex-Bandleader whose crew was bought out or murdered by a corp.'
        ]
      },
      {
        question: 'Who is gunning for you?',
        options: [
          'A corporate record executive who holds your old predatory contract.',
          'A former bandmate who claims you stole their lyrics and sold out.',
          'A conservative morality coalition petitioning for your arrest.',
          'An obsessive fan who stalks your safehouses.'
        ]
      }
    ]
  },
  {
    id: 'solo',
    name: 'Solo',
    tagline: 'Cybernetic Mercenaries & Hired Guns',
    badgeColor: '#00f0ff',
    quote: '"Chrome doesn\'t keep you alive. Trigger discipline, spatial awareness, and knowing when to pull the pin keep you alive."',
    generalDescription: 'Solos are the ultimate combat specialists of Night City. Trained in firearms, martial arts, tactical warfare, and heavy cybernetics, they work as elite bodyguards, contract hitmen, corporate black-ops enforcers, and freelance mercenaries who sell their lethal edge to the highest bidder.',
    roleAbilityName: 'Combat Awareness',
    roleAbilityDescription: 'Combat Awareness gives the Solo an elite pool of points (equal to their Role Rank) that they can distribute among specialized combat senses at the beginning of any turn.',
    roleAbilityMechanics: [
      {
        title: 'Threat Detection',
        details: 'Adds points directly to Perception checks to notice hidden snipers, ambushes, concealed weapons, and explosive traps.'
      },
      {
        title: 'Initiative Reaction',
        details: 'Adds points to Initiative checks, ensuring the Solo draws and fires before anyone else in the room.'
      },
      {
        title: 'Damage Soak',
        details: 'Each allocated point reduces incoming damage penetrating armor by that amount, allowing Solos to survive point-blank shotgun blasts.'
      },
      {
        title: 'Deflection',
        details: 'Adds points to Evasion checks against incoming ranged attacks when dodging bullets.'
      },
      {
        title: 'Precision Attack',
        details: 'Adds points to attack rolls, granting lethal accuracy against moving targets or aimed shots.'
      },
      {
        title: 'Spot Weakness',
        details: 'Adds points directly to damage against armored targets by targeting exposed seams and fragile cyberware joints.'
      }
    ],
    keySkills: [
      { name: 'Evasion', stat: 'DEX', description: 'Dodging melee strikes, explosions, and gunfire at high REF.' },
      { name: 'Handgun / Shoulder Arms', stat: 'REF', description: 'Lethal proficiency with pistols, SMGs, shotguns, and assault rifles.' },
      { name: 'Autofire', stat: 'REF', description: 'Sustained automatic fire patterns and suppressive spray.' },
      { name: 'Tactics', stat: 'INT', description: 'Analyzing battlefields, choke points, cover, and extraction routes.' },
      { name: 'Resist Torture/Drugs', stat: 'WILL', description: 'Withstanding interrogation, biological pain, and combat combat stims.' },
      { name: 'Perception', stat: 'INT', description: 'Detecting ambushers, laser sights, and subtle room movements.' }
    ],
    roleLifepathQuestions: [
      {
        question: 'What is your Solo Operational Specialization?',
        options: [
          'VIP Bodyguard / Executive Protection Specialist',
          'Street Ronin / Freelance Hired Gun',
          'Corporate Black-Ops Assassin',
          'Ex-Military Combat Veteran / Squad Leader',
          'Cyberpsycho Extraction & Containment Hunter'
        ]
      },
      {
        question: 'What is your Personal Moral Code?',
        options: [
          'Strict Professional: The contract is sacred; complete it regardless of cost.',
          'Protector: Will never take contracts that harm children or innocent bystanders.',
          'Mercenary Pragmatist: Money speaks; the highest bidder gets your loyalty.',
          'Honor-Bound: Once your word is given, you will die before breaking it.',
          'Vengeance Driven: Only take jobs targeting the megacorps who wronged you.'
        ]
      },
      {
        question: 'Who is your Nemesis?',
        options: [
          'A rival Solo who wants your rank in the Afterlife.',
          'A target who miraculously survived your hit and wants retribution.',
          'A former employer who left your squad to die on an extraction.',
          'A relentless NCPD detective building a homicide case on you.'
        ]
      }
    ]
  },
  {
    id: 'netrunner',
    name: 'Netrunner',
    tagline: 'Cybernetic Hackers of the Virtual Frontier',
    badgeColor: '#ffe600',
    quote: '"In meat-space, you walk through doors. In the Net, you rewrite the walls until the building obeys you."',
    generalDescription: 'Netrunners are the digital masters who plug their cybernetic nervous systems directly into local Net Architectures. Operating with cyberdecks loaded with anti-personnel programs and Black ICE, they bypass physical security, take over automated gun emplacements, and extract valuable corporate secrets.',
    roleAbilityName: 'Interface',
    roleAbilityDescription: 'Interface allows the Netrunner to jack into local Net Architectures via Cyberdeck and execute high-speed virtual Net Actions alongside physical meat actions.',
    roleAbilityMechanics: [
      {
        title: 'Scanner (Meat Action)',
        details: 'Scan the immediate 6-meter/yard radius to detect invisible Access Points and Net Architectures.'
      },
      {
        title: 'Backdoor (Net Action)',
        details: 'Break through passwords and firewalls to penetrate deeper floors in the Architecture.'
      },
      {
        title: 'Pathfinder (Net Action)',
        details: 'Map the Net Architecture ahead, revealing ICE programs, control nodes, and file locations.'
      },
      {
        title: 'Control (Net Action)',
        details: 'Seize command of physical devices connected to control nodes: cameras, automated turrets, magnetic locks, and elevators.'
      },
      {
        title: 'Eye-Dee (Net Action)',
        details: 'Analyze and inspect encrypted files, code structures, and Black ICE programs.'
      },
      {
        title: 'Slide (Net Action)',
        details: 'Disengage from hostile combat with Black ICE programs and flee to an adjacent floor.'
      },
      {
        title: 'Virus (Net Action)',
        details: 'Inject a custom-written persistent program into the Root floor to sabotage or disable the entire architecture.'
      }
    ],
    keySkills: [
      { name: 'Interface', stat: 'INT', description: 'Core Role Ability score determining Net Actions and hacking success.' },
      { name: 'Electronics/Security Tech', stat: 'TECH', description: 'Tampering with physical card readers, hardwired junction boxes, and alarms.' },
      { name: 'Cybertech', stat: 'TECH', description: 'Modifying cyberdecks, neural links, and virtual interface cables.' },
      { name: 'Cryptography', stat: 'INT', description: 'Deciphering corporate code keys, encrypted archives, and dead-drop messages.' },
      { name: 'Library Search', stat: 'INT', description: 'Rapidly sifting through terabytes of corporate data for dirt.' }
    ],
    roleLifepathQuestions: [
      {
        question: 'Where is your Primary Rig / Workspace?',
        options: [
          'A claustrophobic Coffin Hotel cube surrounded by liquid-cooled server racks.',
          'The back of an armored surveillance van with directional dish antenna.',
          'A hidden compartment beneath a corporate data-center floor.',
          'A mobile nomad convoy communication trailer.'
        ]
      },
      {
        question: 'Who is your Main Data Broker / Client?',
        options: [
          'A mysterious Fixer who trades military hardware for raw encrypted archives.',
          'An investigative Media looking for whistleblowing corporate leaks.',
          'A rival Megacorp running ruthless industrial espionage.',
          'An underground Netrunner collective protecting the local neighborhood.'
        ]
      },
      {
        question: 'What is your "White Whale"?',
        options: [
          'An unmapped pre-war data node containing Bartmoss\'s lost algorithms.',
          'A rogue sentient AI fragment drifting beyond the Blackwall.',
          'An un-breached Arasaka black-site containing executive brain scans.',
          'The financial ledger of Night City\'s corrupt city council.'
        ]
      }
    ]
  },
  {
    id: 'tech',
    name: 'Tech',
    tagline: 'Renegade Mechanics & Cybernetic Inventors',
    badgeColor: '#00ff66',
    quote: '"Broken is just a temporary state between factory settings and perfection."',
    generalDescription: 'Techs are the mad-genius engineers, grease-monkeys, armor-smiths, and cyber-modders of the Time of the Red. When supply chains broke down after the 4th Corporate War, Techs became the lifeblood of survival, capable of jury-rigging broken machinery, fabricating rare cyberware, and inventing entirely new weapons.',
    roleAbilityName: 'Maker',
    roleAbilityDescription: 'Maker gives the Tech points to distribute among 4 specialized engineering disciplines, enabling repairs, permanent upgrades, fabrication, and brand-new inventions.',
    roleAbilityMechanics: [
      {
        title: 'Field Expertise',
        details: 'Quick temporary field repairs. Can jury-rig a jammed firearm, disabled vehicle, or fried cyberlimb in the middle of combat to function for an encounter.'
      },
      {
        title: 'Upgrade Expertise',
        details: 'Permanently improve any item: increase weapon ammo capacity or rate of fire, reinforce armor stopping power (SP), or decrease cyberware humanity cost.'
      },
      {
        title: 'Fabrication Expertise',
        details: 'Construct any existing weapon, armor, piece of gear, cyberware, or vehicle from raw scrap materials at 50% market cost.'
      },
      {
        title: 'Invention Expertise',
        details: 'Invent entirely new items, prototype cyberware, or custom gadgets not found in any catalog, defining their stats and building blueprints.'
      }
    ],
    keySkills: [
      { name: 'Basic Tech', stat: 'TECH', description: 'Universal repair, maintenance, and mechanics for machines and electronics.' },
      { name: 'Cybertech', stat: 'TECH', description: 'Installing, modifying, and calibrating cybernetic implants and neural processors.' },
      { name: 'Weaponstech', stat: 'TECH', description: 'Disassembling, clearing jams, modifying, and balancing firearms and melee arms.' },
      { name: 'Land Vehicle Tech', stat: 'TECH', description: 'Overhauling engines, adding armor plating, and tuning combat automobiles.' },
      { name: 'Electronics/Security Tech', stat: 'TECH', description: 'Rewiring alarm systems, bypass relays, and electronic safecracking.' }
    ],
    roleLifepathQuestions: [
      {
        question: 'What is your Engineering Specialty?',
        options: [
          'Cyberware Artisan: Crafting custom chromed prosthetics and neural chips.',
          'Armor & Gunsmith: Tuning weapons for maximum penetration and recoil balance.',
          'Combat Vehicle Mechanic: Turning clunkers into armored death machines.',
          'Scavenger Jury-Rigger: Building lethal gadgets from scrap yard junk.'
        ]
      },
      {
        question: 'Where is your Workshop Located?',
        options: [
          'A subterranean garage beneath an abandoned industrial complex.',
          'A converted shipping container locked with military security bolts.',
          'A corporate skunkworks lab you secretly access after hours.',
          'The mobile repair bay of a Nomad convoy truck.'
        ]
      },
      {
        question: 'Who is your Nemesis?',
        options: [
          'A rival Tech who claims you stole their patented schematic.',
          'A cyberpsycho customer whose modified weapon backfired in a gang war.',
          'A megacorp legal division sending enforcers to seize your prototypes.',
          'A black-market fence who supplied you with defective military parts.'
        ]
      }
    ]
  },
  {
    id: 'medtech',
    name: 'Medtech',
    tagline: 'Street Doctors, Ripperdocs & Trauma Surgeons',
    badgeColor: '#ff003c',
    quote: '"You\'re bleeding out on my table because you thought you were invincible. Lie still and let me sew your soul back into your meat."',
    generalDescription: 'In a city where bullets fly daily and chrome cuts flesh, Medtechs are the unsung saviors who keep Edgerunners alive. Operating out of back-alley ripper clinics, Trauma Team gunships, or mobile ambulances, they perform field surgery, heal mortal wounds, and synthesize miraculous pharmaceuticals.',
    roleAbilityName: 'Medicine',
    roleAbilityDescription: 'Medicine grants the Medtech points across specialized life-saving disciplines: Surgery, Medical Tech, and Pharmaceuticals.',
    roleAbilityMechanics: [
      {
        title: 'Surgery',
        details: 'The only skill that can repair severe Critical Injuries (dismembered limbs, punctured lungs, skull fractures) and perform surgical cyberware installations.'
      },
      {
        title: 'Medical Tech',
        details: 'Operation of cryo-stasis tanks, reviving patients in a mortal state, diagnosing exotic bio-toxins, and treating cyberpsychosis.'
      },
      {
        title: 'Pharmaceutical: Speedheal',
        details: 'Synthesize injectors that instantly heal Hit Points equal to the patient\'s BODY stat once per 24 hours.'
      },
      {
        title: 'Pharmaceutical: Antibiotics',
        details: 'Purges blood infections, septic shock, and neutralizes biological contagion.'
      },
      {
        title: 'Pharmaceutical: Stim',
        details: 'Temporarily eliminates all Critical Injury and wound penalties for 1 hour, letting a dying operative fight at full strength.'
      },
      {
        title: 'Pharmaceutical: Surge',
        details: 'Immunizes a patient against falling unconscious from trauma for 1 hour.'
      }
    ],
    keySkills: [
      { name: 'Paramedic', stat: 'TECH', description: 'Treating Critical Injuries and stabilizing mortally wounded patients in the field.' },
      { name: 'First Aid', stat: 'TECH', description: 'Stopping bleeding, bandaging lacerations, and basic life support.' },
      { name: 'Cybertech', stat: 'TECH', description: 'Wiring cyberware to biological nerves and treating cybernetic rejection.' },
      { name: 'Science', stat: 'INT', description: 'Understanding chemistry, biology, pharmaceuticals, and toxins.' },
      { name: 'Human Perception', stat: 'EMP', description: 'Detecting cyberpsychosis symptoms, shock, and psychological trauma.' }
    ],
    roleLifepathQuestions: [
      {
        question: 'Who are your Main Patients?',
        options: [
          'Street Scavengers & Homeless: Those rejected by corporate clinics.',
          'Edgerunner Solos & Mercenaries: High-risk gunshot wound cases.',
          'Boostergang Members: Dangerous clients who pay in stolen chrome.',
          'Trauma Team Platinum Policyholders: High-society VIPs in distress.'
        ]
      },
      {
        question: 'What is your Medical Ethical Code?',
        options: [
          'Strict Hippocratic Oath: You heal anyone who bleeds, regardless of who they are.',
          'Cold Mercenary: Cash upfront; no Eurodollars means no bandages.',
          'Robin Hood Doctor: Overcharge corporate suits to treat street kids for free.',
          'Mad Scientist: You view patients as test subjects for experimental chrome.'
        ]
      },
      {
        question: 'Who is Hunting You?',
        options: [
          'A megacorp pharmaceutical squad hunting a stolen drug formula.',
          'A gang leader whose second-in-command died on your operating table.',
          'A rival Ripperdoc trying to drive you out of the district.',
          'An ex-patient who blames your cyberware installation for their cyberpsychosis.'
        ]
      }
    ]
  },
  {
    id: 'media',
    name: 'Media',
    tagline: 'Investigative Reporters & Truth Crusaders',
    badgeColor: '#ff9900',
    quote: '"Corporations spend billions on armor, lasers, and PR. I spend five minutes with a video feed and tear their stock price in half."',
    generalDescription: 'In an era dominated by corporate propaganda and filtered feeds, Medias are the fearless journalists, documentary filmmakers, and pirate broadcast jockeys who risk their lives to expose the dark truths of Night City.',
    roleAbilityName: 'Credibility',
    roleAbilityDescription: 'Credibility measures the Media\'s reputation and believability. It passively unlocks secret news leaks and allows publishing stories that can rock megacorporations and force government action.',
    roleAbilityMechanics: [
      {
        title: 'Passive Believability & Access',
        details: 'People trust the Media. Informants, street kids, and disillusioned corporate employees naturally share rumors, leaks, and off-the-record intel.'
      },
      {
        title: 'Publishing Stories',
        details: 'The Media investigates a story and rolls Credibility + 1d10 against a target DV. Success publishes an expose that causes widespread real-world fallout.'
      },
      {
        title: 'Story Fallout & Impact',
        details: 'Successful stories can spark police investigations, force corporate executives to step down, cause stock value crashes, or trigger violent protests.'
      }
    ],
    keySkills: [
      { name: 'Composition', stat: 'TECH', description: 'Writing gripping, bulletproof investigative articles and screamsheets.' },
      { name: 'Photography/Film', stat: 'TECH', description: 'Operating camera drones, hidden optical recorders, and video feeds.' },
      { name: 'Deduction', stat: 'INT', description: 'Piecing together scattered corporate clues, financial trails, and conspiracies.' },
      { name: 'Human Perception', stat: 'EMP', description: 'Detecting when an interviewee is lying, hiding details, or terrified.' },
      { name: 'Streetwise', stat: 'COOL', description: 'Knowing which fixers and informants have verified leaks and which sell bait.' }
    ],
    roleLifepathQuestions: [
      {
        question: 'What is your Primary Publishing Outlet?',
        options: [
          'An independent underground screamsheet printed in secret basements.',
          'A pirate holo-vid broadcast beamed from a moving transmitter van.',
          'A syndicated news feed with a major media network (Ziggurat/World News Service).',
          'An encrypted darknet forum distributing raw unedited braindances.'
        ]
      },
      {
        question: 'What is your Personal Crusade?',
        options: [
          'Exposing corporate human rights violations and illegal black-site labs.',
          'Uncovering corruption in the Night City police department and city hall.',
          'Documenting the raw daily survival of citizens in the Combat Zone.',
          'Investigating the sinister origins of the Time of the Red and the Datakrash.'
        ]
      },
      {
        question: 'Who Wants You Dead?',
        options: [
          'A megacorporation public relations division that hired hitmen to silence you.',
          'A corrupt police captain whose extortion ring you exposed.',
          'A syndicate crime boss whose safehouse you broadcasted live.',
          'A rival journalist who framed you for journalistic malpractice.'
        ]
      }
    ]
  },
  {
    id: 'exec',
    name: 'Exec',
    tagline: 'Corporate Power Brokers & Suits',
    badgeColor: '#00f0ff',
    quote: '"You shoot people for thousands of Eurodollars. I sign a requisition form and displace ten thousand families before breakfast."',
    generalDescription: 'Execs are the corporate movers, division heads, and power brokers working for the megacorporations that dominate the Dark Future. Armed with corporate expense accounts, armored limousines, luxury penthouses, and loyal company-paid subordinates, they fight their wars in boardrooms with money, assassins, and legal immunity.',
    roleAbilityName: 'Teamwork',
    roleAbilityDescription: 'Teamwork provides the Exec with corporate luxury perks, high-class lifestyle accounts, and dedicated company-funded subordinates who obey their orders.',
    roleAbilityMechanics: [
      {
        title: 'Corporate Housing',
        details: 'Free luxury executive housing in high-security corporate arcologies with 24/7 armed private gate security.'
      },
      {
        title: 'Business Accounts & Gear',
        details: 'Corporate credit for tailored Businesswear wardrobe, high-tier Agents, and an armored corporate vehicle with fuel and maintenance included.'
      },
      {
        title: 'Subordinate: Company Driver',
        details: 'A skilled driver trained in evasive maneuvers, ramming, and high-speed convoy navigation.'
      },
      {
        title: 'Subordinate: Bodyguard',
        details: 'A heavily cybered, heavily armed combat Solo assigned to protect the Exec from assassination.'
      },
      {
        title: 'Subordinate: Netrunner',
        details: 'A loyal digital operative who conducts corporate data sweeps, secures communications, and hacks competing systems.'
      },
      {
        title: 'Subordinate: Technician',
        details: 'An in-house engineer who maintains corporate vehicles, cyberware, and luxury appliances.'
      }
    ],
    keySkills: [
      { name: 'Business', stat: 'INT', description: 'Understanding stock movements, supply chains, corporate law, and trade routes.' },
      { name: 'Accounting', stat: 'INT', description: 'Managing budgets, laundering contract payoffs, and auditing balance sheets.' },
      { name: 'Bureaucracy', stat: 'INT', description: 'Navigating Byzantine corporate hierarchies and acquiring emergency permits.' },
      { name: 'Persuasion', stat: 'COOL', description: 'Closing high-stakes deals, negotiating mergers, and coercing partners.' },
      { name: 'Wardrobe & Style', stat: 'COOL', description: 'Dressing in impeccable corporate attire to command authority and status.' }
    ],
    roleLifepathQuestions: [
      {
        question: 'Which Megacorporation Employs You?',
        options: [
          'Arasaka (Security, weapons manufacturing, and black-ops)',
          'Militech (Military hardware, arms contracts, and mercenary logistics)',
          'Biotechnica (Genetics, synthetic cloned meat, and biofuel)',
          'Petrochem (Energy monopoly, agricultural synthetic fuel)',
          'Trauma Team International (Paramilitary medical insurance)'
        ]
      },
      {
        question: 'What is your Corporate Division?',
        options: [
          'Corporate Security & Asset Protection',
          'Public Relations & Crisis Management',
          'Research & Development (Skunkworks)',
          'Mergers, Acquisitions & Hostile Takeovers',
          'Human Resources & Internal Counter-Intelligence'
        ]
      },
      {
        question: 'Who is Scheming Against You?',
        options: [
          'An ambitious junior executive trying to take your office.',
          'Your paranoid division director looking for a scapegoat.',
          'A rival corporate suit from a competing megacorp.',
          'A former employee you fired who joined a radical boostergang.'
        ]
      }
    ]
  },
  {
    id: 'lawman',
    name: 'Lawman',
    tagline: 'Street Enforcers & Badged Guns',
    badgeColor: '#00f0ff',
    quote: '"Night City has ten thousand laws and zero justice. The badge doesn\'t make me clean, but it gives me the right to shoot back."',
    generalDescription: 'Lawmen are the badge-wearing enforcers of order in a city constantly on the verge of anarchy. Whether working for the cash-strapped Night City Police Department (NCPD), private corporate security contractors, or as frontier sheriffs in the Badlands, they put their lives on the line against boostergangs, cyberpsychos, and corrupt syndicates.',
    roleAbilityName: 'Backup',
    roleAbilityDescription: 'Backup allows the Lawman to call in armed law enforcement reinforcements during a dangerous firefight. The higher the rank, the heavier the arriving cavalry.',
    roleAbilityMechanics: [
      {
        title: 'Rank 1-2: Patrol Officers',
        details: 'Calls 2 beat patrol officers in a standard squad cruiser armed with Light Armor Jackets and Heavy Pistols.'
      },
      {
        title: 'Rank 3-4: Tactical Patrol',
        details: 'Calls 2 seasoned officers with Shotguns and Kevlar armor to reinforce your line.'
      },
      {
        title: 'Rank 5-6: Armored Squad',
        details: 'Calls 4 tactical officers in an armored cruiser with Shotguns and Assault Rifles.'
      },
      {
        title: 'Rank 7-8: SWAT Combat Squad',
        details: 'Calls 4 elite SWAT officers with Body Armor, Assault Rifles, and Flashbangs.'
      },
      {
        title: 'Rank 9: Full SWAT Strike Force',
        details: 'Calls a heavily armored assault squad with grenade launchers and combat shields.'
      },
      {
        title: 'Rank 10: Elite Max-Tac / Air Cavalry',
        details: 'Calls the legendary Maximum Force Tactical Division (Max-Tac) deployed via an armed AV-4 gunship.'
      }
    ],
    keySkills: [
      { name: 'Criminology', stat: 'INT', description: 'Investigating crime scenes, analyzing ballistics, and identifying gang signatures.' },
      { name: 'Deduction', stat: 'INT', description: 'Connecting suspects to motives, timelines, and murder weapons.' },
      { name: 'Interrogation', stat: 'COOL', description: 'Breaking suspects during questioning to extract confessions and intel.' },
      { name: 'Handgun / Shoulder Arms', stat: 'REF', description: 'Combat marksmanship under extreme firefight conditions.' },
      { name: 'Human Perception', stat: 'EMP', description: 'Reading body language, deceptive eye movements, and panic levels.' }
    ],
    roleLifepathQuestions: [
      {
        question: 'What Law Enforcement Agency do you serve?',
        options: [
          'NCPD Beat Patrol: Daily frontline combat in the decaying streets.',
          'NCPD Detective Division: Investigating high-profile homicide and syndicate crime.',
          'Corporate Security Police: Private law enforcement protecting corporate assets.',
          'Badlands County Sheriff: Solitary lawkeeper patrolling desolate highway towns.'
        ]
      },
      {
        question: 'What is your Department\'s Reality?',
        options: [
          'Completely underfunded, outgunned, and running on borrowed time.',
          'Deeply corrupted by corporate payoffs and cartel bribes.',
          'A dedicated brotherhood of honest cops struggling to hold the line.',
          'A militarized paramilitary force treating citizens like an occupying army.'
        ]
      },
      {
        question: 'Who Wants Revenge Against You?',
        options: [
          'A gang kingpin whose brother you sent to a maximum-security prison.',
          'Your dirty former partner who thinks you are going to snitch to Internal Affairs.',
          'A corporate lawyer whose client you publicly arrested.',
          'A vigilante who believes you failed to protect their family.'
        ]
      }
    ]
  },
  {
    id: 'fixer',
    name: 'Fixer',
    tagline: 'Smugglers, Brokers & Dealmakers',
    badgeColor: '#ffe600',
    quote: '"Need military-grade cyberware? An untraceable sniper rifle? A deniable mercenary crew? Put the Eurodollars on the table and consider it done."',
    generalDescription: 'Fixers are the facilitators, smugglers, information brokers, and talent agents who grease the wheels of the dark future. In a fractured world with severed supply chains, Fixers are the ones who know who has the goods, who needs the talent, and how to get contraband past border checkpoints.',
    roleAbilityName: 'Operator',
    roleAbilityDescription: 'Operator governs the Fixer\'s black-market reach, ability to procure rare and restricted equipment, contacts across all districts, and bargaining power.',
    roleAbilityMechanics: [
      {
        title: 'Contacts Network',
        details: 'Fixers know someone in every neighborhood, gang, corporation, and government department, granting easy access to information and favors.'
      },
      {
        title: 'Sourcing Gear',
        details: 'Allows the Fixer to locate and acquire items of higher price categories (Super Luxury, Exotic, Military Chrome) that normal characters cannot purchase.'
      },
      {
        title: 'Night Markets',
        details: 'The Fixer can gain entry to, or host, exclusive Night Markets where rare weapons, cyberware, vehicles, and illicit tech are traded.'
      },
      {
        title: 'Greasing Palms & Haggling',
        details: 'Negotiate higher payouts for contracts and bargain down the purchase prices of expensive equipment.'
      }
    ],
    keySkills: [
      { name: 'Streetwise', stat: 'COOL', description: 'Knowing gang territories, underworld etiquette, and black-market pricing.' },
      { name: 'Trading', stat: 'COOL', description: 'Buying low, selling high, assessing the true market value of contraband.' },
      { name: 'Bribery', stat: 'COOL', description: 'Knowing exactly who to pay off and how much it takes to look the other way.' },
      { name: 'Forgery', stat: 'TECH', description: 'Creating fake corporate IDs, manifests, transport permits, and credentials.' },
      { name: 'Persuasion', stat: 'COOL', description: 'Smoothing over volatile disputes and convincing clients to sign.' }
    ],
    roleLifepathQuestions: [
      {
        question: 'What is your Primary Brokerage Specialty?',
        options: [
          'Street Broker: Contracting mercenary crews for heists and extraction jobs.',
          'Black-Market Arms Dealer: Smuggling military-grade firearms and heavy munitions.',
          'Cyberware Fence: Acquiring exotic, high-end chrome and military cybernetics.',
          'Data Broker: Buying and selling encrypted corporate secrets and blackmail.',
          'Luxury Goods Smuggler: Importing real food, vintage alcohol, and pre-war relics.'
        ]
      },
      {
        question: 'Where is your Office / Meeting Ground?',
        options: [
          'A private soundproof booth in the back of an infamous after-hours club.',
          'A dingy diner in a neutral territory zone with surveillance jammers.',
          'An armored luxury sedan that never stops moving through the city.',
          'An encrypted virtual reality chat room with anonymous holographic avatars.'
        ]
      },
      {
        question: 'Who is your Chief Underworld Rival?',
        options: [
          'An established veteran Fixer who thinks you are encroaching on their territory.',
          'A ruthless crime syndicate that wants to absorb your brokerage into their cartel.',
          'A former client who lost everything on a deal and blames you.',
          'A corrupt customs official demanding half your profits in protection money.'
        ]
      }
    ]
  },
  {
    id: 'nomad',
    name: 'Nomad',
    tagline: 'Road Warriors & Highway Clan Navigators',
    badgeColor: '#ff9900',
    quote: '"You live in concrete cages and call it freedom. We have the open highway, our clan, and four thousand horsepower beneath the hood."',
    generalDescription: 'Nomads are the fierce, family-bound survivors who left the collapsing cities to form massive highway convoys across the ruined Badlands of North America. Bound by blood and honor, they control the transport routes, run inter-city smuggling, and protect their rolling cities with heavily armed combat vehicles.',
    roleAbilityName: 'Moto',
    roleAbilityDescription: 'Moto grants the Nomad direct access to their clan\'s shared Family Motorpool, allowing them to requisition vehicles and install devastating combat upgrades.',
    roleAbilityMechanics: [
      {
        title: 'Vehicle Access Pool',
        details: 'Requisition free clan vehicles: Compact Cars, Chopper Motorcycles, Road Jets, Armored Pickups, Cabin Cruisers, Gyrocopters, and Aerodynes.'
      },
      {
        title: 'Heavy Armor Plating',
        details: 'Reinforces the vehicle chassis, increasing Stopping Power (SP) to resist anti-materiel rifle and rocket fire.'
      },
      {
        title: 'NOS Supercharger',
        details: 'Injects nitrous oxide into the engine, dramatically boosting top speed and acceleration for high-speed chases.'
      },
      {
        title: 'Mounted Weaponry',
        details: 'Mounts heavy machine guns, rocket pods, or autocannons directly to the vehicle chassis with remote-firing controls.'
      },
      {
        title: 'Mobile Living Quarters',
        details: 'Converts vehicle interior into an armored habitat with bunks, kitchen, water filtration, and medical bays.'
      },
      {
        title: 'On-Board Netrunner Deck',
        details: 'Installs an integrated cyberdeck station for companion netrunners to hack while on the move.'
      }
    ],
    keySkills: [
      { name: 'Drive Land Vehicle', stat: 'REF', description: 'High-speed stunt driving, drifting, obstacle avoidance, and ramming.' },
      { name: 'Land Vehicle Tech', stat: 'TECH', description: 'Overhauling engines, repairing blown tires, and rebuilding transmissions.' },
      { name: 'Wilderness Survival', stat: 'INT', description: 'Finding water, navigating radioactive dust storms, and tracking in the Badlands.' },
      { name: 'Shoulder Arms', stat: 'REF', description: 'Proficiency with sniper rifles, shotguns, and hunting carbines.' },
      { name: 'Animal Handling', stat: 'INT', description: 'Training combat hounds, horses, and livestock kept by nomadic clans.' }
    ],
    roleLifepathQuestions: [
      {
        question: 'Which Nomad Family / Nation do you belong to?',
        options: [
          'Aldecaldos: Legendary transportation, engineering, and mercenary clan.',
          'Jodes: Mid-western farmers, roadbuilders, and heavy salvage specialists.',
          'Blood Nation: Fierce, disciplined highway warriors guarding convoy lines.',
          'The Wraiths: Renegade outcasts (Raffen Shiv) living by pure banditry.',
          'Snake Nation: Massive federation of western desert survivalists.'
        ]
      },
      {
        question: 'What is your Pack\'s Primary Economy?',
        options: [
          'Long-haul inter-city cargo transport and smuggling through corporate borders.',
          'Highway convoy escort and mercenary route security.',
          'Industrial salvage and mineral extraction in abandoned towns.',
          'Agricultural cultivation and nomadic livestock herding.'
        ]
      },
      {
        question: 'What is your Status in the Family?',
        options: [
          'Honored Scout: The eyes and ears of the convoy, always riding out front.',
          'Chief Grease-Monkey: The mechanic keeping the family\'s wheels turning.',
          'Combat Road Captain: Leading the gun-trucks in defense against bandits.',
          'Exiled Sibling: Sent to Night City to redeem yourself after a grave mistake.'
        ]
      }
    ]
  }
];

/**
 * Edition-aware Netrunner dossier for Cyberpunk Edgerunners (2070s) campaigns.
 * Original paraphrased mechanics summary based on 2070s Neuroport & Quickhacking rules.
 */
export const EDGERUNNERS_NETRUNNER_GUIDE: RoleDetailedInfo = {
  id: 'netrunner',
  name: 'Netrunner',
  tagline: 'Neuroport Quickhackers & 2070s Net Breachers',
  badgeColor: '#fcee09',
  quote: '"Every gonk walking down Kabuki wears an open Neuroport. Crack their Passkey once, and their own chrome fights your battle."',
  generalDescription:
    'In the 2070s, personal Neuroports link nearly every citizen, mercenary, and drone directly to local wireless networks. Rather than relying solely on jacking into isolated Access Points, Edgerunners-era Netrunners retain classic NET Architecture diving while unleashing real-time Quickhacks directly against living targets, vehicles, and networked security through Cyberdeck RAM.',
  roleAbilityName: 'Interface (2070s Quickhacking)',
  roleAbilityDescription:
    'Interface governs both traditional Net Architecture breaches and 2070s wireless Quickhacking. Instead of spending turns jacking in alone, you breach a target Neuroport\'s Passkey and expend rechargeable Cyberdeck RAM to trigger Combat, Control, Covert, or Ultimate effects in line of sight.',
  roleAbilityMechanics: [
    {
      title: 'Breach Passkey & Self-ICE',
      details:
        'Before uploading Quickhacks onto an opponent\'s Neuroport, roll Interface + 1d10 against their Self-ICE / Willpower defense to crack their Passkey. Once breached, all loaded Quickhacks remain usable against that target during the encounter.'
    },
    {
      title: 'Cyberdeck RAM & Passive Recovery',
      details:
        'Your 2070s Cyberdeck stores a pool of RAM Units alongside Hardware/Program slots. Quickhacks consume RAM based on tier and automatically recharge each round out of direct overload, rewarding tactical sequencing over pure brute force.'
    },
    {
      title: 'Covert & Control Quickhacks',
      details:
        'Stealth and battlefield manipulation scripts (such as optics jamming, sensory pings, weapon lockups, and cyberware disruptions) let you blind snipers, expose linked squadmates through camera feeds, and shut down Sandevistans mid-fight.'
    },
    {
      title: 'Combat & Ultimate Quickhacks',
      details:
        'Offensive daemon payloads overload thermal regulation, short-circuit conductive chrome, or force catastrophic neural feedback. Ultimate scripts consume heavy RAM to neutralize or panic high-threat targets in a single breach window.'
    },
    {
      title: 'Access Points & Classic NET Dives',
      details:
        'Classic Scanner, Backdoor, Pathfinder, Control, Slide, and Virus Net Actions remain active whenever invading hardened local NET Architectures, isolated corporate servers, or Black ICE-guarded vaults.'
    },
    {
      title: 'Daemon & Monowire Synergy',
      details:
        '2070s Netrunners can pair optical-line breaches with Monowire data-jack conduits and smart-linked weapons, extending breach range through hacked cameras (Sub-Networks) while staying behind cover.'
    }
  ],
  keySkills: [
    { name: 'Interface', stat: 'INT', description: 'Governs Passkey breaches, Quickhack uploads, and Net Architecture combat.' },
    { name: 'Cryptography', stat: 'INT', description: 'Decrypting corporate subnets, Neuroport logs, and locked daemon shards.' },
    { name: 'Electronics/Security Tech', stat: 'TECH', description: 'Modifying 2070s cyberdecks, RAM modules, and hardened access junctions.' },
    { name: 'Cybertech', stat: 'TECH', description: 'Maintaining Neuroport buses, cooling heatsinks, and Self-ICE shielding.' },
    { name: 'Perception / Concentration', stat: 'INT / WILL', description: 'Spotting tagged network silhouettes and resisting counter-quickhack feedback.' }
  ],
  roleLifepathQuestions: [
    {
      question: 'Where did you get your 2070s Cyberdeck & Neuroport?',
      options: [
        'Salvaged out of a crashed Kang Tao AV and rebuilt in a Watson garage.',
        'Stolen from an Arasaka Academy courier who underestimated a street kid.',
        'Gifted by an aging Netwatch turncoat hiding past the Dogtown wall.',
        'Bought piecemeal with scavenged BDs and fixer favors in Kabuki.'
      ]
    },
    {
      question: 'What is your preferred 2070s Breach Style?',
      options: [
        'Ghost Proxy: Blind cameras, drop pings, and wipe whole patrols from across the street.',
        'Combat Netrunner: Dual-wielding Monowire breaches and Short Circuit bursts on the front line.',
        'Systems Hijacker: Taking turrets, combat bots, and armored doors before a shot fires.',
        'Deep Diver: Hunting relic corporate subnets behind Black ICE walls.'
      ]
    },
    {
      question: 'Who is hunting your subnet signature?',
      options: [
        'A Voodoo Boys net-coven whose Dogtown relay you tapped.',
        'NetWatch trace agents flagging your custom Overclock firmware.',
        'An Arasaka counter-intel runner who still tracks your Neuroport trace.',
        'A Braindance syndicate whose encrypted master files you leaked.'
      ]
    }
  ]
};

export function getRolesKnowledgeForEdition(edition?: CampaignEdition | null): RoleDetailedInfo[] {
  if (edition !== 'cyberpunk_edgerunners_2070s') {
    return ROLES_KNOWLEDGE_DATA;
  }
  return ROLES_KNOWLEDGE_DATA.map((role) =>
    role.id === 'netrunner' ? EDGERUNNERS_NETRUNNER_GUIDE : role
  );
}
