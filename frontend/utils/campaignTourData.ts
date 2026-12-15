export interface CampaignTourStep {
  id: string;
  title: string;
  description: string;
  lockedDescription?: string;
  route: string;
  gmRosterTab?: 'player_characters' | 'npcs' | 'downtime' | 'ip_management';
  targetSelector: string;
  fallbackSelector?: string;
  requiresCharacterForPlayer?: boolean;
}

export const PLAYER_TOUR_STEPS: CampaignTourStep[] = [
  {
    id: 'player-dashboard',
    title: 'Campaign Dashboard',
    description:
      'Welcome to Night City. Your Campaign Dashboard summarizes your operatives, quick navigation, and campaign status.',
    route: 'home',
    targetSelector: '[data-tour="player-dashboard-hub"]',
    fallbackSelector: '[data-tour="player-sidebar"]',
  },
  {
    id: 'player-creator',
    title: 'Character Creator',
    description:
      'Use the Character Creator to build your Cyberpunk RED edgerunner using Streetrat, Edgerunner, or Complete packages.',
    route: 'home',
    targetSelector: '[data-tour="player-create-btn"]',
    fallbackSelector: '[data-tour="player-sidebar"]',
  },
  {
    id: 'player-selection',
    title: 'Character Selection & Your Crew',
    description:
      'Switch between your created characters anytime and inspect which operatives your squadmates currently have active via Your Crew.',
    route: 'player-characters',
    targetSelector: '[data-tour="crew-badge"]',
    fallbackSelector: '[data-tour="player-sidebar"]',
  },
  {
    id: 'player-sheet',
    title: 'Character Sheet & Healing',
    description:
      'Track your core stats, skills, Critical Injuries, and natural Cyberpunk RED recovery in one place.',
    lockedDescription:
      'Your Character Sheet unlocks as soon as you create your first character. Start in the Character Creator whenever you are ready.',
    route: 'character-overview',
    targetSelector: '[data-tour="player-sidebar"]',
    requiresCharacterForPlayer: true,
  },
  {
    id: 'player-inventory',
    title: 'Inventory Manager',
    description:
      'Manage carried gear, weights, armor, consumables, and Eurobucks earned through Downtime, Marketplace, and GM rewards.',
    lockedDescription:
      'Inventory Manager unlocks once you create a character. Each character keeps their own independent inventory and EB balance.',
    route: 'inventory',
    targetSelector: '[data-tour="player-sidebar"]',
    requiresCharacterForPlayer: true,
  },
  {
    id: 'player-weapons',
    title: 'Weapon Stash',
    description:
      'Equip weapons, track magazine capacities and attachments, and manage combat armor readiness.',
    lockedDescription:
      'Weapon Stash unlocks once you create a character. You will be able to manage weapons, ammo, and attachments per operative.',
    route: 'weapon-stash',
    targetSelector: '[data-tour="player-sidebar"]',
    requiresCharacterForPlayer: true,
  },
  {
    id: 'player-cyberware',
    title: 'Cyberware & Quickchange',
    description:
      'Inspect neural, eye, limb, and body cyberware systems, track Humanity Loss, and hot-swap Quickchange modules when installed.',
    lockedDescription:
      'Cyberware management unlocks once you create a character, letting you install cybernetics and monitor Humanity.',
    route: 'cybernetics',
    targetSelector: '[data-tour="player-sidebar"]',
    requiresCharacterForPlayer: true,
  },
  {
    id: 'player-downtime',
    title: 'Downtime & Natural Healing',
    description:
      'Between gigs, run Hustle, Therapy, or Cyberware Installation during Downtime while your stabilized HP recovers daily.',
    route: 'downtime',
    targetSelector: '[data-tour="player-sidebar"]',
  },
  {
    id: 'player-marketplace',
    title: '24 Hour Marketplace',
    description:
      'Browse daily rotating Night Market shelves and purchase gear or cybernetics. Fixers unlock higher price tiers and Haggle perks.',
    route: 'marketplace',
    targetSelector: '[data-tour="player-sidebar"]',
  },
  {
    id: 'player-map',
    title: 'Interactive Night City Map',
    description:
      'Explore Night City districts, inspect discovered Points of Interest, and join active GM Gigs directly from the tactical map.',
    route: 'map',
    targetSelector: '[data-tour="player-sidebar"]',
  },
];

