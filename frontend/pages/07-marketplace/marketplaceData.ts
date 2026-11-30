import { MarketplaceCategory, MarketplaceItem } from '../../types/inventory';

export const MARKETPLACE_TABS: { id: MarketplaceCategory; label: string }[] = [
  { id: 'weapons', label: 'WEAPONS' },
  { id: 'consumables', label: 'CONSUMABLES' },
  { id: 'vehicles', label: 'VEHICLES' },
  { id: 'ripperdocs', label: 'RIPPER DOCS' }
];

export const INITIAL_MARKETPLACE_ITEMS: MarketplaceItem[] = [
  {
    id: 'malorian-arms-3516',
    name: 'MALORIAN ARMS 3516',
    category: 'weapons',
    type: 'Pistol',
    price: 1200,
    description: 'A reliable and affordable sidearm, the Malorian Arms 3516 is a popular choice among street-level mercs and lawmen alike. Simple, effective, and easy to maintain.',
    specs: {
      damage: '4d6',
      range: 'Medium',
      rof: 'Semi-Auto',
      magazine: 12,
      caliber: '9mm',
      weight: '1.2 kg'
    },
    requirements: {
      skill: 'Handgun',
      ref: 8,
      tech: 5
    },
    attachmentsSummary: {
      muzzle: '(Empty)',
      optics: '(Empty)',
      underbarrel: '(Empty)',
      magazine: '(Standard)',
      siderail: '(Empty)'
    },
    detailsBullets: [
      '9mm caliber',
      'Semi-automatic',
      '12 round magazine',
      'Reliable, durable, and easy to maintain'
    ]
  },
  {
    id: 'arasaka-1204',
    name: 'ARASAKA 1204',
    category: 'weapons',
    type: 'Pistol',
    price: 2800,
    description: 'Precision corporate sidearm featuring hardened chrome barrel and internal recoil dampers.',
    specs: {
      damage: '4d6',
      range: 'Medium',
      rof: 'Semi-Auto',
      magazine: 12,
      caliber: '9mm',
      weight: '1.2 kg'
    },
    requirements: {
      skill: 'Handgun',
      ref: 8,
      tech: 6
    },
    attachmentsSummary: {
      muzzle: 'Suppressor',
      optics: '(Empty)',
      underbarrel: '(Empty)',
      magazine: 'Extended Mag',
      siderail: '(Empty)'
    },
    detailsBullets: [
      'Smart-link compatible',
      'Integrated micro-compensator',
      'Standard issue Arasaka security sidearm'
    ]
  },
  {
    id: 'kagami-r7',
    name: 'KAGAMI R-7',
    category: 'weapons',
    type: 'SMG',
    price: 3500,
    description: 'High rate of fire submachine gun built for tight corridor engagements and vehicle drive-bys.',
    specs: {
      damage: '2d6',
      range: 'Close',
      rof: 'Auto / 3',
      magazine: 30,
      caliber: '9mm',
      weight: '1.5 kg'
    },
    requirements: {
      skill: 'Autofire',
      ref: 7,
      tech: 4
    },
    detailsBullets: [
      '1100 RPM cyclic rate',
      'Foldable skeletal stock',
      '30-round stick magazine'
    ]
  },
  {
    id: 'militech-m10af',
    name: 'MILITECH M-10AF',
    category: 'weapons',
    type: 'Assault Rifle',
    price: 4200,
    description: 'Workhorse assault rifle of the Corporate Wars. Uncompromising ballistic velocity and rugged durability.',
    specs: {
      damage: '5d6',
      range: 'Long',
      rof: 'Semi / Burst',
      magazine: 30,
      caliber: '5.56 NATO',
      weight: '3.5 kg'
    },
    requirements: {
      skill: 'Shoulder Arms',
      ref: 8,
      tech: 5
    },
    detailsBullets: [
      'Top Picatinny rail',
      'Mil-spec chrome bolt assembly',
      'Burst fire trigger group'
    ]
  },
  {
    id: 'db2-satara',
    name: 'DB-2 SATARA',
    category: 'weapons',
    type: 'Shotgun',
    price: 3800,
    description: 'Double-barreled tech shotgun that fires tungsten-clad sabots with electromagnetic acceleration.',
    specs: {
      damage: '3d6',
      range: 'Close',
      rof: '2',
      magazine: 2,
      caliber: '12 Gauge Tech',
      weight: '4.0 kg'
    },
    requirements: {
      skill: 'Shotgun',
      ref: 8,
      tech: 7
    },
    detailsBullets: [
      'Electromagnetic coil rails',
      'Penetrates light cover',
      'Twin break-action breach'
    ]
  },
  {
    id: 'overwatch',
    name: 'OVERWATCH',
    category: 'weapons',
    type: 'Sniper Rifle',
    price: 6500,
    description: 'Heavy sniper rifle with integral multi-stage sound suppression. The apex predator of long-range engagements.',
    specs: {
      damage: '5d6',
      range: 'Extreme',
      rof: 'Bolt-Action',
      magazine: 4,
      caliber: '.50 Cal',
      weight: '4.8 kg'
    },
    requirements: {
      skill: 'Sniper Rifle',
      ref: 9,
      tech: 6
    },
    detailsBullets: [
      'Built-in silencer shroud',
      'Smart ballistic computer hookup',
      'Armor-piercing capacity'
    ]
  },
  {
    id: 'kendachi-monosword',
    name: 'KENDACHI MONOSWORD',
    category: 'weapons',
    type: 'Melee',
    price: 1800,
    description: 'Monofilament razor blade engineered by Kendachi. Cuts through synthetic armor like heated wire through butter.',
    specs: {
      damage: '3d6',
      range: 'Melee',
      rof: '2',
      weight: '1.2 kg'
    },
    requirements: {
      skill: 'Melee Weapon',
      ref: 8,
      tech: 4
    },
    detailsBullets: [
      'Single-molecule cutting edge',
      'Counterweighted hilt',
      'Negates half of soft armor SP'
    ]
  },
  {
    id: 'tsunami-nekomata',
    name: 'TSUNAMI NEKOMATA',
    category: 'weapons',
    type: 'Heavy Weapon',
    price: 8000,
    description: 'Kinetic rail platform that discharges energized metal flechettes at hypersonic velocities.',
    specs: {
      damage: '4d6',
      range: 'Extreme',
      rof: 'Semi-Auto',
      magazine: 10,
      caliber: 'Rail Flechette',
      weight: '5.2 kg'
    },
    requirements: {
      skill: 'Heavy Weapons',
      ref: 9,
      tech: 8
    },
    detailsBullets: [
      'Charge-up kinetic capacitor',
      'Punctures reinforced blast walls',
      'Digital optic with lead indicator'
    ]
  },
  {
    id: 'stamina-booster',
    name: 'STAMINA BOOSTER',
    category: 'consumables',
    type: 'Consumable',
    price: 250,
    description: 'Bio-stimulant hypo. Flushes lactic acid and triggers adrenaline reserves for 60 minutes.',
    specs: {
      damage: '+2 MOVE',
      weight: '0.2 kg'
    },
    requirements: {
      skill: 'First Aid'
    },
    detailsBullets: [
      'Instantaneous bio-delivery',
      '+2 to Movement stat for 1 hour',
      'Trauma Team field approved'
    ]
  },
  {
    id: 'medkit',
    name: 'MEDKIT',
    category: 'consumables',
    type: 'Consumable',
    price: 350,
    description: 'Emergency combat trauma pack. Contains hemostatic coagulant spray, suture guns, and pain inhibitors.',
    specs: {
      damage: '+10 HP',
      weight: '0.5 kg'
    },
    requirements: {
      skill: 'Paramedic'
    },
    detailsBullets: [
      'Stabilizes Critical Injuries',
      'Restores 10 Hit Points',
      'Single patient application'
    ]
  },
  {
    id: 'frag-grenade',
    name: 'FRAG GRENADE',
    category: 'consumables',
    type: 'Consumable',
    price: 150,
    description: 'High-explosive anti-personnel fragmentation grenade with dual-mode electronic timer and impact detonator.',
    specs: {
      damage: '6d6',
      range: 'Thrown',
      weight: '0.4 kg'
    },
    requirements: {
      skill: 'Athletics'
    },
    detailsBullets: [
      '6d6 explosive blast in 10x10m area',
      'Shrapnel shreds light armor',
      'Variable fuse delay: 1 to 5 seconds'
    ]
  },
  {
    id: 'smart-glasses',
    name: 'SMART GLASSES',
    category: 'ripperdocs',
    type: 'Cyberware',
    price: 1200,
    description: 'Eyewear with micro-projector HUD displaying weapon telemetry, ammo counters, and biometric threat assessments.',
    specs: {
      range: 'Sensor HUD',
      weight: '0.3 kg'
    },
    requirements: {
      skill: 'Cybertech'
    },
    detailsBullets: [
      'Smart-link targeting reticle',
      'Low-light and thermal imaging',
      'No Humanity Loss external accessory'
    ]
  },
  {
    id: 'yaiba-kusanagi',
    name: 'YAIBA KUSANAGI',
    category: 'vehicles',
    type: 'Vehicle',
    price: 25000,
    description: 'Iconic sport motorcycle built by Yaiba. Aerodynamic carbon-fiber fairings and electric turbine deliver 240 km/h top speeds.',
    specs: {
      range: '240 km/h Top Speed',
      weight: '220 kg'
    },
    requirements: {
      skill: 'Drive Land Vehicle',
      ref: 8
    },
    detailsBullets: [
      'All-wheel gyro stabilization',
      'Ceramic disk anti-lock brakes',
      'Two-seater sport frame'
    ]
  },
  {
    id: 'thorton-galena',
    name: 'THORTON GALENA',
    category: 'vehicles',
    type: 'Vehicle',
    price: 18000,
    description: 'Reliable economy compact favored by Nomads and budget mercs across the outskirts of Night City.',
    specs: {
      range: '160 km/h Top Speed',
      weight: '1100 kg'
    },
    requirements: {
      skill: 'Drive Land Vehicle',
      ref: 6
    },
    detailsBullets: [
      'Reinforced steel roll-cage',
      'Easy to repair in the wasteland',
      'Seating for 4 passengers + cargo'
    ]
  },
  {
    id: 'rayfield-aeron',
    name: 'RAYFIELD AERON',
    category: 'vehicles',
    type: 'Vehicle',
    price: 45000,
    description: 'Ultra-luxury corporate hypercar. CrystalDome virtual interior and bulletproof composite armor plates.',
    specs: {
      range: '320 km/h Top Speed',
      weight: '1650 kg'
    },
    requirements: {
      skill: 'Drive Land Vehicle',
      ref: 8
    },
    detailsBullets: [
      'CrystalDome 360-degree cameras',
      'SP 20 hardened ballistic windows',
      'Synthetic leather cocktail cabin'
    ]
  },
  {
    id: 'quadra-type-66',
    name: 'QUADRA TYPE-66',
    category: 'vehicles',
    type: 'Vehicle',
    price: 38000,
    description: 'Aggressive street muscle car with supercharged V8 combustion engine. Pure raw horsepower and rubber-burning attitude.',
    specs: {
      range: '280 km/h Top Speed',
      weight: '1450 kg'
    },
    requirements: {
      skill: 'Drive Land Vehicle',
      ref: 7
    },
    detailsBullets: [
      'Twin-turbocharged high displacement engine',
      'Rear-wheel drift handling',
      'Classic 2070s retro-futuristic styling'
    ]
  }
];
