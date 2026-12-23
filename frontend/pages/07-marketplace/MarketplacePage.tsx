import React, { useState, useEffect, useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { UserCrewBadge } from '../../ui-elements/navigation/UserCrewBadge';
import { UserProfileMenu } from '../../ui-elements/navigation/UserProfileMenu';
import { CampaignCrewModal } from '../../ui-elements/navigation/CampaignCrewModal';
import { ItemGraphic } from '../../ui-elements/ItemGraphic';
import { PlayerCharacterContextBar } from '../../ui-elements/characters/PlayerCharacterContextBar';
import {
  derivePriceTier,
  PRICE_TIER_LABELS,
} from '../../utils/downtimeRules';
import {
  calculateFixerPurchaseBreakdown,
  evaluateFixerPassiveProfile,
  evaluateMarketplaceAccess,
} from '../../utils/marketplaceEconomy';
import {
  MARKETPLACE_CATEGORIES,
  resolveGraphicIdForItem,
} from './marketplaceData';
import { MarketplaceListingModal } from './MarketplaceListingModal';
import {
  CoreRulebookCatalogItem,
  CORE_RULEBOOK_MARKETPLACE_CATALOG,
  CORE_RULEBOOK_SEED_CATEGORIES,
} from './coreRulebookMarketplaceCatalog';
import {
  MarketplaceCatalogSeedModal,
  MarketplaceCatalogSeedSummary,
} from './MarketplaceCatalogSeedModal';
import {
  CampaignCharacterRecord,
  CampaignMarketplaceItem,
  MarketplaceCategoryKey,
  MarketplaceItemInput,
} from '../../types/campaign';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { campaignQueryKeys } from '../../../backend/campaigns/campaignQueryKeys';
import {
  readCachedEntry,
  recordPerfEvent,
  writeCachedEntry,
} from '../../../backend/cache/campaignCache';
import {
  invalidateInventoryCaches,
  invalidateMarketplaceCaches,
} from '../../../backend/cache/cacheInvalidation';
import {
  fetchAllCampaignCharactersForGm,
  updateCampaignCharacterSheet,
} from '../../../backend/campaigns/campaignCharacterService';
import {
  createCampaignMarketplaceItem,
  deleteCampaignMarketplaceItem,
  fetchCampaignMarketplaceItems,
  fetchCampaignMarketplacePurchases,
  purchaseMarketplaceItemRpc,
  seedMarketplaceCatalogToCampaign,
  toggleCampaignMarketplaceAvailability,
  updateCampaignMarketplaceItem,
} from '../../../backend/campaigns/marketplaceService';

interface MarketplacePageProps {
  onNavigate: (routeId: string) => void;
}

type MarketplaceViewTab = MarketplaceCategoryKey | 'all';

export const MarketplacePage: React.FC<MarketplacePageProps> = ({ onNavigate }) => {
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();
  const { user } = useAuth();
  const {
    activeCampaign,
    activeRole,
    activeEdition,
    activeCharacter,
    isLoadingActiveCharacter,
    refreshActiveCharacter,
    playerCharacters,
    setEditingCharacter,
  } = useCampaign();
  const queryClient = useQueryClient();

  const isGm = activeRole === 'gm';
  const isEdgerunners = activeEdition === 'cyberpunk_edgerunners_2070s';

  const [activeTab, setActiveTab] = useState<MarketplaceViewTab>('all');
  const [showHistory, setShowHistory] = useState(false);
  const marketplacePurchasesKey = campaignQueryKeys.marketplacePurchases(
    activeCampaign?.id ?? '',
    user?.id ?? '',
    activeRole ?? ''
  );
  const purchasesQuery = useQuery({
    queryKey: marketplacePurchasesKey,
    enabled: Boolean(showHistory && activeCampaign?.id),
    staleTime: 30_000,
    retry: false,
    queryFn: async () => {
      if (!activeCampaign) return [];
      const result = await fetchCampaignMarketplacePurchases(activeCampaign.id);
      if (result.error) throw new Error(result.error);
      return result.purchases;
    },
  });
  const purchases = purchasesQuery.data ?? [];
  const isLoadingPurchases = purchasesQuery.isLoading;
  const purchaseHistoryError =
    purchasesQuery.error instanceof Error ? purchasesQuery.error.message : null;
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);

  const [items, setItems] = useState<CampaignMarketplaceItem[]>([]);
  const [isLoadingItems, setIsLoadingItems] = useState(false);
  const [itemsError, setItemsError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<'newest' | 'price-low' | 'price-high' | 'name'>('newest');
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [purchaseQty, setPurchaseQty] = useState<number>(1);
  const [hideLockedItems, setHideLockedItems] = useState<boolean>(false);
  const [useFixerHaggle, setUseFixerHaggle] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const ITEMS_PER_PAGE = 24;

  // Explicit GM-Assisted Purchase Target (never charges GM active NPC accidentally)
  const [campaignPcs, setCampaignPcs] = useState<CampaignCharacterRecord[]>([]);
  const [selectedRecipientPcId, setSelectedRecipientPcId] = useState<string>('');
  const [gmOverrideModalOpen, setGmOverrideModalOpen] = useState<boolean>(false);
  const [gmOverrideReason, setGmOverrideReason] = useState<string>('');
  const [isTogglingHaggleUpgrade, setIsTogglingHaggleUpgrade] = useState<boolean>(false);

  const [isPurchasing, setIsPurchasing] = useState(false);
  const [isImportingCatalog, setIsImportingCatalog] = useState(false);
  const [isSeedModalOpen, setIsSeedModalOpen] = useState(false);
  const [catalogSeedSummary, setCatalogSeedSummary] =
    useState<MarketplaceCatalogSeedSummary | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // GM modal state
  const [isListingModalOpen, setIsListingModalOpen] = useState(false);
  const [editingListing, setEditingListing] = useState<CampaignMarketplaceItem | null>(null);
  const [isSavingListing, setIsSavingListing] = useState(false);
  const [listingModalError, setListingModalError] = useState<string | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const loadMarketplaceData = useCallback(async () => {
    if (!activeCampaign) {
      setItems([]);
      return;
    }

    const uid = user?.id ?? '';
    let hadCache = false;
    if (uid) {
      const cached = await readCachedEntry<CampaignMarketplaceItem[]>(
        uid,
        activeCampaign.id,
        'marketplace-catalog',
        'all',
        true
      );
      if (cached.entry) {
        setItems(cached.entry.data);
        setIsLoadingItems(false);
        hadCache = true;
      }
    }

    if (!hadCache) setIsLoadingItems(true);
    setItemsError(null);
    try {
      const t0 = performance.now();
      const [itemsRes, allCharsRes] = await Promise.all([
        fetchCampaignMarketplaceItems(activeCampaign.id),
        isGm
          ? fetchAllCampaignCharactersForGm(activeCampaign.id)
          : Promise.resolve({ characters: [] as CampaignCharacterRecord[] }),
      ]);
      recordPerfEvent('marketplace-catalog', 'fetch', performance.now() - t0);

      if (itemsRes.error) {
        if (!hadCache) {
          setItemsError(itemsRes.error);
          setItems([]);
        }
      } else {
        setItems(itemsRes.items);
        if (uid) {
          await writeCachedEntry(uid, activeCampaign.id, 'marketplace-catalog', itemsRes.items, 3 * 60_000, 'all');
        }
      }

      if (isGm) {
        const pcs = (allCharsRes.characters || []).filter((c) => c.characterType === 'pc');
        setCampaignPcs(pcs);
        setSelectedRecipientPcId((prev) => (prev && pcs.some((p) => p.id === prev) ? prev : ''));
      }
    } catch (err: unknown) {
      if (!hadCache) {
        setItemsError(err instanceof Error ? err.message : 'Unable to load campaign marketplace.');
      }
    } finally {
      setIsLoadingItems(false);
    }
  }, [activeCampaign?.id, isGm, user?.id]);

  useEffect(() => {
    setSelectedItemId('');
    setPurchaseQty(1);
    setShowHistory(false);
    loadMarketplaceData();
  }, [loadMarketplaceData]);

  // Purchasing Recipient: GM selects an explicit Player Character; Player uses their active owned PC
  const explicitGmRecipientPc = isGm
    ? campaignPcs.find((p) => p.id === selectedRecipientPcId) || null
    : null;

  const purchasingCharacter = isGm ? explicitGmRecipientPc : activeCharacter;

  const isOwnedActivePc = Boolean(
    activeCharacter &&
      user &&
      !user.isGuest &&
      activeCharacter.characterType === 'pc' &&
      activeCharacter.ownerUserId === user.id
  );

  const hasValidPurchaseTarget = isGm ? Boolean(explicitGmRecipientPc) : isOwnedActivePc;

  // All available items are shown to Players (Edgerunners General Marketplace unlocks all tiers)
  const visibleItems = items.filter((it) => {
    if (!isGm && !it.isAvailable) return false;
    if (!isEdgerunners && hideLockedItems && purchasingCharacter) {
      const access = evaluateMarketplaceAccess(
        purchasingCharacter.characterData,
        it.price,
        it.itemData?.rarity
      );
      if (!access.allowed) return false;
    }
    return true;
  });

  const filteredItems = visibleItems
    .filter((it) => {
      const matchesCategory = activeTab === 'all' || it.category === activeTab;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        it.itemName.toLowerCase().includes(q) ||
        it.itemType.toLowerCase().includes(q) ||
        it.description.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortOption === 'price-low') return a.price - b.price;
      if (sortOption === 'price-high') return b.price - a.price;
      if (sortOption === 'name') return a.itemName.localeCompare(b.itemName);
      const tA = Date.parse(a.createdAt || '') || 0;
      const tB = Date.parse(b.createdAt || '') || 0;
      return tB - tA;
    });

  const selectedItem =
    filteredItems.find((it) => it.id === selectedItemId) ||
    visibleItems.find((it) => it.id === selectedItemId) ||
    filteredItems[0] ||
    null;

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedItems = filteredItems.slice(
    (safePage - 1) * ITEMS_PER_PAGE,
    safePage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, sortOption]);

  // Reset purchase quantity when selecting another item
  useEffect(() => {
    setPurchaseQty(1);
  }, [selectedItem?.id]);

  // Recipient currency, Fixer passives, and tier eligibility evaluation
  const activeCash = purchasingCharacter?.characterData.inventory.cash ?? 0;
  const passiveProfile = evaluateFixerPassiveProfile(purchasingCharacter?.characterData);

  const purchaseBreakdown = selectedItem
    ? calculateFixerPurchaseBreakdown({
        unitPrice: selectedItem.price,
        paidQuantity: purchaseQty,
        passiveProfile,
        applyHaggle: passiveProfile.isFixer && useFixerHaggle,
      })
    : null;

  const totalCost = purchaseBreakdown ? purchaseBreakdown.finalCostEb : 0;
  const hasSufficientCash = activeCash >= totalCost;

  const selectedAccess = selectedItem
    ? isEdgerunners
      ? {
          allowed: true,
          tier: derivePriceTier(selectedItem.price, selectedItem.itemData?.rarity),
          tierLabel: 'OPEN SUPPLY',
          requiredFixerRank: null,
          isRestrictedTier: false,
          reason: '',
        }
      : evaluateMarketplaceAccess(
          purchasingCharacter?.characterData,
          selectedItem.price,
          selectedItem.itemData?.rarity
        )
    : null;

  const isSelectedTierAllowed = isEdgerunners ? true : selectedAccess ? selectedAccess.allowed : false;
  const selectedPriceTier = selectedItem
    ? derivePriceTier(selectedItem.price, selectedItem.itemData?.rarity)
    : 'everyday';

  const handleToggleRecipientHaggleUpgrade = async () => {
    if (!isGm || !activeCampaign || !explicitGmRecipientPc || isTogglingHaggleUpgrade) return;
    playClickSfx();
    setIsTogglingHaggleUpgrade(true);
    const nextVal = !Boolean(explicitGmRecipientPc.characterData.profile.fixerHaggleUpgraded);
    const updatedData = {
      ...explicitGmRecipientPc.characterData,
      profile: {
        ...explicitGmRecipientPc.characterData.profile,
        fixerHaggleUpgraded: nextVal,
      },
    };
    const res = await updateCampaignCharacterSheet(
      activeCampaign.id,
      explicitGmRecipientPc.id,
      updatedData
    );
    setIsTogglingHaggleUpgrade(false);
    if (res.error) {
      showToast('error', res.error);
      return;
    }
    if (res.character) {
      setCampaignPcs((previous) =>
        previous.map((character) =>
          character.id === res.character!.id ? res.character! : character
        )
      );
      if (activeCharacter?.id === res.character.id) {
        await refreshActiveCharacter();
      }
    }
    showToast(
      'success',
      `${explicitGmRecipientPc.characterName}: Fixer Haggle passive set to ${nextVal ? '20% UPGRADED' : '10% NORMAL'}.`
    );
  };

  const executePurchase = async (withGmOverride: boolean, reasonText?: string) => {
    if (!activeCampaign || !selectedItem || isPurchasing) return;

    if (!hasValidPurchaseTarget || !purchasingCharacter) {
      playModalSfx();
      showToast(
        'error',
        isGm
          ? 'Select a Player Character recipient first — GM-assisted purchases never charge your active NPC.'
          : 'Select one of your Player Characters as Active in Player Characters before buying.'
      );
      return;
    }

    if (!selectedItem.isAvailable) {
      playModalSfx();
      showToast('error', 'This Marketplace listing is currently disabled.');
      return;
    }

    if (!isSelectedTierAllowed && !(isGm && withGmOverride)) {
      playModalSfx();
      showToast(
        'error',
        selectedAccess?.reason ||
          `Restricted item: requires Fixer Role Ability Rank ${selectedAccess?.requiredFixerRank || 3}+.`
      );
      return;
    }

    if (!hasSufficientCash) {
      playModalSfx();
      showToast(
        'error',
        `Insufficient eurobucks! ${purchasingCharacter.characterName} has ${activeCash.toLocaleString()} eb (${totalCost.toLocaleString()} eb needed).`
      );
      return;
    }

    setIsPurchasing(true);
    try {
      const res = await purchaseMarketplaceItemRpc(
        activeCampaign.id,
        selectedItem.id,
        purchaseQty,
        {
          targetCharacterId: isGm ? purchasingCharacter.id : undefined,
          useHaggle: passiveProfile.isFixer && useFixerHaggle,
          gmOverride: isGm && withGmOverride,
          overrideReason: reasonText,
        }
      );
      if (!res.success) {
        playModalSfx();
        showToast('error', res.error || 'Marketplace purchase failed.');
        return;
      }

      setGmOverrideModalOpen(false);
      setGmOverrideReason('');
      await Promise.all([
        invalidateInventoryCaches(activeCampaign.id, purchasingCharacter.id),
        invalidateMarketplaceCaches(activeCampaign.id),
        refreshActiveCharacter(),
        loadMarketplaceData(),
        queryClient.invalidateQueries({
          queryKey: marketplacePurchasesKey,
        }),
      ]);
      playModalSfx();
      const destLabel = res.isWeapon ? 'Weapon Stash' : 'Inventory Manager';
      const bonusNote =
        (res.bonusQuantity ?? 0) > 0
          ? ` (+${res.bonusQuantity} free bonus → ${res.deliveredQuantity} total)`
          : '';
      const overrideNote = res.gmOverrideUsed ? ' [GM OVERRIDE LOGGED]' : '';
      showToast(
        'success',
        `PURCHASED ${purchaseQty}x ${selectedItem.itemName.toUpperCase()}${bonusNote} for ${purchasingCharacter.characterName} (${(res.totalPrice ?? totalCost).toLocaleString()} eb). Added to ${destLabel}!${overrideNote}`
      );
    } catch (err: unknown) {
      showToast('error', err instanceof Error ? err.message : 'Purchase failed.');
    } finally {
      setIsPurchasing(false);
    }
  };

  const handlePurchase = async () => {
    await executePurchase(false);
  };

  // GM Create / Edit Listing handlers
  const handleOpenCreateListing = () => {
    if (!isGm) return;
    playModalSfx();
    setListingModalError(null);
    setEditingListing(null);
    setIsListingModalOpen(true);
  };

  const handleOpenEditListing = (item: CampaignMarketplaceItem) => {
    if (!isGm) return;
    playModalSfx();
    setListingModalError(null);
    setEditingListing(item);
    setIsListingModalOpen(true);
  };

  const handleSaveListing = async (input: MarketplaceItemInput, editingId?: string) => {
    if (!isGm || !activeCampaign || !user || isSavingListing) return;
    setIsSavingListing(true);
    setListingModalError(null);
    try {
      const res = editingId
        ? await updateCampaignMarketplaceItem(activeCampaign.id, editingId, input)
        : await createCampaignMarketplaceItem(activeCampaign.id, user.id, input);

      if (res.error) {
        setListingModalError(res.error);
        return;
      }

      setIsListingModalOpen(false);
      setEditingListing(null);
      await loadMarketplaceData();
      if (res.item) {
        setSelectedItemId(res.item.id);
      }
      playModalSfx();
      showToast(
        'success',
        editingId
          ? `UPDATED LISTING: ${input.itemName.toUpperCase()}`
          : `CREATED LISTING: ${input.itemName.toUpperCase()}`
      );
    } catch (err: unknown) {
      setListingModalError(err instanceof Error ? err.message : 'Failed to save listing.');
    } finally {
      setIsSavingListing(false);
    }
  };

  const handleToggleAvailability = async (item: CampaignMarketplaceItem) => {
    if (!isGm || !activeCampaign) return;
    playClickSfx();
    const res = await toggleCampaignMarketplaceAvailability(
      activeCampaign.id,
      item.id,
      !item.isAvailable
    );
    if (res.error) {
      showToast('error', res.error);
      return;
    }
    await loadMarketplaceData();
    showToast(
      'success',
      `${item.itemName.toUpperCase()} IS NOW ${!item.isAvailable ? 'AVAILABLE' : 'DISABLED'}`
    );
  };

  const handleDeleteListing = async (item: CampaignMarketplaceItem) => {
    if (!isGm || !activeCampaign) return;
    if (!window.confirm(`Remove listing "${item.itemName}" from ${activeCampaign.name} Marketplace?`)) {
      return;
    }
    playModalSfx();
    const res = await deleteCampaignMarketplaceItem(activeCampaign.id, item.id);
    if (!res.success) {
      showToast('error', res.error || 'Failed to delete listing.');
      return;
    }
    if (selectedItemId === item.id) {
      setSelectedItemId('');
    }
    await loadMarketplaceData();
    showToast('success', `REMOVED LISTING: ${item.itemName.toUpperCase()}`);
  };

  const handleSeedCoreRulebookCatalog = async (
    selectedItems: CoreRulebookCatalogItem[]
  ) => {
    if (!isGm || !activeCampaign || isImportingCatalog) return;
    setIsImportingCatalog(true);
    setCatalogSeedSummary(null);
    try {
      const res = await seedMarketplaceCatalogToCampaign(
        activeCampaign.id,
        selectedItems
      );
      if (res.error) {
        setCatalogSeedSummary({
          importedCount: 0,
          skippedCount: 0,
          failedCount: res.failedCount,
          importedCategories: [],
          error: res.error,
        });
        playModalSfx();
        showToast('error', res.error);
        return;
      }
      await loadMarketplaceData();
      const categoryLabels = res.importedCategories.map(
        (categoryId) =>
          CORE_RULEBOOK_SEED_CATEGORIES.find(
            (category) => category.id === categoryId
          )?.label ?? categoryId
      );
      setCatalogSeedSummary({
        importedCount: res.insertedCount,
        skippedCount: res.skippedCount,
        failedCount: res.failedCount,
        importedCategories: categoryLabels,
      });
      playModalSfx();
      showToast(
        'success',
        res.insertedCount === 0
          ? 'MARKETPLACE CATALOG IS UP TO DATE: NO NEW ITEMS NEEDED'
          : `CATALOG SEEDED: ${res.insertedCount} ITEMS ADDED (${res.skippedCount} ALREADY PRESENT)`
      );
    } catch (err: unknown) {
      const error =
        err instanceof Error ? err.message : 'Failed to import catalog.';
      setCatalogSeedSummary({
        importedCount: 0,
        skippedCount: 0,
        failedCount: selectedItems.length,
        importedCategories: [],
        error,
      });
      showToast('error', error);
    } finally {
      setIsImportingCatalog(false);
    }
  };

  const renderItemMedia = (item: CampaignMarketplaceItem, sizeStyle: React.CSSProperties) => {
    if (item.imageUrl) {
      return (
        <img
          src={item.imageUrl}
          alt={item.itemName}
          style={{ width: '100%', height: '100%', objectFit: 'contain' }}
        />
      );
    }
    const graphicKey = resolveGraphicIdForItem(
      item.itemName,
      item.category,
      item.itemData?.graphicId
    );
    return <ItemGraphic id={graphicKey} style={sizeStyle} />;
  };

  const renderDetailProperties = (item: CampaignMarketplaceItem) => {
    const d = item.itemData || {};
    const rows: { label: string; value: string; highlight?: boolean }[] = [];

    if (item.category === 'weapons') {
      if (d.damage) rows.push({ label: 'DAMAGE', value: d.damage, highlight: true });
      rows.push({ label: 'WEAPON TYPE', value: d.weaponType || item.itemType });
      if (d.magazineCapacity !== undefined && d.magazineCapacity !== '') {
        rows.push({ label: 'MAGAZINE CAPACITY', value: String(d.magazineCapacity) });
      }
      if (d.rof !== undefined && d.rof !== '') rows.push({ label: 'ROF', value: String(d.rof) });
      if (d.range) rows.push({ label: 'RANGE', value: d.range });
      if (d.caliber) rows.push({ label: 'CALIBER', value: d.caliber });
      if (d.requirements?.skill) rows.push({ label: 'SKILL', value: d.requirements.skill });
    } else if (item.category === 'armor') {
      if (d.stoppingPower !== undefined) {
        rows.push({ label: 'STOPPING POWER (SP)', value: `SP ${d.stoppingPower}`, highlight: true });
      }
      rows.push({ label: 'ARMOR TYPE', value: d.armorType || item.itemType });
      if (d.armorPenalty !== undefined) {
        rows.push({ label: 'ARMOR PENALTY', value: String(d.armorPenalty) });
      }
    } else if (item.category === 'cyberware') {
      if (d.humanityLoss !== undefined && d.humanityLoss !== '') {
        rows.push({ label: 'HUMANITY LOSS', value: `${d.humanityLoss} HL`, highlight: true });
      }
      if (d.installationRequirement) {
        rows.push({ label: 'INSTALLATION REQ.', value: d.installationRequirement });
      }
      if (d.cyberwareSlot) {
        rows.push({ label: 'CYBERWARE SLOT', value: d.cyberwareSlot });
      }
      if (d.effect) rows.push({ label: 'EFFECT', value: d.effect });
    } else if (item.category === 'vehicles') {
      if (d.topSpeed) rows.push({ label: 'TOP SPEED', value: d.topSpeed, highlight: true });
      if (d.seats !== undefined && d.seats !== '') rows.push({ label: 'SEATS', value: String(d.seats) });
      if (d.effect) rows.push({ label: 'FEATURES', value: d.effect });
    } else {
      if (d.effect) rows.push({ label: 'EFFECT / UTILITY', value: d.effect, highlight: true });
      if (d.duration) rows.push({ label: 'DURATION / USES', value: d.duration });
      if (d.style) rows.push({ label: 'STYLE', value: d.style });
    }

    if (d.weightKg !== undefined) rows.push({ label: 'WEIGHT', value: `${d.weightKg} kg` });
    if (d.rarity) rows.push({ label: 'RARITY', value: d.rarity });

    if (d.specs) {
      for (const [k, v] of Object.entries(d.specs)) {
        if (v !== undefined && v !== null && String(v).trim()) {
          const upper = k.toUpperCase();
          if (!rows.some((r) => r.label === upper)) {
            rows.push({ label: upper, value: String(v) });
          }
        }
      }
    }

    if (d.customProperties) {
      for (const [k, v] of Object.entries(d.customProperties)) {
        if (v !== undefined && String(v).trim()) {
          rows.push({ label: k.toUpperCase(), value: String(v) });
        }
      }
    }

    return rows;
  };

  return (
    <div className="cyber-mobile-page-shell" style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        className="cyber-mobile-page-frame"
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.95)',
          boxShadow: '0 0 25px var(--red-tint-md), inset 0 0 35px var(--red-tint-xs)',
          padding: '16px 22px 14px 22px',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Header Bar */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '10px',
          }}
        >
          <UserCrewBadge
            onClick={() => {
              playModalSfx();
              setIsCrewModalOpen(true);
            }}
            onHover={playHoverSfx}
          />
          <UserProfileMenu onHover={playHoverSfx} onClickSfx={playClickSfx} />
        </div>

        <PageTopHeader
          title={isEdgerunners ? 'GENERAL MARKETPLACE' : 'NIGHT MARKET'}
          subtitle={
            isEdgerunners
              ? `EDGERUNNERS 2077 OPEN SUPPLY // ${activeCampaign?.name.toUpperCase() || 'NO CAMPAIGN'}`
              : `CAMPAIGN MARKETPLACE // ${activeCampaign?.name.toUpperCase() || 'NO CAMPAIGN'}`
          }
          characterName={activeCharacter?.characterName || ''}
          readOnlyName
          progress={100}
          onHover={playHoverSfx}
          actionRight={
            <div
              style={{
                background: 'rgba(255, 183, 0, 0.12)',
                border: '1.5px solid #ffb700',
                padding: '6px 14px',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))',
                boxShadow: '0 0 12px rgba(255, 183, 0, 0.3)',
              }}
            >
              <span style={{ color: '#ffb700', fontSize: '15px' }}>💳</span>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '16px', fontWeight: 900, color: '#ffb700', letterSpacing: '1px' }}>
                  {isLoadingActiveCharacter ? '...' : `${activeCash.toLocaleString()} eb`}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'rgba(255, 255, 255, 0.65)', letterSpacing: '1px' }}>
                  {activeCharacter ? `[${activeCharacter.characterName.toUpperCase()}]` : '[NO ACTIVE PC]'}
                </span>
              </div>
            </div>
          }
        />

        {/* Main 2-Column Layout */}
        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="marketplace"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
            {/* Progressive Access & Active Character Context Guidance (Browsing Always Open) */}
            {!isGm && playerCharacters.length === 0 && (
              <div
                style={{
                  background: 'rgba(0, 240, 255, 0.08)',
                  border: '1px solid rgba(0, 240, 255, 0.45)',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                }}
              >
                <span style={{ color: '#d8f9ff' }}>
                  👁 <strong style={{ color: '#00f0ff' }}>BROWSING NIGHT MARKET:</strong> Inspect gear, weapons, and prices now — create a character when you are ready to make purchases.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    playClickSfx();
                    setEditingCharacter(null);
                    onNavigate('character-creator');
                  }}
                  style={{
                    background: 'var(--red-neon)',
                    border: '1px solid var(--accent-highlight)',
                    color: '#ffffff',
                    fontFamily: 'var(--font-display)',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    padding: '5px 12px',
                    cursor: 'pointer',
                  }}
                >
                  + CREATE CHARACTER TO BUY
                </button>
              </div>
            )}

            <PlayerCharacterContextBar
              onNavigate={onNavigate}
              onActivated={refreshActiveCharacter}
            />

            {/* Top Status & GM/History Toolbar */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                background: 'rgba(12, 12, 20, 0.92)',
                border: `1px solid ${isOwnedActivePc ? 'rgba(0, 255, 136, 0.45)' : 'var(--red-tint-border)'}`,
                padding: '10px 14px',
                fontFamily: 'var(--font-mono)',
                fontSize: '12.5px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', flex: '1 1 280px' }}>
                {isGm ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', width: '100%' }}>
                    <span style={{ color: 'var(--accent-label)', fontWeight: 800 }}>
                      ★ GM ASSISTED BUY FOR:
                    </span>
                    <select
                      aria-label="Select Player Character Recipient"
                      value={selectedRecipientPcId}
                      onChange={(e) => setSelectedRecipientPcId(e.target.value)}
                      style={{
                        flex: '1 1 220px',
                        maxWidth: '100%',
                        background: '#050508',
                        border: `1.5px solid ${explicitGmRecipientPc ? '#00ff88' : '#ffb700'}`,
                        color: '#ffffff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12px',
                        padding: '6px 10px',
                      }}
                    >
                      <option value="">-- Select Player Character Recipient --</option>
                      {campaignPcs.map((pc) => (
                        <option key={pc.id} value={pc.id}>
                          {pc.characterName} ({pc.characterData.profile.role || 'Edgerunner'} R{pc.characterData.profile.roleAbilityRank ?? 4}) — {(pc.characterData.inventory.cash ?? 0).toLocaleString()} eb
                        </option>
                      ))}
                    </select>
                    {explicitGmRecipientPc && (
                      <span style={{ color: '#ffb700', fontWeight: 800 }}>
                        {activeCash.toLocaleString()} eb
                      </span>
                    )}
                    {explicitGmRecipientPc && passiveProfile.isFixer && (
                      <button
                        type="button"
                        disabled={isTogglingHaggleUpgrade}
                        onClick={() => void handleToggleRecipientHaggleUpgrade()}
                        style={{
                          background: passiveProfile.isHaggleUpgraded
                            ? 'rgba(0, 255, 136, 0.16)'
                            : 'rgba(255, 183, 0, 0.14)',
                          border: `1px solid ${passiveProfile.isHaggleUpgraded ? '#00ff88' : '#ffb700'}`,
                          color: passiveProfile.isHaggleUpgraded ? '#00ff88' : '#ffd27d',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          padding: '5px 9px',
                          cursor: isTogglingHaggleUpgrade ? 'wait' : 'pointer',
                        }}
                      >
                        {passiveProfile.isHaggleUpgraded
                          ? '★ HAGGLE: 20% UPGRADED'
                          : '☆ HAGGLE: 10% NORMAL (CLICK TO UPGRADE)'}
                      </button>
                    )}
                  </div>
                ) : isOwnedActivePc && activeCharacter ? (
                  <>
                    <span style={{ color: '#00ff88', fontWeight: 800 }}>● PURCHASING AS:</span>
                    <strong style={{ color: '#ffffff' }}>{activeCharacter.characterName}</strong>
                    <span style={{ color: '#b8b8cb', fontSize: '11.5px' }}>
                      [{activeCharacter.characterData.profile.role || 'Edgerunner'} R{activeCharacter.characterData.profile.roleAbilityRank ?? 4}]
                    </span>
                    <span style={{ color: '#ffb700', fontWeight: 700 }}>
                      ({activeCash.toLocaleString()} eb)
                    </span>
                  </>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ color: '#ffb700', fontWeight: 700 }}>
                      ⚠ NO ACTIVE PLAYER CHARACTER SELECTED
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('player-characters')}
                      style={{
                        background: 'rgba(0, 240, 255, 0.14)',
                        border: '1px solid #00f0ff',
                        color: '#00f0ff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        padding: '4px 10px',
                        cursor: 'pointer',
                      }}
                    >
                      SELECT ACTIVE PC &rarr;
                    </button>
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    playClickSfx();
                    loadMarketplaceData();
                    refreshActiveCharacter();
                  }}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--red-tint-border)',
                    color: '#e0e0f0',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    padding: '6px 11px',
                    cursor: 'pointer',
                  }}
                >
                  ↻ REFRESH
                </button>

                <button
                  type="button"
                  onClick={() => {
                    playClickSfx();
                    setShowHistory((v) => !v);
                  }}
                  style={{
                    background: showHistory ? 'rgba(0, 240, 255, 0.2)' : 'rgba(0, 240, 255, 0.08)',
                    border: '1px solid #00f0ff',
                    color: '#00f0ff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '6px 12px',
                    cursor: 'pointer',
                  }}
                >
                  {showHistory
                    ? '← BACK TO STOREFRONT'
                    : `📜 PURCHASE HISTORY${purchasesQuery.data ? ` (${purchases.length})` : ''}`}
                </button>

                {isGm && (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'flex-start',
                        gap: '4px',
                        maxWidth: '235px',
                      }}
                    >
                      <button
                        type="button"
                        disabled={isImportingCatalog}
                        onClick={() => {
                          setCatalogSeedSummary(null);
                          setIsSeedModalOpen(true);
                        }}
                        onMouseEnter={playHoverSfx}
                        style={{
                          background: 'rgba(255, 183, 0, 0.14)',
                          border: '1px solid #ffb700',
                          color: '#ffd166',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12px',
                          fontWeight: 700,
                          padding: '6px 12px',
                          cursor: isImportingCatalog ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Seed Rulebook &amp; NMI Items
                      </button>
                      <span
                        style={{
                          color: '#a8a8be',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10px',
                          lineHeight: 1.4,
                        }}
                      >
                        Import equipment into this campaign&apos;s Marketplace.
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenCreateListing}
                      onMouseEnter={playHoverSfx}
                      style={{
                        background: 'linear-gradient(135deg, var(--red-neon) 0%, #990022 100%)',
                        border: '1.5px solid var(--accent-highlight)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '12.5px',
                        fontWeight: 800,
                        padding: '6px 14px',
                        cursor: 'pointer',
                        letterSpacing: '1px',
                      }}
                    >
                      + CREATE LISTING
                    </button>
                  </>
                )}
              </div>
            </div>

            <div
              style={{
                background: 'rgba(0, 240, 255, 0.08)',
                border: '1px solid rgba(0, 240, 255, 0.4)',
                padding: '9px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
              }}
            >
              <span style={{ color: '#d0f7ff' }}>
                <strong style={{ color: '#00f0ff' }}>MARKET ACCESS RULES:</strong>{' '}
                <strong>Cheap → Premium (≤100 eb)</strong> are open to all. Higher tiers require Fixer Rank:{' '}
                <strong>Expensive (R3)</strong> • <strong>Very Expensive (R5)</strong> •{' '}
                <strong>Luxury (R7)</strong> • <strong>Super Luxury (R9)</strong>.
              </span>
              {purchasingCharacter && (
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    cursor: 'pointer',
                    color: '#ffd27d',
                    fontSize: '11.5px',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={hideLockedItems}
                    onChange={(e) => setHideLockedItems(e.target.checked)}
                    style={{ accentColor: '#ffb700' }}
                  />
                  <span>Hide Locked Items</span>
                </label>
              )}
            </div>

            {/* Feedback Banner */}
            {feedback && (
              <div
                style={{
                  background:
                    feedback.type === 'error' ? 'var(--red-tint-md)' : 'rgba(0, 255, 136, 0.14)',
                  border: `1.5px solid ${feedback.type === 'error' ? 'var(--red-neon)' : '#00ff88'}`,
                  color: feedback.type === 'error' ? 'var(--accent-label)' : '#00ff88',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  fontWeight: 700,
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <span>{feedback.type === 'error' ? `⚠ ${feedback.text}` : `✓ ${feedback.text}`}</span>
                {feedback.type === 'success' && isOwnedActivePc && (
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => onNavigate('inventory')}
                      style={{ background: 'rgba(0, 240, 255, 0.16)', border: '1px solid #00f0ff', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 700, padding: '4px 8px', cursor: 'pointer' }}
                    >
                      OPEN INVENTORY &rarr;
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('weapon-stash')}
                      style={{ background: 'var(--red-tint-md)', border: '1px solid var(--red-neon)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', fontWeight: 700, padding: '4px 8px', cursor: 'pointer' }}
                    >
                      OPEN WEAPON STASH &rarr;
                    </button>
                  </div>
                )}
              </div>
            )}

            {itemsError && (
              <div style={{ background: 'var(--red-tint-md)', border: '1px solid var(--red-neon)', color: 'var(--accent-label)', fontFamily: 'var(--font-mono)', fontSize: '13px', padding: '10px 14px' }}>
                ⚠ {itemsError}
              </div>
            )}

            {showHistory ? (
              /* PURCHASE HISTORY VIEW */
              <div
                style={{
                  background: 'rgba(10, 10, 16, 0.94)',
                  border: '1.5px solid rgba(0, 240, 255, 0.45)',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid rgba(0, 240, 255, 0.3)', paddingBottom: '10px' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: '#00f0ff', margin: 0, letterSpacing: '1.2px' }}>
                    {isGm ? 'CAMPAIGN PURCHASE LOG (ALL OPERATIVES)' : 'YOUR PURCHASE HISTORY'}
                  </h2>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9b9bb5' }}>
                    {purchases.length} {purchases.length === 1 ? 'TRANSACTION' : 'TRANSACTIONS'}
                  </span>
                </div>

                {purchaseHistoryError ? (
                  <div style={{ padding: '18px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: 'var(--accent-label)', border: '1px solid var(--red-tint-border)' }}>
                    ⚠ {purchaseHistoryError}
                  </div>
                ) : isLoadingPurchases ? (
                  <div style={{ padding: '32px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: '#00f0ff' }}>
                    ⚡ LOADING PURCHASE HISTORY...
                  </div>
                ) : purchases.length === 0 ? (
                  <div style={{ padding: '32px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: '#9b9bb5', border: '1px dashed rgba(0, 240, 255, 0.3)' }}>
                    No marketplace purchases recorded in this campaign yet.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {purchases.map((p) => {
                      const snap = p.itemSnapshot || {};
                      const dateStr = p.purchasedAt
                        ? new Date(p.purchasedAt).toLocaleString()
                        : 'Recent';
                      return (
                        <div
                          key={p.id}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                            gap: '10px',
                            alignItems: 'center',
                            background: 'rgba(6, 6, 10, 0.9)',
                            border: '1px solid var(--red-tint-md)',
                            padding: '10px 12px',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '12px',
                          }}
                        >
                          <div>
                            <div style={{ color: '#ffffff', fontWeight: 800 }}>
                              {p.quantity}x {snap.item_name || 'Item'}
                            </div>
                            <div style={{ color: '#8f8fa8', fontSize: '11px' }}>
                              {snap.item_type || snap.category || 'Gear'}
                            </div>
                            {Boolean((snap as Record<string, unknown>).gm_override) && (
                              <span
                                style={{
                                  display: 'inline-block',
                                  marginTop: '3px',
                                  fontSize: '9.5px',
                                  fontWeight: 800,
                                  color: '#ffb700',
                                  border: '1px solid #ffb700',
                                  padding: '1px 5px',
                                }}
                              >
                                GM OVERRIDE
                              </span>
                            )}
                          </div>

                          <div>
                            <div style={{ color: '#00f0ff', fontWeight: 700 }}>
                              PC: {p.characterName || snap.character_name || 'Character'}
                            </div>
                            {isGm && (
                              <div style={{ color: '#9b9bb5', fontSize: '11px' }}>
                                Buyer: {p.buyerName || p.buyerUserId}
                              </div>
                            )}
                          </div>

                          <div style={{ color: '#ffb700', fontWeight: 800 }}>
                            -{p.totalPrice.toLocaleString()} eb ({p.unitPrice.toLocaleString()} eb ea)
                          </div>

                          <div style={{ color: '#8f8fa8', fontSize: '11px', textAlign: 'right' }}>
                            {dateStr}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <>
                {/* 8 Category Tabs + All */}
                <nav
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderBottom: '1.5px solid var(--red-border)',
                    paddingBottom: '4px',
                    flexWrap: 'wrap',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      setActiveTab('all');
                    }}
                    onMouseEnter={playHoverSfx}
                    style={{
                      padding: '8px 14px',
                      fontFamily: 'var(--font-display)',
                      fontSize: '12.5px',
                      fontWeight: 800,
                      letterSpacing: '1px',
                      cursor: 'pointer',
                      color: activeTab === 'all' ? '#ffffff' : 'var(--red-bright)',
                      background: activeTab === 'all' ? 'var(--red-neon)' : 'var(--red-tint-sm)',
                      border: '1px solid ' + (activeTab === 'all' ? 'var(--accent-highlight)' : 'var(--red-tint-border)'),
                      whiteSpace: 'nowrap',
                    }}
                  >
                    ALL ({visibleItems.length})
                  </button>

                  {MARKETPLACE_CATEGORIES.map((tab) => {
                    const isActive = activeTab === tab.id;
                    const count = visibleItems.filter((it) => it.category === tab.id).length;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          playClickSfx();
                          setActiveTab(tab.id);
                        }}
                        onMouseEnter={playHoverSfx}
                        style={{
                          padding: '8px 12px',
                          fontFamily: 'var(--font-display)',
                          fontSize: '12px',
                          fontWeight: 800,
                          letterSpacing: '0.9px',
                          cursor: 'pointer',
                          color: isActive ? '#ffffff' : 'var(--red-bright)',
                          background: isActive
                            ? 'var(--red-neon)'
                            : 'var(--red-tint-sm)',
                          border: '1px solid ' + (isActive ? 'var(--accent-highlight)' : 'var(--red-tint-border)'),
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tab.icon} {tab.label} ({count})
                      </button>
                    );
                  })}
                </nav>

                {/* Storefront Split: Catalog Grid (Left) + Item Detail & Buy/Edit Panel (Right) */}
                <div className="marketplace-workstation-grid">
                  {/* Product Catalog Grid */}
                  <div
                    style={{
                      background: 'rgba(10, 10, 16, 0.92)',
                      border: '1px solid var(--red-border)',
                      padding: '14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                    }}
                  >
                    {/* Search & Sort */}
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        placeholder="Search by item name, type, or description..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{
                          flex: 1,
                          minWidth: '180px',
                          background: '#07070b',
                          border: '1px solid var(--red-tint-border)',
                          color: '#ffffff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12.5px',
                          padding: '7px 10px',
                          outline: 'none',
                        }}
                      />
                      <select
                        value={sortOption}
                        onChange={(e) =>
                          setSortOption(e.target.value as 'newest' | 'price-low' | 'price-high' | 'name')
                        }
                        style={{
                          background: '#07070b',
                          border: '1px solid var(--red-tint-border)',
                          color: '#ffffff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12px',
                          padding: '7px 8px',
                          outline: 'none',
                          cursor: 'pointer',
                        }}
                      >
                        <option value="newest">Sort: Newest</option>
                        <option value="price-low">Sort: Price (Low → High)</option>
                        <option value="price-high">Sort: Price (High → Low)</option>
                        <option value="name">Sort: Name (A → Z)</option>
                      </select>
                    </div>

                    {isLoadingItems ? (
                      <div style={{ padding: '44px 16px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: '#00f0ff', border: '1px dashed rgba(0, 240, 255, 0.3)' }}>
                        ⚡ LOADING NIGHT MARKET INVENTORY...
                      </div>
                    ) : filteredItems.length === 0 ? (
                      <div style={{ padding: '40px 18px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: '#b8b8cb', border: '1px dashed var(--red-tint-border)', background: 'rgba(6, 6, 10, 0.7)' }}>
                        <div style={{ fontSize: '26px', marginBottom: '8px', color: 'var(--red-neon)' }}>🛒</div>
                        <strong style={{ color: '#ffffff', display: 'block', marginBottom: '6px' }}>
                          NO LISTINGS FOUND
                        </strong>
                        <span style={{ fontSize: '12.5px' }}>
                          {isGm
                            ? 'Click "+ CREATE LISTING" above to stock the campaign Marketplace with gear, weapons, cyberware, or vehicles.'
                            : 'No items match your current filter, or the Game Master has not stocked this category yet.'}
                        </span>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 195px), 1fr))',
                          gap: '10px',
                        }}
                      >
                        {paginatedItems.map((item) => {
                          const isSelected = selectedItem?.id === item.id;
                          const catMeta = MARKETPLACE_CATEGORIES.find((c) => c.id === item.category);
                          const accessCheck = isEdgerunners
                            ? { allowed: true, isRestrictedTier: false, requiredFixerRank: null }
                            : purchasingCharacter
                            ? evaluateMarketplaceAccess(
                                purchasingCharacter.characterData,
                                item.price,
                                item.itemData?.rarity
                              )
                            : evaluateMarketplaceAccess(null, item.price, item.itemData?.rarity);
                          return (
                            <div
                              key={item.id}
                              onClick={() => {
                                playClickSfx();
                                setSelectedItemId(item.id);
                              }}
                              onMouseEnter={playHoverSfx}
                              style={{
                                background: isSelected
                                  ? 'var(--red-tint-md)'
                                  : 'rgba(15, 15, 22, 0.78)',
                                border: `1.5px solid ${
                                  isSelected ? 'var(--red-neon)' : 'var(--red-tint-strong)'
                                }`,
                                padding: '10px',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'space-between',
                                gap: '8px',
                                cursor: 'pointer',
                                opacity: item.isAvailable ? 1 : 0.6,
                                boxShadow: isSelected ? '0 0 14px var(--red-tint-border)' : 'none',
                                transition: 'all 0.15s ease',
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', flexWrap: 'wrap' }}>
                                <span style={{ fontSize: '12px' }}>{catMeta?.icon || '📦'}</span>
                                <div style={{ display: 'flex', gap: '4px', alignItems: 'center' }}>
                                  {accessCheck.isRestrictedTier && !accessCheck.allowed && (
                                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', fontWeight: 800, color: '#ff96ab', border: '1px solid var(--red-tint-border-strong)', padding: '1px 5px' }}>
                                      🔒 FIXER R{accessCheck.requiredFixerRank}
                                    </span>
                                  )}
                                  {!item.isAvailable && (
                                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', fontWeight: 800, color: '#ffb700', border: '1px solid #ffb700', padding: '1px 5px' }}>
                                      DISABLED
                                    </span>
                                  )}
                                </div>
                              </div>

                              <div
                                style={{
                                  width: '100%',
                                  height: '76px',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  background: '#050508',
                                  border: '1px solid var(--red-tint-md)',
                                  overflow: 'hidden',
                                  padding: '4px',
                                }}
                              >
                                {renderItemMedia(item, { width: '85%', height: '85%' })}
                              </div>

                              <div style={{ minWidth: 0 }}>
                                <div
                                  style={{
                                    fontFamily: 'var(--font-display)',
                                    fontSize: '12.5px',
                                    fontWeight: 800,
                                    color: '#ffffff',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                  title={item.itemName}
                                >
                                  {item.itemName}
                                </div>
                                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff' }}>
                                  {item.itemType}
                                </div>
                                <p
                                  style={{
                                    margin: '4px 0',
                                    fontFamily: 'var(--font-body)',
                                    fontSize: '12px',
                                    color: '#b8b8cb',
                                    lineHeight: 1.3,
                                    display: '-webkit-box',
                                    WebkitLineClamp: 2,
                                    WebkitBoxOrient: 'vertical',
                                    overflow: 'hidden',
                                  }}
                                >
                                  {item.description || 'No description provided.'}
                                </p>
                                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 800, color: '#ffb700' }}>
                                  {item.price.toLocaleString()} eb
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {totalPages > 1 && (
                      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', marginTop: '6px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          style={{
                            background: 'transparent',
                            border: '1px solid var(--red-tint-border)',
                            color: safePage <= 1 ? '#666678' : '#ffffff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11.5px',
                            padding: '4px 10px',
                            cursor: safePage <= 1 ? 'not-allowed' : 'pointer',
                          }}
                        >
                          &lt; PREV
                        </button>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#00f0ff', fontWeight: 700 }}>
                          PAGE {safePage} / {totalPages} ({filteredItems.length} ITEMS)
                        </span>
                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          style={{
                            background: 'transparent',
                            border: '1px solid var(--red-tint-border)',
                            color: safePage >= totalPages ? '#666678' : '#ffffff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11.5px',
                            padding: '4px 10px',
                            cursor: safePage >= totalPages ? 'not-allowed' : 'pointer',
                          }}
                        >
                          NEXT &gt;
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Product Inspection & Purchasing / GM Edit Panel */}
                  <div
                    style={{
                      background: 'rgba(10, 10, 16, 0.95)',
                      border: '1.5px solid var(--red-border)',
                      padding: '16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      boxShadow: '0 0 15px var(--red-tint-md)',
                      clipPath: 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%)',
                    }}
                  >
                    {!selectedItem ? (
                      <div style={{ padding: '48px 16px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: '#8f8fa8', fontSize: '13px' }}>
                        Select an item from the Marketplace grid to inspect specifications, price, and purchase options.
                      </div>
                    ) : (
                      <>
                        {/* Title & Price Header */}
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
                          <div>
                            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '20px', fontWeight: 900, color: '#ffffff', letterSpacing: '1.2px', margin: 0 }}>
                              {selectedItem.itemName}
                            </h2>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginTop: '5px' }}>
                              <span style={{ background: 'var(--red-neon)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, padding: '2px 7px' }}>
                                {selectedItem.category.toUpperCase()}
                              </span>
                              <span style={{ border: '1px solid #00f0ff', color: '#00f0ff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, padding: '2px 7px' }}>
                                {selectedItem.itemType.toUpperCase()}
                              </span>
                              <span
                                style={{
                                  border: `1px solid ${isSelectedTierAllowed ? '#00ff88' : '#ffb700'}`,
                                  color: isSelectedTierAllowed ? '#00ff88' : '#ffb700',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '10.5px',
                                  fontWeight: 700,
                                  padding: '2px 7px',
                                }}
                              >
                                {PRICE_TIER_LABELS[selectedPriceTier].toUpperCase()}
                                {selectedAccess?.requiredFixerRank
                                  ? ` • FIXER R${selectedAccess.requiredFixerRank}+`
                                  : ''}
                              </span>
                              {!selectedItem.isAvailable && (
                                <span style={{ border: '1px solid #ffb700', color: '#ffb700', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, padding: '2px 7px' }}>
                                  DISABLED
                                </span>
                              )}
                            </div>
                          </div>

                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '20px', fontWeight: 900, color: '#ffb700' }}>
                            {selectedItem.price.toLocaleString()} eb
                          </div>
                        </div>

                        {/* Preview Box */}
                        <div
                          style={{
                            width: '100%',
                            height: '150px',
                            background: 'radial-gradient(circle at center, var(--red-tint-md) 0%, #060609 80%)',
                            border: '1px solid var(--red-tint-border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '10px',
                            overflow: 'hidden',
                          }}
                        >
                          {renderItemMedia(selectedItem, { width: '85%', height: '85%' })}
                        </div>

                        {/* Description */}
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', lineHeight: 1.5, color: 'rgba(255, 255, 255, 0.88)', margin: 0 }}>
                          {selectedItem.description || 'No description provided.'}
                        </p>

                        {/* Category-Specific Technical Specifications */}
                        <div style={{ background: 'rgba(5, 5, 8, 0.72)', border: '1px solid var(--red-tint-md)', padding: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-display)', fontSize: '11.5px', color: 'var(--red-bright)', letterSpacing: '1px' }}>
                            {selectedItem.category.toUpperCase()} SPECIFICATIONS
                          </span>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                            {renderDetailProperties(selectedItem).map((row) => (
                              <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '3px' }}>
                                <span style={{ color: 'rgba(255,255,255,0.65)' }}>{row.label}</span>
                                <span style={{ color: row.highlight ? '#00f0ff' : '#ffffff', fontWeight: 700, textAlign: 'right' }}>
                                  {row.value}
                                </span>
                              </div>
                            ))}
                          </div>

                          {/* Weapon Attachments */}
                          {selectedItem.category === 'weapons' &&
                            Array.isArray(selectedItem.itemData?.availableAttachments) &&
                            selectedItem.itemData.availableAttachments.length > 0 && (
                              <div style={{ marginTop: '4px' }}>
                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--accent-label)', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
                                  AVAILABLE ATTACHMENTS
                                </span>
                                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                  {selectedItem.itemData.availableAttachments.map((att, idx) => (
                                    <span
                                      key={`${att}_${idx}`}
                                      style={{
                                        fontFamily: 'var(--font-mono)',
                                        fontSize: '11px',
                                        color: '#00f0ff',
                                        background: 'rgba(0, 240, 255, 0.1)',
                                        border: '1px solid rgba(0, 240, 255, 0.35)',
                                        padding: '2px 7px',
                                      }}
                                    >
                                      {att}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                        </div>

                        {/* Player / GM-Assisted Purchase Action */}
                        <div style={{ background: 'rgba(14, 14, 22, 0.9)', border: '1px solid rgba(255, 183, 0, 0.35)', padding: '12px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                          {isGm && (
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: explicitGmRecipientPc ? '#00ff88' : '#ffb700' }}>
                              {explicitGmRecipientPc
                                ? `✓ Recipient: ${explicitGmRecipientPc.characterName} (${explicitGmRecipientPc.characterData.profile.role || 'Edgerunner'} R${explicitGmRecipientPc.characterData.profile.roleAbilityRank ?? 4} • ${activeCash.toLocaleString()} eb)`
                                : '⚠ Select a Player Character recipient in the bar above before confirming purchase.'}
                            </div>
                          )}

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ color: '#b8b8cb' }}>PAID QTY:</span>
                              <input
                                type="number"
                                min={1}
                                max={99}
                                value={purchaseQty}
                                onChange={(e) =>
                                  setPurchaseQty(Math.max(1, Math.min(99, parseInt(e.target.value, 10) || 1)))
                                }
                                style={{
                                  width: '62px',
                                  background: '#050508',
                                  border: '1px solid var(--red-tint-border)',
                                  color: '#ffffff',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '13px',
                                  fontWeight: 700,
                                  textAlign: 'center',
                                  padding: '4px',
                                }}
                              />
                            </div>
                            <div>
                              <span style={{ color: '#b8b8cb' }}>FINAL COST: </span>
                              <strong style={{ color: '#ffb700', fontSize: '14px' }}>
                                {totalCost.toLocaleString()} eb
                              </strong>
                            </div>
                          </div>

                          {/* Fixer Passive Toggle & Itemized Breakdown */}
                          {passiveProfile.isFixer && purchaseBreakdown && (
                            <div style={{ background: 'rgba(255, 230, 0, 0.06)', border: '1px solid rgba(255, 230, 0, 0.35)', padding: '9px 10px', display: 'flex', flexDirection: 'column', gap: '6px', fontFamily: 'var(--font-mono)', fontSize: '11.5px' }}>
                              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', color: '#ffe600', fontWeight: 700 }}>
                                <input
                                  type="checkbox"
                                  checked={useFixerHaggle}
                                  onChange={(e) => setUseFixerHaggle(e.target.checked)}
                                  style={{ accentColor: '#ffe600' }}
                                />
                                <span>
                                  Apply Fixer Haggle ({passiveProfile.haggleDiscountPercent}% {passiveProfile.isHaggleUpgraded ? 'Upgraded' : 'Normal'})
                                </span>
                              </label>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '2px 10px', fontSize: '11px', color: '#d0d0e4' }}>
                                <span>Original Price ({purchaseBreakdown.paidItemsCount} × {purchaseBreakdown.unitPrice.toLocaleString()} eb):</span>
                                <strong style={{ color: '#ffffff' }}>{purchaseBreakdown.originalPrice.toLocaleString()} eb</strong>
                                <span>Haggle Discount ({purchaseBreakdown.haggleDiscountPercent}%):</span>
                                <strong style={{ color: '#00ff88' }}>-{purchaseBreakdown.discountAmount.toLocaleString()} eb</strong>
                                <span>Paid Items / Bulk Bonus Items:</span>
                                <strong style={{ color: '#00f0ff' }}>
                                  {purchaseBreakdown.paidItemsCount} paid + {purchaseBreakdown.bonusItemsCount} free = {purchaseBreakdown.totalDeliveredItems} items
                                </strong>
                                <span>Final EB Cost:</span>
                                <strong style={{ color: '#ffb700' }}>{purchaseBreakdown.finalCostEb.toLocaleString()} eb</strong>
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={
                              isPurchasing ||
                              !hasValidPurchaseTarget ||
                              !selectedItem.isAvailable ||
                              !isSelectedTierAllowed ||
                              !hasSufficientCash
                            }
                            onClick={handlePurchase}
                            onMouseEnter={playHoverSfx}
                            style={{
                              background:
                                !hasValidPurchaseTarget ||
                                !selectedItem.isAvailable ||
                                !isSelectedTierAllowed ||
                                !hasSufficientCash
                                  ? 'rgba(110, 110, 130, 0.25)'
                                  : 'var(--red-neon)',
                              border: `1.5px solid ${
                                !hasValidPurchaseTarget ||
                                !selectedItem.isAvailable ||
                                !isSelectedTierAllowed ||
                                !hasSufficientCash
                                  ? 'rgba(255, 255, 255, 0.2)'
                                  : 'var(--accent-highlight)'
                              }`,
                              color: '#ffffff',
                              fontFamily: 'var(--font-display)',
                              fontSize: '14px',
                              fontWeight: 900,
                              letterSpacing: '1.3px',
                              padding: '11px 16px',
                              cursor:
                                isPurchasing ||
                                !hasValidPurchaseTarget ||
                                !selectedItem.isAvailable ||
                                !isSelectedTierAllowed ||
                                !hasSufficientCash
                                  ? 'not-allowed'
                                  : 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '8px',
                            }}
                          >
                            <span>🛒</span>
                            <span>
                              {isPurchasing
                                ? 'PROCESSING PURCHASE...'
                                : !hasValidPurchaseTarget
                                ? isGm
                                  ? 'SELECT PLAYER CHARACTER RECIPIENT ABOVE'
                                  : 'SELECT AN ACTIVE PC FIRST'
                                : !selectedItem.isAvailable
                                ? 'ITEM CURRENTLY UNAVAILABLE'
                                : !isSelectedTierAllowed
                                ? `LOCKED — REQUIRES FIXER RANK ${selectedAccess?.requiredFixerRank || 3}+`
                                : !hasSufficientCash
                                ? `INSUFFICIENT EUROBUCKS (${activeCash.toLocaleString()} eb)`
                                : `PURCHASE FOR ${purchasingCharacter?.characterName.toUpperCase()} (${totalCost.toLocaleString()} eb)`}
                            </span>
                          </button>

                          {/* Explicit GM Override when recipient lacks Fixer rank */}
                          {isGm &&
                            hasValidPurchaseTarget &&
                            selectedItem.isAvailable &&
                            !isSelectedTierAllowed && (
                              <button
                                type="button"
                                disabled={isPurchasing || !hasSufficientCash}
                                onClick={() => {
                                  playModalSfx();
                                  setGmOverrideReason('');
                                  setGmOverrideModalOpen(true);
                                }}
                                style={{
                                  background: 'rgba(255, 183, 0, 0.16)',
                                  border: '1.5px solid #ffb700',
                                  color: '#ffd27d',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '12px',
                                  fontWeight: 800,
                                  padding: '9px 14px',
                                  cursor: isPurchasing || !hasSufficientCash ? 'not-allowed' : 'pointer',
                                }}
                              >
                                🛡 AUTHORIZE GM OVERRIDE PURCHASE ({totalCost.toLocaleString()} eb)
                              </button>
                            )}
                        </div>

                        {/* GM Listing Management Controls */}
                        {isGm && (
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingTop: '4px', borderTop: '1px solid var(--red-tint-md)' }}>
                            <button
                              type="button"
                              onClick={() => handleOpenEditListing(selectedItem)}
                              style={{
                                flex: 1,
                                background: 'rgba(255, 183, 0, 0.14)',
                                border: '1px solid #ffb700',
                                color: '#ffd166',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '12px',
                                fontWeight: 700,
                                padding: '8px 10px',
                                cursor: 'pointer',
                              }}
                            >
                              ✎ EDIT LISTING
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleAvailability(selectedItem)}
                              style={{
                                flex: 1,
                                background: 'rgba(0, 240, 255, 0.12)',
                                border: '1px solid #00f0ff',
                                color: '#00f0ff',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '12px',
                                fontWeight: 700,
                                padding: '8px 10px',
                                cursor: 'pointer',
                              }}
                            >
                              {selectedItem.isAvailable ? '⏸ DISABLE' : '▶ ENABLE'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteListing(selectedItem)}
                              style={{
                                background: 'var(--red-tint-md)',
                                border: '1px solid var(--red-neon)',
                                color: 'var(--accent-label)',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '12px',
                                fontWeight: 700,
                                padding: '8px 12px',
                                cursor: 'pointer',
                              }}
                            >
                              ✕ DELETE
                            </button>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </section>
        </main>
      </div>

      {isGm && activeCampaign && (
        <MarketplaceListingModal
          isOpen={isListingModalOpen}
          campaignId={activeCampaign.id}
          editingItem={editingListing}
          defaultCategory={activeTab === 'all' ? 'weapons' : activeTab}
          isSubmitting={isSavingListing}
          errorMessage={listingModalError}
          onClose={() => {
            setIsListingModalOpen(false);
            setEditingListing(null);
            setListingModalError(null);
          }}
          onSave={handleSaveListing}
        />
      )}

      {isGm && activeCampaign && (
        <MarketplaceCatalogSeedModal
          isOpen={isSeedModalOpen}
          campaignName={activeCampaign.name}
          catalog={CORE_RULEBOOK_MARKETPLACE_CATALOG}
          isImporting={isImportingCatalog}
          summary={catalogSeedSummary}
          onClose={() => setIsSeedModalOpen(false)}
          onImport={handleSeedCoreRulebookCatalog}
        />
      )}

      {/* GM Override Confirmation Dialog */}
      {isGm && gmOverrideModalOpen && selectedItem && purchasingCharacter && (
        <div
          className="cyber-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 2, 6, 0.88)',
            zIndex: 1350,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            className="cyber-modal-dialog"
            style={{
              width: 'min(100%, 500px)',
              background: '#0a0a10',
              border: '1.5px solid #ffb700',
              boxShadow: '0 0 28px rgba(255, 183, 0, 0.28)',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: '#ffb700', margin: 0 }}>
              🛡 CONFIRM GM MARKETPLACE OVERRIDE
            </h3>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#e6e6f2', lineHeight: 1.55 }}>
              <div>
                ITEM: <strong style={{ color: '#ffffff' }}>{purchaseQty}× {selectedItem.itemName}</strong> ({PRICE_TIER_LABELS[selectedPriceTier]})
              </div>
              <div>
                RECIPIENT: <strong style={{ color: '#00f0ff' }}>{purchasingCharacter.characterName}</strong>
              </div>
              <div>
                RESTRICTION BYPASSED: <strong style={{ color: '#ff96ab' }}>{selectedAccess?.reason}</strong>
              </div>
              <div>
                COST: <strong style={{ color: '#ffb700' }}>{totalCost.toLocaleString()} eb</strong>
              </div>
            </div>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#a8a8be' }}>
              OVERRIDE AUDIT NOTE (optional)
              <input
                type="text"
                value={gmOverrideReason}
                onChange={(e) => setGmOverrideReason(e.target.value)}
                placeholder="e.g. Story reward / Black market contact deal"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#050508',
                  border: '1px solid rgba(255, 183, 0, 0.45)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  padding: '8px 10px',
                }}
              />
            </label>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={isPurchasing}
                onClick={() => setGmOverrideModalOpen(false)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#d4d4e4',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  padding: '8px 14px',
                  cursor: 'pointer',
                }}
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={isPurchasing}
                onClick={() => void executePurchase(true, gmOverrideReason)}
                style={{
                  background: '#ffb700',
                  border: 'none',
                  color: '#050508',
                  fontFamily: 'var(--font-display)',
                  fontSize: '12.5px',
                  fontWeight: 900,
                  padding: '8px 16px',
                  cursor: isPurchasing ? 'wait' : 'pointer',
                }}
              >
                {isPurchasing ? 'AUTHORIZING...' : 'CONFIRM OVERRIDE & PURCHASE'}
              </button>
            </div>
          </div>
        </div>
      )}

      <CampaignCrewModal
        isOpen={isCrewModalOpen}
        onClose={() => setIsCrewModalOpen(false)}
        onHover={playHoverSfx}
      />
    </div>
  );
};
