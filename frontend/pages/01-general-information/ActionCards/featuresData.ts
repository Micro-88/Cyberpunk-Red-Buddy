import { FeatureCardData } from '../../../types/cyberpunk';
import { getAssetUrl } from '../../../utils/assets';

export const featureCards: FeatureCardData[] = [
  {
    id: 'factions',
    title: 'FACTIONS',
    description: 'Explore the gangs, corpos, and nomads of Night City.',
    image: getAssetUrl('/images/card-factions.jpg'),
    icon: 'factions',
    buttonText: 'EXPLORE →',
    modalKey: 'factions'
  },
  {
    id: 'inventory',
    title: 'INVENTORY MANAGER',
    description: 'Organize your gear, supplies, and equipment.',
    image: getAssetUrl('/images/card-inventory.jpg'),
    icon: 'inventory',
    buttonText: 'OPEN →',
    modalKey: 'inventory'
  },
  {
    id: 'weapons',
    title: 'WEAPON STASH',
    description: 'Browse and manage your arsenal.',
    image: getAssetUrl('/images/card-weapons.jpg'),
    icon: 'weapon',
    buttonText: 'OPEN →',
    modalKey: 'weapons'
  }
];
