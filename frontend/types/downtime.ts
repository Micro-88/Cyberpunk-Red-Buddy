export type DowntimeStatus = 'locked' | 'available' | 'cybernetics_install';

export type DowntimeActivityType =
  | 'hustle'
  | 'maker'
  | 'medicine'
  | 'fixer_marketplace'
  | 'fixer_haggle_gig'
  | 'cybernetics_install'
  | 'therapy';

export type PriceTierKey =
  | 'cheap'
  | 'everyday'
  | 'costly'
  | 'premium'
  | 'expensive'
  | 'very_expensive'
  | 'luxury'
  | 'super_luxury';

export type RoleSubmissionStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'changes_requested';

export type TherapyType = 'standard' | 'extreme';

export interface CharacterDowntimeStateRecord {
  characterId: string;
  campaignId: string;
  status: DowntimeStatus;
  cycleNumber: number;
  lastActivityType: string | null;
  lastActivitySummary: string | null;
  lastCompletedAt: string | null;
  lastUnlockedAt: string | null;
  lastUnlockedBy: string | null;
  installChangesCount: number;
  installStartedAt: string | null;
  updatedAt: string | null;
}

export interface DowntimeSubmissionRevision {
  at: string;
  actor: 'player' | 'gm';
  action: 'submitted' | 'revised' | 'approved' | 'rejected' | 'changes_requested';
  workDescription?: string;
  additionalNotes?: string;
  gmResponse?: string;
}

export interface RoleAbilitySubmissionRecord {
  id: string;
  campaignId: string;
  characterId: string;
  characterName?: string;
  ownerUserId: string | null;
  roleName: 'Tech' | 'Medtech';
  abilityName: 'Maker' | 'Medicine';
  roleRank: number;
  cycleNumber: number;
  workDescription: string;
  additionalNotes: string;
  status: RoleSubmissionStatus;
  gmResponse: string;
  reviewedBy: string | null;
  reviewedAt: string | null;
  revisionHistory: DowntimeSubmissionRevision[];
  createdAt: string;
  updatedAt: string;
}

export interface DowntimeActivityHistoryRecord {
  id: string;
  campaignId: string;
  characterId: string;
  characterName?: string;
  actorUserId: string | null;
  cycleNumber: number;
  activityType: DowntimeActivityType;
  roleSnapshot: string;
  rankSnapshot: number;
  resultSummary: string;
  ebDelta: number;
  humanityDelta: number;
  submissionId: string | null;
  metadata: Record<string, unknown>;
  completedAt: string;
}

export interface GmDowntimeNotificationRecord {
  id: string;
  campaignId: string;
  characterId: string;
  characterName: string;
  activityType: string;
  message: string;
  historyId: string | null;
  submissionId: string | null;
  isDismissed: boolean;
  dismissedBy: string | null;
  dismissedAt: string | null;
  createdAt: string;
}

export interface FixerDeferredPaymentRecord {
  id: string;
  campaignId: string;
  characterId: string;
  characterName?: string;
  itemId: string | null;
  itemName: string;
  quantity: number;
  totalAmount: number;
  paidUpfront: number;
  remainingAmount: number;
  purchasedAtCycle: number;
  dueAtCycle: number;
  status: 'pending' | 'paid';
  settledAt: string | null;
  settledCycle: number | null;
  createdAt: string;
}

export interface FixerSuperLuxuryLockRecord {
  characterId: string;
  campaignId: string;
  lastPurchaseCycle: number;
  unlockedAtCycle: number;
  itemName: string;
  purchasedAt: string;
}

export interface FixerGigBonusRecord {
  id: string;
  campaignId: string;
  characterId: string;
  fixerRank: number;
  bonusType: 'gig_20' | 'dangerous_gig_50';
  bonusPercent: number;
  haggleRoll: number;
  haggleTotal: number;
  targetDv: number;
  status: 'ready' | 'applied' | 'expired';
  cycleNumber: number;
  createdAt: string;
}

export interface FixerCartLineInput {
  itemId: string;
  quantity: number;
}

export interface FixerCartLinePreview {
  itemId: string;
  itemName: string;
  unitPrice: number;
  quantity: number;
  bonusItemsCount: number;
  totalDeliveredItems: number;
  tier: PriceTierKey;
  eligible: boolean;
  freeItemsCount: number;
  baseSubtotal: number;
  afterFreeSubtotal: number;
  haggleDiscountRate: number;
  haggleDiscountPercent: number;
  potentialHaggleSavings: number;
  deferredEligible: boolean;
  previewUpfront: number;
  previewDeferred: number;
  haggleDv: number;
}

export interface FixerCartSummaryPreview {
  fixerRank: number;
  lines: FixerCartLinePreview[];
  totalBase: number;
  totalAfterFree: number;
  potentialHaggleSavings: number;
  estimatedUpfrontWithoutHaggle: number;
  estimatedUpfrontWithHaggle: number;
  estimatedDeferredWithoutHaggle: number;
  estimatedDeferredWithHaggle: number;
  containsSuperLuxury: boolean;
  hasIneligibleItems: boolean;
}

export interface HustleExecutionResult {
  success: boolean;
  characterId: string;
  characterName: string;
  roleSnapshot: string;
  rankSnapshot: number;
  rankBand: '1-4' | '5-7' | '8-10';
  diceFormula: string;
  roll: number;
  outcomeDescription: string;
  payoutEb: number;
  previousCash: number;
  newCash: number;
  historyId: string;
  error?: string;
}

export interface TherapyExecutionResult {
  success: boolean;
  characterId: string;
  characterName: string;
  therapyType: TherapyType;
  costEb: number;
  diceFormula: string;
  diceRolls: number[];
  rolledRecovery: number;
  appliedRecovery: number;
  humanityBefore: number;
  humanityAfter: number;
  effectiveMaxHumanity: number;
  previousCash: number;
  newCash: number;
  historyId: string;
  error?: string;
}

export interface FixerCheckoutResult {
  success: boolean;
  characterId: string;
  characterName: string;
  fixerRank: number;
  haggleAttempted: boolean;
  haggleResults: Array<{
    itemName: string;
    roll: number;
    modifier: number;
    total: number;
    dv: number;
    succeeded: boolean;
    discountRate: number;
  }>;
  totalBaseCost: number;
  finalCost: number;
  paidUpfront: number;
  deferredAmount: number;
  previousCash: number;
  newCash: number;
  historyId: string;
  error?: string;
}
