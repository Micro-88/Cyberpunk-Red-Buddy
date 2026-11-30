import { MapMarker, DistrictZone } from '../../types/map';
import { getAssetUrl } from '../../utils/assets';

export const MAP_CONFIG = {
  center: [0.723034, -0.759817] as [number, number],
  defaultZoom: 11,
  minZoom: 10,
  maxZoom: 18,
  maxNativeZoom: 16,
  tileUrls: {
    // Note: MapGenie tile server pattern is /{z}/{y}/{x}.jpg (row {y} before column {x})
    default: 'https://tiles.mapgenie.io/games/cyberpunk-2077/new/default-v2/{z}/{y}/{x}.jpg',
    satellite: 'https://tiles.mapgenie.io/games/cyberpunk-2077/new/sat-v1/{z}/{y}/{x}.jpg'
  },
  localAssets: {
    fullMap: getAssetUrl('/images/map-full.png'),
    overviewMap: getAssetUrl('/images/map-overview.png'),
    thumbnailMap: getAssetUrl('/images/map.jpg')
  }
};

export const NIGHT_CITY_DISTRICTS: DistrictZone[] = [
  {
    id: 'watson',
    name: 'WATSON',
    threat: 'HIGH',
    faction: 'Maelstrom & Tyger Claws',
    description: 'Industrial sprawl, factories, chop shops, and Kabuki markets. The starting stomping grounds of legendary edgerunners.',
    center: [0.738, -0.758],
    zoomLevel: 12
  },
  {
    id: 'westbrook',
    name: 'WESTBROOK',
    threat: 'MEDIUM',
    faction: 'Tyger Claws & Asian Corpos',
    description: 'Japantown neon nightlife, luxury high-rises, North Oak opulent villas, and high-stakes casinos.',
    center: [0.730, -0.748],
    zoomLevel: 12
  },
  {
    id: 'citycenter',
    name: 'CITY CENTER',
    threat: 'EXTREME',
    faction: 'Arasaka, Militech, Kang Tao',
    description: 'The monolithic corporate heart of Night City. Heavily fortified skyscrapers, private armies, and maximum surveillance.',
    center: [0.723, -0.758],
    zoomLevel: 13
  },
  {
    id: 'heywood',
    name: 'HEYWOOD',
    threat: 'HIGH',
    faction: 'Valentinos',
    description: 'Vibrant Latino cultural corridor, family estates, Vista Del Rey housing blocks, and high street violence.',
    center: [0.715, -0.764],
    zoomLevel: 12
  },
  {
    id: 'santodomingo',
    name: 'SANTO DOMINGO',
    threat: 'HIGH',
    faction: '6th Street Gang',
    description: 'Arroyo mega-factories, Coronado power generators, and toxic industrial smog. Run by patriotic veterans with heavy arms.',
    center: [0.710, -0.746],
    zoomLevel: 12
  },
  {
    id: 'pacifica',
    name: 'PACIFICA & COMBAT ZONE',
    threat: 'EXTREME',
    faction: 'Voodoo Boys & Animals',
    description: 'Abandoned resort ghost-town turned lawless combat zone. No NCPD presence, Netrunner enclaves, and underground gladiatorial pits.',
    center: [0.698, -0.762],
    zoomLevel: 12
  },
  {
    id: 'badlands',
    name: 'THE BADLANDS',
    threat: 'MEDIUM',
    faction: 'Aldecaldos & Raffen Shiv',
    description: 'Vast scorched desert surrounding Night City. Nomad convoys, solar farms, smuggling corridors, and abandoned oil fields.',
    center: [0.720, -0.725],
    zoomLevel: 11
  }
];

