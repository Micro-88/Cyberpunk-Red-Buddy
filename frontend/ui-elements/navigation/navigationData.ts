import { NavItemData } from '../../types/cyberpunk';

export const navigationItems: NavItemData[] = [
  { id: 'general', label: 'GENERAL INFORMATION', icon: 'info', modalKey: 'general' },
  { id: 'factions', label: 'FACTIONS', icon: 'factions', modalKey: 'factions' },
  { id: 'character', label: 'CHARACTER CREATOR', icon: 'character', modalKey: 'creator' },
  { id: 'inventory', label: 'INVENTORY MANAGER', icon: 'inventory', modalKey: 'inventory' },
  { id: 'weapons', label: 'WEAPON STASH', icon: 'weapon', modalKey: 'weapons' },
  { id: 'map', label: 'NIGHT CITY MAP', icon: 'map', modalKey: 'map' },
  { id: 'marketplace', label: 'MARKETPLACE', icon: 'marketplace', modalKey: 'marketplace' },
];
