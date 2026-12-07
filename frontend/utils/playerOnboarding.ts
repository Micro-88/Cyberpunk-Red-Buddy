import { CampaignCharacterRecord, CampaignRole } from '../types/campaign';

export type OnboardingStepId =
  | 'welcome'
  | 'learn_basics'
  | 'create_character'
  | 'prepare_character';

export interface OnboardingStoredProgress {
  campaignEnteredAt: string;
  learnBasicsVisited: boolean;
  learnBasicsSkipped: boolean;
  prepareGearVisited: boolean;
}

export type DatabaseTopicId =
  | 'rules-intro'
  | 'rules-roleplaying'
  | 'rules-creation'
  | 'rules-roles'
  | 'rules-combat'
  | 'rules-skills'
  | 'rules-gear'
  | 'rules-humanity'
  | 'factions-corp'
  | 'factions-gang'
  | 'factions-nomads'
  | 'factions-law'
  | 'factions-other'
  | 'nightcity-districts'
  | 'nightcity-lore'
  | 'nightcity-world';

export type LockedFeatureKey =
  | 'character-sheet'
  | 'inventory'
  | 'cybernetics'
  | 'weapons';

export interface PlayerAccessState {
  isPlayer: boolean;
  hasCharacters: boolean;
  hasActiveCharacter: boolean;
  canManageCharacterTools: boolean;
  canPurchaseInMarketplace: boolean;
  needsActiveSelectionPrompt: boolean;
  lockedFeatures: LockedFeatureKey[];
  isFeatureLocked: (feature: LockedFeatureKey) => boolean;
}

export interface OnboardingChecklistStep {
  id: OnboardingStepId;
  order: number;
  title: string;
  description: string;
  statusLabel: string;
  isCompleted: boolean;
  isUnlocked: boolean;
  isOptional?: boolean;
  isRecommended?: boolean;
  isSkipped?: boolean;
}

export const LOCKED_FEATURE_COPY =
  'Create a character to unlock this feature and begin managing your equipment, cyberware, and weapons.';

export const LOCKED_FEATURE_TITLES: Record<LockedFeatureKey, string> = {
  'character-sheet': 'Character Sheet',
  inventory: 'Inventory Manager',
  cybernetics: 'Cybernetics Architecture',
  weapons: 'Weapon Stash',
};

export const DATABASE_TOPICS_META: Record<
  DatabaseTopicId,
  { category: 'rules' | 'factions' | 'nightcity'; label: string }
> = {
  'rules-intro': { category: 'rules', label: 'Introduction to Cyberpunk RED' },
  'rules-roleplaying': { category: 'rules', label: 'Roleplaying Guide' },
  'rules-creation': { category: 'rules', label: 'Character Creation Guide' },
  'rules-roles': { category: 'rules', label: 'Roles & Classes' },
  'rules-combat': { category: 'rules', label: 'Combat Rules' },
  'rules-skills': { category: 'rules', label: 'Skills & Statistics' },
  'rules-gear': { category: 'rules', label: 'Equipment & Gear' },
  'rules-humanity': { category: 'rules', label: 'Humanity & Cyberware' },
  'factions-corp': { category: 'factions', label: 'Corporations' },
  'factions-gang': { category: 'factions', label: 'Gangs' },
  'factions-nomads': { category: 'factions', label: 'Nomads' },
  'factions-law': { category: 'factions', label: 'Law Enforcement' },
  'factions-other': { category: 'factions', label: 'Other Organizations' },
  'nightcity-districts': { category: 'nightcity', label: 'Districts & Locations' },
  'nightcity-lore': { category: 'nightcity', label: 'History & Lore' },
  'nightcity-world': { category: 'nightcity', label: 'General World Information' },
};

const ONBOARDING_STORAGE_PREFIX = 'cpr_player_onboarding_v1_';

export function createDefaultOnboardingProgress(): OnboardingStoredProgress {
  return {
    campaignEnteredAt: new Date().toISOString(),
    learnBasicsVisited: false,
    learnBasicsSkipped: false,
    prepareGearVisited: false,
  };
}

export function getOnboardingStorageKey(campaignId: string, userId: string): string {
  return `${ONBOARDING_STORAGE_PREFIX}${campaignId}_${userId}`;
}

