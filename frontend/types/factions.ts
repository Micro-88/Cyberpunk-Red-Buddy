export type FactionCategory = 'megacorp' | 'gang';

export type ThreatLevel = 'Low' | 'Moderate' | 'High' | 'Very High' | 'Extreme';

export interface FactionEntry {
  id: string;
  name: string;
  alias: string;
  type: FactionCategory;
  creed: string;
  threatLevel: ThreatLevel;
  influenceLevel: string;
  territory: string;
  headquarters: string;
  leaders: string[];
  specialties: string[];
  signatureGear: string[];
  allies: string[];
  enemies: string[];
  overview: string;
  history: string;
  tacticalProfile: string;
  edgerunnerAdvisory: string;
  accentColor: string;
}
