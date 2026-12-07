import { CompleteCharacter } from '../types/character';
import { PriceTierKey } from '../types/downtime';

export interface MarketPriceCategoryMeta {
  id: PriceTierKey;
  label: string;
  referencePrice: number;
  isMinimumPriceOnly?: boolean;
  displayPrice: string;
  minFixerRank: number | null;
  haggleDv: number;
}

export interface FixerRankRequirementConfig {
  cheap: number | null;
  everyday: number | null;
  costly: number | null;
  premium: number | null;
  expensive: number | null;
  very_expensive: number | null;
  luxury: number | null;
  super_luxury: number | null;
}

export const DEFAULT_FIXER_RANK_REQUIREMENTS: FixerRankRequirementConfig = {
  cheap: null,
  everyday: null,
  costly: null,
  premium: null,
  expensive: 3,
  very_expensive: 5,
  luxury: 7,
  super_luxury: 9,
};

export const MARKET_PRICE_CATEGORIES: MarketPriceCategoryMeta[] = [
  {
    id: 'cheap',
    label: 'Cheap',
    referencePrice: 10,
    displayPrice: '10 eb',
    minFixerRank: null,
    haggleDv: 9,
  },
  {
    id: 'everyday',
    label: 'Everyday',
    referencePrice: 20,
    displayPrice: '20 eb',
    minFixerRank: null,
    haggleDv: 13,
  },
  {
    id: 'costly',
    label: 'Costly',
    referencePrice: 50,
    displayPrice: '50 eb',
    minFixerRank: null,
    haggleDv: 13,
  },
  {
    id: 'premium',
    label: 'Premium',
    referencePrice: 100,
    displayPrice: '100 eb',
    minFixerRank: null,
    haggleDv: 15,
  },
  {
    id: 'expensive',
    label: 'Expensive',
    referencePrice: 500,
    displayPrice: '500 eb',
    minFixerRank: 3,
    haggleDv: 15,
  },
  {
    id: 'very_expensive',
    label: 'Very Expensive',
    referencePrice: 1000,
    displayPrice: '1,000 eb',
    minFixerRank: 5,
    haggleDv: 17,
  },
  {
    id: 'luxury',
    label: 'Luxury',
    referencePrice: 5000,
    displayPrice: '5,000 eb',
    minFixerRank: 7,
    haggleDv: 21,
  },
  {
    id: 'super_luxury',
    label: 'Super Luxury',
    referencePrice: 10000,
    isMinimumPriceOnly: true,
    displayPrice: '10,000+ eb',
    minFixerRank: 9,
    haggleDv: 24,
  },
];

export const PRICE_TIER_LABELS: Record<PriceTierKey, string> = {
  cheap: 'Cheap (10 eb)',
  everyday: 'Everyday (20 eb)',
  costly: 'Costly (50 eb)',
  premium: 'Premium (100 eb)',
  expensive: 'Expensive (500 eb)',
  very_expensive: 'Very Expensive (1,000 eb)',
  luxury: 'Luxury (5,000 eb)',
  super_luxury: 'Super Luxury (10,000+ eb)',
};

export const PRICE_TIER_HAGGLE_DV: Record<PriceTierKey, number> = {
  cheap: 9,
  everyday: 13,
  costly: 13,
  premium: 15,
  expensive: 15,
  very_expensive: 17,
  luxury: 21,
  super_luxury: 24,
};

/**
 * Resolves the standardized 8-category price tier.
 * Honors explicit market price category names if present, otherwise maps by price:
 * Cheap (<=10), Everyday (<=20), Costly (<=50), Premium (<=100),
 * Expensive (<=500), Very Expensive (<=1,000), Luxury (<=5,000), Super Luxury (>5,000).
 */
