import { NavItemData } from '../../types/cyberpunk';
import { CampaignRole } from '../../types/campaign';

export const navigationItems: NavItemData[] = [
  { id: 'general', label: 'GENERAL INFORMATION', icon: 'info', modalKey: 'general' },
  { id: 'factions', label: 'FACTIONS', icon: 'factions', modalKey: 'factions' },
  { id: 'character', label: 'CHARACTER CREATOR', icon: 'character', modalKey: 'creator' },
  { id: 'inventory', label: 'INVENTORY MANAGER', icon: 'inventory', modalKey: 'inventory' },
  { id: 'vehicles-lifestyle', label: 'VEHICLES & LIFESTYLE', icon: 'inventory' },
  { id: 'weapons', label: 'WEAPON STASH', icon: 'weapon', modalKey: 'weapons' },
  { id: 'cybernetics', label: 'CYBERNETICS', icon: 'cybernetics', modalKey: 'cybernetics' },
  { id: 'map', label: 'NIGHT CITY MAP', icon: 'map', modalKey: 'map' },
  { id: 'marketplace', label: '24 HOUR MARKET', icon: 'marketplace', modalKey: 'marketplace' },
];

export const playerCharactersNavItem: NavItemData = {
  id: 'player-characters',
  label: 'PLAYER CHARACTERS',
  icon: 'character',
};

export const downtimeNavItem: NavItemData = {
  id: 'downtime',
  label: 'DOWNTIME',
  icon: 'downtime',
};

export const gmRosterNavItem: NavItemData = {
  id: 'gm-roster',
  label: 'NPCs & PLAYERS',
  icon: 'gm_roster',
};

export function getNavigationItemsForRole(role: CampaignRole | null): NavItemData[] {
  if (role === 'gm') {
    return [...navigationItems, gmRosterNavItem, downtimeNavItem];
  }
  if (role === 'player') {
    return [...navigationItems, playerCharactersNavItem, downtimeNavItem];
  }
  return navigationItems;
}
