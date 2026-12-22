import React, { useMemo, useState } from 'react';
import { CampaignCharacterRecord, CampaignMarketplaceItem } from '../../types/campaign';
import {
  FixerCheckoutResult,
  FixerDeferredPaymentRecord,
  FixerGigBonusRecord,
  FixerSuperLuxuryLockRecord,
  PriceTierKey,
} from '../../types/downtime';
import {
  PRICE_TIER_HAGGLE_DV,
  PRICE_TIER_LABELS,
  calculateFixerCartPreview,
  derivePriceTier,
  getEffectiveRoleAndRank,
  getFixerHaggleStats,
  getFixerRankMechanicSummary,
  isFixerRankEligibleForTier,
} from '../../utils/downtimeRules';
import {
  checkoutFixerMarketplaceRpc,
  performFixerGigHaggleRpc,
} from '../../../backend/campaigns/downtimeService';
import { ItemGraphic } from '../../ui-elements/ItemGraphic';
import { resolveGraphicIdForItem } from '../07-marketplace/marketplaceData';

interface FixerMarketplacePanelProps {
  campaignId: string;
  character: CampaignCharacterRecord;
  catalogItems: CampaignMarketplaceItem[];
  currentCycle: number;
  isDowntimeAvailable: boolean;
  superLuxuryLock: FixerSuperLuxuryLockRecord | null;
  deferredPayments: FixerDeferredPaymentRecord[];
  gigBonuses: FixerGigBonusRecord[];
  onCompleted: () => Promise<void>;
  onHover?: () => void;
  onClickSfx?: () => void;
}

