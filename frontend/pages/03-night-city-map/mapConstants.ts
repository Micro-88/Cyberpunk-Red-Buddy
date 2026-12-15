import {
  DistrictPresetZone,
  GigMissionStatus,
  MapDrawingTool,
  MapPoiCategory,
} from '../../types/map';

export const POI_CATEGORY_META: Record<
  MapPoiCategory,
  { label: string; shortLabel: string; color: string; badgeBg: string; defaultIcon: string }
> = {
  rp_location: {
    label: 'RP Location',
    shortLabel: 'RP LOC',
    color: '#00f0ff',
    badgeBg: 'rgba(0, 240, 255, 0.16)',
    defaultIcon: 'bar',
  },
  gig: {
    label: 'Gig / Contract',
    shortLabel: 'GIG',
    color: '#ffb700',
    badgeBg: 'rgba(255, 183, 0, 0.16)',
    defaultIcon: 'mission',
  },
  faction_location: {
    label: 'Faction Location',
    shortLabel: 'FACTION',
    color: '#ff003c',
    badgeBg: 'rgba(255, 0, 60, 0.18)',
    defaultIcon: 'corp',
  },
  secret_location: {
    label: 'Secret Location',
    shortLabel: 'SECRET',
    color: '#c77dff',
    badgeBg: 'rgba(199, 125, 255, 0.18)',
    defaultIcon: 'secret',
  },
};

export const POI_ICON_OPTIONS: Array<{ id: string; label: string; glyph: string }> = [
  { id: 'pin', label: 'Marker Pin', glyph: '📍' },
  { id: 'bar', label: 'Bar / Club', glyph: '🍸' },
  { id: 'club', label: 'Nightclub', glyph: '🎵' },
  { id: 'clinic', label: 'Ripperdoc / Clinic', glyph: '🩺' },
  { id: 'fixer', label: 'Fixer Meet', glyph: '💼' },
  { id: 'corp', label: 'Corp / Faction HQ', glyph: '🏢' },
  { id: 'danger', label: 'Combat / Danger Zone', glyph: '⚠' },
  { id: 'mission', label: 'Gig Target', glyph: '🎯' },
  { id: 'secret', label: 'Hidden / Secret', glyph: '👁' },
  { id: 'home', label: 'Safehouse / Apartment', glyph: '🏠' },
];

export function getPoiGlyph(iconId: string): string {
  return POI_ICON_OPTIONS.find((item) => item.id === iconId)?.glyph ?? '📍';
}

export const GIG_STATUS_META: Record<
  GigMissionStatus,
  { label: string; color: string }
> = {
  available: { label: 'AVAILABLE', color: '#00ff88' },
  active: { label: 'ACTIVE', color: '#00f0ff' },
  completed: { label: 'COMPLETED', color: '#a0a0ad' },
  failed: { label: 'FAILED', color: '#ff335e' },
  hidden: { label: 'HIDDEN (GM ONLY)', color: '#c77dff' },
};

export const DRAWING_TOOLS: Array<{ id: MapDrawingTool; label: string; hint: string }> = [
  { id: 'pan', label: 'Pan / Select', hint: 'Pan map or click shapes/POIs' },
  { id: 'point', label: 'Point', hint: 'Click map to drop a drawn marker' },
  { id: 'line', label: 'Line', hint: 'Click points, double-click or Finish to save line' },
  { id: 'polygon', label: 'Polygon', hint: 'Click vertices, double-click or Finish to close shape' },
  { id: 'circle', label: 'Circle', hint: 'Click & drag from center outward' },
  { id: 'rectangle', label: 'Rectangle', hint: 'Click & drag opposite corners' },
  { id: 'text', label: 'Text', hint: 'Click map to place a text label annotation' },
  { id: 'eraser', label: 'Eraser', hint: 'Click any existing drawing to delete it' },
];

export const DRAWING_COLOR_PALETTE = [
  '#ff003c',
  '#00f0ff',
  '#ffb700',
  '#00ff88',
  '#c77dff',
  '#ffffff',
];

