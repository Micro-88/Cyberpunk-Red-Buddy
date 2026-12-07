import { ReactNode } from 'react';

export type IconType = 
  | 'info'
  | 'factions'
  | 'character'
  | 'inventory'
  | 'weapon'
  | 'cybernetics'
  | 'map'
  | 'marketplace'
  | 'rules'
  | 'lifepaths'
  | 'classes'
  | 'combat'
  | 'lore'
  | 'news'
  | 'lightning'
  | 'diamond'
  | 'user'
  | 'gm_roster'
  | 'downtime'
  | 'crosshair';

export interface NavItemData {
  id: string;
  label: string;
  icon: IconType;
  modalKey?: string;
}

export interface QuickAccessItemData {
  id: string;
  title: string;
  description: string;
  icon: IconType;
  modalKey: string;
}

export interface UpdateItemData {
  id: string;
  date: string;
  title: string;
  summary?: string;
}

export interface FeatureCardData {
  id: string;
  title: string;
  description: string;
  image: string;
  icon: IconType;
  buttonText: string;
  modalKey: string;
}

export interface DistrictData {
  id: string;
  name: string;
  top: string;
  left: string;
  width: string;
  height: string;
  threat: string;
  control: string;
  intel: string;
}

export interface CrewMemberData {
  name: string;
  role: string;
  hp?: number;
  stats: string;
  specialty?: string;
  status: string;
}

export interface ModalContentData {
  title: string;
  content: ReactNode;
}
