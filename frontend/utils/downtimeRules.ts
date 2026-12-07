import { CompleteCharacter } from '../types/character';
import { CampaignMarketplaceItem } from '../types/campaign';
import {
  FixerCartLinePreview,
  FixerCartSummaryPreview,
  PriceTierKey,
  TherapyType,
} from '../types/downtime';
import {
  MARKET_PRICE_CATEGORIES,
  PRICE_TIER_HAGGLE_DV,
  PRICE_TIER_LABELS,
  calculateFixerPurchaseBreakdown,
  derivePriceTier,
  evaluateFixerPassiveProfile,
  getEligibleTiersForCharacter,
  getMinimumFixerRankForTier,
  isRegularMarketplaceUnrestrictedTier,
} from './marketplaceEconomy';

export {
  PRICE_TIER_LABELS,
  PRICE_TIER_HAGGLE_DV,
  derivePriceTier,
};

export const THERAPY_OPTIONS: Record<
  TherapyType,
  {
    id: TherapyType;
    title: string;
    costEb: number;
    diceCount: number;
    diceSides: number;
    diceFormula: string;
    summary: string;
  }
> = {
  standard: {
    id: 'standard',
    title: 'Standard Humanity Loss Therapy',
    costEb: 500,
    diceCount: 2,
    diceSides: 6,
    diceFormula: '2D6',
    summary:
      'One week of intensive psychological counseling & neuro-chemical stabilization. Recovers 2D6 Humanity up to your effective Humanity maximum.',
  },
  extreme: {
    id: 'extreme',
    title: 'Extreme Humanity Loss Therapy',
    costEb: 1000,
    diceCount: 4,
    diceSides: 6,
    diceFormula: '4D6',
    summary:
      'Full clinical immersion & deep neural deconditioning for severe cyberware strain. Recovers 4D6 Humanity up to your effective Humanity maximum.',
  },
};

export function getEffectiveRoleAndRank(character: CompleteCharacter | null | undefined): {
  role: string;
  normalizedRole: string;
  roleAbility: string;
  rank: number;
} {
  const rawRole = (character?.profile?.role || '').trim();
  const norm = rawRole.toLowerCase();
  const rawRank = Number(character?.profile?.roleAbilityRank ?? 4);
  const rank = Number.isFinite(rawRank) ? Math.max(1, Math.min(10, Math.floor(rawRank))) : 4;
  return {
    role: rawRole || 'Solo',
    normalizedRole: norm === 'rokerboy' ? 'rockerboy' : norm,
    roleAbility: (character?.profile?.roleAbility || '').trim(),
    rank,
  };
}

/**
 * Regular unrestricted tiers: Cheap (10 eb), Everyday (20 eb), Costly (50 eb), Premium (100 eb).
 */
export function isRegularMarketplaceEligible(price: number, rawRarity?: string | null): boolean {
  return isRegularMarketplaceUnrestrictedTier(price, rawRarity);
}

/**
 * Fixer Unlock Progression:
 * Cheap / Everyday / Costly / Premium -> No restriction
 * Expensive -> Fixer Rank 3
 * Very Expensive -> Fixer Rank 5
 * Luxury -> Fixer Rank 7
 * Super Luxury -> Fixer Rank 9
 */
export function getEligibleTiersForFixerRank(rank: number): PriceTierKey[] {
  const r = Math.max(1, Math.min(10, Math.floor(Number(rank) || 1)));
  return MARKET_PRICE_CATEGORIES.filter((cat) => {
    const minRank = getMinimumFixerRankForTier(cat.id);
    return minRank === null || r >= minRank;
  }).map((c) => c.id);
}

export function isFixerRankEligibleForTier(rank: number, tier: PriceTierKey): boolean {
  const minRank = getMinimumFixerRankForTier(tier);
  if (minRank === null) return true;
  return rank >= minRank;
}

export function getFixerHaggleStats(character: CompleteCharacter | null | undefined): {
  cool: number;
  trading: number;
  fixerRank: number;
  totalModifier: number;
} {
  const cool = Math.max(0, Number(character?.stats?.COOL) || 0);
  const tradingSkill = character?.skills?.find(
    (s) =>
      s.id?.toLowerCase() === 'trading' ||
      s.name?.trim().toLowerCase() === 'trading'
  );
  const trading = Math.max(0, Number(tradingSkill?.level) || 0);
  const { normalizedRole, rank } = getEffectiveRoleAndRank(character);
  const fixerRank = normalizedRole === 'fixer' ? rank : 0;
  return {
    cool,
    trading,
    fixerRank,
    totalModifier: cool + trading + fixerRank,
  };
}

