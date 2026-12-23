import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './TwentyFourHourMarketPage.css';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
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
  CampaignCharacterRecord,
  CampaignMarketplaceItem,
  MarketplaceItemInput,
} from '../../types/campaign';
import {
  fetchAllCampaignCharactersForGm,
} from '../../../backend/campaigns/campaignCharacterService';
import {
  createCampaignMarketplaceItem,
  deleteCampaignMarketplaceItem,
  fetchCampaignMarketplaceItems,
  fetchCampaignMarketplacePurchases,
  gmGiveMarketplaceItemRpc,
  gmRemoveCharacterItemRpc,
  updateCampaignMarketplaceItem,
} from '../../../backend/campaigns/marketplaceService';
import {
  fetchCharacterCyberneticsState,
} from '../../../backend/campaigns/cyberneticsService';
import type { CyberneticAssetRecord } from '../../types/cybernetics';
import {
  fetchMarketplace24hHistory,
  fetchMarketplace24hSnapshot,
  getOrGenerateMarketplace24h,
  rerollMarketplace24h,
  seedCampaignDefaultMarketplace24h,
  Marketplace24hEntry,
  Marketplace24hHistoryRow,
  Marketplace24hMarket,
  Marketplace24hRoll,
  purchaseMarketplace24hEntry,
  resolveMarketplace24hChoice,
  skipMarketplace24hChoice,
} from '../../../backend/campaigns/marketplace24hService';
import { CampaignMarketplacePurchase } from '../../types/campaign';
import {
  CORE_RULEBOOK_IMPORT_ISSUES,
  CORE_RULEBOOK_MARKETPLACE_CATALOG,
  CORE_RULEBOOK_SEED_CATEGORIES,
} from './coreRulebookMarketplaceCatalog';
import { MarketplaceCatalogSeedModal } from './MarketplaceCatalogSeedModal';
import { MarketplaceListingModal } from './MarketplaceListingModal';
import type { CoreRulebookCatalogItem } from './coreRulebookMarketplaceCatalog';
import type { MarketplaceCatalogSeedSummary } from './MarketplaceCatalogSeedModal';

interface TwentyFourHourMarketPageProps {
  onNavigate: (routeId: string) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  food_drugs: 'Food and Drugs',
  personal_electronics: 'Personal Electronics',
  weapons_armor: 'Weapons and Armor',
  cyberware: 'Cyberware',
  clothing_fashionware: 'Clothing and Fashionware',
  survival_gear: 'Survival Gear',
};

const MARKET_CATEGORIES = Object.keys(CATEGORY_LABELS);

function getDisplayCategory(entry: Marketplace24hEntry): string {
  const itemData = entry.item.itemData as Record<string, unknown> | undefined;
  const explicitShelf = itemData?.marketShelfCategory;
  if (typeof explicitShelf === 'string' && explicitShelf in CATEGORY_LABELS) {
    return explicitShelf;
  }
  const category = entry.item.category;
  const search = `${entry.item.itemName} ${entry.item.itemType}`.toLowerCase();
  if (/attachment|ammunition|ammo/.test(search)) return 'weapons_armor';
  if (category === 'weapons' || category === 'armor') return 'weapons_armor';
  if (category === 'cyberware') return 'cyberware';
  if (category === 'clothing') return 'clothing_fashionware';
  if (entry.item.itemName.toLowerCase() === 'kibble pack') return 'food_drugs';
  if (category === 'consumables') return 'food_drugs';
  if (
    category === 'gear' &&
    /electronic|agent|cyberdeck|computer|phone|radio|tech|program|software|black ice|demon|defense|drone|scanner|detector|camera|braindance|audio|printer|speaker|chipvault/.test(
      search
    )
  ) {
    return 'personal_electronics';
  }
  return 'survival_gear';
}

