export type FactionCategory = 'megacorp' | 'gang' | 'organization' | 'faction';

export type ThreatLevel = 'Low' | 'Moderate' | 'High' | 'Very High' | 'Extreme';

export type HybridFactionKind = 'default' | 'default_linked' | 'customized' | 'custom';

export interface FactionEntry {
  id: string;
  name: string;
  alias: string;
  type: FactionCategory;
  creed: string;
  threatLevel: ThreatLevel;
  influenceLevel: string;
  reputation?: string;
  territory: string;
  headquarters: string;
  leaders: string[];
  specialties: string[];
  signatureGear: string[];
  allies: string[];
  enemies: string[];
  affiliations?: string;
  overview: string;
  history: string;
  tacticalProfile: string;
  edgerunnerAdvisory: string;
  additionalInfo?: string;
  imageUrl?: string | null;
  accentColor: string;
}

export interface HybridFactionRecord extends FactionEntry {
  /** Database UUID in campaign_factions if present in campaign, else null for unlinked default */
  campaignFactionId: string | null;
  /** Default slug ID in default_factions if derived from or matching a default, else null */
  sourceDefaultId: string | null;
  entryKind: HybridFactionKind;
  isActiveInCampaign: boolean;
  /** True when the entry exists in this campaign (either default active, customized, or custom) */
  isInCampaign: boolean;
  updatedAt?: string | null;
}

export interface FactionEditorInput {
  name: string;
  alias: string;
  type: FactionCategory;
  creed: string;
  threatLevel: ThreatLevel;
  influenceLevel: string;
  reputation: string;
  territory: string;
  headquarters: string;
  leaders: string[];
  specialties: string[];
  signatureGear: string[];
  allies: string[];
  enemies: string[];
  affiliations: string;
  overview: string;
  history: string;
  tacticalProfile: string;
  edgerunnerAdvisory: string;
  additionalInfo: string;
  imageUrl: string | null;
  accentColor: string;
  isActiveInCampaign: boolean;
}