export function getFixerRankMechanicSummary(
  rank: number,
  isUpgradedHaggleFlag: boolean = false
): {
  rankBandLabel: string;
  tierAccessLabel: string;
  haggleMode:
    | 'discount_sell_10'
    | 'five_for_four'
    | 'gig_20'
    | 'deferred_50'
    | 'discount_sell_20'
    | 'dangerous_gig_50';
  haggleRuleText: string;
  hasSuperLuxuryCooldown: boolean;
  sellBonusRate: number;
  buyDiscountRate: number;
} {
  const r = Math.max(1, Math.min(10, Math.floor(Number(rank) || 1)));
  const isUpgraded = isUpgradedHaggleFlag || r >= 9;
  const buyDiscountRate = isUpgraded ? 0.2 : 0.1;
  const discountPct = Math.round(buyDiscountRate * 100);

  if (r <= 2) {
    return {
      rankBandLabel: 'Rank 1–2',
      tierAccessLabel: 'Cheap, Everyday, Costly & Premium (≤100 eb)',
      haggleMode: isUpgraded ? 'discount_sell_20' : 'discount_sell_10',
      haggleRuleText: `Successful Haggle: ${discountPct}% discount (${isUpgraded ? 'Upgraded' : 'Normal'} passive) + Buy 5 same items, receive +1 bonus free!`,
      hasSuperLuxuryCooldown: false,
      sellBonusRate: buyDiscountRate,
      buyDiscountRate,
    };
  }
  if (r <= 4) {
    return {
      rankBandLabel: 'Rank 3–4',
      tierAccessLabel: 'Up to Expensive (500 eb)',
      haggleMode: 'five_for_four',
      haggleRuleText: `Expensive (500 eb) unlocked. Haggle gives ${discountPct}% off + Buy 5 same items, receive +1 bonus free!`,
      hasSuperLuxuryCooldown: false,
      sellBonusRate: buyDiscountRate,
      buyDiscountRate,
    };
  }
  if (r <= 6) {
    return {
      rankBandLabel: 'Rank 5–6',
      tierAccessLabel: 'Up to Very Expensive (1,000 eb)',
      haggleMode: 'gig_20',
      haggleRuleText: `Very Expensive unlocked + +20% Gig Payout Haggle. Stacks ${discountPct}% Haggle discount & Buy 5 + 1 free!`,
      hasSuperLuxuryCooldown: false,
      sellBonusRate: buyDiscountRate,
      buyDiscountRate,
    };
  }
  if (r <= 8) {
    return {
      rankBandLabel: 'Rank 7–8',
      tierAccessLabel: 'Up to Luxury (5,000 eb)',
      haggleMode: 'deferred_50',
      haggleRuleText: `Luxury unlocked + 50% Deferred Payment option on Luxury/Super Luxury. Stacks ${discountPct}% Haggle discount & Buy 5 + 1 free!`,
      hasSuperLuxuryCooldown: false,
      sellBonusRate: buyDiscountRate,
      buyDiscountRate,
    };
  }
  if (r === 9) {
    return {
      rankBandLabel: 'Rank 9',
      tierAccessLabel: 'All Tiers Including Super Luxury (10,000+ eb)',
      haggleMode: 'discount_sell_20',
      haggleRuleText: `Super Luxury unlocked! Upgraded 20% Haggle discount + Buy 5 same items, receive +1 bonus free!`,
      hasSuperLuxuryCooldown: false,
      sellBonusRate: 0.2,
      buyDiscountRate: 0.2,
    };
  }
  return {
    rankBandLabel: 'Rank 10',
    tierAccessLabel: 'All Tiers Including Super Luxury (10,000+ eb)',
    haggleMode: 'dangerous_gig_50',
    haggleRuleText: `All tiers unlocked + +50% Dangerous Gig Haggle + 20% Upgraded Haggle discount & Buy 5 + 1 free!`,
    hasSuperLuxuryCooldown: false,
    sellBonusRate: 0.2,
    buyDiscountRate: 0.2,
  };
}

/**
 * Pure preview calculation for Fixer Sourcing Cart & Marketplace using centralized Fixer passive engine.
 */
