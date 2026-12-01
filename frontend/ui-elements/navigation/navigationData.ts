import { NavItemData } from '../../types/cyberpunk';
import { CampaignRole } from '../../types/campaign';

export const navigationItems: NavItemData[] = [
  { id: 'general', label: 'GENERAL INFORMATION', icon: 'info', modalKey: 'general' },
  { id: 'factions', label: 'FACTIONS', icon: 'factions', modalKey: 'factions' },
  { id: 'character', label: 'CHARACTER CREATOR', icon: 'character', modalKey: 'creator' },
  { id: 'inventory', label: 'INVENTORY MANAGER', icon: 'inventory', modalKey: 'inventory' },
  { id: 'weapons', label: 'WEAPON STASH', icon: 'weapon', modalKey: 'weapons' },
  { id: 'map', label: 'NIGHT CITY MAP', icon: 'map', modalKey: 'map' },
  { id: 'marketplace', label: 'MARKETPLACE', icon: 'marketplace', modalKey: 'marketplace' },
];

export const playerCharactersNavItem: NavItemData = {
  id: 'player-characters',
  label: 'PLAYER CHARACTERS',
  icon: 'character',
};

export const gmRosterNavItem: NavItemData = {
  id: 'gm-roster',
  label: 'NPCs & PLAYERS',
  icon: 'gm_roster',
};

export function getNavigationItemsForRole(role: CampaignRole | null): NavItemData[] {
  if (role === 'gm') {
    return [...navigationItems, gmRosterNavItem];
  }
  if (role === 'player') {
    return [...navigationItems, playerCharactersNavItem];
  }
  return navigationItems;
}
