import React, { useMemo, useState, useEffect } from 'react';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { ItemGraphic } from '../../ui-elements/ItemGraphic';
import { CATEGORY_COUNTS } from './inventoryData';
import { InventoryItem, ItemCategory } from '../../types/inventory';
import { CyberneticAssetRecord, InstalledCyberneticView } from '../../types/cybernetics';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { fetchCharacterCyberneticsState } from '../../../backend/campaigns/cyberneticsService';
import { extractInstalledCybernetics } from '../../utils/cyberneticsRules';
import {
  gearItemToInventoryItem,
  inventoryItemToGearItem,
} from '../../utils/characterEquipmentMapper';
import { LockedFeaturePreview } from '../../ui-elements/characters/LockedFeaturePreview';
import { PlayerCharacterContextBar } from '../../ui-elements/characters/PlayerCharacterContextBar';
import { GmEurobuckPanel } from '../../ui-elements/characters/GmEurobuckPanel';
import { GmGiveItemModal } from './GmGiveItemModal';
import { fetchAllCampaignCharactersForGm } from '../../../backend/campaigns/campaignCharacterService';
import { CampaignCharacterRecord } from '../../types/campaign';

interface InventoryManagerPageProps {
  onNavigate: (routeId: string) => void;
}

type InventoryDisplaySource = 'gear' | 'weapon' | 'ammunition' | 'cyberware' | 'armor-slot';

interface InventoryDisplayItem extends InventoryItem {
  source: InventoryDisplaySource;
  statusLabel?: string;
}