export const NIGHT_CITY_MARKERS: MapMarker[] = [
  // RIPPERDOCS
  {
    id: 'viktor_clinic',
    name: "Viktor's Clinic",
    category: 'ripperdoc',
    lat: 0.7372,
    lng: -0.7621,
    district: 'Watson',
    subdistrict: 'Little China',
    description: 'Legendary underground clinic run by Viktor Vector. Specializes in combat optics, neural wiring, and Trauma Team care.',
    threatLevel: 'LOW',
    iconColor: '#00f0ff',
    details: 'Equipped with Kiroshi Optical benches and neural surgical suites.'
  },
  {
    id: 'fingers_md',
    name: 'Fingers M.D.',
    category: 'ripperdoc',
    lat: 0.7291,
    lng: -0.7518,
    district: 'Westbrook',
    subdistrict: 'Japantown',
    description: 'Shady ripperdoc operating in back-alley Japantown. Sells second-hand reflex boosters and scavenged chrome.',
    threatLevel: 'MEDIUM',
    iconColor: '#00f0ff',
    details: 'Cheap chrome at the cost of dubious sanitary standards.'
  },
  {
    id: 'charter_ripper',
    name: 'Dr. Chrome (Arroyo)',
    category: 'ripperdoc',
    lat: 0.7095,
    lng: -0.7455,
    district: 'Santo Domingo',
    subdistrict: 'Arroyo',
    description: 'Heavy industrial ripperdoc specializing in hydraulic limbs, subdermal plating, and cyberware repair.',
    threatLevel: 'HIGH',
    iconColor: '#00f0ff',
    details: 'Heavy Militech and 6th Street clients.'
  },

  // BARS & ICONIC CLUBS
  {
    id: 'afterlife_bar',
    name: 'The Afterlife',
    category: 'bar',
    lat: 0.7342,
    lng: -0.7591,
    district: 'Watson',
    subdistrict: 'Little China',
    description: 'The ultimate temple for elite Edgerunners, Solos, and Netrunners. Named drinks honor deceased legends.',
    threatLevel: 'LOW',
    iconColor: '#ff003c',
    details: 'Claire Russell bartending. Major gigs brokered in the back booths.'
  },
  {
    id: 'lizzies_bar',
    name: "Lizzie's Bar",
    category: 'bar',
    lat: 0.7331,
    lng: -0.7552,
    district: 'Watson',
    subdistrict: 'Kabuki',
    description: 'Headquarters of the Moxes gang. Renowned for braindance entertainment and fierce protection of sex workers.',
    threatLevel: 'MEDIUM',
    iconColor: '#ff003c',
    details: 'Armed Mox guards with thermal katanas and heavy shotguns.'
  },
  {
    id: 'totentanz_club',
    name: 'Totentanz',
    category: 'bar',
    lat: 0.7441,
    lng: -0.7562,
    district: 'Watson',
    subdistrict: 'Northside',
    description: 'Brutal industrial neo-punk death metal club ruled by the Maelstrom boostergang. Shootouts are routine.',
    threatLevel: 'EXTREME',
    iconColor: '#ff003c',
    details: 'Body armor strongly advised before entering.'
  },
  {
    id: 'el_coyote_cojo',
    name: 'El Coyote Cojo',
    category: 'bar',
    lat: 0.7162,
    lng: -0.7621,
    district: 'Heywood',
    subdistrict: 'The Glen',
    description: 'Iconic neighborhood cantina run by Mama Welles. Central gathering point for the Valentinos.',
    threatLevel: 'LOW',
    iconColor: '#ff003c',
    details: 'Respect the house rules or answer to the family.'
  },

  // FIXERS & CONTACTS
  {
    id: 'rogue_afterlife',
    name: 'Rogue Amendiares (Queen of Afterlife)',
    category: 'fixer',
    lat: 0.7345,
    lng: -0.7594,
    district: 'Watson',
    subdistrict: 'Little China',
    description: 'Night City top-tier fixer. Brokering corporate black ops, high-stakes extractions, and multi-million ed contracts.',
    threatLevel: 'LOW',
    iconColor: '#ffcc00',
    details: 'Highest credibility and deepest corporate intelligence.'
  },
  {
    id: 'padre_heywood',
    name: 'Sebastian "Padre" Ibarra',
    category: 'fixer',
    lat: 0.7142,
    lng: -0.7635,
    district: 'Heywood',
    subdistrict: 'The Glen',
    description: 'Godfather fixer of Heywood. Devout, stern, and commanding respect from both lawmen and street gangs.',
    threatLevel: 'MEDIUM',
    iconColor: '#ffcc00',
    details: 'Specializes in street justice and gang dispute arbitration.'
  },
  {
    id: 'wakako_japantown',
    name: 'Wakako Okada',
    category: 'fixer',
    lat: 0.7298,
    lng: -0.7495,
    district: 'Westbrook',
    subdistrict: 'Japantown',
    description: 'The matriarch of Japantown. Controls gambling dens, pachinko parlors, and Tyger Claw business affairs.',
    threatLevel: 'MEDIUM',
    iconColor: '#ffcc00',
    details: 'Unrivaled connections across Asian syndicates and corporate logistics.'
  },
  {
    id: 'muamar_el_capitan',
    name: 'Muamar "El Capitan" Reyes',
    category: 'fixer',
    lat: 0.7088,
    lng: -0.7441,
    district: 'Santo Domingo',
    subdistrict: 'Arroyo',
    description: 'Automotive and logistics fixer. Sourcing combat vehicles, armored transports, and military hardware.',
    threatLevel: 'HIGH',
    iconColor: '#ffcc00',
    details: 'Best prices on vehicle armaments and cargo smuggling.'
  },

  // CORPORATE POWER CENTERS
  {
    id: 'arasaka_tower',
    name: 'Arasaka Tower',
    category: 'corpo',
    lat: 0.7241,
    lng: -0.7582,
    district: 'City Center',
    subdistrict: 'Corpo Plaza',
    description: 'Monolithic headquarters of the Arasaka Corporation. Site of the 2023 AHQ nuclear holocaust, rebuilt in immense obsidian black.',
    threatLevel: 'EXTREME',
    iconColor: '#ffffff',
    details: 'Automated turret defenses, drone swarms, and Adam Smasher personal guard.'
  },
  {
    id: 'militech_hq',
    name: 'Militech International HQ',
    category: 'corpo',
    lat: 0.7225,
    lng: -0.7571,
    district: 'City Center',
    subdistrict: 'Corpo Plaza',
    description: 'American defense contractor mega-fortress. Armed with railgun batteries and heavy tactical gunships.',
    threatLevel: 'EXTREME',
    iconColor: '#ffffff',
    details: 'High-threat military security perimeter.'
  },
  {
    id: 'kang_tao_building',
    name: 'Kang Tao Research Facility',
    category: 'corpo',
    lat: 0.7212,
    lng: -0.7592,
    district: 'City Center',
    subdistrict: 'Corpo Plaza',
    description: 'Specialists in Smart-weapon telemetric guidance systems and cybernetic combat AI.',
    threatLevel: 'EXTREME',
    iconColor: '#ffffff',
    details: 'Heavy EMP dampening fields active 24/7.'
  },

  // TRAUMA TEAM & MEDICAL EXTRACTION
  {
    id: 'trauma_center',
    name: 'Trauma Team HQ & Aerodrome',
    category: 'trauma',
    lat: 0.7208,
    lng: -0.7558,
    district: 'City Center',
    subdistrict: 'Downtown',
    description: 'Central operations center for Trauma Team International. Armed AV-4 gunships ready for 3-minute emergency extractions.',
    threatLevel: 'LOW',
    iconColor: '#00ff66',
    details: 'Platinum cardholders receive immediate armed combat triage.'
  },
  {
    id: 'watson_medical',
    name: 'Watson Medical Care Clinic',
    category: 'trauma',
    lat: 0.7365,
    lng: -0.7578,
    district: 'Watson',
    subdistrict: 'Little China',
    description: 'Public clinic providing prosthetics repair, cyberware detoxification, and emergency surgery.',
    threatLevel: 'MEDIUM',
    iconColor: '#00ff66',
    details: 'Overwhelmed emergency ward with armed gate guards.'
  },

  // HIGH-DANGER COMBAT ZONES
  {
    id: 'all_foods_plant',
    name: 'All Foods Meat Plant (Maelstrom)',
    category: 'danger',
    lat: 0.7461,
    lng: -0.7598,
    district: 'Watson',
    subdistrict: 'Northside',
    description: 'Fortified processing plant captured by Royce and Maelstrom. Packed with trip mines, automated sentries, and cyberpsychos.',
    threatLevel: 'EXTREME',
    iconColor: '#ff003c',
    details: 'Heavy cybernetic augmentations required to survive ambush.'
  },
  {
    id: 'grand_imperial_mall',
    name: 'Grand Imperial Mall (GIM)',
    category: 'danger',
    lat: 0.6978,
    lng: -0.7602,
    district: 'Pacifica',
    subdistrict: 'Coastview',
    description: 'Derelict mega-mall fortress held by the steroid-fueled Animals boostergang. Heavy machine-gun nests and cage fighting.',
    threatLevel: 'EXTREME',
    iconColor: '#ff003c',
    details: 'Home to Sasquatch and NetWatch deep-cover operatives.'
  },
  {
    id: 'dogtown_gate',
    name: 'Dogtown Checkpoint (Barghest)',
    category: 'danger',
    lat: 0.6952,
    lng: -0.7588,
    district: 'Pacifica',
    subdistrict: 'Dogtown',
    description: 'Kurt Hansen walled garrison city. Heavy tank blockades, biometric scans, and black-market arms trafficking.',
    threatLevel: 'EXTREME',
    iconColor: '#ff003c',
    details: 'Zero NCPD jurisdiction. Governed strictly by Barghest military law.'
  }
];