function formatCountdown(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

const toRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

export const TwentyFourHourMarketPage: React.FC<TwentyFourHourMarketPageProps> = ({
  onNavigate,
}) => {
  const { user } = useAuth();
  const { playHoverSfx, playClickSfx, playModalSfx } = useCyberAudio();
  const {
    activeCampaign,
    activeRole,
    activeCharacter,
    refreshActiveCharacter,
  } = useCampaign();
  const isGm = activeRole === 'gm';

  const [market, setMarket] = useState<Marketplace24hMarket | null>(null);
  const [currentMarketSnapshotId, setCurrentMarketSnapshotId] = useState<string | null>(null);
  const [catalog, setCatalog] = useState<CampaignMarketplaceItem[]>([]);
  const [characters, setCharacters] = useState<CampaignCharacterRecord[]>([]);
  const [allCharacters, setAllCharacters] = useState<CampaignCharacterRecord[]>([]);
  const [selectedCharacterId, setSelectedCharacterId] = useState('');
  const [manageTargetCharId, setManageTargetCharId] = useState('');
  const [manageCharAssets, setManageCharAssets] = useState<CyberneticAssetRecord[]>([]);
  const [isLoadingManageAssets, setIsLoadingManageAssets] = useState(false);
  const [giveQuantities, setGiveQuantities] = useState<Record<string, string>>({});
  const [busyGiveItemId, setBusyGiveItemId] = useState<string | null>(null);
  const [busyRemoveKey, setBusyRemoveKey] = useState<string | null>(null);
  const [isListingModalOpen, setIsListingModalOpen] = useState(false);
  const [editingCatalogItem, setEditingCatalogItem] = useState<CampaignMarketplaceItem | null>(null);
  const [isSavingListing, setIsSavingListing] = useState(false);
  const [listingModalError, setListingModalError] = useState<string | null>(null);
  const [history, setHistory] = useState<Marketplace24hHistoryRow[]>([]);
  const [purchases, setPurchases] = useState<CampaignMarketplacePurchase[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
  const [catalogCategoryFilter, setCatalogCategoryFilter] = useState('all');
  const [countdown, setCountdown] = useState('24:00:00');
  const [isLoading, setIsLoading] = useState(true);
  const [isImporting, setIsImporting] = useState(false);
  const [isRerolling, setIsRerolling] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState<string | null>(null);
  const [busyRoll, setBusyRoll] = useState<string | null>(null);
  const [choiceStockQuantities, setChoiceStockQuantities] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSeedModalOpen, setIsSeedModalOpen] = useState(false);
  const [seedSummary, setSeedSummary] = useState<MarketplaceCatalogSeedSummary | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const isRefreshingRef = useRef(false);
  const marketRequestIdRef = useRef(0);
  const catalogRequestIdRef = useRef(0);
  const gmDataRequestIdRef = useRef(0);
  const manageAssetsRequestIdRef = useRef(0);
  const historyRequestIdRef = useRef(0);
  const activeCampaignIdRef = useRef<string | null>(activeCampaign?.id ?? null);
  activeCampaignIdRef.current = activeCampaign?.id ?? null;

  const loadCatalog = useCallback(async () => {
    if (!activeCampaign || !isGm) {
      setCatalog([]);
      return;
    }
    const requestId = ++catalogRequestIdRef.current;
    const requestedCampaignId = activeCampaign.id;
    const uid = user?.id || '';
    if (uid) {
      const cached = await readCachedEntry<CampaignMarketplaceItem[]>(
        uid,
        requestedCampaignId,
        'marketplace-catalog',
        'all',
        true
      );
      if (cached.entry && requestId === catalogRequestIdRef.current && activeCampaign?.id === requestedCampaignId) {
        setCatalog(cached.entry.data);
        if (cached.isFresh) return;
      }
    }
    const t0 = performance.now();
    const response = await fetchCampaignMarketplaceItems(activeCampaign.id);
    recordPerfEvent('marketplace-catalog', 'fetch', performance.now() - t0);
    if (response.error) throw new Error(response.error);
    if (requestId !== catalogRequestIdRef.current || activeCampaign?.id !== requestedCampaignId) {
      return;
    }
    setCatalog(response.items);
    if (uid) {
      await writeCachedEntry(uid, requestedCampaignId, 'marketplace-catalog', response.items, 5 * 60_000, 'all');
    }
  }, [activeCampaign?.id, isGm, user?.id]);

  const loadMarket = useCallback(async () => {
    if (!activeCampaign || isRefreshingRef.current) return;
    const requestId = ++marketRequestIdRef.current;
    const requestedCampaignId = activeCampaign.id;
    const uid = user?.id || '';
    isRefreshingRef.current = true;

    let servedCache = false;
    if (uid) {
      const cached = await readCachedEntry<Marketplace24hMarket>(
        uid,
        requestedCampaignId,
        'marketplace-24h',
        'all',
        true
      );
      if (cached.entry && requestId === marketRequestIdRef.current && activeCampaign?.id === requestedCampaignId) {
        setMarket(cached.entry.data);
        setCurrentMarketSnapshotId(cached.entry.data.snapshot.id);
        setIsLoading(false);
        servedCache = true;
      }
    }
    if (!servedCache) setIsLoading(true);
    setError(null);
    try {
      const t0 = performance.now();
      const response = await getOrGenerateMarketplace24h(activeCampaign.id);
      recordPerfEvent('marketplace-24h', 'fetch', performance.now() - t0);
      if (response.error || !response.market) throw new Error(response.error || 'Unable to load market.');
      if (requestId !== marketRequestIdRef.current || activeCampaign?.id !== requestedCampaignId) {
        return;
      }
      setMarket(response.market);
      setCurrentMarketSnapshotId(response.market.snapshot.id);
      if (uid) {
        await writeCachedEntry(uid, requestedCampaignId, 'marketplace-24h', response.market, 45_000, 'all');
      }
    } catch (loadError: unknown) {
      if (requestId === marketRequestIdRef.current && !servedCache) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load the 24 Hour Market.');
      }
    } finally {
      if (requestId === marketRequestIdRef.current) {
        setIsLoading(false);
        isRefreshingRef.current = false;
      }
    }
  }, [activeCampaign?.id, user?.id]);

  useEffect(() => {
    marketRequestIdRef.current += 1;
    catalogRequestIdRef.current += 1;
    isRefreshingRef.current = false;
    setMarket(null);
    setCurrentMarketSnapshotId(null);
    setCatalog([]);
    setCatalogSearch('');
    setCatalogCategoryFilter('all');
    setHistory([]);
    setPurchases([]);
    setCharacters([]);
    setAllCharacters([]);
    setSelectedCharacterId('');
    setManageTargetCharId('');
    setManageCharAssets([]);
    setSelectedHistoryId('');
    setError(null);
    setHistoryError(null);
    setSeedSummary(null);
    setIsSeedModalOpen(false);
    setIsListingModalOpen(false);
    setEditingCatalogItem(null);
    setListingModalError(null);
    if (!activeCampaign) {
      setIsLoading(false);
      return;
    }
    void loadMarket();
    void loadCatalog().catch((loadError: unknown) => {
      setError(loadError instanceof Error ? loadError.message : 'Unable to load campaign merchandise.');
    });
  }, [activeCampaign?.id, isGm, loadCatalog, loadMarket]);

  useEffect(() => {
    const requestId = ++gmDataRequestIdRef.current;
    const requestedCampaignId = activeCampaign?.id;
    if (!activeCampaign || !isGm) {
      setCharacters([]);
      setAllCharacters([]);
      setManageCharAssets([]);
      setHistory([]);
      setPurchases([]);
      return () => {
        gmDataRequestIdRef.current += 1;
      };
    }

    void Promise.all([
      fetchAllCampaignCharactersForGm(activeCampaign.id),
      fetchMarketplace24hHistory(activeCampaign.id),
      fetchCampaignMarketplacePurchases(activeCampaign.id),
    ]).then(([characterResult, historyResult, purchaseResult]) => {
      if (
        requestId !== gmDataRequestIdRef.current ||
        activeCampaignIdRef.current !== requestedCampaignId
      ) return;
      if (characterResult.error) setError(characterResult.error);
      else {
        const sortedAll = [...characterResult.characters].sort((a, b) => {
          if (a.characterType !== b.characterType) return a.characterType === 'pc' ? -1 : 1;
          return a.characterName.localeCompare(b.characterName);
        });
        setAllCharacters(sortedAll);
        setCharacters(sortedAll.filter((character) => character.characterType === 'pc'));
      }
      if (historyResult.error) setHistoryError(historyResult.error);
      else setHistory(historyResult.history);
      if (purchaseResult.error) setHistoryError(purchaseResult.error);
      else setPurchases(purchaseResult.purchases);
    }).catch((loadError: unknown) => {
      if (
        requestId === gmDataRequestIdRef.current &&
        activeCampaignIdRef.current === requestedCampaignId
      ) {
        setHistoryError(loadError instanceof Error ? loadError.message : 'Unable to load GM market data.');
      }
    });

    return () => {
      if (requestId === gmDataRequestIdRef.current) gmDataRequestIdRef.current += 1;
    };
  }, [activeCampaign?.id, isGm]);

  useEffect(() => {
    if (!isGm) return;
    setSelectedCharacterId((current) =>
      current && characters.some((character) => character.id === current)
        ? current
        : characters[0]?.id ?? ''
    );
  }, [characters, isGm]);

  useEffect(() => {
    if (!isGm) return;
    setManageTargetCharId((current) =>
      current && allCharacters.some((character) => character.id === current)
        ? current
        : allCharacters[0]?.id ?? ''
    );
  }, [allCharacters, isGm]);

  const loadManagedCharacterAssets = useCallback(async (campaignId: string, characterId: string) => {
    if (!campaignId || !characterId) {
      setManageCharAssets([]);
      return;
    }
    const requestId = ++manageAssetsRequestIdRef.current;
    setIsLoadingManageAssets(true);
    try {
      const res = await fetchCharacterCyberneticsState(campaignId, characterId);
      if (requestId !== manageAssetsRequestIdRef.current || activeCampaignIdRef.current !== campaignId) {
        return;
      }
      setManageCharAssets(res.assets);
    } finally {
      if (requestId === manageAssetsRequestIdRef.current) {
        setIsLoadingManageAssets(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!activeCampaign || !isGm || !manageTargetCharId) {
      setManageCharAssets([]);
      return;
    }
    void loadManagedCharacterAssets(activeCampaign.id, manageTargetCharId);
  }, [activeCampaign?.id, isGm, manageTargetCharId, loadManagedCharacterAssets]);

  const reloadCharactersAndManagedAssets = useCallback(
    async (targetCharId?: string) => {
      if (!activeCampaign || !isGm) return;
      const requestedCampaignId = activeCampaign.id;
      const charResult = await fetchAllCampaignCharactersForGm(requestedCampaignId);
      if (activeCampaignIdRef.current !== requestedCampaignId) return;
      if (charResult.error) {
        setError(charResult.error);
        return;
      }
      const sortedAll = [...charResult.characters].sort((a, b) => {
        if (a.characterType !== b.characterType) return a.characterType === 'pc' ? -1 : 1;
        return a.characterName.localeCompare(b.characterName);
      });
      setAllCharacters(sortedAll);
      setCharacters(sortedAll.filter((character) => character.characterType === 'pc'));
      const effectiveCharId = targetCharId || manageTargetCharId;
      if (effectiveCharId) {
        await loadManagedCharacterAssets(requestedCampaignId, effectiveCharId);
      }
    },
    [activeCampaign?.id, isGm, loadManagedCharacterAssets, manageTargetCharId]
  );

  const managedCharacter = useMemo(
    () => allCharacters.find((character) => character.id === manageTargetCharId) ?? null,
    [allCharacters, manageTargetCharId]
  );

  const reloadMarketAndHistory = async () => {
    const requestedCampaignId = activeCampaign?.id;
    setSelectedHistoryId('');
    historyRequestIdRef.current += 1;
    await loadMarket();
    if (
      !requestedCampaignId ||
      !isGm ||
      activeCampaignIdRef.current !== requestedCampaignId
    ) return;
    const requestId = ++gmDataRequestIdRef.current;
    const [historyResult, purchaseResult] = await Promise.all([
      fetchMarketplace24hHistory(requestedCampaignId),
      fetchCampaignMarketplacePurchases(requestedCampaignId),
    ]);
    if (
      requestId !== gmDataRequestIdRef.current ||
      activeCampaignIdRef.current !== requestedCampaignId
    ) return;
    if (historyResult.error) setHistoryError(historyResult.error);
    else setHistory(historyResult.history);
    if (purchaseResult.error) setHistoryError(purchaseResult.error);
    else setPurchases(purchaseResult.purchases);
  };

  const isViewingHistorical = Boolean(
    selectedHistoryId && selectedHistoryId !== currentMarketSnapshotId
  );

  useEffect(() => {
    if (!market || isViewingHistorical) return;
    const updateCountdown = () => {
      const remaining = Date.parse(market.snapshot.expiresAt) - Date.now();
      setCountdown(formatCountdown(remaining));
      if (remaining <= 0) void reloadMarketAndHistory();
    };
    updateCountdown();
    const timer = window.setInterval(updateCountdown, 1000);
    return () => window.clearInterval(timer);
  }, [market?.snapshot.expiresAt, isViewingHistorical, activeCampaign?.id, isGm]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLowerCase();
    return (market?.entries ?? []).filter((entry) => {
      if (activeCategory !== 'all' && getDisplayCategory(entry) !== activeCategory) return false;
      if (
        query &&
        !entry.item.itemName.toLowerCase().includes(query) &&
        !entry.item.itemType.toLowerCase().includes(query) &&
        !entry.item.description.toLowerCase().includes(query)
      ) {
        return false;
      }
      return true;
    });
  }, [activeCategory, market?.entries, search]);

  const rollChoices = useMemo(
    () => (market?.rolls ?? []).filter((roll) => roll.outcome === 'gm_choice_pending'),
    [market?.rolls]
  );

  const filteredCatalog = useMemo(() => {
    const query = catalogSearch.trim().toLowerCase();
    return catalog.filter((item) => {
      if (catalogCategoryFilter !== 'all' && item.category !== catalogCategoryFilter) {
        return false;
      }
      if (!query) return true;
      return [
        item.itemName,
        item.itemType,
        item.category,
        item.description,
        JSON.stringify(item.itemData),
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [catalog, catalogCategoryFilter, catalogSearch]);

  const getEligibleChoiceItems = (roll: Marketplace24hRoll): CampaignMarketplaceItem[] =>
    catalog.filter((item) => {
      const itemData = item.itemData as Record<string, unknown>;
      const itemCategory = item.itemData.category;
      const itemType = `${item.itemName} ${item.itemType}`.toLowerCase();
      const sourcePrice = item.sourcePrice ?? item.price;
      const explicitShelf =
        typeof itemData?.marketShelfCategory === 'string'
          ? itemData.marketShelfCategory
          : '';
      if (
        (roll.category === 'personal_electronics' || roll.category === 'survival_gear') &&
        explicitShelf &&
        explicitShelf !== roll.category
      ) {
        return false;
      }
      const categoryMatches =
        roll.category === 'weapons_armor'
          ? itemCategory === 'weapons' ||
            itemCategory === 'armor' ||
            /attachment|ammunition|ammo/.test(itemType)
          : roll.category === 'food_drugs'
            ? itemCategory === 'consumables'
            : roll.category === 'personal_electronics' || roll.category === 'survival_gear'
              ? itemCategory === 'gear'
              : roll.category === 'cyberware'
                ? itemCategory === 'cyberware'
                : itemCategory === 'clothing';
      const priceMatches =
        sourcePrice >= (roll.priceMin ?? 0) &&
        (roll.priceMax === null || sourcePrice <= roll.priceMax);
      return item.isAvailable && categoryMatches && priceMatches;
    });

  const handleDefaultCatalogSeed = async (items: CoreRulebookCatalogItem[]) => {
    if (!activeCampaign || !isGm || isImporting) return;
    const requestedCampaignId = activeCampaign.id;
    setIsImporting(true);
    setError(null);
    setFeedback(null);
    try {
      const result = await seedCampaignDefaultMarketplace24h(requestedCampaignId, items);
      if (activeCampaignIdRef.current !== requestedCampaignId) return;
      if (result.error) {
        setSeedSummary({
          importedCount: 0,
          skippedCount: 0,
          failedCount: items.length,
          importedCategories: [],
          shelfRowsStored: 0,
          unresolvedCount: result.unresolvedRows.length,
          error: result.error,
        });
        throw new Error(result.error);
      }
      setSeedSummary({
        importedCount: result.catalogInserted,
        skippedCount: result.catalogSkipped,
        failedCount: result.catalogFailed,
        importedCategories: result.importedCategories.map((categoryId) =>
          CORE_RULEBOOK_SEED_CATEGORIES.find((category) => category.id === categoryId)?.label ?? categoryId
        ),
        shelfRowsStored: result.shelfRowsStored,
        unresolvedCount: result.unresolvedRows.length,
      });
      setFeedback(
        result.catalogInserted === 0
          ? 'The selected default catalog items were already present; no new items were needed.'
          : `Default catalog seeded: ${result.catalogInserted} item${result.catalogInserted === 1 ? '' : 's'} added.`
      );
      try {
        await Promise.all([loadCatalog(), loadMarket()]);
      } catch (refreshError: unknown) {
        setError(
          refreshError instanceof Error
            ? `Catalog seeded, but the page could not refresh: ${refreshError.message}`
            : 'Catalog seeded, but the page could not refresh.'
        );
      }
      playModalSfx();
    } catch (importError: unknown) {
      const message = importError instanceof Error ? importError.message : 'Default catalog seed failed.';
      setError(message);
      setFeedback(null);
    } finally {
      setIsImporting(false);
    }
  };

  const handleMarketReroll = async () => {
    if (!activeCampaign || !isGm || !market || isLoading || isRerolling || isViewingHistorical) return;
    const confirmed = window.confirm(
      'Reroll the market now? Current stock will be replaced and the 24-hour timer will restart. The previous snapshot and completed purchases will remain in GM history.'
    );
    if (!confirmed) return;

    const requestedCampaignId = activeCampaign.id;
    setIsRerolling(true);
    setError(null);
    setFeedback(null);
    playClickSfx();
    try {
      const result = await rerollMarketplace24h(requestedCampaignId);
      if (activeCampaignIdRef.current !== requestedCampaignId) return;
      if (result.error || !result.market) {
        throw new Error(result.error || 'Unable to reroll the market.');
      }

      setMarket(result.market);
      setCurrentMarketSnapshotId(result.market.snapshot.id);
      setSelectedHistoryId('');
      await invalidateMarketplaceCaches(requestedCampaignId);
      setFeedback('Market rerolled. The previous snapshot and completed purchases remain in GM history.');

      try {
        const historyResult = await fetchMarketplace24hHistory(requestedCampaignId);
        if (activeCampaignIdRef.current !== requestedCampaignId) return;
        if (historyResult.error) setHistoryError(historyResult.error);
        else setHistory(historyResult.history);
      } catch (historyLoadError: unknown) {
        setHistoryError(
          historyLoadError instanceof Error
            ? historyLoadError.message
            : 'Market rerolled, but snapshot history could not be refreshed.'
        );
      }
      playModalSfx();
    } catch (rerollError: unknown) {
      setError(rerollError instanceof Error ? rerollError.message : 'Unable to reroll the market.');
    } finally {
      setIsRerolling(false);
    }
  };

  const handleOpenCreateHomebrew = () => {
    setError(null);
    setFeedback(null);
    setListingModalError(null);
    setEditingCatalogItem(null);
    setIsListingModalOpen(true);
    playClickSfx();
  };

  const handleOpenEditCatalogItem = (item: CampaignMarketplaceItem) => {
    setError(null);
    setFeedback(null);
    setListingModalError(null);
    setEditingCatalogItem(item);
    setIsListingModalOpen(true);
    playClickSfx();
  };

  const handleSaveCatalogItem = async (input: MarketplaceItemInput, editingId?: string) => {
    if (!activeCampaign || !isGm || isSavingListing) return;
    const requestedCampaignId = activeCampaign.id;
    setIsSavingListing(true);
    setListingModalError(null);
    try {
      if (editingId) {
        const result = await updateCampaignMarketplaceItem(requestedCampaignId, editingId, input);
        if (activeCampaignIdRef.current !== requestedCampaignId) return;
        if (result.error || !result.item) {
          setListingModalError(result.error || 'Unable to update item listing.');
          return;
        }
        setFeedback(`Updated catalog item "${result.item.itemName}".`);
      } else {
        if (!user?.id) {
          setListingModalError('You must be signed in to create a Homebrew item.');
          return;
        }
        const result = await createCampaignMarketplaceItem(requestedCampaignId, user.id, input);
        if (activeCampaignIdRef.current !== requestedCampaignId) return;
        if (result.error || !result.item) {
          setListingModalError(result.error || 'Unable to create Homebrew item.');
          return;
        }
        setFeedback(
          `Created Homebrew item "${result.item.itemName}" in the Campaign Marketplace catalog.`
        );
      }
      setIsListingModalOpen(false);
      setEditingCatalogItem(null);
      await loadCatalog();
      playModalSfx();
    } finally {
      setIsSavingListing(false);
    }
  };

  const handleDeleteCatalogItem = async (item: CampaignMarketplaceItem) => {
    if (!activeCampaign || !isGm) return;
    const confirmed = window.confirm(
      `Delete "${item.itemName}" from the campaign Marketplace catalog? Already-owned character inventory items will remain intact.`
    );
    if (!confirmed) return;
    const requestedCampaignId = activeCampaign.id;
    setError(null);
    setFeedback(null);
    playClickSfx();
    const result = await deleteCampaignMarketplaceItem(requestedCampaignId, item.id);
    if (activeCampaignIdRef.current !== requestedCampaignId) return;
    if (!result.success) {
      setError(result.error || 'Unable to delete catalog item.');
      return;
    }
    setFeedback(`Deleted "${item.itemName}" from the campaign Marketplace catalog.`);
    await invalidateMarketplaceCaches(requestedCampaignId);
    await loadCatalog();
  };

  const handleGmGiveItem = async (item: CampaignMarketplaceItem) => {
    if (!activeCampaign || !isGm || !manageTargetCharId || busyGiveItemId) return;
    const requestedCampaignId = activeCampaign.id;
    const targetChar = allCharacters.find((character) => character.id === manageTargetCharId);
    const rawQty = Number(giveQuantities[item.id] ?? '1');
    const quantity = Number.isFinite(rawQty) && rawQty > 0 ? Math.min(99, Math.floor(rawQty)) : 1;

    setBusyGiveItemId(item.id);
    setError(null);
    setFeedback(null);
    playClickSfx();
    try {
      const result = await gmGiveMarketplaceItemRpc({
        campaignId: requestedCampaignId,
        characterId: manageTargetCharId,
        itemId: item.id,
        quantity,
      });
      if (activeCampaignIdRef.current !== requestedCampaignId) return;
      if (!result.success) {
        throw new Error(result.error || 'Unable to grant item to character.');
      }
      const recipientLabel = result.characterName || targetChar?.characterName || 'character';
      setFeedback(`Gave ${quantity}x ${item.itemName} to ${recipientLabel} (no EB deducted).`);
      await invalidateInventoryCaches(requestedCampaignId, manageTargetCharId);
      await Promise.all([
        reloadCharactersAndManagedAssets(manageTargetCharId),
        manageTargetCharId === activeCharacter?.id ? refreshActiveCharacter() : Promise.resolve(),
        fetchCampaignMarketplacePurchases(requestedCampaignId).then((res) => {
          if (!res.error && activeCampaignIdRef.current === requestedCampaignId) {
            setPurchases(res.purchases);
          }
        }),
      ]);
      playModalSfx();
    } catch (giveError: unknown) {
      setError(giveError instanceof Error ? giveError.message : 'Unable to grant item.');
    } finally {
      setBusyGiveItemId(null);
    }
  };

  const handleGmRemoveItem = async (
    kind: 'weapon' | 'gear' | 'ammo' | 'cyberware',
    itemId: string,
    label: string,
    quantity = 1
  ) => {
    if (!activeCampaign || !isGm || !manageTargetCharId || busyRemoveKey) return;
    const targetName = managedCharacter?.characterName || 'character';
    const qtyLabel = quantity > 1 ? `${quantity}x ` : '';
    const confirmed = window.confirm(
      `Remove ${qtyLabel}"${label}" from ${targetName}'s inventory?${
        kind === 'cyberware' ? ' If installed, it will also be uninstalled from their cyberware slot.' : ''
      }`
    );
    if (!confirmed) return;

    const requestedCampaignId = activeCampaign.id;
    const key = `${kind}:${itemId}`;
    setBusyRemoveKey(key);
    setError(null);
    setFeedback(null);
    playClickSfx();
    try {
      const result = await gmRemoveCharacterItemRpc({
        campaignId: requestedCampaignId,
        characterId: manageTargetCharId,
        itemKind: kind,
        itemId,
        quantity,
      });
      if (activeCampaignIdRef.current !== requestedCampaignId) return;
      if (!result.success) {
        throw new Error(result.error || 'Unable to remove item from character.');
      }
      setFeedback(`Removed ${qtyLabel}${label} from ${targetName}.`);
      await invalidateInventoryCaches(requestedCampaignId, manageTargetCharId);
      await Promise.all([
        reloadCharactersAndManagedAssets(manageTargetCharId),
        manageTargetCharId === activeCharacter?.id ? refreshActiveCharacter() : Promise.resolve(),
      ]);
      playModalSfx();
    } catch (removeError: unknown) {
      setError(removeError instanceof Error ? removeError.message : 'Unable to remove item.');
    } finally {
      setBusyRemoveKey(null);
    }
  };

  const handlePurchase = async (entry: Marketplace24hEntry) => {
    if (!activeCampaign || isPurchasing || isViewingHistorical) return;
    const requestedCampaignId = activeCampaign.id;
    const targetCharacterId = isGm ? selectedCharacterId : activeCharacter?.id;
    if (!targetCharacterId) {
      setError(isGm ? 'Select a Player Character recipient first.' : 'Select an active Player Character first.');
      return;
    }
    setIsPurchasing(entry.id);
    setError(null);
    playClickSfx();
    try {
      const result = await purchaseMarketplace24hEntry(
        requestedCampaignId,
        entry.id,
        isGm ? targetCharacterId : undefined
      );
      if (activeCampaignIdRef.current !== requestedCampaignId) return;
      if (!result.success) throw new Error(result.error || 'Purchase failed.');
      setFeedback(
        `Purchased ${entry.item.itemName} for ${result.characterName || 'the selected character'} (${(result.totalPrice ?? entry.sellingPrice).toLocaleString()} eb).`
      );
      await invalidateInventoryCaches(requestedCampaignId, targetCharacterId);
      await invalidateMarketplaceCaches(requestedCampaignId);
      await Promise.all([reloadMarketAndHistory(), refreshActiveCharacter()]);
    } catch (purchaseError: unknown) {
      setError(purchaseError instanceof Error ? purchaseError.message : 'Purchase failed.');
    } finally {
      setIsPurchasing(null);
    }
  };

  const handleChoice = async (
    roll: Marketplace24hRoll,
    merchandiseId: string | null,
    stockQuantity = 1
  ) => {
    if (!activeCampaign || !isGm || busyRoll || isViewingHistorical) return;
    if (
      merchandiseId &&
      (!Number.isSafeInteger(stockQuantity) || stockQuantity < 1 || stockQuantity > 2147483647)
    ) {
      setError('Stock quantity must be a whole number between 1 and 2,147,483,647.');
      return;
    }
    const requestedCampaignId = activeCampaign.id;
    setBusyRoll(roll.id);
    setError(null);
    try {
      const result = merchandiseId
        ? await resolveMarketplace24hChoice(requestedCampaignId, roll.id, merchandiseId, stockQuantity)
        : await skipMarketplace24hChoice(requestedCampaignId, roll.id);
      if (activeCampaignIdRef.current !== requestedCampaignId) return;
      if (!result.success) throw new Error(result.error || 'Unable to update GM Choice.');
      await loadMarket();
      setFeedback(merchandiseId ? 'GM Choice merchandise added to this market.' : 'GM Choice skipped.');
    } catch (choiceError: unknown) {
      setError(choiceError instanceof Error ? choiceError.message : 'Unable to update GM Choice.');
    } finally {
      setBusyRoll(null);
    }
  };

  const handleHistorySelection = async (snapshotId: string) => {
    if (!activeCampaign || !isGm) return;
    const requestedCampaignId = activeCampaign.id;
    const requestId = ++historyRequestIdRef.current;
    if (!snapshotId || snapshotId === currentMarketSnapshotId) {
      setSelectedHistoryId('');
      await loadMarket();
      return;
    }
    setSelectedHistoryId(snapshotId);
    const response = await fetchMarketplace24hSnapshot(requestedCampaignId, snapshotId);
    if (
      requestId !== historyRequestIdRef.current ||
      activeCampaignIdRef.current !== requestedCampaignId
    ) return;
    if (response.error || !response.market) {
      setHistoryError(response.error || 'Unable to load snapshot history.');
      return;
    }
    setHistoryError(null);
    setMarket(response.market);
  };

  const renderEntry = (entry: Marketplace24hEntry) => (
    <article
      key={entry.id}
      style={{
        padding: '15px',
        border: '1px solid var(--red-tint-border)',
        background: 'rgba(14, 14, 20, 0.92)',
        display: 'flex',
        flexDirection: 'column',
        gap: '9px',
        minHeight: '190px',
      }}
    >
      {entry.item.imageUrl && (
        <img
          src={entry.item.imageUrl}
          alt=""
          loading="lazy"
          style={{ width: '100%', height: '110px', objectFit: 'contain' }}
        />
      )}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
        <h3 style={{ margin: 0, color: '#f5f5f7', fontSize: '16px' }}>{entry.item.itemName}</h3>
        <strong style={{ color: entry.remainingStock ? '#ffb700' : '#ff647c', whiteSpace: 'nowrap' }}>
          {entry.remainingStock ? `${entry.remainingStock} IN STOCK` : 'SOLD OUT'}
        </strong>
      </div>
      <div style={{ color: '#ff8297', fontSize: '12px', textTransform: 'uppercase' }}>
        {entry.item.itemType} // {CATEGORY_LABELS[getDisplayCategory(entry)]}
      </div>
      <p style={{ margin: 0, color: '#c4c4ca', fontSize: '13px', lineHeight: 1.5 }}>
        {entry.item.description || 'No description supplied.'}
      </p>
      <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <strong style={{ color: '#ffd166', fontFamily: 'var(--font-display)' }}>
          {entry.sellingPrice.toLocaleString()} eb
        </strong>
        <button
          className="market24h-button market24h-button--primary market24h-button--buy"
          type="button"
          disabled={isViewingHistorical || !entry.remainingStock || Boolean(isPurchasing) || (isGm && !selectedCharacterId)}
          onClick={() => void handlePurchase(entry)}
          onMouseEnter={playHoverSfx}
        >
          {isViewingHistorical ? 'HISTORICAL' : isPurchasing === entry.id ? 'PURCHASING...' : entry.remainingStock ? 'BUY' : 'SOLD OUT'}
        </button>
      </div>
    </article>
  );

  const selectedHistory = history.find((snapshot) => snapshot.id === selectedHistoryId);
  const displayedRolls = isGm ? market?.rolls ?? [] : [];

  return (
    <div className="market24h-page cyber-mobile-page-shell" style={{ width: '100%', minHeight: '100vh', padding: '12px 18px', boxSizing: 'border-box' }}>
      <div className="cyber-mobile-page-frame" style={{
        border: '1.5px solid var(--red-border)',
        position: 'relative',
        background: 'rgba(8, 8, 12, 0.95)',
        boxShadow: '0 0 25px var(--red-tint-md), inset 0 0 35px var(--red-tint-xs)',
        padding: '16px 22px 22px',
      }}>
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />
        <PageTopHeader
          title="24 HOUR MARKET"
          subtitle="CAMPAIGN STOCK // RESETS 24 HOURS AFTER GENERATION"
          characterName={activeCharacter?.characterName || ''}
          readOnlyName
          progress={80}
          onHover={playHoverSfx}
          actionRight={
            <div style={{ textAlign: 'right', color: '#ffd166', fontFamily: 'var(--font-display)' }}>
              <div style={{ fontSize: '11px', letterSpacing: '1px' }}>NEXT RESET</div>
              <strong style={{ fontSize: '22px' }}>{countdown}</strong>
            </div>
          }
        />
        <main className="cyber-page-layout">
          <CyberSidebar activeId="marketplace" onNavigate={onNavigate} onHover={playHoverSfx} />
          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
            {!activeCampaign && (
              <div role="status" style={{ color: '#ffd166' }}>Select a campaign to access its market.</div>
            )}
            {error && (
              <div role="alert" style={{ padding: '12px', color: '#ff8297', border: '1px solid var(--accent-highlight)' }}>
                {error}
              </div>
            )}
            {feedback && (
              <div role="status" style={{ padding: '12px', color: '#80ffb0', border: '1px solid #00c96b' }}>
                {feedback}
              </div>
            )}
            {isGm && (
              <section style={{ border: '1px solid rgba(255,183,0,.5)', padding: '14px', display: 'grid', gap: '10px' }}>
                <h2 style={{ margin: 0, color: '#ffd166', fontSize: '16px' }}>GM MARKET CONTROLS</h2>
                <p style={{ margin: 0, color: '#c4c4ca', fontSize: '13px' }}>
                  Seed the bundled Core Rulebook &amp; Night Market Index v1.1 catalog into this campaign&apos;s main Marketplace table. The 24 Hour Market automatically draws its rotating stock from that shared catalog.
                </p>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <button
                    className="market24h-button market24h-button--primary"
                    type="button"
                    onClick={() => {
                      setError(null);
                      setFeedback(null);
                      setSeedSummary(null);
                      setIsSeedModalOpen(true);
                    }}
                    disabled={isImporting || isRerolling}
                  >
                    {isImporting ? 'Seeding catalog items...' : 'Seed Rulebook & Night Market Index'}
                  </button>
                  <span style={{ color: '#9999a4', fontSize: '12px' }}>
                    Seeding adds only missing items; existing custom items and purchases are preserved.
                  </span>
                  <button
                    className="market24h-button market24h-button--warning-outline"
                    type="button"
                    onClick={() => void handleMarketReroll()}
                    disabled={!market || isLoading || isImporting || isRerolling || isViewingHistorical}
                    aria-label="Reroll current campaign market"
                  >
                    {isRerolling ? 'Rerolling market...' : 'Reroll Market'}
                  </button>
                  <button
                    className="market24h-button market24h-button--primary"
                    type="button"
                    onClick={handleOpenCreateHomebrew}
                    disabled={isImporting || isRerolling}
                  >
                    + CREATE HOMEBREW ITEM
                  </button>
                  <span style={{ color: '#9999a4', fontSize: '12px' }}>
                    Reroll replaces current stock, resets the 24-hour timer, and keeps completed purchases in history. Homebrew items join the shared catalog right away.
                  </span>
                </div>
                {CORE_RULEBOOK_IMPORT_ISSUES.length > 0 && (
                  <details style={{ color: '#c4c4ca', fontSize: '12px' }}>
                    <summary style={{ cursor: 'pointer', color: '#ffd166' }}>
                      Bundled source rows excluded for incomplete data ({CORE_RULEBOOK_IMPORT_ISSUES.length})
                    </summary>
                    <ul style={{ marginBottom: 0, paddingLeft: '20px' }}>
                      {CORE_RULEBOOK_IMPORT_ISSUES.map((issue, index) => (
                        <li key={`${issue.sheet}:${issue.row}:${index}`}>
                          {issue.sheet}{issue.row > 0 ? ` row ${issue.row}` : ''}: {issue.reason}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
                <label style={{ display: 'flex', gap: '10px', alignItems: 'center', color: '#d5d5da', fontSize: '13px' }}>
                  Purchase for Player Character
                  <select
                    className="market24h-select market24h-character-select"
                    value={selectedCharacterId}
                    onChange={(event) => setSelectedCharacterId(event.target.value)}
                    disabled={characters.length === 0}
                  >
                    {characters.length === 0 && <option value="">No Player Characters available</option>}
                    {characters.map((character) => (
                      <option key={character.id} value={character.id}>{character.characterName}</option>
                    ))}
                  </select>
                </label>
              </section>
            )}
            {isGm && (
              <details style={{ border: '1px solid rgba(255,183,0,.35)', padding: '12px' }}>
                <summary style={{ cursor: 'pointer', color: '#ffd166', fontFamily: 'var(--font-display)' }}>
                  COMPLETE CAMPAIGN CATALOG ({catalog.length} ITEMS)
                </summary>
                <div style={{ display: 'grid', gap: '10px', marginTop: '12px' }}>
                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <input
                      className="market24h-search market24h-search--catalog"
                      type="search"
                      value={catalogSearch}
                      onChange={(event) => setCatalogSearch(event.target.value)}
                      placeholder="Search the complete catalog"
                      aria-label="Search complete campaign catalog"
                    />
                    <select
                      className="market24h-select"
                      value={catalogCategoryFilter}
                      onChange={(event) => setCatalogCategoryFilter(event.target.value)}
                      aria-label="Filter complete campaign catalog by category"
                    >
                      <option value="all">All Categories</option>
                      <option value="weapons">Weapons</option>
                      <option value="armor">Armor</option>
                      <option value="cyberware">Cyberware</option>
                      <option value="gear">Gear &amp; NET Stuff</option>
                      <option value="clothing">Fashion &amp; Clothing</option>
                      <option value="consumables">Consumables &amp; Ammo</option>
                      <option value="vehicles">Vehicles &amp; Upgrades</option>
                      <option value="other">Lifestyle, Services &amp; Other</option>
                    </select>
                    <label style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#d5d5da', fontSize: '12px' }}>
                      Give recipient
                      <select
                        className="market24h-select"
                        value={manageTargetCharId}
                        onChange={(event) => setManageTargetCharId(event.target.value)}
                        disabled={allCharacters.length === 0}
                        aria-label="Select character to give catalog items"
                      >
                        {allCharacters.length === 0 && <option value="">No campaign characters</option>}
                        {allCharacters.map((character) => (
                          <option key={character.id} value={character.id}>
                            {character.characterName} [{character.characterType.toUpperCase()}]
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      className="market24h-button market24h-button--secondary"
                      type="button"
                      onClick={handleOpenCreateHomebrew}
                    >
                      + HOMEBREW ITEM
                    </button>
                  </div>
                  <div style={{ color: '#9999a4', fontSize: '12px' }}>
                    Showing {Math.min(filteredCatalog.length, 150)} of {filteredCatalog.length} matching items ({catalog.length} total in Marketplace). Use search or category filter to narrow results.
                  </div>
                  {filteredCatalog.slice(0, 150).map((item) => {
                    const isHomebrew = Boolean(item.itemData.isHomebrew || item.itemData.sourceBook === 'Homebrew');
                    const qtyVal = giveQuantities[item.id] ?? '1';
                    return (
                      <details key={item.id} style={{ padding: '9px 10px', background: 'rgba(255,255,255,.035)' }}>
                        <summary style={{ cursor: 'pointer', color: '#f5f5f7' }}>
                          {item.itemName}{' '}
                          {isHomebrew && (
                            <span style={{ color: '#80ffb0', fontSize: '11px', marginRight: '4px' }}>[HOMEBREW]</span>
                          )}
                          <span style={{ color: '#aaa' }}>
                            // {item.category} // {item.sourcePrice ?? item.price} eb
                            {item.isAvailable ? '' : ' // UNAVAILABLE'}
                          </span>
                        </summary>
                        <div style={{ display: 'grid', gap: '8px', marginTop: '8px', color: '#c4c4ca', fontSize: '12px' }}>
                          <div>Type: {item.itemType}</div>
                          {item.description && <div>{item.description}</div>}
                          {Object.entries(item.itemData)
                            .filter(([key, value]) =>
                              !['category', 'catalogSourceId', 'catalogSeedCategory'].includes(key) &&
                              value !== undefined &&
                              value !== null
                            )
                            .map(([key, value]) => (
                              <div key={key}>
                                {key}: {typeof value === 'object' ? JSON.stringify(value) : String(value)}
                              </div>
                            ))}
                          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', marginTop: '4px' }}>
                            <label style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#d5d5da' }}>
                              Qty
                              <input
                                type="number"
                                min={1}
                                max={99}
                                value={qtyVal}
                                onChange={(event) =>
                                  setGiveQuantities((prev) => ({ ...prev, [item.id]: event.target.value }))
                                }
                                style={{
                                  width: '60px',
                                  padding: '5px 8px',
                                  background: '#050508',
                                  border: '1px solid rgba(255, 183, 0, 0.4)',
                                  color: '#ffffff',
                                }}
                                aria-label={`Quantity to give for ${item.itemName}`}
                              />
                            </label>
                            <button
                              className="market24h-button market24h-button--primary"
                              type="button"
                              disabled={!manageTargetCharId || busyGiveItemId === item.id}
                              onClick={() => void handleGmGiveItem(item)}
                            >
                              {busyGiveItemId === item.id
                                ? 'GIVING...'
                                : `GIVE TO ${managedCharacter?.characterName ?? 'CHARACTER'}`}
                            </button>
                            <button
                              className="market24h-button market24h-button--secondary"
                              type="button"
                              onClick={() => handleOpenEditCatalogItem(item)}
                            >
                              EDIT ITEM
                            </button>
                            <button
                              className="market24h-button market24h-button--warning-outline"
                              type="button"
                              onClick={() => void handleDeleteCatalogItem(item)}
                            >
                              DELETE
                            </button>
                          </div>
                        </div>
                      </details>
                    );
                  })}
                </div>
              </details>
            )}
            {isGm && (
              <details style={{ border: '1px solid var(--red-tint-border)', padding: '12px' }}>
                <summary style={{ cursor: 'pointer', color: '#ff8297', fontFamily: 'var(--font-display)' }}>
                  CHARACTER INVENTORY MANAGER // REMOVE ITEMS (
                  {managedCharacter
                    ? `${managedCharacter.characterName} [${managedCharacter.characterType.toUpperCase()}]`
                    : 'SELECT CHARACTER'}
                  )
                </summary>
                <div style={{ display: 'grid', gap: '12px', marginTop: '12px' }}>
                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <label style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#d5d5da', fontSize: '13px' }}>
                      Inspect Character (PC or NPC)
                      <select
                        className="market24h-select market24h-character-select"
                        value={manageTargetCharId}
                        onChange={(event) => setManageTargetCharId(event.target.value)}
                        disabled={allCharacters.length === 0}
                        aria-label="Inspect character inventory for GM item management"
                      >
                        {allCharacters.length === 0 && <option value="">No characters available</option>}
                        {allCharacters.map((character) => (
                          <option key={character.id} value={character.id}>
                            {character.characterName} [{character.characterType.toUpperCase()}]
                          </option>
                        ))}
                      </select>
                    </label>
                    <span style={{ color: '#9999a4', fontSize: '12px' }}>
                      To give Cybernetics, Weapons, Vehicles, Gear, or Homebrew items, expand Complete Campaign Catalog above and click GIVE TO CHARACTER.
                    </span>
                  </div>
                  {managedCharacter && (() => {
                    const weapons = managedCharacter.characterData.weapons ?? [];
                    const gearList = managedCharacter.characterData.inventory?.gear ?? [];
                    const vehicleList = gearList.filter((item) => item.category === 'vehicles');
                    const otherGearList = gearList.filter((item) => item.category !== 'vehicles');
                    const ammoList = managedCharacter.characterData.inventory?.ammo ?? [];
                    const activeCyberAssets = manageCharAssets.filter((asset) => asset.status !== 'removed');

                    return (
                      <div style={{ display: 'grid', gap: '12px', fontSize: '12px' }}>
                        <div style={{ display: 'grid', gap: '6px' }}>
                          <strong style={{ color: '#ffd166' }}>WEAPONS ({weapons.length})</strong>
                          {weapons.length === 0 ? (
                            <span style={{ color: '#7b7b86' }}>No weapons owned.</span>
                          ) : (
                            weapons.map((weapon) => (
                              <div
                                key={weapon.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: '10px',
                                  flexWrap: 'wrap',
                                  padding: '7px 10px',
                                  background: 'rgba(255,255,255,.035)',
                                }}
                              >
                                <span style={{ color: '#f5f5f7' }}>
                                  {weapon.name}{' '}
                                  <span style={{ color: '#9999a4' }}>
                                    // {weapon.dmg || '?'} // ROF {weapon.rof ?? 1} // {weapon.status || 'Stashed'}
                                  </span>
                                </span>
                                <button
                                  className="market24h-button market24h-button--warning-outline"
                                  type="button"
                                  disabled={busyRemoveKey === `weapon:${weapon.id}`}
                                  onClick={() => void handleGmRemoveItem('weapon', weapon.id, weapon.name, 1)}
                                >
                                  {busyRemoveKey === `weapon:${weapon.id}` ? 'REMOVING...' : 'REMOVE'}
                                </button>
                              </div>
                            ))
                          )}
                        </div>

                        <div style={{ display: 'grid', gap: '6px' }}>
                          <strong style={{ color: '#ffd166' }}>
                            CYBERNETICS ({activeCyberAssets.length}){isLoadingManageAssets ? ' // LOADING...' : ''}
                          </strong>
                          {activeCyberAssets.length === 0 ? (
                            <span style={{ color: '#7b7b86' }}>No cyberware assets owned.</span>
                          ) : (
                            activeCyberAssets.map((asset) => (
                              <div
                                key={asset.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: '10px',
                                  flexWrap: 'wrap',
                                  padding: '7px 10px',
                                  background: 'rgba(255,255,255,.035)',
                                }}
                              >
                                <span style={{ color: '#f5f5f7' }}>
                                  {asset.itemName}{' '}
                                  <span style={{ color: '#9999a4' }}>
                                    // {asset.bodySystem} // {asset.status === 'installed' ? 'INSTALLED' : 'OWNED'}
                                    {asset.armorSp > 0 ? ` // SP ${asset.armorSp}` : ''}
                                  </span>
                                </span>
                                <button
                                  className="market24h-button market24h-button--warning-outline"
                                  type="button"
                                  disabled={busyRemoveKey === `cyberware:${asset.id}`}
                                  onClick={() => void handleGmRemoveItem('cyberware', asset.id, asset.itemName, 1)}
                                >
                                  {busyRemoveKey === `cyberware:${asset.id}` ? 'REMOVING...' : 'REMOVE'}
                                </button>
                              </div>
                            ))
                          )}
                        </div>

                        <div style={{ display: 'grid', gap: '6px' }}>
                          <strong style={{ color: '#ffd166' }}>VEHICLES &amp; UPGRADES ({vehicleList.length})</strong>
                          {vehicleList.length === 0 ? (
                            <span style={{ color: '#7b7b86' }}>No vehicles owned.</span>
                          ) : (
                            vehicleList.map((veh) => {
                              const qty = veh.qty ?? 1;
                              return (
                                <div
                                  key={veh.id}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '10px',
                                    flexWrap: 'wrap',
                                    padding: '7px 10px',
                                    background: 'rgba(255,255,255,.035)',
                                  }}
                                >
                                  <span style={{ color: '#f5f5f7' }}>
                                    {veh.item}{' '}
                                    <span style={{ color: '#9999a4' }}>
                                      // Qty {qty}{veh.type ? ` // ${veh.type}` : ''}
                                    </span>
                                  </span>
                                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    {qty > 1 && (
                                      <button
                                        className="market24h-button market24h-button--secondary"
                                        type="button"
                                        disabled={busyRemoveKey === `gear:${veh.id}`}
                                        onClick={() => void handleGmRemoveItem('gear', veh.id, veh.item, 1)}
                                      >
                                        REMOVE 1
                                      </button>
                                    )}
                                    <button
                                      className="market24h-button market24h-button--warning-outline"
                                      type="button"
                                      disabled={busyRemoveKey === `gear:${veh.id}`}
                                      onClick={() => void handleGmRemoveItem('gear', veh.id, veh.item, qty)}
                                    >
                                      {busyRemoveKey === `gear:${veh.id}` ? 'REMOVING...' : qty > 1 ? 'REMOVE ALL' : 'REMOVE'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        <div style={{ display: 'grid', gap: '6px' }}>
                          <strong style={{ color: '#ffd166' }}>
                            GEAR, ARMOR, ATTACHMENTS &amp; CONSUMABLES ({otherGearList.length})
                          </strong>
                          {otherGearList.length === 0 ? (
                            <span style={{ color: '#7b7b86' }}>No gear entries owned.</span>
                          ) : (
                            otherGearList.map((gearItem) => {
                              const qty = gearItem.qty ?? 1;
                              return (
                                <div
                                  key={gearItem.id}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: '10px',
                                    flexWrap: 'wrap',
                                    padding: '7px 10px',
                                    background: 'rgba(255,255,255,.035)',
                                  }}
                                >
                                  <span style={{ color: '#f5f5f7' }}>
                                    {gearItem.item}{' '}
                                    <span style={{ color: '#9999a4' }}>
                                      // {gearItem.category || 'gear'} // Qty {qty}
                                      {gearItem.isEquipped ? ' // EQUIPPED' : ''}
                                    </span>
                                  </span>
                                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    {qty > 1 && (
                                      <button
                                        className="market24h-button market24h-button--secondary"
                                        type="button"
                                        disabled={busyRemoveKey === `gear:${gearItem.id}`}
                                        onClick={() => void handleGmRemoveItem('gear', gearItem.id, gearItem.item, 1)}
                                      >
                                        REMOVE 1
                                      </button>
                                    )}
                                    <button
                                      className="market24h-button market24h-button--warning-outline"
                                      type="button"
                                      disabled={busyRemoveKey === `gear:${gearItem.id}`}
                                      onClick={() => void handleGmRemoveItem('gear', gearItem.id, gearItem.item, qty)}
                                    >
                                      {busyRemoveKey === `gear:${gearItem.id}` ? 'REMOVING...' : qty > 1 ? 'REMOVE ALL' : 'REMOVE'}
                                    </button>
                                  </div>
                                </div>
                              );
                            })
                          )}
                        </div>

                        {ammoList.length > 0 && (
                          <div style={{ display: 'grid', gap: '6px' }}>
                            <strong style={{ color: '#ffd166' }}>AMMUNITION ({ammoList.length})</strong>
                            {ammoList.map((ammo) => (
                              <div
                                key={ammo.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  gap: '10px',
                                  flexWrap: 'wrap',
                                  padding: '7px 10px',
                                  background: 'rgba(255,255,255,.035)',
                                }}
                              >
                                <span style={{ color: '#f5f5f7' }}>
                                  {ammo.type} <span style={{ color: '#9999a4' }}>// Qty {ammo.qty}</span>
                                </span>
                                <button
                                  className="market24h-button market24h-button--warning-outline"
                                  type="button"
                                  disabled={busyRemoveKey === `ammo:${ammo.id}`}
                                  onClick={() => void handleGmRemoveItem('ammo', ammo.id, ammo.type, ammo.qty)}
                                >
                                  {busyRemoveKey === `ammo:${ammo.id}` ? 'REMOVING...' : 'REMOVE ALL'}
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </details>
            )}
            {isLoading ? (
              <div role="status" style={{ color: '#c4c4ca', padding: '24px' }}>Loading campaign market...</div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
                  <div style={{ color: '#a5a5af', fontSize: '12px' }}>
                    {market
                      ? `Generated ${new Date(market.snapshot.generatedAt).toLocaleString()}${isGm && market.snapshot.rollCount ? ` // ${market.snapshot.rollCount} d100 roll${market.snapshot.rollCount === 1 ? '' : 's'}` : ''}`
                      : 'No active market snapshot'}
                  </div>
                  {isGm && history.length > 0 && (
                    <label style={{ display: 'flex', gap: '8px', alignItems: 'center', color: '#c4c4ca', fontSize: '12px' }}>
                      Snapshot history
                      <select className="market24h-select" value={selectedHistoryId} onChange={(event) => void handleHistorySelection(event.target.value)}>
                        <option value="">Current snapshot</option>
                        {history.map((snapshot) => (
                          <option key={snapshot.id} value={snapshot.id}>
                            {new Date(snapshot.generatedAt).toLocaleString()} ({snapshot.status})
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                </div>
                {isGm && historyError && (
                  <div role="alert" style={{ color: '#ff8297', fontSize: '12px' }}>{historyError}</div>
                )}
                <div className="market24h-filterbar" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  <button className="market24h-button market24h-button--filter" type="button" onClick={() => setActiveCategory('all')} aria-pressed={activeCategory === 'all'}>ALL</button>
                  {MARKET_CATEGORIES.map((category) => (
                    <button
                      className="market24h-button market24h-button--filter"
                      type="button"
                      key={category}
                      onClick={() => setActiveCategory(category)}
                      aria-pressed={activeCategory === category}
                    >
                      {CATEGORY_LABELS[category].toUpperCase()}
                    </button>
                  ))}
                  <input
                    className="market24h-search"
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search market"
                    aria-label="Search market merchandise"
                  />
                </div>
                {market && filteredEntries.length > 0 ? (
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))',
                    gap: '12px',
                  }}>
                    {filteredEntries.map(renderEntry)}
                  </div>
                ) : (
                  <div style={{ padding: '26px', color: '#a5a5af', border: '1px dashed rgba(255,255,255,.2)' }}>
                    {market?.entries.length
                      ? 'No items match this filter.'
                      : 'No eligible merchandise was generated. The GM can import or add campaign catalog items, then the next snapshot will use them.'}
                  </div>
                )}

                {isGm && selectedHistoryId && selectedHistory && selectedHistory.id !== market?.snapshot.id && (
                  <div role="note" style={{ color: '#ffd166', fontSize: '12px' }}>
                    Viewing a historical snapshot. Its inventory cannot be purchased.
                  </div>
                )}

                {isGm && !isViewingHistorical && rollChoices.length > 0 && (
                  <section style={{ border: '1px solid rgba(255,183,0,.45)', padding: '14px', display: 'grid', gap: '12px' }}>
                    <h2 style={{ margin: 0, color: '#ffd166', fontSize: '16px' }}>UNRESOLVED GM CHOICES</h2>
                    {rollChoices.map((roll) => {
                      const eligibleItems = getEligibleChoiceItems(roll);
                      return (
                        <div key={roll.id} className="market24h-choice-row" style={{ display: 'grid', gap: '8px', alignItems: 'center' }}>
                          <div>
                            <strong style={{ color: '#f5f5f7' }}>{CATEGORY_LABELS[roll.category] ?? roll.category}</strong>
                            <div style={{ color: '#aaa', fontSize: '12px' }}>d100 {roll.d100Result} // {roll.resultText}</div>
                          </div>
                          <select
                            className="market24h-select"
                            id={`market-choice-${roll.id}`}
                            defaultValue=""
                            disabled={busyRoll === roll.id || eligibleItems.length === 0}
                          >
                            <option value="">Select eligible merchandise</option>
                            {eligibleItems.map((item) => (
                              <option key={item.id} value={item.id}>{item.itemName}</option>
                            ))}
                          </select>
                          <label className="market24h-stock-control">
                            <span>STOCK</span>
                            <input
                              className="market24h-stock-quantity"
                              type="number"
                              min={1}
                              max={2147483647}
                              step={1}
                              value={choiceStockQuantities[roll.id] ?? '1'}
                              onChange={(event) => {
                                const value = event.target.value;
                                setChoiceStockQuantities((current) => ({ ...current, [roll.id]: value }));
                              }}
                              aria-label={`Stock quantity for d100 ${roll.d100Result} ${roll.resultText}`}
                              disabled={busyRoll === roll.id || eligibleItems.length === 0}
                            />
                          </label>
                          <div className="market24h-choice-actions" style={{ display: 'flex', gap: '6px' }}>
                            <button
                              className="market24h-button market24h-button--primary"
                              type="button"
                              disabled={busyRoll === roll.id || eligibleItems.length === 0}
                              onClick={() => {
                                const selector = document.getElementById(`market-choice-${roll.id}`) as HTMLSelectElement | null;
                                if (selector?.value) {
                                  const stockQuantity = Number(choiceStockQuantities[roll.id] ?? '1');
                                  void handleChoice(roll, selector.value, stockQuantity);
                                }
                              }}
                            >
                              SELECT
                            </button>
                            <button className="market24h-button market24h-button--secondary" type="button" disabled={busyRoll === roll.id} onClick={() => void handleChoice(roll, null)}>
                              SKIP
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </section>
                )}

                {isGm && (
                  <details>
                    <summary style={{ cursor: 'pointer', color: '#ffd166', padding: '10px 0' }}>
                      GM ROLL INSPECTION ({displayedRolls.length})
                    </summary>
                    <div style={{ display: 'grid', gap: '8px' }}>
                      {displayedRolls.map((roll) => (
                        <div key={roll.id} style={{ padding: '10px', background: 'rgba(255,255,255,.035)', fontSize: '12px' }}>
                          <strong style={{ color: '#f5f5f7' }}>
                            Roll {roll.rollIndex}: d100 {roll.d100Result} ({roll.rollMin ?? '?'}–{roll.rollMax ?? '?'}) // {CATEGORY_LABELS[roll.category] ?? roll.category}
                          </strong>
                          <div style={{ color: '#aaa', marginTop: '4px' }}>{roll.resultText} // {roll.outcome}</div>
                          {roll.matches.length > 0 && (
                            <div style={{ color: '#8de8b0', marginTop: '4px' }}>
                              {roll.matches.map((match) => match.itemName).join(', ')}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </details>
                )}

                {isGm && (
                  <details>
                    <summary style={{ cursor: 'pointer', color: '#ffd166', padding: '10px 0' }}>
                      PURCHASE HISTORY ({purchases.length})
                    </summary>
                    {purchases.slice(0, 100).map((purchase) => (
                      <div key={purchase.id} style={{ padding: '8px 0', color: '#c4c4ca', fontSize: '12px', borderBottom: '1px solid rgba(255,255,255,.08)' }}>
                        {purchase.itemSnapshot.item_name || 'Item'} // {purchase.quantity}x // {purchase.totalPrice.toLocaleString()} eb // {purchase.purchasedAt ? new Date(purchase.purchasedAt).toLocaleString() : 'time unavailable'}
                      </div>
                    ))}
                  </details>
                )}
              </>
            )}
          </section>
        </main>
      </div>
      {isGm && activeCampaign && (
        <MarketplaceCatalogSeedModal
          isOpen={isSeedModalOpen}
          campaignName={activeCampaign.name}
          catalog={CORE_RULEBOOK_MARKETPLACE_CATALOG}
          isImporting={isImporting}
          summary={seedSummary}
          onClose={() => setIsSeedModalOpen(false)}
          onImport={(items) => void handleDefaultCatalogSeed(items)}
        />
      )}
      {isGm && activeCampaign && (
        <MarketplaceListingModal
          isOpen={isListingModalOpen}
          campaignId={activeCampaign.id}
          editingItem={editingCatalogItem}
          defaultCategory="weapons"
          isSubmitting={isSavingListing}
          errorMessage={listingModalError}
          onClose={() => {
            setIsListingModalOpen(false);
            setEditingCatalogItem(null);
            setListingModalError(null);
          }}
          onSave={handleSaveCatalogItem}
        />
      )}
    </div>
  );
};
