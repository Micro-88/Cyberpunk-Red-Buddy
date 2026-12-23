import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { UserCrewBadge } from '../../ui-elements/navigation/UserCrewBadge';
import { UserProfileMenu } from '../../ui-elements/navigation/UserProfileMenu';
import { CampaignCrewModal } from '../../ui-elements/navigation/CampaignCrewModal';
import { ItemGraphic } from '../../ui-elements/ItemGraphic';
import { LockedFeaturePreview } from '../../ui-elements/characters/LockedFeaturePreview';
import { PlayerCharacterContextBar } from '../../ui-elements/characters/PlayerCharacterContextBar';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { CampaignCharacterRecord, CampaignMarketplaceItem, MarketplaceItemInput } from '../../types/campaign';
import {
  CyberneticAssetRecord,
  CyberneticItemSpec,
  CyberneticsBodySystem,
  CyberneticsFoundationalKey,
  DynamicSlotTargetKey,
  InstalledCyberneticView,
} from '../../types/cybernetics';
import {
  BODY_SYSTEM_DEFINITIONS,
  applyInstallCybernetic,
  applyRemoveCybernetic,
  applyReplaceCybernetic,
  applyToggleFoundationalBaseDirect,
  computeSellValue,
  marketplaceItemToCyberneticSpec,
} from '../../utils/cyberneticsRules';
import {
  checkBorgwareRemovalConflict,
  evaluateCharacterCyberneticEffects,
} from '../../utils/cyberneticEffectProcessor';
import {
  fetchAllCampaignCharactersForGm,
  fetchCampaignMembersWithProfiles,
} from '../../../backend/campaigns/campaignCharacterService';
import {
  archiveHomebrewCybernetic,
  deleteHomebrewCyberneticSafely,
  duplicateHomebrewCybernetic,
  fetchCharacterCyberneticsState,
  fetchCyberneticsMarketplaceCatalog,
  performCyberwareQuickchangeRpc,
  purchaseCyberneticItemRpc,
  replaceCharacterCyberneticRpc,
  saveCharacterCyberneticsSheet,
  saveHomebrewCybernetic,
  seedCyberneticsCatalogToCampaign,
  sellCharacterCyberneticRpc,
  setCyberneticAssetInstallStateRpc,
  storeRemovedCyberneticAssetRpc,
  toggleHomebrewCyberneticAvailability,
} from '../../../backend/campaigns/cyberneticsService';
import { finishOrCancelCyberneticsDowntimeRpc } from '../../../backend/campaigns/downtimeService';
import { SUPPLEMENTAL_CYBERNETICS_CATALOG } from './cyberneticsCatalog';
import { CyberneticsAnatomyFigure } from './CyberneticsAnatomyFigure';
import { HomebrewCyberneticModal } from './HomebrewCyberneticModal';
import { CyberwareQuickchangeModal } from './CyberwareQuickchangeModal';
import { evaluateQuickchangeEligibility } from '../../utils/cyberwareQuickchange';
import {
  HudActionButton,
  InstallCyberneticModal,
  PurchaseCyberneticModal,
  RemoveCyberneticModal,
  ReplaceCyberneticModal,
  SellCyberneticModal,
  SellTargetInfo,
  assetRecordToSpec,
} from './CyberneticsModals';

interface CyberneticsPageProps {
  onNavigate: (routeId: string) => void;
}

type CyberneticsSubTab = 'hud' | 'marketplace';