export const FixerMarketplacePanel: React.FC<FixerMarketplacePanelProps> = ({
  campaignId,
  character,
  catalogItems,
  currentCycle,
  isDowntimeAvailable,
  superLuxuryLock,
  deferredPayments,
  gigBonuses,
  onCompleted,
  onHover,
  onClickSfx,
}) => {
  const { rank } = getEffectiveRoleAndRank(character.characterData);
  const upgradedHaggle = Boolean(character.characterData.profile?.fixerHaggleUpgraded);
  const rankMechanic = getFixerRankMechanicSummary(rank, upgradedHaggle);
  const haggleStats = getFixerHaggleStats(character.characterData);
  const currentCash = Math.max(0, Number(character.characterData.inventory?.cash ?? 0));

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [showLockedTiers, setShowLockedTiers] = useState(false);

  // Shopping Cart (preserved across failed checkouts so player can edit)
  const [cart, setCart] = useState<Array<{ item: CampaignMarketplaceItem; quantity: number }>>([]);
  const [useHaggle, setUseHaggle] = useState(false);
  const [useDeferred, setUseDeferred] = useState(false);

  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [checkoutReceipt, setCheckoutReceipt] = useState<FixerCheckoutResult | null>(null);
  const [gigHaggleResult, setGigHaggleResult] = useState<{
    succeeded: boolean;
    roll: number;
    modifier: number;
    total: number;
    dv: number;
    bonusPercent: number;
    summary: string;
  } | null>(null);

  const cyclesRemainingForSuperLux = useMemo(() => {
    if (!superLuxuryLock) return 0;
    return Math.max(0, superLuxuryLock.unlockedAtCycle - currentCycle);
  }, [superLuxuryLock, currentCycle]);

  const isSuperLuxuryLocked =
    rankMechanic.hasSuperLuxuryCooldown && cyclesRemainingForSuperLux > 0;

  const availableCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogItems.filter((item) => {
      if (!item.isAvailable) return false;
      const tier = derivePriceTier(item.price, item.itemData?.rarity);
      const eligible = isFixerRankEligibleForTier(rank, tier);
      if (!showLockedTiers && !eligible) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (
        q &&
        !item.itemName.toLowerCase().includes(q) &&
        !item.itemType.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [catalogItems, rank, showLockedTiers, categoryFilter, search]);

  const cartPreview = useMemo(
    () =>
      calculateFixerCartPreview(cart, rank, {
        useDeferredPayment: useDeferred,
        upgradedHaggle,
      }),
    [cart, rank, useDeferred, upgradedHaggle]
  );

  const canAttemptBuyHaggle = rankMechanic.buyDiscountRate > 0;
  const canUseDeferred =
    rank >= 7 && rank <= 8 && cartPreview.lines.some((l) => l.deferredEligible);
  const canPerformGigHaggle = rank === 5 || rank === 6 || rank === 10;

  const pendingDeferredList = deferredPayments.filter((d) => d.status === 'pending');

  const addToCart = (item: CampaignMarketplaceItem) => {
    onClickSfx?.();
    setErrorMsg(null);
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.item.id === item.id ? { ...c, quantity: Math.min(99, c.quantity + 1) } : c
        );
      }
      return [...prev, { item, quantity: 1 }];
    });
  };

  const updateCartQty = (itemId: string, qty: number) => {
    onClickSfx?.();
    const clamped = Math.max(1, Math.min(99, Math.floor(qty) || 1));
    setCart((prev) =>
      prev.map((c) => (c.item.id === itemId ? { ...c, quantity: clamped } : c))
    );
  };

  const removeFromCart = (itemId: string) => {
    onClickSfx?.();
    setCart((prev) => prev.filter((c) => c.item.id !== itemId));
  };

  const handleCheckout = async () => {
    if (!isDowntimeAvailable || cart.length === 0 || isBusy) return;
    onClickSfx?.();
    setErrorMsg(null);
    setIsBusy(true);

    try {
      const res = await checkoutFixerMarketplaceRpc({
        campaignId,
        characterId: character.id,
        cart: cart.map((c) => ({ itemId: c.item.id, quantity: c.quantity })),
        useHaggle: canAttemptBuyHaggle && useHaggle,
        useDeferred: canUseDeferred && useDeferred,
      });

      if (!res.success) {
        // Keep cart intact on failure so Fixer can fix quantities or insufficient cash
        setErrorMsg(res.error || 'Fixer checkout failed.');
        return;
      }

      setCheckoutReceipt(res);
      setCart([]);
      await onCompleted();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Fixer checkout failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const handleGigHaggle = async () => {
    if (!isDowntimeAvailable || !canPerformGigHaggle || isBusy) return;
    onClickSfx?.();
    setErrorMsg(null);
    setIsBusy(true);
    try {
      const res = await performFixerGigHaggleRpc(campaignId, character.id);
      if (!res.success) {
        setErrorMsg(res.error || 'Gig Haggle failed.');
        return;
      }
      setGigHaggleResult({
        succeeded: Boolean(res.haggleSucceeded),
        roll: res.roll || 0,
        modifier: res.modifier || 0,
        total: res.total || 0,
        dv: res.dv || 17,
        bonusPercent: res.bonusPercent || 0,
        summary: res.summary || '',
      });
      await onCompleted();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Gig Haggle failed.');
    } finally {
      setIsBusy(false);
    }
  };

  const tierColor = (tier: PriceTierKey): string => {
    switch (tier) {
      case 'cheap':
        return '#b8b8cb';
      case 'everyday':
        return '#00ff88';
      case 'costly':
        return '#80ffdb';
      case 'premium':
        return '#66d9ff';
      case 'expensive':
        return '#00f0ff';
      case 'very_expensive':
        return '#ffb700';
      case 'luxury':
        return '#ff77aa';
      case 'super_luxury':
        return 'var(--red-neon)';
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
      {/* Fixer Operator Terminal Banner */}
      <div
        style={{
          background:
            'linear-gradient(120deg, rgba(255, 230, 0, 0.1) 0%, rgba(12, 12, 20, 0.96) 65%)',
          border: '1.5px solid #ffe600',
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div>
            <span style={{ fontSize: '10.5px', color: '#ffe600', letterSpacing: '1.5px', fontWeight: 800 }}>
              BLACK MARKET SOURCING NETWORK // OPERATOR RANK {rank} ({rankMechanic.rankBandLabel.toUpperCase()})
            </span>
            <h3 style={{ margin: '2px 0 0 0', fontFamily: 'var(--font-display)', fontSize: '19px', color: '#ffffff' }}>
              FIXER SOURCING MARKETPLACE
            </h3>
          </div>
          <div style={{ textAlign: 'right', fontSize: '12px' }}>
            <div style={{ color: '#b8b8cb' }}>AVAILABLE FUNDS:</div>
            <div style={{ color: '#ffb700', fontSize: '17px', fontWeight: 900 }}>
              {currentCash.toLocaleString()} eb
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '8px', fontSize: '11.5px' }}>
          <div style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,230,0,0.3)', padding: '7px 10px' }}>
            <strong style={{ color: '#00f0ff' }}>TIER ACCESS:</strong>{' '}
            <span style={{ color: '#fff' }}>{rankMechanic.tierAccessLabel}</span>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,230,0,0.3)', padding: '7px 10px' }}>
            <strong style={{ color: '#ffe600' }}>RANK HAGGLE MECHANIC:</strong>{' '}
            <span style={{ color: '#e4e4f2' }}>{rankMechanic.haggleRuleText}</span>
          </div>
          <div style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,230,0,0.3)', padding: '7px 10px' }}>
            <strong style={{ color: '#00ff88' }}>HAGGLE CHECK:</strong>{' '}
            <span style={{ color: '#fff' }}>
              1d10 + {haggleStats.totalModifier} (COOL {haggleStats.cool} + Trading {haggleStats.trading} + Rank {haggleStats.fixerRank})
            </span>
          </div>
        </div>

        {rankMechanic.hasSuperLuxuryCooldown && (
          <div
            style={{
              background: isSuperLuxuryLocked ? 'var(--red-tint-sm)' : 'rgba(0, 255, 136, 0.08)',
              border: `1px solid ${isSuperLuxuryLocked ? 'var(--red-neon)' : '#00ff88'}`,
              padding: '7px 10px',
              fontSize: '11.5px',
              color: isSuperLuxuryLocked ? '#ff9db0' : '#9dffcc',
            }}
          >
            {isSuperLuxuryLocked ? (
              <>
                ⏳ <strong>SUPER LUXURY MONTHLY LIMIT ACTIVE:</strong> Purchased{' '}
                <strong>{superLuxuryLock?.itemName}</strong> on Cycle #{superLuxuryLock?.lastPurchaseCycle}.{' '}
                Wait <strong>{cyclesRemainingForSuperLux}</strong> more downtime cycle(s) (unlocks at Cycle #
                {superLuxuryLock?.unlockedAtCycle}).
              </>
            ) : (
              <>
                ✓ <strong>SUPER LUXURY ALLOWANCE READY:</strong> Rank {rank} allows 1 Super Luxury acquisition once every 4 downtime cycles.
              </>
            )}
          </div>
        )}
      </div>

      {/* Rank 5-6 / Rank 10 Future Missions Gig Payout Negotiation */}
      {canPerformGigHaggle && (
        <div
          style={{
            background: 'rgba(0, 240, 255, 0.07)',
            border: '1px solid #00f0ff',
            padding: '12px 14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            fontFamily: 'var(--font-mono)',
          }}
        >
          <div style={{ flex: 1, minWidth: '240px' }}>
            <div style={{ color: '#00f0ff', fontWeight: 900, fontSize: '12.5px' }}>
              📡 MISSION CONTRACT HAGGLE ({rank === 10 ? '+50% DANGEROUS GIG PAYOUT' : '+20% GIG PAYOUT'})
            </div>
            <div style={{ fontSize: '11.5px', color: '#d0f7ff', marginTop: '3px' }}>
              Spend this Downtime cycle negotiating with a client to bank a{' '}
              <strong>{rank === 10 ? '+50% Dangerous Gig' : '+20% Gig'}</strong> payout multiplier for the future Missions system (Target DV {rank === 10 ? 21 : 17}).
            </div>
            {gigBonuses.filter((b) => b.status === 'ready').length > 0 && (
              <div style={{ marginTop: '5px', fontSize: '11px', color: '#00ff88' }}>
                ✓ {gigBonuses.filter((b) => b.status === 'ready').length} active Gig Bonus(es) stored &amp; ready for Missions!
              </div>
            )}
          </div>
          <button
            type="button"
            disabled={!isDowntimeAvailable || isBusy}
            onClick={() => void handleGigHaggle()}
            onMouseEnter={onHover}
            style={{
              background: isDowntimeAvailable ? '#00f0ff' : 'rgba(255,255,255,0.1)',
              color: isDowntimeAvailable ? '#05060a' : '#888',
              border: 'none',
              fontFamily: 'var(--font-display)',
              fontSize: '12px',
              fontWeight: 900,
              padding: '9px 14px',
              cursor: isDowntimeAvailable && !isBusy ? 'pointer' : 'not-allowed',
            }}
          >
            {isBusy ? 'NEGOTIATING...' : `NEGOTIATE ${rank === 10 ? '+50%' : '+20%'} GIG BONUS`}
          </button>
        </div>
      )}

      {/* Pending Rank 7-8 Deferred Debt Ledger */}
      {pendingDeferredList.length > 0 && (
        <div
          style={{
            background: 'rgba(255, 183, 0, 0.1)',
            border: '1px solid #ffb700',
            padding: '10px 14px',
            fontFamily: 'var(--font-mono)',
            fontSize: '11.5px',
          }}
        >
          <div style={{ color: '#ffb700', fontWeight: 900, marginBottom: '4px' }}>
            ⚠ OUTSTANDING FIXER DEFERRED PAYMENTS ({pendingDeferredList.length})
          </div>
          {pendingDeferredList.map((d) => (
            <div key={d.id} style={{ color: '#ffe3a3' }}>
              • {d.quantity}x {d.itemName}: <strong>{d.remainingAmount.toLocaleString()} eb</strong> remaining — auto-collected on Cycle #{d.dueAtCycle} ({Math.max(0, d.dueAtCycle - currentCycle)} cycle(s) left).
            </div>
          ))}
        </div>
      )}

      {/* Receipts / Errors */}
      {errorMsg && (
        <div
          style={{
            background: 'var(--red-tint-md)',
            border: '1.5px solid var(--red-neon)',
            color: '#ff8da1',
            padding: '10px 14px',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            fontWeight: 700,
          }}
        >
          ⚠ {errorMsg}
        </div>
      )}

      {gigHaggleResult && (
        <div
          style={{
            background: gigHaggleResult.succeeded ? 'rgba(0, 255, 136, 0.12)' : 'rgba(255, 183, 0, 0.12)',
            border: `1.5px solid ${gigHaggleResult.succeeded ? '#00ff88' : '#ffb700'}`,
            padding: '12px 14px',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
          }}
        >
          <strong style={{ color: gigHaggleResult.succeeded ? '#00ff88' : '#ffb700' }}>
            {gigHaggleResult.succeeded ? '✓ GIG HAGGLE SUCCEEDED' : '✕ GIG HAGGLE FAILED'}
          </strong>
          <div style={{ color: '#fff', marginTop: '4px' }}>{gigHaggleResult.summary}</div>
        </div>
      )}

      {checkoutReceipt && (
        <div
          style={{
            background: 'rgba(0, 255, 136, 0.1)',
            border: '1.5px solid #00ff88',
            padding: '14px 16px',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ color: '#00ff88', fontWeight: 900, fontSize: '14px' }}>
            ✓ FIXER SOURCING CHECKOUT COMPLETE — DOWNTIME LOCKED
          </div>
          <div style={{ color: '#e6fff2' }}>
            Paid Upfront: <strong>{checkoutReceipt.paidUpfront.toLocaleString()} eb</strong> •{' '}
            {checkoutReceipt.deferredAmount > 0 && (
              <>Deferred (Due in 4 cycles): <strong>{checkoutReceipt.deferredAmount.toLocaleString()} eb</strong> • </>
            )}
            New Balance: <strong>{checkoutReceipt.newCash.toLocaleString()} eb</strong>
          </div>
          {checkoutReceipt.haggleResults.length > 0 && (
            <div style={{ marginTop: '4px', paddingTop: '6px', borderTop: '1px solid rgba(0,255,136,0.25)' }}>
              {checkoutReceipt.haggleResults.map((h, i) => (
                <div key={i} style={{ color: h.succeeded ? '#00ff88' : '#ffd27d', fontSize: '11px' }}>
                  • Haggle [{h.itemName}]: 1d10 ({h.roll}) + {h.modifier} = {h.total} vs DV {h.dv} →{' '}
                  {h.succeeded ? `SUCCESS (-${Math.round(h.discountRate * 100)}%)` : 'FAILED (Full Price)'}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Split: Catalog Grid + Sourcing Cart */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1.5fr) minmax(300px, 1fr)',
          gap: '14px',
          alignItems: 'start',
        }}
      >
        {/* Left: Eligible Catalog */}
        <div
          style={{
            background: 'rgba(10, 10, 16, 0.94)',
            border: '1px solid var(--red-tint-border)',
            padding: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search black-market catalog..."
              style={{
                flex: 1,
                minWidth: '170px',
                background: '#050508',
                border: '1px solid var(--red-tint-border)',
                color: '#fff',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                padding: '7px 10px',
              }}
            />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{
                background: '#050508',
                border: '1px solid rgba(255, 255, 255, 0.25)',
                color: '#fff',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                padding: '7px 8px',
              }}
            >
              <option value="all">ALL CATEGORIES</option>
              <option value="weapons">WEAPONS</option>
              <option value="armor">ARMOR</option>
              <option value="cyberware">CYBERWARE</option>
              <option value="gear">GEAR</option>
              <option value="consumables">CONSUMABLES</option>
              <option value="clothing">CLOTHING</option>
              <option value="vehicles">VEHICLES</option>
            </select>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '5px',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                color: '#b8b8cb',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={showLockedTiers}
                onChange={(e) => setShowLockedTiers(e.target.checked)}
                style={{ accentColor: '#ffb700' }}
              />
              <span>Show Locked Ranks</span>
            </label>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
              gap: '8px',
              maxHeight: '540px',
              overflowY: 'auto',
              paddingRight: '4px',
            }}
          >
            {availableCatalog.length === 0 ? (
              <div style={{ padding: '24px', color: '#9b9bb5', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                No items match your current Fixer rank &amp; search filters.
              </div>
            ) : (
              availableCatalog.map((item) => {
                const tier = derivePriceTier(item.price, item.itemData?.rarity);
                const eligible = isFixerRankEligibleForTier(rank, tier);
                const superLuxBlocked = tier === 'super_luxury' && isSuperLuxuryLocked;
                const graphicKey = resolveGraphicIdForItem(
                  item.itemName,
                  item.category,
                  item.itemData?.graphicId
                );

                return (
                  <div
                    key={item.id}
                    style={{
                      background: eligible ? 'rgba(16, 17, 27, 0.96)' : 'rgba(12, 12, 16, 0.55)',
                      border: `1px solid ${
                        eligible ? 'rgba(255, 255, 255, 0.16)' : 'var(--red-tint-md)'
                      }`,
                      padding: '9px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                      gap: '7px',
                      opacity: eligible ? 1 : 0.65,
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '5px' }}>
                        <div style={{ width: '36px', height: '36px', background: '#050508', border: '1px solid rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.itemName} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                          ) : (
                            <ItemGraphic id={graphicKey} style={{ width: '85%', height: '85%' }} />
                          )}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontFamily: 'var(--font-display)', fontSize: '12.5px', fontWeight: 800, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.itemName}
                          </div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: tierColor(tier) }}>
                            {PRICE_TIER_LABELS[tier]}
                          </div>
                        </div>
                      </div>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: '11.5px', color: '#b8b8cb', lineHeight: 1.35, maxHeight: '34px', overflow: 'hidden' }}>
                        {item.description || item.itemType}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', paddingTop: '5px', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                      <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#ffb700' }}>
                        {item.price.toLocaleString()} eb
                      </strong>
                      <button
                        type="button"
                        disabled={!eligible || superLuxBlocked}
                        onClick={() => addToCart(item)}
                        style={{
                          background: !eligible || superLuxBlocked ? 'rgba(255,255,255,0.06)' : 'rgba(0, 240, 255, 0.16)',
                          border: `1px solid ${!eligible || superLuxBlocked ? 'rgba(255,255,255,0.2)' : '#00f0ff'}`,
                          color: !eligible || superLuxBlocked ? '#888' : '#00f0ff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          padding: '4px 9px',
                          cursor: !eligible || superLuxBlocked ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {!eligible ? 'RANK LOCKED' : superLuxBlocked ? 'COOLDOWN' : '+ ADD'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Sourcing Cart & Checkout Review */}
        <div
          style={{
            background: 'rgba(10, 10, 16, 0.96)',
            border: '1.5px solid #ffe600',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            fontFamily: 'var(--font-mono)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255, 230, 0, 0.3)', paddingBottom: '6px' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '15px', fontWeight: 900, color: '#ffe600' }}>
              🛒 SOURCING CART ({cart.length})
            </span>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                style={{ background: 'transparent', border: 'none', color: 'var(--accent-label)', fontSize: '11px', cursor: 'pointer', textDecoration: 'underline' }}
              >
                Clear
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <div style={{ padding: '24px 8px', textAlign: 'center', color: '#9b9bb5', fontSize: '12px' }}>
              Add items from the Fixer Sourcing catalog. Browsing and editing your cart does not consume Downtime.
            </div>
          ) : (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', maxHeight: '260px', overflowY: 'auto' }}>
                {cartPreview.lines.map((line) => (
                  <div
                    key={line.itemId}
                    style={{
                      background: 'rgba(255,255,255,0.03)',
                      border: `1px solid ${line.eligible ? 'rgba(255,255,255,0.14)' : 'var(--red-neon)'}`,
                      padding: '8px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '5px',
                      fontSize: '11.5px',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                      <strong style={{ color: '#fff' }}>{line.itemName}</strong>
                      <button
                        type="button"
                        onClick={() => removeFromCart(line.itemId)}
                        style={{ background: 'transparent', border: 'none', color: 'var(--accent-label)', cursor: 'pointer', fontSize: '12px' }}
                      >
                        ✕
                      </button>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        <span>Qty:</span>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={line.quantity}
                          onChange={(e) => updateCartQty(line.itemId, parseInt(e.target.value, 10))}
                          style={{ width: '52px', background: '#050508', border: '1px solid rgba(0,240,255,0.4)', color: '#fff', padding: '2px 4px', textAlign: 'center', fontFamily: 'var(--font-mono)' }}
                        />
                        {line.bonusItemsCount > 0 && (
                          <span style={{ color: '#00ff88', fontSize: '10px', fontWeight: 800 }}>
                            (+{line.bonusItemsCount} FREE → {line.totalDeliveredItems} total)
                          </span>
                        )}
                      </div>
                      <strong style={{ color: '#ffb700' }}>
                        {line.afterFreeSubtotal.toLocaleString()} eb
                      </strong>
                    </div>
                    {canAttemptBuyHaggle && (
                      <div style={{ fontSize: '10px', color: '#b8b8cb' }}>
                        Haggle DV {line.haggleDv} ({PRICE_TIER_HAGGLE_DV[line.tier]} target) • Potential -{line.potentialHaggleSavings.toLocaleString()} eb
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Haggle & Deferred Toggles */}
              {canAttemptBuyHaggle && (
                <label style={{ background: 'rgba(255,230,0,0.08)', border: '1px solid rgba(255,230,0,0.4)', padding: '8px 10px', display: 'flex', gap: '8px', cursor: 'pointer', fontSize: '11.5px', color: '#ffe600' }}>
                  <input
                    type="checkbox"
                    checked={useHaggle}
                    onChange={(e) => setUseHaggle(e.target.checked)}
                    style={{ accentColor: '#ffe600' }}
                  />
                  <span>
                    Apply Fixer Haggle Roll (-{Math.round(rankMechanic.buyDiscountRate * 100)}% per item that passes 1d10 + {haggleStats.totalModifier} ≥ DV)
                  </span>
                </label>
              )}

              {canUseDeferred && (
                <label style={{ background: 'rgba(0,240,255,0.08)', border: '1px solid rgba(0,240,255,0.4)', padding: '8px 10px', display: 'flex', gap: '8px', cursor: 'pointer', fontSize: '11.5px', color: '#00f0ff' }}>
                  <input
                    type="checkbox"
                    checked={useDeferred}
                    onChange={(e) => setUseDeferred(e.target.checked)}
                    style={{ accentColor: '#00f0ff' }}
                  />
                  <span>
                    Rank 7–8 Deferred Terms: Pay 50% upfront on Luxury/Super Luxury gear, remainder auto-collected after 4 cycles
                  </span>
                </label>
              )}

              {/* Totals Breakdown */}
              <div style={{ background: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.14)', padding: '10px', fontSize: '12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#9b9bb5' }}>Base Catalog Total:</span>
                  <span>{cartPreview.totalBase.toLocaleString()} eb</span>
                </div>
                {cartPreview.totalAfterFree < cartPreview.totalBase && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#00ff88' }}>
                    <span>Rank 3–4 Free Item Bonus:</span>
                    <span>-{(cartPreview.totalBase - cartPreview.totalAfterFree).toLocaleString()} eb</span>
                  </div>
                )}
                {useHaggle && cartPreview.potentialHaggleSavings > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#ffe600' }}>
                    <span>If Haggle Succeeds:</span>
                    <span>Up to -{cartPreview.potentialHaggleSavings.toLocaleString()} eb</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.14)', paddingTop: '5px', fontWeight: 900, fontSize: '13.5px' }}>
                  <span style={{ color: '#ffb700' }}>UPFRONT DUE:</span>
                  <span style={{ color: '#ffb700' }}>
                    {useHaggle
                      ? `${cartPreview.estimatedUpfrontWithHaggle.toLocaleString()}–${cartPreview.estimatedUpfrontWithoutHaggle.toLocaleString()} eb`
                      : `${cartPreview.estimatedUpfrontWithoutHaggle.toLocaleString()} eb`}
                  </span>
                </div>
                {useDeferred && cartPreview.estimatedDeferredWithoutHaggle > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#00f0ff', fontSize: '11px' }}>
                    <span>DEFERRED (4 CYCLES):</span>
                    <span>{cartPreview.estimatedDeferredWithoutHaggle.toLocaleString()} eb</span>
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={
                  !isDowntimeAvailable ||
                  isBusy ||
                  cartPreview.hasIneligibleItems ||
                  (cartPreview.containsSuperLuxury && isSuperLuxuryLocked)
                }
                onClick={() => void handleCheckout()}
                style={{
                  background: isDowntimeAvailable ? 'var(--red-neon)' : 'rgba(255,255,255,0.1)',
                  border: '1.5px solid var(--accent-highlight)',
                  color: '#fff',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 900,
                  padding: '10px 14px',
                  cursor: isDowntimeAvailable && !isBusy ? 'pointer' : 'not-allowed',
                  letterSpacing: '1px',
                }}
              >
                {!isDowntimeAvailable
                  ? 'DOWNTIME LOCKED'
                  : isBusy
                  ? 'PROCESSING CHECKOUT...'
                  : 'CONFIRM CHECKOUT & CONSUME DOWNTIME'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