export function derivePriceTier(price: number, rawCategoryOrRarity?: string | null): PriceTierKey {
  const norm = (rawCategoryOrRarity || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (norm === 'cheap') return 'cheap';
  if (norm === 'everyday') return 'everyday';
  if (norm === 'costly') return 'costly';
  if (norm === 'premium') return 'premium';
  if (norm === 'expensive') return 'expensive';
  if (norm === 'very expensive' || norm === 'very_expensive') return 'very_expensive';
  if (norm === 'luxury') return 'luxury';
  if (norm === 'super luxury' || norm === 'super_luxury') return 'super_luxury';

  const p = Math.max(0, Number(price) || 0);
  if (p <= 10) return 'cheap';
  if (p <= 20) return 'everyday';
  if (p <= 50) return 'costly';
  if (p <= 100) return 'premium';
  if (p <= 500) return 'expensive';
  if (p <= 1000) return 'very_expensive';
  if (p <= 5000) return 'luxury';
  return 'super_luxury';
}

export function getPriceCategoryLabel(tier: PriceTierKey): string {
  return MARKET_PRICE_CATEGORIES.find((c) => c.id === tier)?.label || 'Everyday';
}

export function isRegularMarketplaceUnrestrictedTier(
  price: number,
  rawRarity?: string | null
): boolean {
  const tier = derivePriceTier(price, rawRarity);
  return tier === 'cheap' || tier === 'everyday' || tier === 'costly' || tier === 'premium';
}

export function getMinimumFixerRankForTier(
  tier: PriceTierKey,
  config: FixerRankRequirementConfig = DEFAULT_FIXER_RANK_REQUIREMENTS
): number | null {
  return config[tier] ?? null;
}

export function getEligibleTiersForCharacter(
  character: CompleteCharacter | null | undefined,
  config: FixerRankRequirementConfig = DEFAULT_FIXER_RANK_REQUIREMENTS
): PriceTierKey[] {
  const roleNorm = (character?.profile?.role || '').trim().toLowerCase();
  const isFixer = roleNorm === 'fixer';
  const rank = Math.max(1, Math.min(10, Math.floor(Number(character?.profile?.roleAbilityRank ?? 1) || 1)));

  return MARKET_PRICE_CATEGORIES.filter((cat) => {
    const req = getMinimumFixerRankForTier(cat.id, config);
    if (req === null) return true;
    return isFixer && rank >= req;
  }).map((c) => c.id);
}

export function evaluateMarketplaceAccess(
  character: CompleteCharacter | null | undefined,
  price: number,
  rawRarity?: string | null,
  config: FixerRankRequirementConfig = DEFAULT_FIXER_RANK_REQUIREMENTS
): {
  tier: PriceTierKey;
  tierLabel: string;
  requiredFixerRank: number | null;
  isRestrictedTier: boolean;
  isFixer: boolean;
  fixerRank: number;
  allowed: boolean;
  reason?: string;
} {
  const tier = derivePriceTier(price, rawRarity);
  const tierLabel = getPriceCategoryLabel(tier);
  const requiredFixerRank = getMinimumFixerRankForTier(tier, config);
  const roleNorm = (character?.profile?.role || '').trim().toLowerCase();
  const isFixer = roleNorm === 'fixer';
  const rawRank = Number(character?.profile?.roleAbilityRank ?? 0);
  const fixerRank = isFixer && Number.isFinite(rawRank) ? Math.max(1, Math.min(10, Math.floor(rawRank))) : 0;

  if (requiredFixerRank === null) {
    return {
      tier,
      tierLabel,
      requiredFixerRank: null,
      isRestrictedTier: false,
      isFixer,
      fixerRank,
      allowed: true,
    };
  }

  const allowed = isFixer && fixerRank >= requiredFixerRank;
  return {
    tier,
    tierLabel,
    requiredFixerRank,
    isRestrictedTier: true,
    isFixer,
    fixerRank,
    allowed,
    reason: allowed
      ? undefined
      : `${tierLabel} items require Fixer Role Ability Rank ${requiredFixerRank}+`,
  };
}

export interface FixerPassiveProfile {
  isFixer: boolean;
  fixerRank: number;
  isHaggleUpgraded: boolean;
  haggleDiscountRate: number;
  haggleDiscountPercent: number;
  bulkBundleSize: number;
  bulkBonusPerBundle: number;
}

export interface FixerPassiveConfigOverrides {
  baseHaggleRate?: number;
  upgradedHaggleRate?: number;
  bulkBundleSize?: number;
  bulkBonusPerBundle?: number;
}

export function evaluateFixerPassiveProfile(
  character: CompleteCharacter | null | undefined,
  overrides: FixerPassiveConfigOverrides = {}
): FixerPassiveProfile {
  const roleNorm = (character?.profile?.role || '').trim().toLowerCase();
  const isFixer = roleNorm === 'fixer';
  const rawRank = Number(character?.profile?.roleAbilityRank ?? 1);
  const fixerRank = isFixer && Number.isFinite(rawRank) ? Math.max(1, Math.min(10, Math.floor(rawRank))) : 0;

  const baseRate = overrides.baseHaggleRate ?? 0.1;
  const upgradedRate = overrides.upgradedHaggleRate ?? 0.2;
  const bulkBundleSize = Math.max(2, overrides.bulkBundleSize ?? 5);
  const bulkBonusPerBundle = Math.max(0, overrides.bulkBonusPerBundle ?? 1);

  const hasUpgradeFlag = Boolean(character?.profile?.fixerHaggleUpgraded);
  const isHaggleUpgraded = isFixer && (hasUpgradeFlag || fixerRank >= 9);
  const haggleDiscountRate = !isFixer
    ? 0
    : isHaggleUpgraded
    ? upgradedRate
    : baseRate;

  return {
    isFixer,
    fixerRank,
    isHaggleUpgraded,
    haggleDiscountRate,
    haggleDiscountPercent: Math.round(haggleDiscountRate * 100),
    bulkBundleSize,
    bulkBonusPerBundle,
  };
}

export interface FixerPurchaseBreakdown {
  unitPrice: number;
  paidItemsCount: number;
  bonusItemsCount: number;
  totalDeliveredItems: number;
  originalPrice: number;
  haggleDiscountPercent: number;
  haggleDiscountRate: number;
  discountAmount: number;
  finalCostEb: number;
}

/**
 * Centralized Fixer Purchase Breakdown Calculator:
 * - Never charges for bonus bulk items.
 * - Never applies Haggle discount twice.
 * - Stacks Haggle (10% normal / 20% upgraded) cleanly with 5-for-+1 bulk bonus.
 */
export function calculateFixerPurchaseBreakdown(params: {
  unitPrice: number;
  paidQuantity: number;
  passiveProfile: FixerPassiveProfile;
  applyHaggle: boolean;
}): FixerPurchaseBreakdown {
  const unitPrice = Math.max(0, Math.round(Number(params.unitPrice) || 0));
  const paidItemsCount = Math.max(1, Math.min(99, Math.floor(Number(params.paidQuantity) || 1)));
  const originalPrice = unitPrice * paidItemsCount;

  const { isFixer, haggleDiscountRate, bulkBundleSize, bulkBonusPerBundle } = params.passiveProfile;

  // Bulk bonus only for eligible Fixer buying bundleSize (5+) of the same item
  const bonusItemsCount =
    isFixer && paidItemsCount >= bulkBundleSize
      ? Math.floor(paidItemsCount / bulkBundleSize) * bulkBonusPerBundle
      : 0;

  const totalDeliveredItems = paidItemsCount + bonusItemsCount;

  // Single-pass percentage discount against paid items' original price
  const activeRate = isFixer && params.applyHaggle ? Math.max(0, Math.min(0.9, haggleDiscountRate)) : 0;
  const discountAmount = Math.round(originalPrice * activeRate);
  const finalCostEb = Math.max(0, originalPrice - discountAmount);

  return {
    unitPrice,
    paidItemsCount,
    bonusItemsCount,
    totalDeliveredItems,
    originalPrice,
    haggleDiscountPercent: Math.round(activeRate * 100),
    haggleDiscountRate: activeRate,
    discountAmount,
    finalCostEb,
  };
}