export function calculateFixerCartPreview(
  cart: Array<{ item: CampaignMarketplaceItem; quantity: number }>,
  fixerRank: number,
  options: { useDeferredPayment?: boolean; upgradedHaggle?: boolean } = {}
): FixerCartSummaryPreview {
  const rank = Math.max(1, Math.min(10, Math.floor(Number(fixerRank) || 1)));
  const fakeFixerChar = {
    profile: {
      role: 'Fixer',
      roleAbilityRank: rank,
      fixerHaggleUpgraded: Boolean(options.upgradedHaggle),
    },
  } as CompleteCharacter;

  const passive = evaluateFixerPassiveProfile(fakeFixerChar);
  const eligibleSet = new Set(getEligibleTiersForCharacter(fakeFixerChar));

  const lines: FixerCartLinePreview[] = [];
  let totalBase = 0;
  let totalAfterFree = 0;
  let potentialHaggleSavings = 0;
  let estimatedUpfrontWithoutHaggle = 0;
  let estimatedUpfrontWithHaggle = 0;
  let estimatedDeferredWithoutHaggle = 0;
  let estimatedDeferredWithHaggle = 0;
  let containsSuperLuxury = false;
  let hasIneligibleItems = false;

  for (const entry of cart) {
    const qty = Math.max(1, Math.min(99, Math.floor(entry.quantity || 1)));
    const unitPrice = Math.max(0, Math.round(Number(entry.item.price) || 0));
    const tier = derivePriceTier(unitPrice, entry.item.itemData?.rarity);
    const eligible = eligibleSet.has(tier);
    if (!eligible) hasIneligibleItems = true;
    if (tier === 'super_luxury') containsSuperLuxury = true;

    const noHaggle = calculateFixerPurchaseBreakdown({
      unitPrice,
      paidQuantity: qty,
      passiveProfile: passive,
      applyHaggle: false,
    });

    const withHaggle = calculateFixerPurchaseBreakdown({
      unitPrice,
      paidQuantity: qty,
      passiveProfile: passive,
      applyHaggle: true,
    });

    const deferredEligible =
      rank >= 7 && (tier === 'luxury' || tier === 'super_luxury');
    const applyDeferred = Boolean(options.useDeferredPayment && deferredEligible);

    const previewUpfront = applyDeferred
      ? Math.floor(noHaggle.finalCostEb / 2)
      : noHaggle.finalCostEb;
    const previewDeferred = applyDeferred ? noHaggle.finalCostEb - previewUpfront : 0;
    const haggleUpfront = applyDeferred
      ? Math.floor(withHaggle.finalCostEb / 2)
      : withHaggle.finalCostEb;
    const haggleDeferred = applyDeferred ? withHaggle.finalCostEb - haggleUpfront : 0;

    totalBase += noHaggle.originalPrice;
    totalAfterFree += noHaggle.finalCostEb;
    potentialHaggleSavings += withHaggle.discountAmount;
    estimatedUpfrontWithoutHaggle += previewUpfront;
    estimatedUpfrontWithHaggle += haggleUpfront;
    estimatedDeferredWithoutHaggle += previewDeferred;
    estimatedDeferredWithHaggle += haggleDeferred;

    lines.push({
      itemId: entry.item.id,
      itemName: entry.item.itemName,
      unitPrice,
      quantity: qty,
      bonusItemsCount: noHaggle.bonusItemsCount,
      totalDeliveredItems: noHaggle.totalDeliveredItems,
      tier,
      eligible,
      freeItemsCount: noHaggle.bonusItemsCount,
      baseSubtotal: noHaggle.originalPrice,
      afterFreeSubtotal: noHaggle.finalCostEb,
      haggleDiscountRate: passive.haggleDiscountRate,
      haggleDiscountPercent: passive.haggleDiscountPercent,
      potentialHaggleSavings: withHaggle.discountAmount,
      deferredEligible,
      previewUpfront,
      previewDeferred,
      haggleDv: PRICE_TIER_HAGGLE_DV[tier],
    });
  }

  return {
    fixerRank: rank,
    lines,
    totalBase,
    totalAfterFree,
    potentialHaggleSavings,
    estimatedUpfrontWithoutHaggle,
    estimatedUpfrontWithHaggle,
    estimatedDeferredWithoutHaggle,
    estimatedDeferredWithHaggle,
    containsSuperLuxury,
    hasIneligibleItems,
  };
}