export const CyberneticsPage: React.FC<CyberneticsPageProps> = ({ onNavigate }) => {
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();
  const { user } = useAuth();
  const {
    activeCampaign,
    activeRole,
    activeEdition,
    activeCharacter,
    isLoadingActiveCharacter,
    isLoadingPlayerCharacters,
    refreshActiveCharacter,
    playerAccessState,
    markPrepareGearVisited,
    activeDowntimeState,
    refreshActiveDowntimeState,
  } = useCampaign();

  useEffect(() => {
    if (activeRole === 'player' && activeCharacter) {
      markPrepareGearVisited();
    }
  }, [activeRole, activeCharacter?.id, markPrepareGearVisited]);

  const isGm = activeRole === 'gm';
  const isEdgerunners = activeEdition === 'cyberpunk_edgerunners_2070s';

  const [activeTab, setActiveTab] = useState<CyberneticsSubTab>('hud');
  const [selectedSystem, setSelectedSystem] = useState<CyberneticsBodySystem>('neuralLink');
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);

  // Target Character Management (Player: activeCharacter PC; GM: any PC or NPC)
  const [gmRoster, setGmRoster] = useState<CampaignCharacterRecord[]>([]);
  const [selectedTargetId, setSelectedTargetId] = useState<string>('');
  const [isLoadingRoster, setIsLoadingRoster] = useState(false);

  // Catalog & Assets
  const [catalogItems, setCatalogItems] = useState<CampaignMarketplaceItem[]>([]);
  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);
  const [assets, setAssets] = useState<CyberneticAssetRecord[]>([]);
  const [stateError, setStateError] = useState<string | null>(null);

  // Marketplace Filters
  const [mktSearch, setMktSearch] = useState('');
  const [mktSystemFilter, setMktSystemFilter] = useState<'all' | CyberneticsBodySystem>('all');
  const [mktStatusFilter, setMktStatusFilter] = useState<'all' | 'installed' | 'owned' | 'available'>('all');
  const [mktSort, setMktSort] = useState<'category' | 'price-asc' | 'price-desc' | 'name'>('category');
  const [inspectedMarketItem, setInspectedMarketItem] = useState<CampaignMarketplaceItem | null>(null);

  // Modals & Busy state
  const [purchaseTarget, setPurchaseTarget] = useState<CampaignMarketplaceItem | null>(null);
  const [installModalSystem, setInstallModalSystem] = useState<CyberneticsBodySystem | null>(null);
  const [replaceTarget, setReplaceTarget] = useState<InstalledCyberneticView | null>(null);
  const [removeTarget, setRemoveTarget] = useState<InstalledCyberneticView | null>(null);
  const [sellTarget, setSellTarget] = useState<SellTargetInfo | null>(null);
  const [isHomebrewModalOpen, setIsHomebrewModalOpen] = useState(false);
  const [editingHomebrewItem, setEditingHomebrewItem] = useState<CampaignMarketplaceItem | null>(null);
  const [isQuickchangeOpen, setIsQuickchangeOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isSeedingCatalog, setIsSeedingCatalog] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5500);
  };

  const loadGmRoster = useCallback(async () => {
    if (!activeCampaign || !isGm) {
      setGmRoster([]);
      return;
    }
    setIsLoadingRoster(true);
    const membersRes = await fetchCampaignMembersWithProfiles(activeCampaign.id);
    const gmIds = (membersRes.members || []).filter((m) => m.role === 'gm').map((m) => m.userId);
    const charsRes = await fetchAllCampaignCharactersForGm(activeCampaign.id, gmIds);
    setGmRoster(charsRes.characters || []);
    setIsLoadingRoster(false);
  }, [activeCampaign, isGm]);

  useEffect(() => {
    void loadGmRoster();
  }, [loadGmRoster]);

  useEffect(() => {
    if (!isGm) {
      setSelectedTargetId(activeCharacter?.id || '');
      return;
    }
    if (selectedTargetId && gmRoster.some((c) => c.id === selectedTargetId)) {
      return;
    }
    if (activeCharacter?.id && gmRoster.some((c) => c.id === activeCharacter.id)) {
      setSelectedTargetId(activeCharacter.id);
    } else if (gmRoster.length > 0) {
      setSelectedTargetId(gmRoster[0].id);
    }
  }, [isGm, activeCharacter?.id, gmRoster, selectedTargetId]);

  const targetRecord: CampaignCharacterRecord | null = useMemo(() => {
    if (isGm) {
      return (
        gmRoster.find((c) => c.id === selectedTargetId) ||
        (activeCharacter && activeCharacter.id === selectedTargetId ? activeCharacter : null) ||
        gmRoster[0] ||
        null
      );
    }
    if (activeCharacter && activeCharacter.characterType === 'pc') {
      return activeCharacter;
    }
    return null;
  }, [isGm, gmRoster, selectedTargetId, activeCharacter]);

  const loadCyberneticsData = useCallback(async () => {
    if (!activeCampaign) return;
    setIsLoadingCatalog(true);
    try {
      const stateRequest: Promise<{
        assets: CyberneticAssetRecord[];
        error?: string;
      }> = targetRecord?.id
        ? fetchCharacterCyberneticsState(activeCampaign.id, targetRecord.id)
        : Promise.resolve({ assets: [] });
      const [catRes, stateRes] = await Promise.all([
        fetchCyberneticsMarketplaceCatalog(activeCampaign.id),
        stateRequest,
      ]);
      setCatalogItems(catRes.items);
      setAssets(stateRes.assets);
      const errors = [catRes.error, stateRes.error].filter(
        (error): error is string => Boolean(error)
      );
      setStateError(errors.length > 0 ? errors.join(' ') : null);
    } catch (error: unknown) {
      setStateError(error instanceof Error ? error.message : 'Unable to load cybernetics data.');
    } finally {
      setIsLoadingCatalog(false);
    }
  }, [activeCampaign, targetRecord?.id]);

  useEffect(() => {
    void loadCyberneticsData();
  }, [loadCyberneticsData]);

  const syncSavedCharacter = useCallback(
    async (savedRecord: CampaignCharacterRecord) => {
      if (isGm) {
        setGmRoster((prev) => prev.map((c) => (c.id === savedRecord.id ? savedRecord : c)));
      }
      if (activeCharacter?.id === savedRecord.id) {
        await refreshActiveCharacter();
      }
      await refreshActiveDowntimeState();
    },
    [isGm, activeCharacter?.id, refreshActiveCharacter, refreshActiveDowntimeState]
  );

  // Derived Character Telemetry via Universal Effect Processor
  const processedEffects = useMemo(
    () => (targetRecord ? evaluateCharacterCyberneticEffects(targetRecord.characterData) : null),
    [targetRecord]
  );

  const installedList = processedEffects?.installed ?? [];

  const installedBySystem = useMemo(() => {
    const map: Record<CyberneticsBodySystem, InstalledCyberneticView[]> = {
      neuralLink: [],
      cyberaudioSuite: [],
      rightCybereye: [],
      leftCybereye: [],
      rightCyberarm: [],
      leftCyberarm: [],
      rightCyberleg: [],
      leftCyberleg: [],
      internalCyberware: [],
      externalCyberware: [],
      fashionware: [],
      borgware: [],
    };
    for (const item of installedList) {
      map[item.bodySystem].push(item);
    }
    return map;
  }, [installedList]);

  const humanityStats = processedEffects?.humanitySummary ?? null;
  const armorStats = processedEffects?.armorSummary ?? null;
  const slotCapacities = processedEffects?.slotCapacities ?? null;

  const totalSlotCapacity = useMemo(
    () =>
      slotCapacities
        ? BODY_SYSTEM_DEFINITIONS.reduce(
            (acc, s) => acc + (slotCapacities[s.id]?.totalCapacity ?? s.maxSlots),
            0
          )
        : BODY_SYSTEM_DEFINITIONS.reduce((acc, s) => acc + s.maxSlots, 0),
    [slotCapacities]
  );
  const installedOptionCount = useMemo(
    () => installedList.filter((i) => !i.isFoundationalBase).reduce((acc, i) => acc + (i.slotsConsumed || 1), 0),
    [installedList]
  );
  const availableSlots = Math.max(0, totalSlotCapacity - installedOptionCount);

  const ownedReadyAssets = useMemo(
    () => assets.filter((a) => a.status === 'owned_ready'),
    [assets]
  );

  const quickchangeEligibility = useMemo(
    () =>
      targetRecord
        ? evaluateQuickchangeEligibility(targetRecord.characterData, ownedReadyAssets)
        : null,
    [targetRecord, ownedReadyAssets]
  );

  const resolveCyberneticPrice = useCallback(
    (itemName: string, directPrice?: number): number => {
      if (typeof directPrice === 'number' && directPrice > 0) return directPrice;
      const cleanName = itemName.replace(/\s*\(Extra #\d+\)\s*$/i, '').trim().toLowerCase();
      const fromCatalog = catalogItems.find((c) => c.itemName.trim().toLowerCase() === cleanName);
      if (fromCatalog && fromCatalog.price > 0) return fromCatalog.price;
      const fromSupplemental = SUPPLEMENTAL_CYBERNETICS_CATALOG.find(
        (c) => c.itemName.trim().toLowerCase() === cleanName
      );
      if (fromSupplemental && fromSupplemental.price > 0) return fromSupplemental.price;
      if (cleanName.includes('neural link') || cleanName.includes('cyberaudio') || cleanName.includes('cyberarm')) {
        return 500;
      }
      if (cleanName.includes('cybereye') || cleanName.includes('cyberleg')) {
        return 100;
      }
      return 0;
    },
    [catalogItems]
  );

  // Handlers
  const handleSeedCatalog = async () => {
    if (!activeCampaign || !user) return;
    playClickSfx();
    setIsSeedingCatalog(true);
    const res = await seedCyberneticsCatalogToCampaign(activeCampaign.id, user.id);
    setIsSeedingCatalog(false);
    if (res.error) {
      showToast('error', res.error);
      return;
    }
    showToast(
      'success',
      `Cyberpunk RED Cyberware catalog synced (${res.insertedCount} new items added, ${res.skippedCount} already listed).`
    );
    await loadCyberneticsData();
  };

  const handleConfirmPurchase = async (opts: { bodySystem: CyberneticsBodySystem }) => {
    if (!activeCampaign || !targetRecord || !purchaseTarget) return;
    playClickSfx();
    setIsBusy(true);
    const res = await purchaseCyberneticItemRpc({
      campaignId: activeCampaign.id,
      characterId: targetRecord.id,
      marketplaceItemId: purchaseTarget.id,
      bodySystem: opts.bodySystem,
    });
    setIsBusy(false);

    if (!res.success) {
      showToast('error', res.error || 'Purchase failed.');
      return;
    }

    const updatedChar: CampaignCharacterRecord = {
      ...targetRecord,
      characterData: {
        ...targetRecord.characterData,
        inventory: {
          ...targetRecord.characterData.inventory,
          cash: res.newCash ?? targetRecord.characterData.inventory.cash,
        },
      },
    };
    await syncSavedCharacter(updatedChar);
    await loadCyberneticsData();

    const itemName = purchaseTarget.itemName;
    setPurchaseTarget(null);
    showToast('success', `Purchased ${itemName}. Ready to install into your Cyberware HUD.`);
  };

  const handleToggleFoundationalDirect = async (fKey: CyberneticsFoundationalKey, install: boolean) => {
    if (!activeCampaign || !targetRecord) return;
    playClickSfx();
    setIsBusy(true);
    const updatedData = applyToggleFoundationalBaseDirect(targetRecord.characterData, fKey, install);
    const saveRes = await saveCharacterCyberneticsSheet(
      activeCampaign.id,
      targetRecord.id,
      updatedData
    );
    setIsBusy(false);
    if (saveRes.error || !saveRes.character) {
      showToast('error', saveRes.error || 'Failed to update foundational hardware.');
      return;
    }
    await syncSavedCharacter(saveRes.character);
    showToast(
      'success',
      `${fKey} foundational base ${install ? 'marked installed' : 'removed'}. Humanity recalculated.`
    );
  };

  const handleInstallOwned = async (asset: CyberneticAssetRecord, sys: CyberneticsBodySystem) => {
    if (!activeCampaign || !targetRecord) return;
    playClickSfx();
    setIsBusy(true);
    const spec = assetRecordToSpec(asset);
    const applied = applyInstallCybernetic(targetRecord.characterData, spec, sys, asset.id);
    if (applied.error || !applied.character) {
      setIsBusy(false);
      showToast('error', applied.error || 'Unable to install cybernetic.');
      return;
    }

    const saveRes = await saveCharacterCyberneticsSheet(
      activeCampaign.id,
      targetRecord.id,
      applied.character
    );
    if (saveRes.error || !saveRes.character) {
      setIsBusy(false);
      showToast('error', saveRes.error || 'Failed to save character sheet.');
      return;
    }

    const stateRpc = await setCyberneticAssetInstallStateRpc({
      campaignId: activeCampaign.id,
      characterId: targetRecord.id,
      assetId: asset.id,
      installedSlotId: applied.installedSlotId || null,
      newStatus: 'installed',
    });

    setIsBusy(false);
    if (!stateRpc.success) {
      showToast('error', stateRpc.error || 'Sheet saved, but failed to update asset status.');
    } else {
      showToast('success', `Installed ${asset.itemName}.`);
    }

    await syncSavedCharacter(saveRes.character);
    await loadCyberneticsData();
    setInstallModalSystem(null);
  };

  const handleBuyAndInstallFull = async (
    item: CampaignMarketplaceItem,
    sys: CyberneticsBodySystem
  ) => {
    if (!activeCampaign || !targetRecord) return;
    playClickSfx();
    setIsBusy(true);

    const buyRes = await purchaseCyberneticItemRpc({
      campaignId: activeCampaign.id,
      characterId: targetRecord.id,
      marketplaceItemId: item.id,
      bodySystem: sys,
    });

    if (!buyRes.success) {
      setIsBusy(false);
      showToast('error', buyRes.error || 'Purchase failed.');
      return;
    }

    const spec = marketplaceItemToCyberneticSpec(item);
    const sheetWithUpdatedCash = {
      ...targetRecord.characterData,
      inventory: {
        ...targetRecord.characterData.inventory,
        cash: buyRes.newCash ?? targetRecord.characterData.inventory.cash,
      },
    };
    const applied = applyInstallCybernetic(sheetWithUpdatedCash, spec, sys, buyRes.assetId);
    if (applied.error || !applied.character) {
      setIsBusy(false);
      await loadCyberneticsData();
      showToast(
        'error',
        `${item.itemName} was purchased into Owned Stock, but install stopped: ${applied.error}`
      );
      return;
    }

    const saveRes = await saveCharacterCyberneticsSheet(
      activeCampaign.id,
      targetRecord.id,
      applied.character
    );
    if (saveRes.character) {
      await setCyberneticAssetInstallStateRpc({
        campaignId: activeCampaign.id,
        characterId: targetRecord.id,
        assetId: buyRes.assetId,
        installedSlotId: applied.installedSlotId || null,
        newStatus: 'installed',
      });
      await syncSavedCharacter(saveRes.character);
    }

    setIsBusy(false);
    await loadCyberneticsData();
    setInstallModalSystem(null);
    showToast('success', `Purchased & installed ${item.itemName} (-${item.price.toLocaleString()} eb).`);
  };

  const handleConfirmRemove = async () => {
    if (!activeCampaign || !targetRecord || !removeTarget) return;
    playClickSfx();

    const conflict = checkBorgwareRemovalConflict(targetRecord.characterData, removeTarget);
    if (conflict.hasConflict) {
      showToast('error', `Cannot remove ${removeTarget.name}: resolve Borgware slot capacity conflicts first.`);
      return;
    }

    setIsBusy(true);

    const updatedData = applyRemoveCybernetic(targetRecord.characterData, removeTarget);
    const saveRes = await saveCharacterCyberneticsSheet(
      activeCampaign.id,
      targetRecord.id,
      updatedData
    );
    if (saveRes.error || !saveRes.character) {
      setIsBusy(false);
      showToast('error', saveRes.error || 'Failed to remove cybernetic.');
      return;
    }

    const storeRes = await storeRemovedCyberneticAssetRpc({
      campaignId: activeCampaign.id,
      characterId: targetRecord.id,
      assetId: removeTarget.assetId || null,
      installedSlotId: removeTarget.slotId,
      itemName: removeTarget.name,
      bodySystem: removeTarget.bodySystem,
      unitPrice: resolveCyberneticPrice(removeTarget.name, removeTarget.price),
      humanityLoss: removeTarget.humanityLoss,
      armorSp: removeTarget.armorSp,
      description: removeTarget.description,
    });

    setIsBusy(false);
    await syncSavedCharacter(saveRes.character);
    await loadCyberneticsData();
    if (!storeRes.success) {
      showToast('error', `Unequipped ${removeTarget.name}, but inventory storage failed: ${storeRes.error}`);
    } else {
      showToast('success', `Unequipped ${removeTarget.name} and stored in Inventory.`);
    }
    setRemoveTarget(null);
  };

  const handleConfirmReplace = async (opts: {
    newSpec: CyberneticItemSpec;
    newMarketplaceItemId?: string;
    newAssetId?: string;
    finalCost: number;
  }) => {
    if (!activeCampaign || !targetRecord || !replaceTarget) return;
    playClickSfx();

    const preCheck = applyReplaceCybernetic(
      targetRecord.characterData,
      replaceTarget,
      opts.newSpec,
      replaceTarget.bodySystem,
      targetRecord.characterData.inventory.cash || 0,
      opts.newAssetId
    );
    if (preCheck.error || !preCheck.character) {
      showToast('error', preCheck.error || 'Replacement violates slot rules.');
      return;
    }
    const afterSummary = evaluateCharacterCyberneticEffects(preCheck.character);
    for (const cap of Object.values(afterSummary.slotCapacities)) {
      if (cap.installedCount > cap.totalCapacity) {
        showToast(
          'error',
          `Cannot swap ${replaceTarget.name}: ${cap.label} would exceed remaining capacity (${cap.installedCount}/${cap.totalCapacity}).`
        );
        return;
      }
    }

    setIsBusy(true);

    const oldResolvedPrice = resolveCyberneticPrice(replaceTarget.name, replaceTarget.price);
    const rpcRes = await replaceCharacterCyberneticRpc({
      campaignId: activeCampaign.id,
      characterId: targetRecord.id,
      oldSlotId: replaceTarget.slotId,
      oldName: replaceTarget.name,
      newMarketplaceItemId: opts.newMarketplaceItemId || null,
      newAssetId: opts.newAssetId || null,
      bodySystem: replaceTarget.bodySystem,
      oldPrice: oldResolvedPrice,
      oldHumanityLoss: replaceTarget.humanityLoss,
      oldArmorSp: replaceTarget.armorSp,
      oldDescription: replaceTarget.description,
    });

    if (!rpcRes.success) {
      setIsBusy(false);
      showToast('error', rpcRes.error || 'Replacement failed.');
      return;
    }

    const updatedCash = rpcRes.newCash ?? Math.max(0, (targetRecord.characterData.inventory.cash || 0) - opts.finalCost);
    const applied = applyReplaceCybernetic(
      targetRecord.characterData,
      replaceTarget,
      opts.newSpec,
      replaceTarget.bodySystem,
      updatedCash,
      rpcRes.assetId
    );

    if (applied.error || !applied.character) {
      setIsBusy(false);
      await loadCyberneticsData();
      showToast('error', applied.error || 'Replacement purchased but sheet update failed.');
      return;
    }

    const saveRes = await saveCharacterCyberneticsSheet(
      activeCampaign.id,
      targetRecord.id,
      applied.character
    );
    if (saveRes.character) {
      await setCyberneticAssetInstallStateRpc({
        campaignId: activeCampaign.id,
        characterId: targetRecord.id,
        assetId: rpcRes.assetId || null,
        installedSlotId: applied.installedSlotId || null,
        newStatus: 'installed',
      });
      await syncSavedCharacter({
        ...saveRes.character,
        characterData: {
          ...saveRes.character.characterData,
          inventory: {
            ...saveRes.character.characterData.inventory,
            cash: updatedCash,
          },
        },
      });
    }

    setIsBusy(false);
    await loadCyberneticsData();
    const swappedOldName = replaceTarget.name;
    setReplaceTarget(null);
    showToast(
      'success',
      `Equipped ${opts.newSpec.name} (${swappedOldName} stored in Inventory${
        (rpcRes.finalCost || 0) > 0 ? `, Paid: ${(rpcRes.finalCost || 0).toLocaleString()} eb` : ', From Inventory'
      }).`
    );
  };

  const handleConfirmSell = async (useFixerHaggle: boolean) => {
    if (!activeCampaign || !targetRecord || !sellTarget) return;
    playClickSfx();

    if (sellTarget.kind === 'equipped') {
      const conflict = checkBorgwareRemovalConflict(targetRecord.characterData, sellTarget.installed);
      if (conflict.hasConflict) {
        showToast('error', `Cannot sell ${sellTarget.installed.name}: resolve Borgware slot capacity conflicts first.`);
        return;
      }

      setIsBusy(true);
      const updatedData = applyRemoveCybernetic(targetRecord.characterData, sellTarget.installed);
      const saveRes = await saveCharacterCyberneticsSheet(
        activeCampaign.id,
        targetRecord.id,
        updatedData
      );
      if (saveRes.error || !saveRes.character) {
        setIsBusy(false);
        showToast('error', saveRes.error || 'Failed to extract cybernetic for sale.');
        return;
      }

      const sellRes = await sellCharacterCyberneticRpc({
        campaignId: activeCampaign.id,
        characterId: targetRecord.id,
        assetId: sellTarget.installed.assetId || null,
        installedSlotId: sellTarget.installed.slotId,
        itemName: sellTarget.installed.name,
        fallbackPrice: sellTarget.resolvedPrice,
        useFixerHaggle,
      });

      setIsBusy(false);
      if (!sellRes.success) {
        await syncSavedCharacter(saveRes.character);
        await loadCyberneticsData();
        showToast('error', sellRes.error || 'Sale failed after unequip.');
        return;
      }

      await syncSavedCharacter({
        ...saveRes.character,
        characterData: {
          ...saveRes.character.characterData,
          inventory: {
            ...saveRes.character.characterData.inventory,
            cash: sellRes.newCash ?? saveRes.character.characterData.inventory.cash,
          },
        },
      });
      await loadCyberneticsData();
      const soldName = sellTarget.installed.name;
      setSellTarget(null);
      const haggleSuffix = sellRes.haggleAttempted
        ? sellRes.haggleSucceeded
          ? ` [Fixer Haggle PASSED: ${sellRes.haggleRoll}+${sellRes.haggleModifier}=${sellRes.haggleTotal} vs DV ${sellRes.haggleDv}, +${Math.round((sellRes.haggleBonusRate || 0) * 100)}%]`
          : ` [Fixer Haggle missed: ${sellRes.haggleRoll}+${sellRes.haggleModifier}=${sellRes.haggleTotal} vs DV ${sellRes.haggleDv}]`
        : '';
      showToast('success', `Sold ${soldName} for +${(sellRes.refundAmount || 0).toLocaleString()} eb.${haggleSuffix}`);
      return;
    }

    setIsBusy(true);
    const sellRes = await sellCharacterCyberneticRpc({
      campaignId: activeCampaign.id,
      characterId: targetRecord.id,
      assetId: sellTarget.asset.id,
      itemName: sellTarget.asset.itemName,
      fallbackPrice: sellTarget.resolvedPrice,
      useFixerHaggle,
    });
    setIsBusy(false);

    if (!sellRes.success) {
      showToast('error', sellRes.error || 'Failed to sell stored cybernetic.');
      return;
    }

    await syncSavedCharacter({
      ...targetRecord,
      characterData: {
        ...targetRecord.characterData,
        inventory: {
          ...targetRecord.characterData.inventory,
          cash: sellRes.newCash ?? targetRecord.characterData.inventory.cash,
        },
      },
    });
    await loadCyberneticsData();
    const soldName = sellTarget.asset.itemName;
    setSellTarget(null);
    const haggleSuffix = sellRes.haggleAttempted
      ? sellRes.haggleSucceeded
        ? ` [Fixer Haggle PASSED: ${sellRes.haggleRoll}+${sellRes.haggleModifier}=${sellRes.haggleTotal} vs DV ${sellRes.haggleDv}, +${Math.round((sellRes.haggleBonusRate || 0) * 100)}%]`
        : ` [Fixer Haggle missed: ${sellRes.haggleRoll}+${sellRes.haggleModifier}=${sellRes.haggleTotal} vs DV ${sellRes.haggleDv}]`
      : '';
    showToast('success', `Sold ${soldName} from Inventory for +${(sellRes.refundAmount || 0).toLocaleString()} eb.${haggleSuffix}`);
  };

  const isTargetInCyberInstallDowntime = Boolean(
    activeCampaign &&
      targetRecord &&
      activeCharacter &&
      targetRecord.id === activeCharacter.id &&
      activeDowntimeState?.status === 'cybernetics_install'
  );

  const handleDowntimeCyberAction = async (mode: 'finish' | 'cancel') => {
    if (!activeCampaign || !targetRecord || isBusy) return;
    playModalSfx();
    setIsBusy(true);
    const res = await finishOrCancelCyberneticsDowntimeRpc(
      activeCampaign.id,
      targetRecord.id,
      mode
    );
    setIsBusy(false);
    if (!res.success) {
      showToast('error', res.error || 'Unable to update Downtime installation state.');
      return;
    }
    await refreshActiveDowntimeState();
    showToast(
      'success',
      mode === 'cancel'
        ? 'Cancelled Cybernetics Installation with no changes. Downtime restored to Available.'
        : 'Completed Cybernetics Installation. Downtime cycle locked & GM notified.'
    );
  };

  // Homebrew CRUD Handlers (GM Only)
  const handleSaveHomebrew = async (input: MarketplaceItemInput, existingId?: string) => {
    if (!activeCampaign || !user) return;
    playClickSfx();
    setIsBusy(true);
    const res = await saveHomebrewCybernetic(activeCampaign.id, user.id, input, existingId);
    setIsBusy(false);
    if (res.error) {
      showToast('error', res.error);
      return;
    }
    setIsHomebrewModalOpen(false);
    setEditingHomebrewItem(null);
    await loadCyberneticsData();
    showToast(
      'success',
      existingId
        ? `Updated homebrew cybernetic "${input.itemName}".`
        : `Published homebrew cybernetic "${input.itemName}" to campaign.`
    );
  };

  const handleDuplicateHomebrew = async (item: CampaignMarketplaceItem) => {
    if (!activeCampaign || !user) return;
    playClickSfx();
    setIsBusy(true);
    const res = await duplicateHomebrewCybernetic(activeCampaign.id, user.id, item);
    setIsBusy(false);
    if (res.error) {
      showToast('error', res.error);
      return;
    }
    await loadCyberneticsData();
    showToast('success', `Duplicated "${item.itemName}".`);
  };

  const handleToggleHomebrewAvailability = async (item: CampaignMarketplaceItem) => {
    if (!activeCampaign) return;
    playClickSfx();
    setIsBusy(true);
    const res = await toggleHomebrewCyberneticAvailability(activeCampaign.id, item.id, !item.isAvailable);
    setIsBusy(false);
    if (res.error) {
      showToast('error', res.error);
      return;
    }
    await loadCyberneticsData();
    showToast('success', `${item.itemName} ${!item.isAvailable ? 'enabled' : 'disabled'}.`);
  };

  const handleArchiveHomebrew = async (item: CampaignMarketplaceItem) => {
    if (!activeCampaign) return;
    playClickSfx();
    setIsBusy(true);
    const res = await archiveHomebrewCybernetic(activeCampaign.id, item);
    setIsBusy(false);
    if (res.error) {
      showToast('error', res.error);
      return;
    }
    await loadCyberneticsData();
    showToast('success', `Archived "${item.itemName}". Existing characters keep their installed copies safely.`);
  };

  const handleDeleteHomebrew = async (item: CampaignMarketplaceItem) => {
    if (!activeCampaign) return;
    playClickSfx();
    setIsBusy(true);
    const res = await deleteHomebrewCyberneticSafely(activeCampaign.id, item.id, item.itemName);
    setIsBusy(false);
    if (!res.success) {
      showToast('error', res.error || 'Cannot delete item.');
      return;
    }
    if (inspectedMarketItem?.id === item.id) setInspectedMarketItem(null);
    await loadCyberneticsData();
    showToast('success', `Deleted "${item.itemName}".`);
  };

const CYBERWARE_MARKETPLACE_MAX_PRICE_EXCLUSIVE = 500;

  // Filtered Cyberware Marketplace Catalog:
  // - Only cyberware under 500 eb (Cheap/Everyday/Costly/Premium) is sold in Cyberware Marketplace.
  // - 500 eb+ cyberware (Expensive+) is excluded from open purchase, while still remaining in
  //   catalogItems for price lookup and remaining equippable/sellable when in character inventory.
  // - Hides disabled/archived/GM-only items from Players.
  const visibleCatalogForRole = useMemo(() => {
    return catalogItems.filter((item) => {
      const effectivePrice = item.sourcePrice ?? item.price;
      if (!isEdgerunners && effectivePrice >= CYBERWARE_MARKETPLACE_MAX_PRICE_EXCLUSIVE) {
        return false;
      }
      if (isGm) return true;
      const hb = item.itemData?.homebrew;
      if (!item.isAvailable) return false;
      if (hb?.archived) return false;
      if (hb?.visibility === 'gm_only') return false;
      return true;
    });
  }, [catalogItems, isEdgerunners, isGm]);

  const filteredCatalog = useMemo(() => {
    const q = mktSearch.trim().toLowerCase();
    const installedNames = new Set(installedList.map((i) => i.name.toLowerCase()));
    const ownedNames = new Set(ownedReadyAssets.map((a) => a.itemName.toLowerCase()));

    const filtered = visibleCatalogForRole.filter((item) => {
      const spec = marketplaceItemToCyberneticSpec(item);
      if (mktSystemFilter !== 'all' && spec.bodySystem !== mktSystemFilter) return false;
      if (q && !item.itemName.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
        return false;
      }
      const lower = item.itemName.toLowerCase();
      if (mktStatusFilter === 'installed' && !installedNames.has(lower)) return false;
      if (mktStatusFilter === 'owned' && !ownedNames.has(lower)) return false;
      if (mktStatusFilter === 'available' && (installedNames.has(lower) || ownedNames.has(lower))) {
        return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (mktSort === 'price-asc') return a.price - b.price;
      if (mktSort === 'price-desc') return b.price - a.price;
      if (mktSort === 'name') return a.itemName.localeCompare(b.itemName);
      const specA = marketplaceItemToCyberneticSpec(a);
      const specB = marketplaceItemToCyberneticSpec(b);
      return specA.bodySystem.localeCompare(specB.bodySystem) || a.price - b.price;
    });

    return filtered;
  }, [visibleCatalogForRole, mktSearch, mktSystemFilter, mktStatusFilter, mktSort, installedList, ownedReadyAssets]);

  const leftSystems = BODY_SYSTEM_DEFINITIONS.filter((s) => s.side === 'left');
  const rightSystems = BODY_SYSTEM_DEFINITIONS.filter((s) => s.side === 'right');
  const selectedSystemDef = BODY_SYSTEM_DEFINITIONS.find((s) => s.id === selectedSystem)!;
  const selectedSystemInstalled = installedBySystem[selectedSystem] || [];
  const selectedSystemOptions = selectedSystemInstalled.filter((i) => !i.isFoundationalBase);
  const selectedSystemBaseInstalled =
    targetRecord && selectedSystemDef.requiresFoundationalBase && selectedSystemDef.foundationalKey
      ? Boolean(targetRecord.characterData.cyberware[selectedSystemDef.foundationalKey]?.installed)
      : true;
  const activeCash = targetRecord?.characterData.inventory.cash ?? 0;

  const renderSystemCard = (sys: (typeof BODY_SYSTEM_DEFINITIONS)[number]) => {
    const allInSys = installedBySystem[sys.id] || [];
    const optionsInSys = allInSys.filter((i) => !i.isFoundationalBase);
    const dynamicCap = slotCapacities?.[sys.id]?.totalCapacity ?? sys.maxSlots;
    const dynamicUsed = slotCapacities?.[sys.id]?.installedCount ?? optionsInSys.length;
    const dynamicBonus = slotCapacities?.[sys.id]?.borgwareBonus ?? 0;
    const baseInstalled =
      targetRecord && sys.requiresFoundationalBase && sys.foundationalKey
        ? Boolean(targetRecord.characterData.cyberware[sys.foundationalKey]?.installed)
        : true;
    const isSelected = selectedSystem === sys.id;
    const isFull = dynamicUsed >= dynamicCap;

    return (
      <div
        key={sys.id}
        onClick={() => {
          playClickSfx();
          setSelectedSystem(sys.id);
        }}
        onMouseEnter={playHoverSfx}
        style={{
          cursor: 'pointer',
          background: isSelected
            ? 'linear-gradient(135deg, rgba(0, 240, 255, 0.14), rgba(14, 15, 24, 0.96))'
            : 'rgba(11, 12, 20, 0.92)',
          border: `1px solid ${
            isSelected
              ? 'var(--cyan)'
              : allInSys.length > 0
              ? 'var(--red-tint-border)'
              : 'rgba(255, 255, 255, 0.14)'
          }`,
          boxShadow: isSelected ? '0 0 14px rgba(0, 240, 255, 0.2)' : 'none',
          padding: '7px 9px',
          transition: 'all 0.16s ease',
          display: 'flex',
          flexDirection: 'column',
          gap: '4px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10px',
              fontWeight: 800,
              letterSpacing: '0.6px',
              color: isSelected ? 'var(--cyan)' : '#ffffff',
            }}
          >
            {sys.title}
          </span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '9.5px',
              fontWeight: 700,
              color:
                sys.requiresFoundationalBase && !baseInstalled
                  ? '#ffb700'
                  : isFull
                  ? '#ffb700'
                  : optionsInSys.length > 0
                  ? '#00ff88'
                  : 'rgba(255,255,255,0.45)',
            }}
          >
            {sys.requiresFoundationalBase && !baseInstalled
              ? 'NO BASE'
              : `${dynamicUsed}/${dynamicCap}${dynamicBonus > 0 ? ` (+${dynamicBonus})` : ''}`}
          </span>
        </div>

        {/* Option Slot Pips */}
        <div style={{ display: 'flex', gap: '3px' }}>
          {Array.from({ length: Math.min(12, dynamicCap) }, (_, idx) => {
            const occupied = idx < dynamicUsed;
            return (
              <span
                key={idx}
                style={{
                  flex: 1,
                  height: '4px',
                  background: occupied
                    ? isSelected
                      ? 'var(--cyan)'
                      : 'var(--red-bright)'
                    : 'rgba(255, 255, 255, 0.1)',
                  border: `1px solid ${
                    occupied ? (isSelected ? 'var(--cyan)' : 'var(--red-bright)') : 'rgba(255,255,255,0.2)'
                  }`,
                }}
              />
            );
          })}
        </div>

        {/* Installed Preview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {sys.requiresFoundationalBase && !baseInstalled ? (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'rgba(255, 183, 0, 0.78)' }}>
              🔒 Install Base Hardware First
            </span>
          ) : allInSys.length === 0 ? (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'rgba(255,255,255,0.38)' }}>
              [SLOTS OPEN]
            </span>
          ) : (
            optionsInSys.slice(0, 2).map((it) => (
              <div
                key={it.slotId}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '9.5px',
                  color: 'rgba(255,255,255,0.88)',
                  background: 'rgba(255,255,255,0.04)',
                  padding: '2px 5px',
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '130px' }}>
                  {it.name}
                </span>
                <span style={{ color: it.armorSp > 0 ? 'var(--cyan)' : 'var(--accent-label)', fontSize: '9px', fontWeight: 700 }}>
                  {it.armorSp > 0 ? `SP${it.armorSp}` : `-${it.humanityLoss}HL`}
                </span>
              </div>
            ))
          )}
          {sys.requiresFoundationalBase && baseInstalled && optionsInSys.length === 0 && (
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#00ff88' }}>
              ✓ BASE INSTALLED ({dynamicCap} SLOTS)
            </span>
          )}
        </div>
      </div>
    );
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
          padding: '16px 22px 18px 22px',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Top User / Crew Bar */}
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
          title="CYBERNETICS"
          subtitle={`CYBERWARE ARCHITECTURE & RIPPERDOC TERMINAL // ${activeCampaign?.name.toUpperCase() || 'NO CAMPAIGN'}`}
          characterName={targetRecord?.characterName || ''}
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
              }}
            >
              <span style={{ color: '#ffb700', fontSize: '15px' }}>💳</span>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: 900, color: '#ffb700' }}>
                  {isLoadingActiveCharacter ? '...' : `${activeCash.toLocaleString()} eb`}
                </span>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', color: 'rgba(255,255,255,0.68)' }}>
                  {targetRecord ? `[${targetRecord.characterName.toUpperCase()}]` : '[NO TARGET]'}
                </span>
              </div>
            </div>
          }
        />

        {/* Main 2-Column Layout with Sidebar */}
        <main className="cyber-page-layout">
          <CyberSidebar activeId="cybernetics" onNavigate={onNavigate} onHover={playHoverSfx} />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 }}>
            {playerAccessState.isFeatureLocked('cybernetics') ? (
              isLoadingPlayerCharacters ? (
                <div
                  style={{
                    minHeight: '320px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(10, 10, 16, 0.8)',
                    border: '1px dashed rgba(0, 240, 255, 0.35)',
                    fontFamily: 'var(--font-mono)',
                    color: '#00f0ff',
                    fontSize: '15px',
                  }}
                >
                  ⚡ VERIFYING OPERATIVE CYBERNETIC ACCESS...
                </div>
              ) : (
                <LockedFeaturePreview
                  feature="cybernetics"
                  onNavigate={onNavigate}
                  onHover={playHoverSfx}
                  onClickSfx={playClickSfx}
                />
              )
            ) : (
              <>
                <PlayerCharacterContextBar
                  onNavigate={onNavigate}
                  onActivated={refreshActiveCharacter}
                />

            {isTargetInCyberInstallDowntime && (
              <div
                style={{
                  background: 'linear-gradient(95deg, rgba(0, 240, 255, 0.14), rgba(10, 12, 22, 0.96))',
                  border: '1.5px solid #00f0ff',
                  padding: '12px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '10px',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <div>
                  <div style={{ color: '#00f0ff', fontWeight: 900, fontSize: '12.5px', letterSpacing: '1px' }}>
                    🦾 DOWNTIME: CYBERNETICS INSTALLATION MODE ACTIVE
                  </div>
                  <div style={{ color: '#d0f7ff', fontSize: '11.5px', marginTop: '2px' }}>
                    {targetRecord?.characterName} is currently installing/modifying chrome for this Downtime cycle •{' '}
                    <strong>{activeDowntimeState?.installChangesCount ?? 0}</strong> operation(s) recorded.
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {(activeDowntimeState?.installChangesCount ?? 0) === 0 && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDowntimeCyberAction('cancel')}
                      style={{
                        background: 'rgba(255, 183, 0, 0.14)',
                        border: '1px solid #ffb700',
                        color: '#ffd27d',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        padding: '7px 12px',
                        cursor: isBusy ? 'not-allowed' : 'pointer',
                      }}
                    >
                      ✕ CANCEL (0 CHANGES) &amp; RESTORE DOWNTIME
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void handleDowntimeCyberAction('finish')}
                    style={{
                      background: '#00ff88',
                      border: 'none',
                      color: '#05060a',
                      fontFamily: 'var(--font-display)',
                      fontSize: '12px',
                      fontWeight: 900,
                      padding: '8px 14px',
                      cursor: isBusy ? 'not-allowed' : 'pointer',
                      letterSpacing: '0.8px',
                    }}
                  >
                    ✓ FINISH INSTALLATION (LOCK DOWNTIME)
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('downtime')}
                    style={{
                      background: 'transparent',
                      border: '1px solid rgba(0, 240, 255, 0.5)',
                      color: '#00f0ff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      padding: '7px 11px',
                      cursor: 'pointer',
                    }}
                  >
                    ← DOWNTIME HUB
                  </button>
                </div>
              </div>
            )}

            {feedback && (
              <div
                style={{
                  padding: '10px 14px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 700,
                  background: feedback.type === 'success' ? 'rgba(0, 255, 136, 0.12)' : 'var(--red-tint-md)',
                  border: `1px solid ${feedback.type === 'success' ? '#00ff88' : 'var(--red-neon)'}`,
                  color: feedback.type === 'success' ? '#00ff88' : 'var(--accent-label)',
                }}
              >
                {feedback.type === 'success' ? '✓ ' : '⚠ '}
                {feedback.text}
              </div>
            )}

            {stateError && (
              <div
                style={{
                  padding: '10px 14px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  background: 'rgba(255, 183, 0, 0.1)',
                  border: '1px solid #ffb700',
                  color: '#ffd27d',
                }}
              >
                ⚠ DATABASE NOTICE: {stateError}
              </div>
            )}

            {/* Target Character Selector + 2 Navigation Tabs */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                background: 'rgba(12, 13, 22, 0.94)',
                border: '1px solid var(--red-tint-border)',
                padding: '10px 14px',
                fontFamily: 'var(--font-mono)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                {isGm ? (
                  <>
                    <span style={{ color: 'var(--accent-label)', fontWeight: 800, fontSize: '11.5px' }}>
                      ★ GM TARGET SUBJECT:
                    </span>
                    <select
                      value={targetRecord?.id || ''}
                      onChange={(e) => setSelectedTargetId(e.target.value)}
                      disabled={isLoadingRoster}
                      style={{
                        background: '#08090f',
                        border: '1px solid var(--cyan)',
                        color: '#fff',
                        padding: '5px 10px',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12px',
                      }}
                    >
                      {gmRoster.length === 0 && <option value="">No characters in campaign</option>}
                      {gmRoster.map((c) => (
                        <option key={c.id} value={c.id}>
                          [{c.characterType.toUpperCase()}] {c.characterName} ({(c.characterData.inventory.cash || 0).toLocaleString()} eb)
                        </option>
                      ))}
                    </select>
                  </>
                ) : targetRecord ? (
                  <span style={{ fontSize: '12px' }}>
                    <span style={{ color: '#00ff88', fontWeight: 800 }}>● ACTIVE OPERATIVE: </span>
                    <strong>{targetRecord.characterName}</strong>
                    <span style={{ color: 'rgba(255,255,255,0.6)', marginLeft: '8px' }}>
                      (EMP {targetRecord.characterData.stats.EMP} // BODY {targetRecord.characterData.stats.BODY})
                    </span>
                  </span>
                ) : (
                  <span style={{ fontSize: '12px', color: '#ffb700' }}>
                    ⚠ Select an active PC in Character Roster to manage cyberware.{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('player-characters')}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        color: 'var(--cyan)',
                        textDecoration: 'underline',
                        cursor: 'pointer',
                        fontFamily: 'var(--font-mono)',
                      }}
                    >
                      Go to Characters
                    </button>
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <HudActionButton
                  variant={activeTab === 'hud' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => {
                    playClickSfx();
                    setActiveTab('hud');
                  }}
                >
                  CYBERWARE HUD ({installedList.length})
                </HudActionButton>
                <HudActionButton
                  variant={activeTab === 'marketplace' ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => {
                    playClickSfx();
                    setActiveTab('marketplace');
                  }}
                >
                  CYBERWARE MARKETPLACE ({visibleCatalogForRole.length})
                </HudActionButton>
                {targetRecord && quickchangeEligibility?.eligible && (
                  <HudActionButton
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      playModalSfx();
                      setIsQuickchangeOpen(true);
                    }}
                  >
                    ⚡ QUICKCHANGE ({quickchangeEligibility.compatibleInstalled.length} / {quickchangeEligibility.compatibleOwnedAssets.length})
                  </HudActionButton>
                )}
                {isGm && (
                  <HudActionButton
                    variant="primary"
                    size="sm"
                    onClick={() => {
                      playModalSfx();
                      setEditingHomebrewItem(null);
                      setIsHomebrewModalOpen(true);
                    }}
                  >
                    + CREATE HOMEBREW CYBERNETIC
                  </HudActionButton>
                )}
              </div>
            </div>

            {/* Live Derived Statistics Strip */}
            {targetRecord && humanityStats && armorStats && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))',
                  gap: '8px',
                  fontFamily: 'var(--font-mono)',
                }}
              >
                <div style={{ background: 'rgba(13, 14, 24, 0.92)', border: '1px solid var(--red-tint-border)', padding: '8px 10px' }}>
                  <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>TOTAL HUMANITY</div>
                  <div style={{ fontSize: '15px', fontWeight: 900, color: humanityStats.cyberpsychosisRisk ? 'var(--accent-highlight)' : '#00f0ff' }}>
                    {humanityStats.currentHumanity} / {humanityStats.effectiveMaxHumanity}
                  </div>
                </div>
                <div style={{ background: 'rgba(13, 14, 24, 0.92)', border: '1px solid rgba(255, 255, 255, 0.14)', padding: '8px 10px' }}>
                  <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>BASE / MAX CAP</div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#fff' }}>
                    {humanityStats.baseMaxHumanity}{' '}
                    <span style={{ fontSize: '10.5px', color: 'var(--accent-label)' }}>
                      (-{humanityStats.maxHumanityReduction} cap)
                    </span>
                  </div>
                </div>
                <div style={{ background: 'rgba(13, 14, 24, 0.92)', border: '1px solid rgba(255, 255, 255, 0.14)', padding: '8px 10px' }}>
                  <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>HUMANITY LOSS</div>
                  <div style={{ fontSize: '15px', fontWeight: 900, color: 'var(--accent-label)' }}>
                    -{humanityStats.totalHumanityLoss} HL{' '}
                    <span style={{ fontSize: '10px', color: '#ffb700' }}>(-{humanityStats.empPenalty} EMP)</span>
                  </div>
                </div>
                <div style={{ background: 'rgba(13, 14, 24, 0.92)', border: '1px solid rgba(0, 240, 255, 0.3)', padding: '8px 10px' }}>
                  <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>CURRENT ARMOR (BODY/HEAD)</div>
                  <div style={{ fontSize: '15px', fontWeight: 900, color: 'var(--cyan)' }}>
                    SP {armorStats.effectiveBodySp} / {armorStats.effectiveHeadSp}
                  </div>
                </div>
                <div style={{ background: 'rgba(13, 14, 24, 0.92)', border: '1px solid rgba(255, 255, 255, 0.14)', padding: '8px 10px' }}>
                  <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>CYBERWARE ARMOR MOD</div>
                  <div style={{ fontSize: '13px', fontWeight: 800, color: armorStats.cyberwareBodySp > 0 ? '#00ff88' : 'rgba(255,255,255,0.45)' }}>
                    {armorStats.cyberwareBodySp > 0 ? `CYBER SP ${armorStats.cyberwareBodySp}` : 'NONE'}
                  </div>
                </div>
                <div style={{ background: 'rgba(13, 14, 24, 0.92)', border: '1px solid rgba(255, 255, 255, 0.14)', padding: '8px 10px' }}>
                  <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.58)' }}>OPTIONS (USED / OPEN)</div>
                  <div style={{ fontSize: '15px', fontWeight: 900, color: '#ffb700' }}>
                    {installedOptionCount} / {availableSlots} OPEN
                  </div>
                </div>
              </div>
            )}

            {/* Dynamic Socket Capacity & Active Effect Modifiers Strip */}
            {targetRecord && processedEffects && slotCapacities && (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '8px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                }}
              >
                {(['cybereyes', 'cyberarms', 'cyberlegs', ...Object.keys(slotCapacities)] as DynamicSlotTargetKey[])
                  .filter((k, i, arr) => arr.indexOf(k) === i)
                  .filter(
                    (k) =>
                      k === 'cybereyes' ||
                      k === 'cyberarms' ||
                      k === 'cyberlegs' ||
                      slotCapacities[k].borgwareBonus > 0
                  )
                  .map((k) => {
                    const c = slotCapacities[k];
                    const expanded = c.borgwareBonus > 0;
                    return (
                      <div
                        key={k}
                        style={{
                          background: expanded ? 'rgba(0, 255, 136, 0.08)' : 'rgba(14, 16, 26, 0.85)',
                          border: `1px solid ${expanded ? '#00ff88' : 'rgba(255,255,255,0.14)'}`,
                          padding: '5px 9px',
                          display: 'flex',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <strong style={{ color: expanded ? '#00ff88' : 'var(--cyan)' }}>
                          {c.label.split(' ')[0].toUpperCase()}:
                        </strong>
                        <span>
                          {c.installedCount}/{c.totalCapacity} USED
                        </span>
                        <span style={{ color: '#ffb700' }}>
                          ({c.availableSlots} OPEN{expanded ? ` // Base ${c.baseCapacity} +${c.borgwareBonus} Borgware` : ''})
                        </span>
                      </div>
                    );
                  })}

                {Object.values(processedEffects.attributeModifiers).map((m) => (
                  <div
                    key={m.key}
                    style={{
                      background: 'rgba(0, 240, 255, 0.1)',
                      border: '1px solid var(--cyan)',
                      padding: '5px 9px',
                      color: 'var(--cyan)',
                      fontWeight: 700,
                    }}
                  >
                    STAT {m.key}: {m.delta >= 0 ? `+${m.delta}` : m.delta}
                  </div>
                ))}

                {Object.values(processedEffects.secondaryModifiers).map((m) => (
                  <div
                    key={m.key}
                    style={{
                      background: 'rgba(255, 183, 0, 0.1)',
                      border: '1px solid #ffb700',
                      padding: '5px 9px',
                      color: '#ffb700',
                      fontWeight: 700,
                    }}
                  >
                    MOD {m.key.toUpperCase()}: {m.delta >= 0 ? `+${m.delta}` : m.delta}
                  </div>
                ))}
              </div>
            )}

            {/* ============================================================
                TAB 1: INSTALLED CYBERWARE HUD (12 RED COREBOOK CATEGORIES)
               ============================================================ */}
            {activeTab === 'hud' && targetRecord && humanityStats && armorStats && (
              <div className="cybernetics-hud-grid">
                {/* LEFT VERTICAL HUMANITY BAR */}
                <div
                  className="cybernetics-gauge-vertical"
                  style={{
                    background: 'rgba(10, 11, 18, 0.94)',
                    border: '1px solid var(--red-tint-border)',
                    padding: '10px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  <div style={{ fontSize: '9px', color: '#ffb700', fontWeight: 800, textAlign: 'center' }}>
                    HUM
                    <br />
                    {humanityStats.currentHumanity}
                  </div>
                  <div
                    style={{
                      width: '18px',
                      flex: 1,
                      margin: '10px 0',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(255, 183, 0, 0.45)',
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'flex-end',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        height: `${
                          humanityStats.effectiveMaxHumanity > 0
                            ? Math.min(100, Math.round((humanityStats.currentHumanity / humanityStats.effectiveMaxHumanity) * 100))
                            : 0
                        }%`,
                        background: humanityStats.cyberpsychosisRisk
                          ? 'linear-gradient(to top, var(--red-neon), var(--accent-label))'
                          : 'linear-gradient(to top, #ff9900, #ffd54f)',
                        boxShadow: '0 0 12px rgba(255, 183, 0, 0.5)',
                        transition: 'height 0.25s ease',
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '9px', color: 'rgba(255,255,255,0.65)', textAlign: 'center' }}>
                    MAX
                    <br />
                    {humanityStats.effectiveMaxHumanity}
                  </div>
                </div>

                {/* CENTER 3-SUBCOLUMN ANATOMICAL RIG (6 LEFT + HOLOGRAM + 6 RIGHT) */}
                <div className="cybernetics-anatomy-grid">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', justifyContent: 'space-between' }}>
                    {leftSystems.map(renderSystemCard)}
                  </div>

                  <div className="cybernetics-center-stage">
                    <CyberneticsAnatomyFigure
                      selectedSystem={selectedSystem}
                      onSelectSystem={(sys) => {
                        playClickSfx();
                        setSelectedSystem(sys);
                      }}
                      installedBySystem={installedBySystem}
                    />
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', justifyContent: 'space-between' }}>
                    {rightSystems.map(renderSystemCard)}
                  </div>
                </div>

                {/* RIGHT VERTICAL ARMOR BAR */}
                <div
                  className="cybernetics-gauge-vertical"
                  style={{
                    background: 'rgba(10, 11, 18, 0.94)',
                    border: '1px solid rgba(0, 240, 255, 0.4)',
                    padding: '10px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  <div style={{ fontSize: '9px', color: 'var(--cyan)', fontWeight: 800, textAlign: 'center' }}>
                    ARMOR
                    <br />
                    {armorStats.effectiveBodySp} SP
                  </div>
                  <div
                    style={{
                      width: '18px',
                      flex: 1,
                      margin: '10px 0',
                      background: 'rgba(255,255,255,0.06)',
                      border: '1px solid rgba(0, 240, 255, 0.45)',
                      position: 'relative',
                      display: 'flex',
                      alignItems: 'flex-end',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        height: `${Math.min(100, Math.round((armorStats.effectiveBodySp / 18) * 100))}%`,
                        background: 'linear-gradient(to top, #0099bb, #00f0ff)',
                        boxShadow: '0 0 12px rgba(0, 240, 255, 0.5)',
                        transition: 'height 0.25s ease',
                      }}
                    />
                  </div>
                  <div style={{ fontSize: '8.5px', color: 'rgba(255,255,255,0.65)', textAlign: 'center' }}>
                    CYB
                    <br />
                    {armorStats.cyberwareBodySp}
                  </div>
                </div>

                {/* RIGHT INSPECTOR COLUMN */}
                <div
                  className="cybernetics-inspector-col"
                  style={{
                    background: 'rgba(10, 11, 19, 0.95)',
                    border: '1px solid rgba(0, 240, 255, 0.35)',
                    padding: '12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  <div style={{ borderBottom: '1px solid rgba(255,255,255,0.12)', paddingBottom: '8px' }}>
                    <div style={{ fontSize: '9.5px', color: 'var(--cyan)', letterSpacing: '1.2px' }}>
                      MODULE INSPECTOR // {slotCapacities?.[selectedSystem]?.installedCount ?? selectedSystemOptions.length}/
                      {slotCapacities?.[selectedSystem]?.totalCapacity ?? selectedSystemDef.maxSlots} OPTION SLOTS
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '4px', gap: '8px' }}>
                      <h3 style={{ margin: 0, fontSize: '15px', color: 'var(--red-bright)' }}>
                        {selectedSystemDef.title}
                      </h3>
                      <HudActionButton
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          playModalSfx();
                          setInstallModalSystem(selectedSystem);
                        }}
                      >
                        + INSTALL
                      </HudActionButton>
                    </div>
                    <p style={{ margin: '5px 0 0', fontSize: '11px', color: 'rgba(255,255,255,0.65)' }}>
                      {selectedSystemDef.description}
                    </p>
                  </div>

                  {/* Foundational Base Status Toggle / Prompt (if applicable) */}
                  {selectedSystemDef.requiresFoundationalBase && selectedSystemDef.foundationalKey && (
                    <div
                      style={{
                        background: selectedSystemBaseInstalled ? 'rgba(0, 255, 136, 0.08)' : 'rgba(255, 183, 0, 0.08)',
                        border: `1px solid ${selectedSystemBaseInstalled ? '#00ff88' : '#ffb700'}`,
                        padding: '8px 10px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '11px',
                      }}
                    >
                      <div>
                        <div style={{ fontWeight: 800, color: selectedSystemBaseInstalled ? '#00ff88' : '#ffb700' }}>
                          {selectedSystemBaseInstalled ? '✓ FOUNDATIONAL BASE INSTALLED' : '🔒 BASE HARDWARE REQUIRED'}
                        </div>
                        <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.65)' }}>
                          {selectedSystemBaseInstalled
                            ? 'Option slots unlocked for cybernetic mounting.'
                            : 'Buy Foundational item or mark existing sheet base installed.'}
                        </div>
                      </div>
                      {!selectedSystemBaseInstalled && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleToggleFoundationalDirect(selectedSystemDef.foundationalKey!, true)
                          }
                          style={{
                            background: 'rgba(255, 183, 0, 0.2)',
                            border: '1px solid #ffb700',
                            color: '#ffb700',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '10px',
                            fontWeight: 800,
                            padding: '4px 8px',
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          ENABLE BASE
                        </button>
                      )}
                    </div>
                  )}

                  {/* Installed Implants List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '300px', overflowY: 'auto' }}>
                    {selectedSystemInstalled.length === 0 ? (
                      <div style={{ padding: '16px', textAlign: 'center', border: '1px dashed rgba(255,255,255,0.18)', fontSize: '11.5px', color: 'rgba(255,255,255,0.5)' }}>
                        No cybernetics installed in {selectedSystemDef.title}. Click <strong>+ INSTALL</strong> above.
                      </div>
                    ) : (
                      selectedSystemInstalled.map((imp) => (
                        <div
                          key={imp.slotId}
                          style={{
                            background: 'rgba(255,255,255,0.03)',
                            border: `1px solid ${imp.isFoundationalBase ? 'rgba(0, 255, 136, 0.35)' : 'var(--red-tint-strong)'}`,
                            padding: '9px 10px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '6px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                            <div>
                              <div style={{ fontWeight: 800, fontSize: '12.5px', color: '#fff' }}>
                                {imp.name}{' '}
                                {imp.isFoundationalBase && (
                                  <span style={{ color: '#00ff88', fontSize: '9.5px' }}>[FOUNDATIONAL]</span>
                                )}
                              </div>
                              <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.65)' }}>{imp.description}</div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px', flexWrap: 'wrap', gap: '6px' }}>
                            <div style={{ display: 'flex', gap: '8px' }}>
                              <span style={{ color: 'var(--accent-label)', fontWeight: 700 }}>HL -{imp.humanityLoss}</span>
                              {imp.armorSp > 0 && <span style={{ color: 'var(--cyan)', fontWeight: 700 }}>SP {imp.armorSp}</span>}
                              {imp.price > 0 && <span style={{ color: '#ffb700' }}>{imp.price.toLocaleString()} eb</span>}
                            </div>
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => {
                                  playModalSfx();
                                  setReplaceTarget(imp);
                                }}
                                style={{
                                  background: 'rgba(255, 183, 0, 0.14)',
                                  border: '1px solid #ffb700',
                                  color: '#ffb700',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  padding: '3px 8px',
                                  cursor: 'pointer',
                                }}
                              >
                                REPLACE
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  playModalSfx();
                                  setRemoveTarget(imp);
                                }}
                                style={{
                                  background: 'var(--red-tint-sm)',
                                  border: '1px solid var(--red-bright)',
                                  color: 'var(--accent-label)',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  padding: '3px 8px',
                                  cursor: 'pointer',
                                }}
                              >
                                REMOVE
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  playModalSfx();
                                  setSellTarget({
                                    kind: 'equipped',
                                    installed: imp,
                                    resolvedPrice: resolveCyberneticPrice(imp.name, imp.price),
                                  });
                                }}
                                style={{
                                  background: 'rgba(0, 255, 136, 0.12)',
                                  border: '1px solid #00ff88',
                                  color: '#00ff88',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '10px',
                                  fontWeight: 700,
                                  padding: '3px 8px',
                                  cursor: 'pointer',
                                }}
                              >
                                SELL
                              </button>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Armor Non-Stacking Notice */}
                  <div style={{ background: 'rgba(0, 240, 255, 0.06)', border: '1px solid rgba(0, 240, 255, 0.25)', padding: '7px 9px', fontSize: '10px', color: 'rgba(255,255,255,0.75)' }}>
                    <strong>ARMOR SYNC:</strong> {armorStats.nonStackingRule}
                  </div>

                  {/* Stored Cybernetics Inventory Bay */}
                  {ownedReadyAssets.length > 0 && (
                    <div style={{ borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: '8px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <div style={{ fontSize: '10px', color: '#00ff88', fontWeight: 800 }}>
                        STORED CYBERNETICS INVENTORY ({ownedReadyAssets.length})
                      </div>
                      {ownedReadyAssets.map((a) => {
                        const basePrice = resolveCyberneticPrice(a.itemName, a.unitPrice);
                        const sellRefund = computeSellValue(basePrice);
                        return (
                          <div
                            key={a.id}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: '8px',
                              fontSize: '11px',
                              background: 'rgba(0, 255, 136, 0.08)',
                              border: '1px solid rgba(0, 255, 136, 0.35)',
                              padding: '5px 8px',
                            }}
                          >
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 700, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                {a.itemName}
                              </div>
                              <div style={{ fontSize: '9.5px', color: 'rgba(255,255,255,0.65)' }}>
                                HL -{a.humanityLoss}
                                {a.armorSp > 0 ? ` // SP ${a.armorSp}` : ''}
                                {` // Sell: +${sellRefund.toLocaleString()} eb`}
                              </div>
                            </div>
                            <div style={{ display: 'flex', gap: '5px', flexShrink: 0 }}>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleInstallOwned(a, a.bodySystem)}
                                style={{
                                  background: '#00ff88',
                                  color: '#05060a',
                                  border: 'none',
                                  fontFamily: 'var(--font-mono)',
                                  fontWeight: 900,
                                  fontSize: '10px',
                                  padding: '3px 8px',
                                  cursor: 'pointer',
                                }}
                              >
                                EQUIP
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  playModalSfx();
                                  setSellTarget({
                                    kind: 'stored',
                                    asset: a,
                                    resolvedPrice: basePrice,
                                  });
                                }}
                                style={{
                                  background: 'rgba(255, 183, 0, 0.16)',
                                  border: '1px solid #ffb700',
                                  color: '#ffb700',
                                  fontFamily: 'var(--font-mono)',
                                  fontWeight: 800,
                                  fontSize: '10px',
                                  padding: '3px 8px',
                                  cursor: 'pointer',
                                }}
                              >
                                SELL
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ============================================================
                TAB 2: CYBERWARE MARKETPLACE (CYBERPUNK RED COREBOOK)
               ============================================================ */}
            {activeTab === 'marketplace' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontFamily: 'var(--font-mono)' }}>
                <div
                  style={{
                    background: 'rgba(12, 13, 22, 0.94)',
                    border: '1px solid var(--red-tint-border)',
                    padding: '12px',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                    gap: '8px',
                    alignItems: 'center',
                  }}
                >
                  <input
                    type="text"
                    value={mktSearch}
                    onChange={(e) => setMktSearch(e.target.value)}
                    placeholder="Search Cyberpunk RED cyberware..."
                    style={{ background: '#07080d', border: '1px solid var(--red-tint-border)', color: '#fff', padding: '7px 10px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                  />
                  <select
                    value={mktSystemFilter}
                    onChange={(e) => setMktSystemFilter(e.target.value as 'all' | CyberneticsBodySystem)}
                    style={{ background: '#07080d', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '7px 10px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                  >
                    <option value="all">ALL RED CATEGORIES</option>
                    {BODY_SYSTEM_DEFINITIONS.map((def) => (
                      <option key={def.id} value={def.id}>
                        {def.title}
                      </option>
                    ))}
                  </select>
                  <select
                    value={mktStatusFilter}
                    onChange={(e) => setMktStatusFilter(e.target.value as 'all' | 'installed' | 'owned' | 'available')}
                    style={{ background: '#07080d', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '7px 10px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                  >
                    <option value="all">ALL STATUS</option>
                    <option value="installed">INSTALLED ONLY</option>
                    <option value="owned">OWNED READY</option>
                    <option value="available">NOT OWNED</option>
                  </select>
                  <select
                    value={mktSort}
                    onChange={(e) => setMktSort(e.target.value as 'category' | 'price-asc' | 'price-desc' | 'name')}
                    style={{ background: '#07080d', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '7px 10px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}
                  >
                    <option value="category">SORT: CATEGORY</option>
                    <option value="price-asc">SORT: PRICE (LOW → HIGH)</option>
                    <option value="price-desc">SORT: PRICE (HIGH → LOW)</option>
                    <option value="name">SORT: NAME (A–Z)</option>
                  </select>
                  {isGm && (
                    <HudActionButton variant="secondary" size="sm" onClick={() => void handleSeedCatalog()} disabled={isSeedingCatalog}>
                      {isSeedingCatalog ? 'SYNCING...' : 'SEED RED CYBERWARE'}
                    </HudActionButton>
                  )}
                </div>
                <div
                  style={{
                    background: 'rgba(255, 183, 0, 0.08)',
                    border: '1px solid rgba(255, 183, 0, 0.35)',
                    padding: '8px 11px',
                    fontSize: '11px',
                    color: '#ffd166',
                  }}
                >
                  {isEdgerunners
                    ? 'EDGERUNNERS 2070s SUPPLY: All available campaign cyberware (including 500 eb+ clinics & high-end chrome) can be acquired directly here.'
                    : 'OPEN COUNTER LIMIT (< 500 EB): Cyberware priced at 500 eb or higher cannot be bought from the Cyberware Marketplace and is hidden here. Acquire 500 eb+ cyberware via the 24 Hour Market, a Fixer, or GM assignment — any 500 eb+ cyberware in your inventory can still be equipped or sold in the Cyberware HUD.'}
                </div>

                {inspectedMarketItem && (() => {
                  const spec = marketplaceItemToCyberneticSpec(inspectedMarketItem);
                  return (
                    <div
                      style={{
                        background: 'rgba(0, 240, 255, 0.06)',
                        border: '1.5px solid var(--cyan)',
                        padding: '14px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                        alignItems: 'center',
                      }}
                    >
                      <div style={{ flex: '1 1 320px' }}>
                        <div style={{ fontSize: '10px', color: 'var(--cyan)' }}>
                          SELECTED CYBERWARE // {spec.itemType.toUpperCase()}
                        </div>
                        <h3 style={{ margin: '2px 0 4px', fontSize: '17px', color: '#fff' }}>{inspectedMarketItem.itemName}</h3>
                        <p style={{ margin: '0 0 6px', fontSize: '12px', color: 'rgba(255,255,255,0.8)' }}>
                          {inspectedMarketItem.description}
                        </p>
                        <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                          <span>PRICE: <strong style={{ color: '#ffb700' }}>{spec.price.toLocaleString()} eb</strong></span>
                          <span>HUMANITY LOSS: <strong style={{ color: 'var(--accent-label)' }}>-{spec.humanityLoss} ({spec.humanityLossLabel})</strong></span>
                          <span>REQ: <strong>{spec.requirementText}</strong></span>
                          {spec.armorSp > 0 && <span>ARMOR: <strong style={{ color: 'var(--cyan)' }}>SP {spec.armorSp}</strong></span>}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <HudActionButton
                          variant="primary"
                          size="sm"
                          disabled={!targetRecord}
                          onClick={() => {
                            playModalSfx();
                            setPurchaseTarget(inspectedMarketItem);
                          }}
                        >
                          PURCHASE ({spec.price.toLocaleString()} EB)
                        </HudActionButton>
                        <button
                          type="button"
                          onClick={() => setInspectedMarketItem(null)}
                          style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.25)', color: '#fff', padding: '5px 10px', cursor: 'pointer' }}
                        >
                          CLOSE
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {isLoadingCatalog ? (
                  <div style={{ padding: '24px', textAlign: 'center', color: 'var(--cyan)' }}>
                    SCANNING RIPPERDOC INVENTORY...
                  </div>
                ) : filteredCatalog.length === 0 ? (
                  <div style={{ padding: '28px', textAlign: 'center', border: '1px dashed rgba(255,255,255,0.2)', color: 'rgba(255,255,255,0.65)' }}>
                    No cyberware listings match your filter.{isGm ? ' Click SEED RED CYBERWARE above to populate the Cyberpunk RED Core Rulebook catalog.' : ''}
                  </div>
                ) : (
                  <div className="cybernetics-market-grid">
                    {filteredCatalog.map((item) => {
                      const spec = marketplaceItemToCyberneticSpec(item);
                      const isHb = Boolean(item.itemData?.isHomebrew || item.itemData?.homebrew?.isHomebrew);
                      const isArchived = Boolean(item.itemData?.homebrew?.archived);
                      const isInstalled = installedList.some((i) => i.name.toLowerCase() === item.itemName.toLowerCase());
                      const isOwned = ownedReadyAssets.some((a) => a.itemName.toLowerCase() === item.itemName.toLowerCase());
                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            playClickSfx();
                            setInspectedMarketItem(item);
                          }}
                          style={{
                            cursor: 'pointer',
                            background: 'rgba(11, 12, 20, 0.94)',
                            border: `1px solid ${isInstalled ? '#00ff88' : isHb ? 'rgba(0, 240, 255, 0.5)' : 'var(--red-tint-border)'}`,
                            opacity: item.isAvailable && !isArchived ? 1 : 0.72,
                            padding: '12px',
                            display: 'flex',
                            flexDirection: 'column',
                            justifyContent: 'space-between',
                            gap: '8px',
                          }}
                        >
                          <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <ItemGraphic id={spec.graphicId || 'cyberware'} width={34} height={34} />
                                <div>
                                  <div style={{ fontSize: '9.5px', color: 'var(--cyan)', fontWeight: 700, display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    <span>{spec.itemType.toUpperCase()}</span>
                                    {isHb && <span style={{ color: '#ffb700' }}>[HOMEBREW]</span>}
                                    {!item.isAvailable && <span style={{ color: 'var(--accent-highlight)' }}>[DISABLED]</span>}
                                    {isArchived && <span style={{ color: '#999' }}>[ARCHIVED]</span>}
                                  </div>
                                  <div style={{ fontSize: '13.5px', fontWeight: 800, color: '#fff' }}>{item.itemName}</div>
                                </div>
                              </div>
                              <span style={{ color: '#ffb700', fontWeight: 900, fontSize: '13px', whiteSpace: 'nowrap' }}>
                                {item.price.toLocaleString()} eb
                              </span>
                            </div>

                            <p style={{ margin: '7px 0', fontSize: '11px', color: 'rgba(255,255,255,0.72)', lineHeight: 1.4 }}>
                              {item.description}
                            </p>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10.5px', color: 'rgba(255,255,255,0.68)' }}>
                              <span style={{ color: 'var(--accent-label)' }}>HL: -{spec.humanityLoss} ({spec.humanityLossLabel})</span>
                              {spec.armorSp > 0 && <span style={{ color: 'var(--cyan)' }}>ARMOR SP {spec.armorSp}</span>}
                              {isInstalled && <span style={{ color: '#00ff88', fontWeight: 800 }}>✓ INSTALLED</span>}
                              {!isInstalled && isOwned && <span style={{ color: '#00f0ff', fontWeight: 800 }}>★ OWNED READY</span>}
                            </div>
                            <button
                              type="button"
                              disabled={!targetRecord || !item.isAvailable}
                              onClick={(e) => {
                                e.stopPropagation();
                                playModalSfx();
                                setPurchaseTarget(item);
                              }}
                              style={{
                                width: '100%',
                                padding: '6px',
                                background: 'rgba(0, 240, 255, 0.14)',
                                border: '1px solid var(--cyan)',
                                color: 'var(--cyan)',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '10.5px',
                                fontWeight: 800,
                                cursor: targetRecord && item.isAvailable ? 'pointer' : 'not-allowed',
                              }}
                            >
                              PURCHASE ({item.price.toLocaleString()} EB)
                            </button>

                            {isGm && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.08)' }}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    playModalSfx();
                                    setEditingHomebrewItem(item);
                                    setIsHomebrewModalOpen(true);
                                  }}
                                  style={{ flex: 1, fontSize: '9.5px', padding: '3px 5px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', cursor: 'pointer' }}
                                >
                                  EDIT
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDuplicateHomebrew(item)}
                                  style={{ flex: 1, fontSize: '9.5px', padding: '3px 5px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.2)', color: 'var(--cyan)', cursor: 'pointer' }}
                                >
                                  DUP
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleToggleHomebrewAvailability(item)}
                                  style={{ flex: 1, fontSize: '9.5px', padding: '3px 5px', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.2)', color: item.isAvailable ? '#ffb700' : '#00ff88', cursor: 'pointer' }}
                                >
                                  {item.isAvailable ? 'DISABLE' : 'ENABLE'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleArchiveHomebrew(item)}
                                  style={{ fontSize: '9.5px', padding: '3px 6px', background: 'rgba(255,183,0,0.08)', border: '1px solid rgba(255,183,0,0.35)', color: '#ffb700', cursor: 'pointer' }}
                                >
                                  ARCH
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteHomebrew(item)}
                                  style={{ fontSize: '9.5px', padding: '3px 6px', background: 'var(--red-tint-sm)', border: '1px solid var(--red-tint-border)', color: 'var(--accent-label)', cursor: 'pointer' }}
                                >
                                  DEL
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
              </>
            )}
          </section>
        </main>
      </div>

      {/* Modals */}
      <CampaignCrewModal isOpen={isCrewModalOpen} onClose={() => setIsCrewModalOpen(false)} />

      {purchaseTarget && targetRecord && (
        <PurchaseCyberneticModal
          item={purchaseTarget}
          characterCash={targetRecord.characterData.inventory.cash || 0}
          characterName={targetRecord.characterName}
          isBusy={isBusy}
          onClose={() => setPurchaseTarget(null)}
          onConfirm={handleConfirmPurchase}
        />
      )}

      {installModalSystem && targetRecord && (
        <InstallCyberneticModal
          character={targetRecord.characterData}
          targetSystem={installModalSystem}
          ownedReadyAssets={ownedReadyAssets}
          marketplaceItems={visibleCatalogForRole}
          isBusy={isBusy}
          onClose={() => setInstallModalSystem(null)}
          onInstallOwned={handleInstallOwned}
          onBuyAndInstallFull={handleBuyAndInstallFull}
        />
      )}

      {replaceTarget && targetRecord && (
        <ReplaceCyberneticModal
          character={targetRecord.characterData}
          oldInstalled={replaceTarget}
          ownedReadyAssets={ownedReadyAssets}
          marketplaceItems={visibleCatalogForRole}
          isBusy={isBusy}
          onClose={() => setReplaceTarget(null)}
          onConfirmReplace={handleConfirmReplace}
        />
      )}

      {removeTarget && targetRecord && (
        <RemoveCyberneticModal
          character={targetRecord.characterData}
          installed={removeTarget}
          isBusy={isBusy}
          onClose={() => setRemoveTarget(null)}
          onConfirmRemove={handleConfirmRemove}
        />
      )}

      {sellTarget && targetRecord && (
        <SellCyberneticModal
          character={targetRecord.characterData}
          target={sellTarget}
          isBusy={isBusy}
          onClose={() => setSellTarget(null)}
          onConfirmSell={handleConfirmSell}
        />
      )}

      {isHomebrewModalOpen && isGm && (
        <HomebrewCyberneticModal
          character={targetRecord?.characterData || null}
          editingItem={editingHomebrewItem}
          isBusy={isBusy}
          onClose={() => {
            setIsHomebrewModalOpen(false);
            setEditingHomebrewItem(null);
          }}
          onSave={handleSaveHomebrew}
        />
      )}

      {isQuickchangeOpen && targetRecord && quickchangeEligibility?.eligible && (
        <CyberwareQuickchangeModal
          isOpen={isQuickchangeOpen}
          character={targetRecord.characterData}
          ownedReadyAssets={ownedReadyAssets}
          isBusy={isBusy}
          onClose={() => setIsQuickchangeOpen(false)}
          onExecuteQuickchange={async (params) => {
            if (!activeCampaign) return;
            setIsBusy(true);
            const res = await performCyberwareQuickchangeRpc({
              campaignId: activeCampaign.id,
              characterId: targetRecord.id,
              action: params.action,
              bodySystem: params.bodySystem,
              installAssetId: params.installAssetId,
              removeAssetId: params.removeAssetId,
              removeSlotId: params.removeSlotId,
              removeItemName: params.removeItemName,
              newCyberwareData: params.nextCharacter.cyberware,
              newStats: params.nextCharacter.stats,
            });
            setIsBusy(false);
            if (!res.success) {
              showToast('error', res.error || 'Quickchange operation failed.');
              return;
            }
            await syncSavedCharacter({
              ...targetRecord,
              characterData: params.nextCharacter,
            });
            await loadCyberneticsData();
            showToast('success', res.summary || params.summaryMessage);
          }}
        />
      )}
    </div>
  );
};
