export type MapProcessingStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';

export type CampaignMapType = 'default' | 'custom';

export type MapLayerTypeKey =
  | 'rp_location'
  | 'gig'
  | 'faction_location'
  | 'secret_location'
  | 'drawings'
  | 'annotations'
  | 'custom';

export type MapPoiCategory =
  | 'rp_location'
  | 'gig'
  | 'faction_location'
  | 'secret_location';

export type GigMissionStatus =
  | 'available'
  | 'active'
  | 'completed'
  | 'failed'
  | 'hidden';

export type MapDrawingType =
  | 'point'
  | 'line'
  | 'polygon'
  | 'circle'
  | 'rectangle'
  | 'text';

export type MapDrawingTool = 'pan' | MapDrawingType | 'eraser';

export interface CampaignMapRecord {
  id: string;
  campaignId: string;
  defaultMapId: string | null;
  mapName: string;
  description: string;
  mapType: CampaignMapType;
  originalImagePath: string | null;
  tileStoragePath: string | null;
  imageWidth: number;
  imageHeight: number;
  tileSize: number;
  maxZoomLevel: number;
  tileFormat: 'webp' | 'png' | 'jpg';
  processingStatus: MapProcessingStatus;
  processingProgress: number;
  processingError: string | null;
  processingJobId: string | null;
  processingStartedAt: string | null;
  isActiveDefault: boolean;
  createdBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface CampaignMapLayerRecord {
  id: string;
  campaignId: string;
  mapId: string;
  layerName: string;
  layerType: MapLayerTypeKey;
  isVisibleToPlayers: boolean;
  isEnabled: boolean;
  displayOrder: number;
  createdAt: string | null;
}

export interface CampaignMapPoiAdditionalData {
  district?: string;
  subCategory?: string;
  threatLevel?: string;
  missionTitle?: string;
  fixerName?: string;
  rewardEb?: number | null;
  rewardRevealed?: boolean;
  maxPlayers?: number | null;
  difficulty?: string;
  missionStatus?: GigMissionStatus;
  associatedNpcs?: string;
  completedAt?: string;
  factionName?: string;
  locationDetails?: string;
}

export interface CampaignMapGigParticipantRecord {
  id: string;
  poiId: string;
  userId: string;
  playerName: string;
  characterId: string;
  characterName: string;
  handle: string;
  portraitUrl: string;
  joinedAt: string | null;
  payoutAwardedEb: number;
  ipAwarded: number;
  completedAt: string | null;
}

export interface CampaignMapPoiRecord {
  id: string;
  campaignId: string;
  mapId: string;
  layerId: string | null;
  name: string;
  description: string;
  category: MapPoiCategory;
  icon: string;
  xCoordinate: number;
  yCoordinate: number;
  isVisibleToPlayers: boolean;
  gmNotes: string;
  linkedMissionId: string | null;
  linkedFactionId: string | null;
  imageUrl: string | null;
  additionalData: CampaignMapPoiAdditionalData;
  createdBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface MapNormalizedPoint {
  x: number;
  y: number;
}

export interface MapDrawingData {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  radius?: number;
  points?: MapNormalizedPoint[];
  text?: string;
}

export interface MapDrawingStyle {
  color: string;
  strokeWidth: number;
  fillColor?: string;
  fillOpacity?: number;
  fontSize?: number;
  dashed?: boolean;
}

export interface CampaignMapDrawingRecord {
  id: string;
  campaignId: string;
  mapId: string;
  layerId: string | null;
  drawingType: MapDrawingType;
  drawingData: MapDrawingData;
  styleData: MapDrawingStyle;
  layerName: string;
  description: string;
  isVisibleToPlayers: boolean;
  createdBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface DistrictPresetZone {
  id: string;
  name: string;
  threat: 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME';
  faction: string;
  description: string;
  /** Normalized X/Y coordinates (0.0 - 1.0) on Night City 2045 Atlas */
  x: number;
  y: number;
  zoomLevel: number;
}