export const InventoryManagerPage: React.FC<InventoryManagerPageProps> = ({ onNavigate }) => {
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();
  const {
    activeCampaign,
    activeRole,
    activeCharacter,
    isLoadingActiveCharacter,
    isLoadingPlayerCharacters,
    activeCharacterError,
    refreshActiveCharacter,
    updateActiveCharacterData,
    playerAccessState,
    markPrepareGearVisited,
  } = useCampaign();

  useEffect(() => {
    if (activeRole === 'player' && activeCharacter) {
      markPrepareGearVisited();
    }
  }, [activeRole, activeCharacter?.id, markPrepareGearVisited]);

  const isGm = activeRole === 'gm';
  const [activeTab, setActiveTab] = useState<string>('inventory');
  const [selectedCategory, setSelectedCategory] = useState<ItemCategory>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [cash, setCash] = useState<number>(0);
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [isSavedRecently, setIsSavedRecently] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [gmActionFeedback, setGmActionFeedback] = useState<string | null>(null);
  const [cyberneticAssets, setCyberneticAssets] = useState<CyberneticAssetRecord[]>([]);
  const [cyberneticsError, setCyberneticsError] = useState<string | null>(null);
  const [isLoadingCybernetics, setIsLoadingCybernetics] = useState(false);
  const [isGiveItemModalOpen, setIsGiveItemModalOpen] = useState(false);
  const [gmCharacters, setGmCharacters] = useState<CampaignCharacterRecord[]>([]);

  // Add item form state
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<ItemCategory>('misc');
  const [newType, setNewType] = useState('Gear');
  const [newQty, setNewQty] = useState('1');
  const [newWeight, setNewWeight] = useState('0.5');
  const [newPrice, setNewPrice] = useState('50');
  const [newDesc, setNewDesc] = useState('');

  // Reset UI & sync inventory whenever activeCharacter changes
  useEffect(() => {
    setSaveError(null);
    setShowAddForm(false);
    setSearchQuery('');
    setSelectedCategory('all');
    setActiveTab('inventory');

    if (!activeCharacter) {
      setItems([]);
      setCash(0);
      setSelectedItemId('');
      return;
    }

    const mapped = activeCharacter.characterData.inventory.gear.map(gearItemToInventoryItem);
    setItems(mapped);
    setCash(activeCharacter.characterData.inventory.cash || 0);
    setSelectedItemId(mapped[0]?.id || '');
  }, [activeCharacter?.id]);

  // Keep synced if activeCharacter inventory updates externally
  useEffect(() => {
    if (!activeCharacter) return;
    const mapped = activeCharacter.characterData.inventory.gear.map(gearItemToInventoryItem);
    setItems(mapped);
    setCash(activeCharacter.characterData.inventory.cash || 0);
    setSelectedItemId((prev) =>
      mapped.some((i) => i.id === prev) ? prev : mapped[0]?.id || ''
    );
  }, [activeCharacter?.characterData.inventory]);

  useEffect(() => {
    let isCurrent = true;
    if (!activeCampaign?.id || !activeCharacter?.id) {
      setCyberneticAssets([]);
      setCyberneticsError(null);
      setIsLoadingCybernetics(false);
      return () => {
        isCurrent = false;
      };
    }

    setIsLoadingCybernetics(true);
    setCyberneticsError(null);
    void fetchCharacterCyberneticsState(activeCampaign.id, activeCharacter.id)
      .then((result) => {
        if (!isCurrent) return;
        setCyberneticAssets(result.assets);
        setCyberneticsError(result.error || null);
      })
      .catch((error: unknown) => {
        if (!isCurrent) return;
        setCyberneticAssets([]);
        setCyberneticsError(
          error instanceof Error ? error.message : 'Unable to load cybernetics inventory.'
        );
      })
      .finally(() => {
        if (isCurrent) setIsLoadingCybernetics(false);
      });

    return () => {
      isCurrent = false;
    };
  }, [activeCampaign?.id, activeCharacter?.id]);

  const reloadGmCharacters = async () => {
    if (!activeCampaign?.id || !isGm) {
      setGmCharacters([]);
      return;
    }
    const res = await fetchAllCampaignCharactersForGm(activeCampaign.id);
    if (!res.error) {
      setGmCharacters(res.characters);
    }
  };

  useEffect(() => {
    void reloadGmCharacters();
  }, [activeCampaign?.id, isGm]);

  const reloadCybernetics = async () => {
    if (!activeCampaign?.id || !activeCharacter?.id) return;
    const res = await fetchCharacterCyberneticsState(activeCampaign.id, activeCharacter.id);
    setCyberneticAssets(res.assets);
    if (res.error) setCyberneticsError(res.error);
  };

  const displayItems = useMemo<InventoryDisplayItem[]>(() => {
    const armorItemIds = new Set<string>();
    if (activeCharacter) {
      for (const slot of ['head', 'body'] as const) {
        const armor = activeCharacter.characterData.armor[slot];
        if (!armor.name || armor.name.toLowerCase() === 'none') continue;
        const matchingGear = armor.itemId
          ? activeCharacter.characterData.inventory.gear.find((gear) => gear.id === armor.itemId)
          : activeCharacter.characterData.inventory.gear.find(
              (gear) => gear.item.toLowerCase() === armor.name.toLowerCase()
            );
        if (matchingGear) armorItemIds.add(matchingGear.id);
      }
    }

    const gearItems: InventoryDisplayItem[] = items.map((item) => ({
      ...item,
      isEquipped: Boolean(item.isEquipped || armorItemIds.has(item.id)),
      statusLabel: armorItemIds.has(item.id) ? 'Armor Equipped' : undefined,
      source: 'gear',
    }));
    if (!activeCharacter) return gearItems;

    const character = activeCharacter.characterData;
    const weaponItems: InventoryDisplayItem[] = character.weapons.map((weapon) => ({
      id: `weapon:${weapon.id}`,
      name: weapon.name,
      category: 'weapons',
      type: weapon.type || 'Weapon',
      qty: 1,
      weightKg: typeof weapon.weightKg === 'number' ? weapon.weightKg : 0,
      isEquipped: weapon.status === 'Equipped',
      rarity: weapon.rarity || 'Standard',
      description: weapon.notes || '',
      specs: weapon.specs ? { ...weapon.specs } : { damage: weapon.dmg, magazine: weapon.ammo },
      mods: Array.isArray(weapon.mods) ? [...weapon.mods] : [],
      condition: typeof weapon.condition === 'number' ? weapon.condition : 100,
      iconType: 'weapon',
      source: 'weapon',
      statusLabel: weapon.status || 'Stashed',
    }));

    const ammunitionItems: InventoryDisplayItem[] = character.inventory.ammo.map((ammo) => ({
      id: `ammunition:${ammo.id}`,
      name: ammo.type,
      category: 'ammunition',
      type: 'Ammunition',
      qty: ammo.qty,
      weightKg: 0,
      description: 'Ammunition recorded in the character inventory.',
      iconType: 'ammunition',
      source: 'ammunition',
    }));

    const activeAssets = cyberneticAssets.filter((asset) => asset.status !== 'removed');
    const assetNames = new Set(activeAssets.map((asset) => asset.itemName.toLowerCase()));
    const assetItems: InventoryDisplayItem[] = activeAssets.map((asset) => {
      const description =
        typeof asset.itemSnapshot.description === 'string'
          ? asset.itemSnapshot.description
          : `Humanity Loss: ${asset.humanityLoss}.`;
      return {
        id: `cyberware-asset:${asset.id}`,
        name: asset.itemName,
        category: 'cyberware',
        type: asset.bodySystem,
        qty: 1,
        weightKg: 0,
        price: asset.unitPrice,
        isEquipped: asset.status === 'installed',
        rarity: 'Standard',
        description,
        specs: { damage: `HL ${asset.humanityLoss}` },
        iconType: 'cyberware',
        source: 'cyberware',
        statusLabel: asset.status === 'installed' ? 'Installed' : 'Owned',
      };
    });

    const installedCyberware: InstalledCyberneticView[] = extractInstalledCybernetics(character.cyberware)
      .filter((implant) => !assetNames.has(implant.name.toLowerCase()));
    const legacyCyberwareItems: InventoryDisplayItem[] = installedCyberware.map((implant) => ({
      id: `cyberware-slot:${implant.slotId}`,
      name: implant.name,
      category: 'cyberware',
      type: implant.bodySystem,
      qty: 1,
      weightKg: 0,
      price: implant.price,
      isEquipped: true,
      rarity: 'Standard',
      description: implant.description,
      specs: { damage: `HL ${implant.humanityLoss}` },
      iconType: 'cyberware',
      source: 'cyberware',
      statusLabel: 'Installed',
    }));

    const legacyArmorItems: InventoryDisplayItem[] = (['head', 'body'] as const)
      .filter((slot) => {
        const armor = character.armor[slot];
        if (!armor.name || armor.name.toLowerCase() === 'none') return false;
        return !character.inventory.gear.some(
          (gear) =>
            (armor.itemId && gear.id === armor.itemId) ||
            gear.item.toLowerCase() === armor.name.toLowerCase()
        );
      })
      .map((slot) => {
        const armor = character.armor[slot];
        return {
          id: `armor-slot:${slot}`,
          name: armor.name,
          category: 'armor',
          type: `${slot === 'head' ? 'Head' : 'Body'} Armor`,
          qty: 1,
          weightKg: 0,
          isEquipped: true,
          description: 'Equipped armor stored in the character sheet.',
          specs: { damage: `SP ${armor.sp}` },
          iconType: 'armor',
          source: 'armor-slot',
          statusLabel: 'Equipped',
        };
      });

    return [
      ...gearItems,
      ...weaponItems,
      ...ammunitionItems,
      ...assetItems,
      ...legacyCyberwareItems,
      ...legacyArmorItems,
    ];
  }, [activeCharacter, cyberneticAssets, items]);

  const persistInventory = async (
    nextItems: InventoryItem[],
    nextCash: number = activeCharacter?.characterData.inventory.cash || 0,
    showSavedToast = false
  ): Promise<boolean> => {
    if (!activeCharacter || isSaving) return false;
    setIsSaving(true);
    setSaveError(null);

    const authoritativeCash = Math.max(
      0,
      Number(activeCharacter.characterData.inventory.cash ?? nextCash ?? 0)
    );

    const updatedData = {
      ...activeCharacter.characterData,
      inventory: {
        ...activeCharacter.characterData.inventory,
        cash: authoritativeCash,
        gear: nextItems.map(inventoryItemToGearItem),
      },
    };

    try {
      const res = await updateActiveCharacterData(updatedData);
      if (!res.success) {
        setSaveError(res.error || 'Failed to save inventory changes.');
        return false;
      }
      setItems(nextItems);
      setCash(authoritativeCash);
      if (showSavedToast) {
        setIsSavedRecently(true);
        setTimeout(() => setIsSavedRecently(false), 2200);
      }
      return true;
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save inventory.');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Tab filter mapping
  const tabFilteredItems = displayItems.filter((item) => {
    if (activeTab === 'equipment') {
      return item.source === 'weapon' || item.category === 'armor' || Boolean(item.isEquipped);
    }
    if (activeTab === 'consumables') return item.category === 'consumables';
    if (activeTab === 'ammunition') return item.category === 'ammunition';
    if (activeTab === 'cyberware') return item.category === 'cyberware';
    return true;
  });

  // Search & category filtering
  const filteredItems = tabFilteredItems.filter((item) => {
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.name.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchesCategory && matchesSearch;
  });

  const selectedItem =
    filteredItems.find((item) => item.id === selectedItemId) || filteredItems[0] || null;
  const selectedSpecs = selectedItem?.specs
    ? Object.entries(selectedItem.specs).filter(([, value]) => value !== undefined && value !== '')
    : [];

  const handleDropItem = async (id: string) => {
    if (selectedItem?.source !== 'gear' || selectedItem.id !== id) return;
    playModalSfx();
    const next = items.filter((item) => item.id !== id);
    const ok = await persistInventory(next, cash);
    if (ok && selectedItemId === id) {
      setSelectedItemId(next[0]?.id || '');
    }
  };

  const handleUpdateSelectedItemField = (updates: Partial<InventoryItem>) => {
    if (!selectedItem || selectedItem.source !== 'gear') return;
    setItems((prev) =>
      prev.map((item) => (item.id === selectedItem.id ? { ...item, ...updates } : item))
    );
  };

  const handleAddItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      setSaveError('Item name is required.');
      return;
    }
    playModalSfx();
    const parsedQty = Math.max(1, parseInt(newQty, 10) || 1);
    const parsedWeight = Math.max(0, parseFloat(newWeight) || 0);
    const parsedPrice = newPrice.trim() === '' ? undefined : Math.max(0, parseInt(newPrice, 10) || 0);

    const newItem: InventoryItem = {
      id: `item_${Date.now()}`,
      name: newName.trim(),
      category: newCategory,
      type: newType.trim() || 'Gear',
      qty: parsedQty,
      weightKg: parsedWeight,
      price: parsedPrice,
      isEquipped: false,
      rarity: 'Standard',
      description: newDesc.trim(),
      mods: [],
      condition: 100,
      iconType: newCategory,
    };

    const next = [...items, newItem];
    const ok = await persistInventory(next, cash, true);
    if (ok) {
      setNewName('');
      setNewDesc('');
      setNewQty('1');
      setSelectedItemId(newItem.id);
      setShowAddForm(false);
    }
  };

  const handleSaveChanges = async () => {
    playModalSfx();
    await persistInventory(items, cash, true);
  };

  // Dynamic category counts from active character's items
  const dynamicCategoryCounts = CATEGORY_COUNTS.map((cat) => ({
    ...cat,
    count:
      cat.id === 'all'
        ? displayItems.length
        : displayItems.filter((i) => i.category === cat.id).length,
  }));

  const currentWeightNum = displayItems.reduce((acc, it) => acc + (it.weightKg || 0) * (it.qty || 1), 0);
  const currentWeight = currentWeightNum.toFixed(1);

  const weaponsCount = displayItems.filter((item) => item.category === 'weapons').length;
  const armorCount = displayItems.filter((i) => i.category === 'armor').length;
  const cyberwareCount = displayItems.filter((i) => i.category === 'cyberware').length;
  const consumablesCount = displayItems
    .filter((i) => i.category === 'consumables')
    .reduce((sum, i) => sum + (i.qty || 1), 0);

  const manageRosterRoute = activeRole === 'gm' ? 'gm-roster' : 'player-characters';
  const manageRosterLabel = activeRole === 'gm' ? 'NPCs & PLAYERS' : 'PLAYER CHARACTERS';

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

        {/* Top Header */}
        <PageTopHeader
          title="INVENTORY MANAGER"
          subtitle="GEAR // ITEMS // EQUIPMENT"
          characterName={activeCharacter?.characterName || ''}
          readOnlyName
          progress={83}
          onHover={playHoverSfx}
          actionRight={
            activeCharacter ? (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSaveChanges}
                onMouseEnter={playHoverSfx}
                style={{
                  background: isSaving
                    ? 'rgba(100, 100, 115, 0.45)'
                    : isSavedRecently
                    ? '#00cc55'
                    : 'var(--red-neon)',
                  border: '1px solid ' + (isSavedRecently ? '#00ff66' : 'var(--accent-highlight)'),
                  color: '#ffffff',
                  padding: '8px 18px',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13.5px',
                  fontWeight: 700,
                  letterSpacing: '1px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: isSaving ? 'not-allowed' : 'pointer',
                  clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))',
                  boxShadow: isSaving ? 'none' : '0 0 10px var(--red-tint-border)',
                  transition: 'all 0.2s ease',
                }}
              >
                <span>{isSaving ? '⟳' : '💾'}</span>
                <span>{isSaving ? 'SAVING...' : isSavedRecently ? 'SAVED!' : 'SAVE CHANGES'}</span>
              </button>
            ) : undefined
          }
        />

        {/* Main 2-Column Grid */}
        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="inventory"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0, maxWidth: '100%' }}>
            {/* Error Banner */}
            {(saveError || activeCharacterError || cyberneticsError) && (
              <div
                style={{
                  background: 'var(--red-tint-sm)',
                  border: '1.5px solid var(--red-neon)',
                  padding: '12px 16px',
                  color: 'var(--accent-label)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13.5px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <span>⚠ {saveError || activeCharacterError || cyberneticsError}</span>
                {saveError && (
                  <button
                    type="button"
                    onClick={() => setSaveError(null)}
                    style={{ background: 'none', border: 'none', color: 'var(--accent-label)', cursor: 'pointer', fontWeight: 800 }}
                  >
                    ✕
                  </button>
                )}
              </div>
            )}

            {playerAccessState.isFeatureLocked('inventory') ? (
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
                  ⚡ VERIFYING OPERATIVE INVENTORY ACCESS...
                </div>
              ) : (
                <LockedFeaturePreview
                  feature="inventory"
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

                {isLoadingCybernetics && activeCharacter && (
                  <div
                    role="status"
                    style={{
                      padding: '8px 12px',
                      background: 'rgba(0, 240, 255, 0.06)',
                      border: '1px solid rgba(0, 240, 255, 0.25)',
                      color: '#b7f9ff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                    }}
                  >
                    SYNCING CYBERNETIC ASSETS...
                  </div>
                )}

                {isLoadingActiveCharacter ? (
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
                    ⚡ LOADING ACTIVE CHARACTER INVENTORY...
                  </div>
                ) : !activeCharacter ? (
                  <div
                    style={{
                      minHeight: '340px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      textAlign: 'center',
                      padding: '36px 24px',
                      gap: '14px',
                      background: 'rgba(10, 10, 16, 0.88)',
                      border: '1.5px dashed var(--red-tint-border)',
                    }}
                  >
                    <div style={{ fontSize: '34px', color: 'var(--red-neon)' }}>🎒</div>
                    <h2
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '22px',
                        color: '#ffffff',
                        margin: 0,
                        letterSpacing: '1.5px',
                      }}
                    >
                      NO ACTIVE CHARACTER SELECTED
                    </h2>
                    <p
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: '17px',
                        color: '#b8b8cb',
                        maxWidth: '520px',
                        margin: 0,
                      }}
                    >
                      Select an active character above or in <strong style={{ color: '#00f0ff' }}>{manageRosterLabel}</strong> to view and manage their campaign Inventory.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        onNavigate(manageRosterRoute);
                      }}
                      onMouseEnter={playHoverSfx}
                      style={{
                        marginTop: '6px',
                        background: 'linear-gradient(135deg, var(--red-neon) 0%, #990022 100%)',
                        border: '1.5px solid var(--accent-highlight)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '14px',
                        fontWeight: 800,
                        padding: '11px 22px',
                        cursor: 'pointer',
                        letterSpacing: '1.4px',
                      }}
                    >
                      OPEN {manageRosterLabel} &rarr;
                    </button>
                  </div>
                ) : (
              <>
                {/* Active Character Banner */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    background: 'rgba(0, 255, 136, 0.08)',
                    border: '1px solid #00ff88',
                    padding: '10px 14px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <span style={{ color: '#00ff88', fontWeight: 800 }}>● SYNCED CHARACTER:</span>
                    <span style={{ color: '#ffffff', fontWeight: 800 }}>{activeCharacter.characterName}</span>
                    <span style={{ color: '#8f8fa8' }}>({activeCharacter.characterType.toUpperCase()})</span>
                    <span style={{ color: '#ffb700', fontWeight: 700 }}>• {cash.toLocaleString()} eb</span>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        onNavigate('trading');
                      }}
                      style={{
                        background: 'rgba(0, 240, 255, 0.14)',
                        border: '1px solid #00f0ff',
                        color: '#00f0ff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '12px',
                        fontWeight: 800,
                        padding: '6px 12px',
                        cursor: 'pointer',
                        letterSpacing: '1px',
                      }}
                    >
                      ⇄ TRADE WITH CREW
                    </button>
                    {isGm && (
                      <button
                        type="button"
                        onClick={() => {
                          playModalSfx();
                          setIsGiveItemModalOpen(true);
                        }}
                        style={{
                          background: 'rgba(0, 255, 136, 0.16)',
                          border: '1.5px solid #00ff88',
                          color: '#00ff88',
                          fontFamily: 'var(--font-display)',
                          fontSize: '12px',
                          fontWeight: 800,
                          padding: '6px 12px',
                          cursor: 'pointer',
                          letterSpacing: '1px',
                        }}
                      >
                        🎁 GIVE ITEM
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        setShowAddForm((v) => !v);
                      }}
                      style={{
                        background: 'var(--red-neon)',
                        border: '1px solid var(--accent-highlight)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '12px',
                        fontWeight: 800,
                        padding: '6px 12px',
                        cursor: 'pointer',
                        letterSpacing: '1px',
                      }}
                    >
                      {showAddForm ? 'CLOSE ADD FORM' : '+ ADD ITEM'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        onNavigate(manageRosterRoute);
                      }}
                      style={{
                        background: 'transparent',
                        border: '1px solid rgba(0, 240, 255, 0.5)',
                        color: '#00f0ff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12px',
                        padding: '6px 12px',
                        cursor: 'pointer',
                      }}
                    >
                      SWITCH CHARACTER
                    </button>
                  </div>
                </div>

                {gmActionFeedback && (
                  <div role="status" style={{ padding: '10px 14px', background: 'rgba(0, 255, 136, 0.1)', border: '1px solid #00ff88', color: '#8effc4', fontFamily: 'var(--font-mono)', fontSize: '12.5px' }}>
                    ✓ {gmActionFeedback}
                  </div>
                )}

                {/* Add Item Form Drawer */}
                {showAddForm && (
                  <form
                    onSubmit={handleAddItemSubmit}
                    style={{
                      background: 'rgba(12, 12, 20, 0.96)',
                      border: '1.5px solid var(--red-neon)',
                      padding: '14px 16px',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                      gap: '8px',
                      alignItems: 'end',
                    }}
                  >
                    <div>
                      <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                        ITEM NAME *
                      </label>
                      <input
                        type="text"
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="e.g. Medkit"
                        style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                        CATEGORY
                      </label>
                      <select
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value as ItemCategory)}
                        style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                      >
                        <option value="misc">Miscellaneous</option>
                        <option value="weapons">Weapons</option>
                        <option value="armor">Armor</option>
                        <option value="cyberware">Cyberware</option>
                        <option value="consumables">Consumables</option>
                        <option value="tools">Tools</option>
                        <option value="clothing">Clothing</option>
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                        TYPE
                      </label>
                      <input
                        type="text"
                        value={newType}
                        onChange={(e) => setNewType(e.target.value)}
                        style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                        QTY
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={newQty}
                        onChange={(e) => setNewQty(e.target.value)}
                        style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                        WEIGHT (kg)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        value={newWeight}
                        onChange={(e) => setNewWeight(e.target.value)}
                        style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                        PRICE (eb)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#ffb700', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                      />
                    </div>
                    <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        value={newDesc}
                        onChange={(e) => setNewDesc(e.target.value)}
                        placeholder="Item description / notes..."
                        style={{ flex: 1, minWidth: '200px', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                      />
                      <button
                        type="submit"
                        disabled={isSaving}
                        style={{
                          background: 'var(--red-neon)',
                          border: '1px solid var(--accent-highlight)',
                          color: '#ffffff',
                          fontFamily: 'var(--font-display)',
                          fontSize: '12.5px',
                          fontWeight: 800,
                          padding: '7px 16px',
                          cursor: isSaving ? 'not-allowed' : 'pointer',
                        }}
                      >
                        SAVE ITEM
                      </button>
                    </div>
                  </form>
                )}

                {/* Top Sub-Tabs */}
                <nav
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    borderBottom: '1.5px solid var(--red-border)',
                    paddingBottom: '2px',
                    overflowX: 'auto',
                  }}
                >
                  {[
                    'INVENTORY',
                    'EQUIPMENT',
                    'CONSUMABLES',
                    'AMMUNITION',
                    'CYBERWARE',
                    ...(isGm ? ['GM EUROBUCKS'] : []),
                  ].map((tab) => {
                    const isActive = activeTab === tab.toLowerCase();
                    return (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => {
                          playClickSfx();
                          setActiveTab(tab.toLowerCase());
                        }}
                        onMouseEnter={playHoverSfx}
                        style={{
                          padding: '11px 24px',
                          fontFamily: 'var(--font-display)',
                          fontSize: '14.5px',
                          fontWeight: 700,
                          letterSpacing: '1.5px',
                          cursor: 'pointer',
                          textTransform: 'uppercase',
                          color: isActive ? '#ffffff' : 'var(--red-bright)',
                          background: isActive
                            ? 'var(--red-neon)'
                            : 'linear-gradient(180deg, var(--red-tint-sm) 0%, rgba(10, 10, 15, 0.95) 100%)',
                          border: '1px solid ' + (isActive ? 'var(--accent-highlight)' : 'var(--red-tint-border)'),
                          borderBottom: 'none',
                          clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
                          boxShadow: isActive ? '0 0 16px var(--red-tint-border-strong)' : 'none',
                          transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                          outline: 'none',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {tab}
                      </button>
                    );
                  })}
                </nav>

                {activeTab === 'gm eurobucks' && isGm && activeCampaign ? (
                  <GmEurobuckPanel
                    campaignId={activeCampaign.id}
                    characters={gmCharacters.length > 0 ? gmCharacters : [activeCharacter]}
                    defaultCharacterId={activeCharacter.id}
                    onBalanceUpdated={async () => {
                      await Promise.all([refreshActiveCharacter(), reloadGmCharacters()]);
                    }}
                  />
                ) : (
                  /* Inventory Workspace: 3 Columns */
                  <div className="inventory-workstation-grid">
                    {/* Column 1: Categories Panel */}
                    <div
                      style={{
                        background: 'rgba(10, 10, 16, 0.92)',
                        border: '1px solid var(--red-border)',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                        minWidth: 0,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', borderBottom: '1px solid var(--red-tint-md)', paddingBottom: '8px', marginBottom: '4px' }}>
                        <span style={{ color: 'var(--red-neon)', fontSize: '14px' }}>✂</span>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff', letterSpacing: '1px', margin: 0 }}>
                          CATEGORIES
                        </h3>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                        {dynamicCategoryCounts.map((cat) => {
                          const isSelected = selectedCategory === cat.id;
                          return (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                playClickSfx();
                                setSelectedCategory(cat.id as ItemCategory);
                              }}
                              onMouseEnter={playHoverSfx}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                padding: '9px 12px',
                                background: isSelected ? 'var(--red-neon)' : 'var(--red-tint-xs)',
                                border: '1px solid ' + (isSelected ? 'var(--accent-highlight)' : 'var(--red-tint-md)'),
                                color: isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.85)',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '13px',
                                fontWeight: isSelected ? 700 : 500,
                                cursor: 'pointer',
                                transition: 'all 0.15s ease',
                                textAlign: 'left',
                              }}
                            >
                              <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <span>{cat.icon}</span>
                                <span>{cat.label}</span>
                              </span>
                              <span
                                style={{
                                  background: isSelected ? '#ffffff' : 'var(--red-tint-md)',
                                  color: isSelected ? 'var(--red-neon)' : 'var(--red-bright)',
                                  padding: '1px 6px',
                                  borderRadius: '2px',
                                  fontSize: '11px',
                                  fontWeight: 800,
                                }}
                              >
                                {cat.count}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Column 2: Inventory Items Table */}
                    <div
                      style={{
                        background: 'rgba(10, 10, 16, 0.92)',
                        border: '1px solid var(--red-border)',
                        padding: '14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                        clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                        minWidth: 0,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--red-tint-md)', paddingBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ color: 'var(--red-neon)', fontSize: '14px' }}>⚔</span>
                          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff', letterSpacing: '1px', margin: 0 }}>
                            INVENTORY ITEMS
                          </h3>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <div style={{ position: 'relative', flex: '1 1 160px', minWidth: 0 }}>
                          <input
                            type="text"
                            placeholder="Search items..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{
                              width: '100%',
                              background: '#07070b',
                              border: '1px solid var(--red-tint-border)',
                              color: '#ffffff',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '13px',
                              padding: '6px 10px',
                              borderRadius: '2px',
                              outline: 'none',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                        <select
                          value={selectedCategory}
                          onChange={(e) => setSelectedCategory(e.target.value as ItemCategory)}
                          style={{
                            background: '#07070b',
                            border: '1px solid var(--red-tint-border)',
                            color: '#ffffff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '12px',
                            padding: '6px 8px',
                            borderRadius: '2px',
                            outline: 'none',
                            cursor: 'pointer',
                          }}
                        >
                          <option value="all">All Items</option>
                          <option value="weapons">Weapons</option>
                          <option value="armor">Armor</option>
                          <option value="cyberware">Cyberware</option>
                          <option value="consumables">Consumables</option>
                          <option value="ammunition">Ammunition</option>
                          <option value="tools">Tools</option>
                          <option value="clothing">Clothing</option>
                          <option value="vehicles">Vehicles</option>
                          <option value="gear">General Gear</option>
                          <option value="other">Other</option>
                          <option value="misc">Miscellaneous</option>
                        </select>
                      </div>

                      <div
                        className="inventory-item-row"
                        style={{
                          padding: '6px 8px',
                          background: 'var(--red-tint-sm)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: 'var(--red-bright)',
                          borderBottom: '1px solid var(--red-border)',
                        }}
                      >
                        <span>NAME</span>
                        <span className="inventory-item-type-col">TYPE</span>
                        <span style={{ textAlign: 'center' }}>QTY</span>
                        <span style={{ textAlign: 'right' }}>WEIGHT</span>
                        <span></span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', maxHeight: '420px', overflowY: 'auto', minWidth: 0 }}>
                        {filteredItems.length === 0 ? (
                          <div
                            style={{
                              padding: '28px 16px',
                              textAlign: 'center',
                              border: '1px dashed var(--red-tint-strong)',
                              background: 'rgba(5, 5, 8, 0.6)',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '13px',
                              color: '#9b9bb5',
                            }}
                          >
                            {displayItems.length === 0
                              ? `${activeCharacter.characterName} has no inventory items yet. Click + ADD ITEM above to add gear.`
                              : 'No inventory items match the current filter.'}
                          </div>
                        ) : (
                          filteredItems.map((item) => {
                            const isSelected = selectedItem?.id === item.id;
                            return (
                              <div
                                key={item.id}
                                className="inventory-item-row"
                                onClick={() => {
                                  playClickSfx();
                                  setSelectedItemId(item.id);
                                }}
                                onMouseEnter={playHoverSfx}
                                style={{
                                  padding: '7px 8px',
                                  background: isSelected ? 'var(--red-tint-md)' : 'rgba(15, 15, 22, 0.65)',
                                  border: '1px solid ' + (isSelected ? 'var(--red-neon)' : 'var(--red-tint-md)'),
                                  cursor: 'pointer',
                                  transition: 'all 0.15s ease',
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                                  <div style={{ width: '28px', height: '22px', background: '#050508', border: '1px solid var(--red-tint-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <ItemGraphic id={item.id} style={{ width: '24px', height: '18px' }} />
                                  </div>
                                  <span style={{ fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: isSelected ? 700 : 500, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {item.name}
                                  </span>
                                </div>

                                <span className="inventory-item-type-col" style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255, 255, 255, 0.7)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {item.type}
                                </span>

                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', fontWeight: 700, color: '#ffffff', textAlign: 'center' }}>
                                  {item.qty}
                                </span>

                                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)', textAlign: 'right' }}>
                                  {item.weightKg} kg
                                </span>

                                <span style={{ color: isSelected ? 'var(--red-neon)' : 'rgba(255, 255, 255, 0.4)', textAlign: 'right', fontWeight: 'bold' }}>
                                  &gt;
                                </span>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* Column 3: Item Inspector */}
                    {selectedItem ? (
                      <div
                        style={{
                          background: 'rgba(10, 10, 16, 0.95)',
                          border: '1.5px solid var(--red-border)',
                          padding: '16px',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '12px',
                          position: 'relative',
                          boxShadow: '0 0 15px var(--red-tint-md)',
                          clipPath: 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%)',
                          minWidth: 0,
                        }}
                      >
                        {(selectedItem.isEquipped || selectedItem.statusLabel) && (
                          <div
                            style={{
                              position: 'absolute',
                              top: '12px',
                              right: '12px',
                              background: 'var(--red-neon)',
                              color: '#ffffff',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '11px',
                              fontWeight: 800,
                              padding: '3px 8px',
                              letterSpacing: '1px',
                              clipPath: 'polygon(0 0, calc(100% - 4px) 0, 100% 4px, 100% 100%, 0 100%)',
                            }}
                          >
                            {(selectedItem.statusLabel || 'EQUIPPED').toUpperCase()}
                          </div>
                        )}

                        <div
                          style={{
                            width: '100%',
                            height: '120px',
                            background: 'radial-gradient(circle at center, var(--red-tint-md) 0%, #060609 75%)',
                            border: '1px solid var(--red-tint-strong)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            overflow: 'hidden',
                          }}
                        >
                          <ItemGraphic id={selectedItem.id} style={{ width: '80%', height: '80%' }} />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <input
                            type="text"
                            value={selectedItem.name}
                            readOnly={selectedItem.source !== 'gear'}
                            onChange={(e) => handleUpdateSelectedItemField({ name: e.target.value })}
                            style={{
                              background: '#050508',
                              border: '1px solid var(--red-tint-border)',
                              color: 'var(--red-neon)',
                              fontFamily: 'var(--font-display)',
                              fontSize: '18px',
                              fontWeight: 900,
                              padding: '5px 8px',
                            }}
                          />
                          <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '6px' }}>
                            <select
                              value={selectedItem.category}
                              disabled={selectedItem.source !== 'gear'}
                              onChange={(e) => handleUpdateSelectedItemField({ category: e.target.value as ItemCategory })}
                              style={{ width: '100%', minWidth: 0, boxSizing: 'border-box', background: '#050508', border: '1px solid var(--red-tint-md)', color: '#d8d8ec', fontFamily: 'var(--font-mono)', fontSize: '11.5px', padding: '4px 6px' }}
                            >
                              <option value="weapons">Weapons</option>
                              <option value="armor">Armor</option>
                              <option value="cyberware">Cyberware</option>
                              <option value="consumables">Consumables</option>
                              <option value="ammunition">Ammunition</option>
                              <option value="tools">Tools</option>
                              <option value="clothing">Clothing</option>
                              <option value="vehicles">Vehicles</option>
                              <option value="gear">General Gear</option>
                              <option value="other">Other</option>
                              <option value="misc">Miscellaneous</option>
                            </select>
                            <input
                              type="text"
                              value={selectedItem.type}
                              readOnly={selectedItem.source !== 'gear'}
                              onChange={(e) => handleUpdateSelectedItemField({ type: e.target.value })}
                              placeholder="Type"
                              style={{ width: '100%', minWidth: 0, boxSizing: 'border-box', background: '#050508', border: '1px solid var(--red-tint-md)', color: '#d8d8ec', fontFamily: 'var(--font-mono)', fontSize: '11.5px', padding: '4px 6px' }}
                            />
                          </div>
                        </div>

                        <textarea
                          rows={3}
                          value={selectedItem.description}
                          readOnly={selectedItem.source !== 'gear'}
                          onChange={(e) => handleUpdateSelectedItemField({ description: e.target.value })}
                          placeholder="Item description / notes..."
                          style={{
                            width: '100%',
                            minWidth: 0,
                            boxSizing: 'border-box',
                            background: '#050508',
                            border: '1px solid var(--red-tint-md)',
                            color: 'rgba(255, 255, 255, 0.88)',
                            fontFamily: 'var(--font-body)',
                            fontSize: '14px',
                            lineHeight: '1.45',
                            padding: '6px 8px',
                            resize: 'vertical',
                          }}
                        />

                        {selectedSpecs.length > 0 && (
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                              gap: '8px',
                              padding: '9px',
                              background: 'rgba(5, 5, 8, 0.6)',
                              border: '1px solid rgba(0, 240, 255, 0.2)',
                            }}
                          >
                            {selectedSpecs.map(([label, value]) => (
                              <div key={label}>
                                <span style={{ display: 'block', color: '#00f0ff', fontFamily: 'var(--font-mono)', fontSize: '9px', textTransform: 'uppercase' }}>
                                  {label}
                                </span>
                                <span style={{ color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                                  {value}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {selectedItem.mods && selectedItem.mods.length > 0 && (
                          <div style={{ color: '#b8b8cb', fontFamily: 'var(--font-mono)', fontSize: '10px' }}>
                            <span style={{ color: 'var(--red-bright)' }}>MODS / FEATURES: </span>
                            {selectedItem.mods.join(' · ')}
                          </div>
                        )}

                        {/* Quantity, Weight, Price */}
                        <div className="inventory-metric-row" style={{ background: 'rgba(5, 5, 8, 0.6)', padding: '10px', border: '1px solid var(--red-tint-md)' }}>
                          <div style={{ minWidth: 0 }}>
                            <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)' }}>QTY</label>
                            <input
                              type="number"
                              min={1}
                              value={selectedItem.qty}
                              readOnly={selectedItem.source !== 'gear'}
                              onChange={(e) => handleUpdateSelectedItemField({ qty: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                              style={{ width: '100%', minWidth: 0, boxSizing: 'border-box', background: '#07070b', border: '1px solid var(--red-tint-md)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '4px 6px' }}
                            />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)' }}>WEIGHT (kg)</label>
                            <input
                              type="number"
                              step="0.1"
                              min={0}
                              value={selectedItem.weightKg}
                              readOnly={selectedItem.source !== 'gear'}
                              onChange={(e) => handleUpdateSelectedItemField({ weightKg: Math.max(0, parseFloat(e.target.value) || 0) })}
                              style={{ width: '100%', minWidth: 0, boxSizing: 'border-box', background: '#07070b', border: '1px solid var(--red-tint-md)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '4px 6px' }}
                            />
                          </div>
                          <div style={{ minWidth: 0 }}>
                            <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)' }}>PRICE (eb)</label>
                            <input
                              type="number"
                              min={0}
                              value={selectedItem.price ?? ''}
                              readOnly={selectedItem.source !== 'gear'}
                              placeholder="-"
                              onChange={(e) =>
                                handleUpdateSelectedItemField({
                                  price: e.target.value === '' ? undefined : Math.max(0, parseInt(e.target.value, 10) || 0),
                                })
                              }
                              style={{ width: '100%', minWidth: 0, boxSizing: 'border-box', background: '#07070b', border: '1px solid var(--red-tint-md)', color: '#ffb700', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '4px 6px' }}
                            />
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="inventory-action-row" style={{ marginTop: 'auto' }}>
                          {selectedItem.source === 'gear' ? (
                            <>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={handleSaveChanges}
                                onMouseEnter={playHoverSfx}
                                style={{
                                  background: 'rgba(0, 240, 255, 0.16)',
                                  border: '1.5px solid #00f0ff',
                                  color: '#00f0ff',
                                  fontFamily: 'var(--font-display)',
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  padding: '8px 8px',
                                  cursor: isSaving ? 'not-allowed' : 'pointer',
                                }}
                              >
                                SAVE
                              </button>
                              <button
                                type="button"
                                disabled={isSaving}
                                onClick={() => handleDropItem(selectedItem.id)}
                                onMouseEnter={playHoverSfx}
                                style={{
                                  background: 'var(--red-tint-sm)',
                                  border: '1px solid var(--red-tint-border)',
                                  color: 'var(--red-bright)',
                                  fontFamily: 'var(--font-display)',
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  padding: '8px 8px',
                                  cursor: isSaving ? 'not-allowed' : 'pointer',
                                }}
                              >
                                DROP
                              </button>
                            </>
                          ) : (
                            <span style={{ color: '#8f8fa8', fontFamily: 'var(--font-mono)', fontSize: '10px' }}>
                              VIEW ONLY · MANAGE THIS ITEM IN ITS SOURCE SYSTEM
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          background: 'rgba(10, 10, 16, 0.92)',
                          border: '1px dashed var(--red-tint-border)',
                          padding: '24px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '13px',
                          color: '#9b9bb5',
                          textAlign: 'center',
                        }}
                      >
                        Select an inventory item or click + ADD ITEM to add gear.
                      </div>
                    )}
                  </div>
                )}

                {/* Bottom Row: Quick Slots + Loadout Summary + Cash */}
                <div className="inventory-bottom-grid">
                  {/* Quick Slots */}
                  <div
                    style={{
                      background: 'rgba(10, 10, 16, 0.92)',
                      border: '1px solid var(--red-border)',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: 'var(--red-neon)', fontSize: '13px' }}>🎯</span>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '13px', color: '#ffffff', letterSpacing: '1px', margin: 0 }}>
                        QUICK SLOTS
                      </h3>
                    </div>

                    <div className="inventory-quickslots-grid">
                      {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
                        const item = items[slotIdx];
                        return (
                          <div
                            key={slotIdx}
                            onClick={() => item && setSelectedItemId(item.id)}
                            title={item?.name || 'Empty slot'}
                            style={{
                              height: '64px',
                              background: '#06060a',
                              border: '1px solid ' + (item ? 'var(--red-tint-border)' : 'var(--red-tint-md)'),
                              position: 'relative',
                              display: 'flex',
                              flexDirection: 'column',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: item ? 'pointer' : 'default',
                              padding: '4px',
                            }}
                          >
                            <span style={{ position: 'absolute', top: '2px', left: '4px', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-neon)', fontWeight: 800 }}>
                              {slotIdx + 1}
                            </span>
                            {item ? (
                              <>
                                <ItemGraphic id={item.id} style={{ width: '75%', height: '50%' }} />
                                <span style={{ position: 'absolute', bottom: '2px', right: '4px', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-neon)', fontWeight: 700 }}>
                                  x{item.qty}
                                </span>
                              </>
                            ) : (
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(255,255,255,0.2)' }}>EMPTY</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Loadout Summary */}
                  <div
                    style={{
                      background: 'rgba(10, 10, 16, 0.92)',
                      border: '1px solid var(--red-border)',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                      clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: 'var(--red-neon)', fontSize: '13px' }}>👤</span>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '13px', color: '#ffffff', letterSpacing: '1px', margin: 0 }}>
                        LOADOUT SUMMARY
                      </h3>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'rgba(255,255,255,0.7)' }}>🔫 Weapons</span>
                        <span style={{ color: '#ffffff', fontWeight: 700 }}>{weaponsCount}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'rgba(255,255,255,0.7)' }}>🛡️ Armor</span>
                        <span style={{ color: '#ffffff', fontWeight: 700 }}>{armorCount}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'rgba(255,255,255,0.7)' }}>🧠 Cyberware</span>
                        <span style={{ color: '#ffffff', fontWeight: 700 }}>{cyberwareCount}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'rgba(255,255,255,0.7)' }}>💊 Consumables</span>
                        <span style={{ color: '#ffffff', fontWeight: 700 }}>{consumablesCount}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid var(--red-tint-md)', paddingTop: '4px' }}>
                        <span style={{ color: 'var(--red-bright)', fontWeight: 700 }}>⚖ Total Weight</span>
                        <span style={{ color: 'var(--red-neon)', fontWeight: 800 }}>{currentWeight} kg</span>
                      </div>
                    </div>

                    <div style={{ width: '100%', height: '6px', background: '#111', border: '1px solid var(--red-border)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, (currentWeightNum / 50.0) * 100)}%`, height: '100%', background: 'var(--red-neon)' }} />
                    </div>
                  </div>

                  {/* Character Cash / Wallet */}
                  <div
                    style={{
                      background: 'rgba(10, 10, 16, 0.92)',
                      border: '1px solid var(--red-border)',
                      padding: '12px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      gap: '8px',
                      clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ color: '#ffb700', fontSize: '14px' }}>💳</span>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '13px', color: '#ffffff', letterSpacing: '1px', margin: 0 }}>
                        EURODOLLARS
                      </h3>
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '22px', fontWeight: 800, color: '#ffb700' }}>
                      {cash.toLocaleString()} eb
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#8f8fa8' }}>
                      {activeCharacter.characterData.inventory.ammo.length} Ammo entries on sheet
                    </div>
                  </div>
                </div>
                </>
              )}
              </>
            )}
          </section>
        </main>

        {/* Footer */}
        <footer
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '12px',
            marginTop: '16px',
            borderTop: '1px solid var(--red-border)',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            letterSpacing: '2px',
            color: 'var(--red-bright)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>CYBERPUNK RED</span>
            <span>//</span>
            <span>INVENTORY MANAGER</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontWeight: 700, color: '#ffffff' }}>! NIGHT CITY</span>
          </div>
        </footer>
      </div>

      {isGm && activeCampaign && (
        <GmGiveItemModal
          isOpen={isGiveItemModalOpen}
          campaignId={activeCampaign.id}
          defaultCharacterId={activeCharacter?.id}
          onClose={() => setIsGiveItemModalOpen(false)}
          onDistributed={async (msg) => {
            setGmActionFeedback(msg);
            await Promise.all([
              refreshActiveCharacter(),
              reloadCybernetics(),
              reloadGmCharacters(),
            ]);
          }}
        />
      )}
    </div>
  );
};