export function readOnboardingProgress(
  campaignId?: string | null,
  userId?: string | null
): OnboardingStoredProgress {
  const fallback = createDefaultOnboardingProgress();
  if (!campaignId || !userId || typeof localStorage === 'undefined') {
    return fallback;
  }
  try {
    const raw = localStorage.getItem(getOnboardingStorageKey(campaignId, userId));
    if (!raw) {
      localStorage.setItem(getOnboardingStorageKey(campaignId, userId), JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw) as Partial<OnboardingStoredProgress>;
    return {
      campaignEnteredAt: parsed.campaignEnteredAt || fallback.campaignEnteredAt,
      learnBasicsVisited: Boolean(parsed.learnBasicsVisited),
      learnBasicsSkipped: Boolean(parsed.learnBasicsSkipped),
      prepareGearVisited: Boolean(parsed.prepareGearVisited),
    };
  } catch {
    return fallback;
  }
}

export function writeOnboardingProgress(
  campaignId: string,
  userId: string,
  progress: OnboardingStoredProgress
): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(getOnboardingStorageKey(campaignId, userId), JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function computePlayerAccessState(
  activeRole: CampaignRole | null,
  playerCharactersCount: number,
  activeCharacterId: string | null
): PlayerAccessState {
  const isPlayer = activeRole === 'player';
  if (!isPlayer) {
    // GM tools & navigation stay unrestricted
    return {
      isPlayer: false,
      hasCharacters: true,
      hasActiveCharacter: Boolean(activeCharacterId),
      canManageCharacterTools: true,
      canPurchaseInMarketplace: Boolean(activeCharacterId),
      needsActiveSelectionPrompt: false,
      lockedFeatures: [],
      isFeatureLocked: () => false,
    };
  }

  const hasCharacters = playerCharactersCount > 0;
  const hasActiveCharacter = Boolean(activeCharacterId);
  const lockedFeatures: LockedFeatureKey[] = hasCharacters
    ? []
    : ['character-sheet', 'inventory', 'cybernetics', 'weapons'];

  return {
    isPlayer: true,
    hasCharacters,
    hasActiveCharacter,
    canManageCharacterTools: hasCharacters,
    canPurchaseInMarketplace: hasCharacters && hasActiveCharacter,
    needsActiveSelectionPrompt: hasCharacters && !hasActiveCharacter,
    lockedFeatures,
    isFeatureLocked: (feature: LockedFeatureKey) => !hasCharacters && lockedFeatures.includes(feature),
  };
}

export function anyCharacterHasPreparedGear(characters: CampaignCharacterRecord[]): boolean {
  return characters.some((record) => {
    const data = record.characterData;
    const invCount = Array.isArray(data?.inventory?.gear) ? data.inventory.gear.length : 0;
    const weapCount = Array.isArray(data?.weapons) ? data.weapons.length : 0;
    const cyberData = data?.cyberware;
    const foundationalKeys = [
      'rightCybereye',
      'leftCybereye',
      'cyberaudioSuite',
      'rightCyberarm',
      'leftCyberarm',
      'neuralLink',
      'rightCyberleg',
      'leftCyberleg',
    ] as const;
    const hasFoundational = Boolean(
      cyberData &&
        foundationalKeys.some(
          (k) => cyberData[k]?.installed || (cyberData[k]?.slots?.length ?? 0) > 0
        )
    );
    const hasCyberItems = Boolean(
      cyberData &&
        (hasFoundational ||
          (Array.isArray(cyberData.internalCyberware) && cyberData.internalCyberware.length > 0) ||
          (Array.isArray(cyberData.externalCyberware) && cyberData.externalCyberware.length > 0) ||
          (Array.isArray(cyberData.fashionware) && cyberData.fashionware.length > 0) ||
          (Array.isArray(cyberData.borgware) && cyberData.borgware.length > 0) ||
          (Array.isArray(cyberData.extraHousings) && cyberData.extraHousings.length > 0))
    );
    return invCount > 0 || weapCount > 0 || hasCyberItems;
  });
}

export function computeOnboardingChecklist(
  stored: OnboardingStoredProgress,
  characters: CampaignCharacterRecord[]
): OnboardingChecklistStep[] {
  const hasCharacters = characters.length > 0;
  const basicsCompleted = stored.learnBasicsVisited || stored.learnBasicsSkipped;
  const prepareCompleted =
    hasCharacters && (stored.prepareGearVisited || anyCharacterHasPreparedGear(characters));

  return [
    {
      id: 'welcome',
      order: 1,
      title: 'Welcome to Night City',
      description: 'You have entered the campaign terminal and synced your Night City neural uplink.',
      statusLabel: 'COMPLETED',
      isCompleted: true,
      isUnlocked: true,
    },
    {
      id: 'learn_basics',
      order: 2,
      title: 'Learn the Basics',
      description:
        'Explore the Night City Database — learn core 1d10 rules, Roles, Friday Night Firefight combat, Factions, and Lore.',
      statusLabel: stored.learnBasicsVisited
        ? 'EXPLORED'
        : stored.learnBasicsSkipped
        ? 'SKIPPED'
        : 'OPTIONAL',
      isCompleted: basicsCompleted,
      isUnlocked: true,
      isOptional: true,
      isSkipped: stored.learnBasicsSkipped && !stored.learnBasicsVisited,
    },
    {
      id: 'create_character',
      order: 3,
      title: 'Create Your Character',
      description:
        'Build your first Edgerunner via Streetrat, Edgerunner, or Manual Creation. You can create multiple characters anytime.',
      statusLabel: hasCharacters
        ? `${characters.length} ${characters.length === 1 ? 'CHARACTER' : 'CHARACTERS'} READY`
        : 'RECOMMENDED NEXT STEP',
      isCompleted: hasCharacters,
      isUnlocked: true,
      isRecommended: !hasCharacters,
    },
    {
      id: 'prepare_character',
      order: 4,
      title: 'Prepare Your Character',
      description:
        'Set an Active Character, organize your Inventory & Weapons Stash, install Cyberware, and browse the Night Market.',
      statusLabel: !hasCharacters
        ? 'LOCKED UNTIL CHARACTER CREATED'
        : prepareCompleted
        ? 'LOADOUT READY'
        : 'UNLOCKED',
      isCompleted: prepareCompleted,
      isUnlocked: hasCharacters,
    },
  ];
}
