export type MapLayerType = 'default' | 'satellite';

export type POICategory = 'ripperdoc' | 'fixer' | 'bar' | 'corpo' | 'trauma' | 'danger';

export interface MapMarker {
  id: string;
  name: string;
  category: POICategory;
  lat: number;
  lng: number;
  district: string;
  subdistrict?: string;
  description: string;
  threatLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME';
  iconColor: string;
  details?: string;
}

export interface DistrictZone {
  id: string;
  name: string;
  threat: 'LOW' | 'MEDIUM' | 'HIGH' | 'EXTREME';
  faction: string;
  description: string;
  center: [number, number];
  zoomLevel: number;
}