export const GM_TOUR_STEPS: CampaignTourStep[] = [
  {
    id: 'gm-dashboard',
    title: 'GM Dashboard',
    description:
      'Your streamlined Campaign Control Center shows crew counts, active targets, urgent alerts, quick actions, and live telemetry.',
    route: 'home',
    targetSelector: '[data-tour="gm-dashboard-overview"]',
    fallbackSelector: '[data-tour="gm-sidebar"]',
  },
  {
    id: 'gm-players-chars',
    title: 'Players & Characters',
    description:
      'Inspect every player character sheet, review Healing & Critical Injuries, award IP, or transfer characters between players and NPCs.',
    route: 'gm-roster',
    gmRosterTab: 'player_characters',
    targetSelector: '[data-tour="gm-nav-characters"]',
    fallbackSelector: '[data-tour="gm-sidebar"]',
  },
  {
    id: 'gm-npcs',
    title: 'NPC Management',
    description:
      'Create, search, filter, and activate campaign NPCs. Setting an NPC active lets you manage their inventory, weapons, and cyberware directly.',
    route: 'gm-roster',
    gmRosterTab: 'npcs',
    targetSelector: '[data-tour="gm-nav-npcs"]',
    fallbackSelector: '[data-tour="gm-sidebar"]',
  },
  {
    id: 'gm-inventory',
    title: 'Inventory Manager & Give Item',
    description:
      'Use Inventory Manager (GM View) to inspect any character’s gear or open the searchable Give Item popup for Weapons, Cyberware, and Food.',
    route: 'inventory',
    targetSelector: '[data-tour="gm-nav-inventory"]',
    fallbackSelector: '[data-tour="gm-sidebar"]',
  },
  {
    id: 'gm-currency',
    title: 'Currency Management (EB)',
    description:
      'Players cannot manually edit Eurobucks. Use GM Eurobucks on character sheets or inside Inventory Manager to reward or deduct EB with ledger history.',
    route: 'inventory',
    targetSelector: '[data-tour="gm-nav-management"]',
    fallbackSelector: '[data-tour="gm-sidebar"]',
  },
  {
    id: 'gm-cybernetics',
    title: 'Cyberware Management',
    description:
      'Review installed cyberware across any PC or NPC, grant cyberware assets, manage Homebrew cybernetics, and support Quickchange configurations.',
    route: 'cybernetics',
    targetSelector: '[data-tour="gm-nav-cybernetics"]',
    fallbackSelector: '[data-tour="gm-sidebar"]',
  },
  {
    id: 'gm-map',
    title: 'Campaign Map & Custom POIs',
    description:
      'Switch between Night City 2045 or your own uploaded custom maps, draw tactical zones, place POIs, and launch or complete Gigs.',
    route: 'map',
    targetSelector: '[data-tour="gm-nav-map"]',
    fallbackSelector: '[data-tour="gm-sidebar"]',
  },
  {
    id: 'gm-factions',
    title: 'Missions & Hybrid Factions',
    description:
      'Customize Night City factions specifically for your campaign or build completely original organizations without altering other campaigns.',
    route: 'factions',
    targetSelector: '[data-tour="gm-nav-factions"]',
    fallbackSelector: '[data-tour="gm-sidebar"]',
  },
  {
    id: 'gm-controls',
    title: 'GM Controls & Settings',
    description:
      'Manage Downtime healing & cycles, regenerate campaign invite codes, toggle audio, or restart this guided tour anytime from Settings.',
    route: 'settings',
    targetSelector: '[data-tour="gm-nav-settings"]',
    fallbackSelector: '[data-tour="gm-sidebar"]',
  },
];
