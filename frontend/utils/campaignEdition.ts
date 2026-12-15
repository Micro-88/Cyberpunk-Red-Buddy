import { CampaignEdition } from '../types/campaign';

export interface CampaignEditionMetadata {
  id: CampaignEdition;
  title: string;
  shortLabel: string;
  eraTag: string;
  description: string;
  themeLabel: string;
  marketplaceTitle: string;
  defaultMapLabel: string;
  netrunnerLabel: string;
  accentColor: string;
  features: string[];
}

export const CAMPAIGN_EDITION_CONFIG: Record<CampaignEdition, CampaignEditionMetadata> = {
  cyberpunk_red_2040s: {
    id: 'cyberpunk_red_2040s',
    title: 'Cyberpunk RED (2040s)',
    shortLabel: '2040s // RED',
    eraTag: 'TIME OF THE RED',
    description:
      'The original Cyberpunk RED tabletop experience set in rebuilt post-war Night City during the 2040s.',
    themeLabel: 'Cyberpunk RED Dark Crimson HUD',
    marketplaceTitle: '24 Hour Market (Fixer Tiers & Daily Stock)',
    defaultMapLabel: 'Night City 2045 Atlas',
    netrunnerLabel: 'Classic Interface Netrunning (Access Points & Architectures)',
    accentColor: '#ff003c',
    features: [
      'Original Cyberpunk RED rules references',
      'Original Netrunner Role Ability guide (Access Points)',
      '24 Hour Market with daily shelves & Fixer tiers',
      'Original Night City 2045 Atlas default map',
      'Cyberpunk RED crimson neon visual theme',
    ],
  },
  cyberpunk_edgerunners_2070s: {
    id: 'cyberpunk_edgerunners_2070s',
    title: 'Cyberpunk Edgerunners (2070s)',
    shortLabel: '2070s // EDGERUNNERS',
    eraTag: 'EDGERUNNERS MISSION KIT',
    description:
      'A campaign set in 2070s Night City using Cyberpunk Edgerunners Mission Kit adaptations, Neuroport quickhacking, and open street supply.',
    themeLabel: 'Cyberpunk Edgerunners 2077 (Yellow & Cyan)',
    marketplaceTitle: 'General Marketplace (Full Unrestricted Catalog)',
    defaultMapLabel: 'Night City 2077 Sector Map',
    netrunnerLabel: 'Edgerunners Mission Kit Quickhacking & Neuroport Interface',
    accentColor: '#fcee09',
    features: [
      'Updated Netrunner guide with Edgerunners Quickhacking & Neuroports',
      'General Marketplace with full catalog & 500+ eb access',
      '2077 Night City default tactical map',
      'Cyberpunk Edgerunners yellow/cyan visual theme',
    ],
  },
};

export function normalizeCampaignEdition(raw: unknown): CampaignEdition {
  const clean = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return clean === 'cyberpunk_edgerunners_2070s'
    ? 'cyberpunk_edgerunners_2070s'
    : 'cyberpunk_red_2040s';
}
