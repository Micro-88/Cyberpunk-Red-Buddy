import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import './TwentyFourHourMarketPage.css';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  CampaignCharacterRecord,
  CampaignMarketplaceItem,
} from '../../types/campaign';
import {
  fetchAllCampaignCharactersForGm,
} from '../../../backend/campaigns/campaignCharacterService';
import {
  fetchCampaignMarketplaceItems,
  fetchCampaignMarketplacePurchases,
} from '../../../backend/campaigns/marketplaceService';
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
  const category = entry.item.category;
  const search = `${entry.item.itemName} ${entry.item.itemType}`.toLowerCase();
  if (/attachment|ammunition|ammo/.test(search)) return 'weapons_armor';
  if (category === 'weapons' || category === 'armor') return 'weapons_armor';
  if (category === 'cyberware') return 'cyberware';
  if (category === 'clothing') return 'clothing_fashionware';
  if (entry.item.itemName.toLowerCase() === 'kibble pack') return 'food_drugs';
  if (category === 'consumables') return 'food_drugs';
  if (category === 'gear' && /electronic|agent|cyberdeck|computer|phone|radio|tech/.test(search)) {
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
  const [selectedCharacterId, setSelectedCharacterId] = useState('');
  const [history, setHistory] = useState<Marketplace24hHistoryRow[]>([]);
  const [purchases, setPurchases] = useState<CampaignMarketplacePurchase[]>([]);
  const [selectedHistoryId, setSelectedHistoryId] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [catalogSearch, setCatalogSearch] = useState('');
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
    const response = await fetchCampaignMarketplaceItems(activeCampaign.id);
    if (response.error) throw new Error(response.error);
    if (requestId !== catalogRequestIdRef.current || activeCampaign?.id !== requestedCampaignId) {
      return;
    }
    setCatalog(response.items);
  }, [activeCampaign?.id, isGm]);

  const loadMarket = useCallback(async () => {
    if (!activeCampaign || isRefreshingRef.current) return;
    const requestId = ++marketRequestIdRef.current;
    const requestedCampaignId = activeCampaign.id;
    isRefreshingRef.current = true;
    setIsLoading(true);
    setError(null);
    try {
      const response = await getOrGenerateMarketplace24h(activeCampaign.id);
      if (response.error || !response.market) throw new Error(response.error || 'Unable to load market.');
      if (requestId !== marketRequestIdRef.current || activeCampaign?.id !== requestedCampaignId) {
        return;
      }
      setMarket(response.market);
      setCurrentMarketSnapshotId(response.market.snapshot.id);
    } catch (loadError: unknown) {
      if (requestId === marketRequestIdRef.current) {
        setError(loadError instanceof Error ? loadError.message : 'Unable to load the 24 Hour Market.');
      }
    } finally {
      if (requestId === marketRequestIdRef.current) {
        setIsLoading(false);
        isRefreshingRef.current = false;
      }
    }
  }, [activeCampaign?.id]);

  useEffect(() => {
    marketRequestIdRef.current += 1;
    catalogRequestIdRef.current += 1;
    isRefreshingRef.current = false;
    setMarket(null);
    setCurrentMarketSnapshotId(null);
    setCatalog([]);
    setCatalogSearch('');
    setHistory([]);
    setPurchases([]);
    setCharacters([]);
    setSelectedCharacterId('');
    setSelectedHistoryId('');
    setError(null);
    setHistoryError(null);
    setSeedSummary(null);
    setIsSeedModalOpen(false);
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
      else setCharacters(characterResult.characters.filter((character) => character.characterType === 'pc'));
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
      if (!query) return true;
      return [
        item.itemName,
        item.itemType,
        item.category,
        item.description,
        JSON.stringify(item.itemData),
      ].some((value) => value.toLowerCase().includes(query));
    });
  }, [catalog, catalogSearch]);

  const getEligibleChoiceItems = (roll: Marketplace24hRoll): CampaignMarketplaceItem[] =>
    catalog.filter((item) => {
      const itemCategory = item.itemData.category;
      const itemType = `${item.itemName} ${item.itemType}`.toLowerCase();
      const sourcePrice = item.sourcePrice ?? item.price;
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
        border: '1px solid rgba(255, 0, 60, 0.4)',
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
    <div className="market24h-page" style={{ width: '100%', minHeight: '100vh', padding: '12px 18px', boxSizing: 'border-box' }}>
      <div style={{
        border: '1.5px solid var(--red-border)',
        position: 'relative',
        background: 'rgba(8, 8, 12, 0.95)',
        boxShadow: '0 0 25px rgba(255, 0, 60, 0.15), inset 0 0 35px rgba(255, 0, 60, 0.04)',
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
              <div role="alert" style={{ padding: '12px', color: '#ff8297', border: '1px solid #ff335e' }}>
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
                  Seed the bundled Core Rulebook equipment and 24-hour market table into this campaign only. Each campaign’s GM chooses whether to import its own defaults.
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
                    {isImporting ? 'Seeding default items...' : 'Seed Core Rulebook Items'}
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
                  <span style={{ color: '#9999a4', fontSize: '12px' }}>
                    Reroll replaces current stock, resets the 24-hour timer, and keeps completed purchases in history.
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
                  <input
                    className="market24h-search market24h-search--catalog"
                    type="search"
                    value={catalogSearch}
                    onChange={(event) => setCatalogSearch(event.target.value)}
                    placeholder="Search the complete catalog"
                    aria-label="Search complete campaign catalog"
                  />
                  <div style={{ color: '#9999a4', fontSize: '12px' }}>
                    Showing {filteredCatalog.length} of {catalog.length} campaign items, including items not rolled today.
                  </div>
                  {filteredCatalog.map((item) => (
                    <details key={item.id} style={{ padding: '9px 10px', background: 'rgba(255,255,255,.035)' }}>
                      <summary style={{ cursor: 'pointer', color: '#f5f5f7' }}>
                        {item.itemName} <span style={{ color: '#aaa' }}>
                          // {item.category} // {item.sourcePrice ?? item.price} eb
                          {item.isAvailable ? '' : ' // UNAVAILABLE'}
                        </span>
                      </summary>
                      <div style={{ display: 'grid', gap: '6px', marginTop: '8px', color: '#c4c4ca', fontSize: '12px' }}>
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
                      </div>
                    </details>
                  ))}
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
    </div>
  );
};