export const NIGHT_CITY_2045_DISTRICTS: DistrictPresetZone[] = [
  {
    id: 'watson',
    name: 'WATSON DEVELOPMENT',
    threat: 'HIGH',
    faction: 'Maelstrom & Tyger Claws',
    description: 'Northside industrial sprawl, Kabuki neon markets, and Little China clinics.',
    x: 0.46,
    y: 0.25,
    zoomLevel: 2.2,
  },
  {
    id: 'westbrook',
    name: 'WESTBROOK / NEW WESTBROOK',
    threat: 'MEDIUM',
    faction: 'Tyger Claws & Corporate Enclaves',
    description: 'Upper-tier entertainment corridors and Executive residential zones.',
    x: 0.61,
    y: 0.41,
    zoomLevel: 2.2,
  },
  {
    id: 'citycenter',
    name: 'CITY CENTER / HOT ZONE',
    threat: 'EXTREME',
    faction: 'Militech & Rebuilding Authorities',
    description: 'Night City corporate core and cratered 4th Corporate War reconstruction zone.',
    x: 0.48,
    y: 0.46,
    zoomLevel: 2.6,
  },
  {
    id: 'heywood',
    name: 'HEYWOOD',
    threat: 'HIGH',
    faction: 'Valentinos & Reclaimers',
    description: 'Dense residential towers, industrial avenues, and cargo rail corridors.',
    x: 0.49,
    y: 0.59,
    zoomLevel: 2.2,
  },
  {
    id: 'santodomingo',
    name: 'SANTO DOMINGO / RANCHO',
    threat: 'HIGH',
    faction: '6th Street Gang',
    description: 'Suburban reclaim zones, megaplants, and corporate logistics hubs.',
    x: 0.64,
    y: 0.61,
    zoomLevel: 2.1,
  },
  {
    id: 'pacifica',
    name: 'PACIFICA / COMBAT ZONE',
    threat: 'EXTREME',
    faction: 'Voodoo Boys, Scavengers & Boostergangs',
    description: 'Coastal ruins and unpoliced Combat Zone sectors.',
    x: 0.39,
    y: 0.74,
    zoomLevel: 2.2,
  },
  {
    id: 'badlands',
    name: 'OUTSKIRTS & BADLANDS',
    threat: 'MEDIUM',
    faction: 'Nomad Packs & Raffen Shiv',
    description: 'Contaminated perimeter highways, agro-domes, and Nomad convoy routes.',
    x: 0.74,
    y: 0.28,
    zoomLevel: 1.5,
  },
];

export const NIGHT_CITY_2077_DISTRICTS: DistrictPresetZone[] = [
  {
    id: 'ncx-77',
    name: 'NCX ORBITAL AIR SPACEPORT',
    threat: 'HIGH',
    faction: 'Orbital Air & NCPD',
    description: 'Morro Rock island launch complex connecting Night City to Luna & Crystal Palace.',
    x: 0.23,
    y: 0.39,
    zoomLevel: 2.3,
  },
  {
    id: 'watson-77',
    name: 'WATSON // NORTHSIDE & KABUKI',
    threat: 'HIGH',
    faction: 'Maelstrom, Tyger Claws & The Mox',
    description: 'Industrial docks, Afterlife fixer turf, Kabuki alley clinics, and Megabuilding H10.',
    x: 0.43,
    y: 0.23,
    zoomLevel: 2.3,
  },
  {
    id: 'westbrook-77',
    name: 'WESTBROOK // JAPANTOWN & NORTH OAK',
    threat: 'MEDIUM',
    faction: 'Tyger Claws & Corporate Enclaves',
    description: 'Neon entertainment strips, Jig-Jig Street, and affluent North Oak estates.',
    x: 0.51,
    y: 0.34,
    zoomLevel: 2.3,
  },
  {
    id: 'citycenter-77',
    name: 'CITY CENTER // CORPO PLAZA',
    threat: 'EXTREME',
    faction: 'Arasaka, Militech & Kang Tao',
    description: 'Armored corporate skyscrapers, Arasaka Tower, and high-security Downtown loops.',
    x: 0.44,
    y: 0.49,
    zoomLevel: 2.6,
  },
  {
    id: 'heywood-77',
    name: 'HEYWOOD // VISTA DEL REY & THE GLEN',
    threat: 'HIGH',
    faction: 'Valentinos & NCPD',
    description: 'Dense residential megablocks, canal bridges, and Valentinos street strongholds.',
    x: 0.42,
    y: 0.62,
    zoomLevel: 2.3,
  },
  {
    id: 'santodomingo-77',
    name: 'SANTO DOMINGO // ARROYO & RANCHO',
    threat: 'HIGH',
    faction: '6th Street Gang',
    description: 'Power grid megastructures, heavy factories, and patriotic 6th Street patrols.',
    x: 0.54,
    y: 0.63,
    zoomLevel: 2.3,
  },
  {
    id: 'pacifica-77',
    name: 'PACIFICA // COASTVIEW & DOGTOWN',
    threat: 'EXTREME',
    faction: 'Voodoo Boys & Barghest',
    description: 'Walled off combat zone, stadium fortress, and Blackwall net-enclaves.',
    x: 0.45,
    y: 0.77,
    zoomLevel: 2.3,
  },
  {
    id: 'badlands-77',
    name: 'BADLANDS // EASTERN HIGHWAY',
    threat: 'MEDIUM',
    faction: 'Nomad Packs & Raffen Shiv',
    description: 'Desert solar farms, smuggling highways, and Aldecaldos camp routes.',
    x: 0.78,
    y: 0.61,
    zoomLevel: 1.7,
  },
];
