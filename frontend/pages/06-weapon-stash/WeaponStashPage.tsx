import React, { useState, useEffect } from 'react';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { ItemGraphic } from '../../ui-elements/ItemGraphic';
import { WEAPON_CLASSES } from './weaponStashData';
import { PRESET_WEAPONS } from '../02-character-creator/characterRulesData';
import { StashWeapon, WeaponClass, WeaponRarity } from '../../types/inventory';
import { InventoryGearItem } from '../../types/character';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  getArmorStoppingPower,
  inferInventoryCategory,
  inferArmorSlot,
  stashWeaponToWeaponItem,
  weaponItemToStashWeapon,
} from '../../utils/characterEquipmentMapper';
import { LockedFeaturePreview } from '../../ui-elements/characters/LockedFeaturePreview';
import { PlayerCharacterContextBar } from '../../ui-elements/characters/PlayerCharacterContextBar';

interface WeaponStashPageProps {
  onNavigate: (routeId: string) => void;
}

type WeaponAttachmentSlot = 'muzzle' | 'optics' | 'underbarrel' | 'siderail' | 'magazine';

const ATTACHMENT_SLOT_META: Array<{ slot: WeaponAttachmentSlot; label: string }> = [
  { slot: 'muzzle', label: 'Muzzle' },
  { slot: 'optics', label: 'Optics' },
  { slot: 'underbarrel', label: 'Underbarrel' },
  { slot: 'siderail', label: 'Side Rail' },
  { slot: 'magazine', label: 'Magazine' },
];

const isWeaponAttachmentGearItem = (item: InventoryGearItem): boolean => {
  const typeNorm = (item.type || '').toLowerCase();
  const nameNorm = item.item.trim().toLowerCase();
  if (/attachment/.test(typeNorm)) return true;
  if (item.specs && typeof item.specs === 'object' && 'attachment' in item.specs) return true;
  return /^(airhypo bayonet|bayonet|drum magazine|extended magazine|grapple gun underbarrel|grenade launcher underbarrel|infrared nightvision scope|power rebuild|silencer|suppressor|shotgun underbarrel|smart rebuild|smartgun link|sniping scope|stun bayonet|tech rebuild)$/i.test(
    nameNorm
  ) || /\b(underbarrel|bayonet|sniping scope|nightvision scope|smartgun link|extended magazine|drum magazine|silencer|suppressor)\b/.test(
    nameNorm
  );
};

const inferAttachmentSlots = (item: InventoryGearItem): WeaponAttachmentSlot[] => {
  const specsRecord = item.specs as Record<string, unknown> | undefined;
  const explicit = String(
    specsRecord?.attachmentSlot ?? specsRecord?.slot ?? ''
  ).toLowerCase().trim();
  if (
    explicit === 'muzzle' ||
    explicit === 'optics' ||
    explicit === 'underbarrel' ||
    explicit === 'siderail' ||
    explicit === 'magazine'
  ) {
    return [explicit];
  }
  const text = `${item.item} ${item.type || ''} ${item.notes || ''}`.toLowerCase();
  if (/\b(silencer|suppressor|muzzle|compensator|flash hider)\b/.test(text)) {
    return ['muzzle'];
  }
  if (/\b(scope|optic|sight|nightvision|thermal|holo)\b/.test(text)) {
    return ['optics'];
  }
  if (/\b(magazine|mag|drum)\b/.test(text)) {
    return ['magazine'];
  }
  if (/\b(bayonet|underbarrel|grenade launcher|shotgun underbarrel|grapple gun|foregrip|bipod)\b/.test(text)) {
    return ['underbarrel'];
  }
  if (/\b(smartgun|smart rebuild|power rebuild|tech rebuild|siderail|rail|laser)\b/.test(text)) {
    return ['siderail'];
  }
  return ['muzzle', 'optics', 'underbarrel', 'siderail', 'magazine'];
};

const isWeaponEligibleForAttachments = (
  weapon: StashWeapon
): { eligible: boolean; reason?: string } => {
  if (
    weapon.weaponClass === 'melee' ||
    /\b(melee|thrown|explosive|grenade|bow|crossbow)\b/i.test(`${weapon.type} ${weapon.name}`)
  ) {
    return {
      eligible: false,
      reason: 'Melee, thrown, explosives, and bows/crossbows do not support standard firearm attachments.',
    };
  }
  return { eligible: true };
};

export const WeaponStashPage: React.FC<WeaponStashPageProps> = ({ onNavigate }) => {
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();
  const {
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

  const [activeClass, setActiveClass] = useState<WeaponClass>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [rarityFilter, setRarityFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('name');
  const [weapons, setWeapons] = useState<StashWeapon[]>([]);
  const [selectedWeaponId, setSelectedWeaponId] = useState<string>('');
  const [editingSubTab, setEditingSubTab] = useState<'attachments' | 'stats' | 'mods' | 'details'>('attachments');
  const [isSavedRecently, setIsSavedRecently] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [appliedFeedback, setAppliedFeedback] = useState<boolean>(false);

  // Add weapon form state
  const [showAddWeaponForm, setShowAddWeaponForm] = useState(false);
  const [selectedPresetId, setSelectedPresetId] = useState('');
  const [newWeaponName, setNewWeaponName] = useState('');
  const [newWeaponClass, setNewWeaponClass] = useState<WeaponClass>('pistol');
  const [newWeaponDmg, setNewWeaponDmg] = useState('3D6');
  const [newWeaponAmmo, setNewWeaponAmmo] = useState('12');
  const [newWeaponWeight, setNewWeaponWeight] = useState('1.5');
  const [newWeaponRarity, setNewWeaponRarity] = useState<WeaponRarity>('Standard');
  const [newWeaponNotes, setNewWeaponNotes] = useState('');

  // Reset UI filters & sync weapons whenever activeCharacter changes
  useEffect(() => {
    setSaveError(null);
    setShowAddWeaponForm(false);
    setSearchQuery('');
    setActiveClass('all');
    setRarityFilter('all');

    if (!activeCharacter) {
      setWeapons([]);
      setSelectedWeaponId('');
      return;
    }

    const mapped = activeCharacter.characterData.weapons.map(weaponItemToStashWeapon);
    setWeapons(mapped);
    setSelectedWeaponId(mapped[0]?.id || '');
  }, [activeCharacter?.id]);

  // Keep weapons synced if activeCharacter data updates externally (e.g. from Character Creator)
  useEffect(() => {
    if (!activeCharacter) return;
    const mapped = activeCharacter.characterData.weapons.map(weaponItemToStashWeapon);
    setWeapons(mapped);
    setSelectedWeaponId((prev) =>
      mapped.some((w) => w.id === prev) ? prev : mapped[0]?.id || ''
    );
  }, [activeCharacter?.characterData.weapons]);

  const selectedWeapon = weapons.find((w) => w.id === selectedWeaponId) || weapons[0] || null;

  const persistWeapons = async (nextWeapons: StashWeapon[], showToastFlag = false): Promise<boolean> => {
    if (!activeCharacter || isSaving) return false;
    setIsSaving(true);
    setSaveError(null);

    const updatedCharacterData = {
      ...activeCharacter.characterData,
      weapons: nextWeapons.map(stashWeaponToWeaponItem),
    };

    try {
      const res = await updateActiveCharacterData(updatedCharacterData);
      if (!res.success) {
        setSaveError(res.error || 'Failed to save weapons to active character.');
        return false;
      }
      setWeapons(nextWeapons);
      if (showToastFlag) {
        setIsSavedRecently(true);
        setTimeout(() => setIsSavedRecently(false), 2200);
      }
      return true;
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Failed to save weapons.');
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  // Filtering & Sorting
  const filteredWeapons = weapons
    .filter((w) => {
      const matchesClass = activeClass === 'all' || w.weaponClass === activeClass;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.type.toLowerCase().includes(q);
      const matchesRarity =
        rarityFilter === 'all' || w.rarity.toLowerCase() === rarityFilter.toLowerCase();
      return matchesClass && matchesSearch && matchesRarity;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'damage') return (b.damage || '').localeCompare(a.damage || '');
      if (sortBy === 'weight') return b.weightKg - a.weightKg;
      return 0;
    });

  const handleToggleEquip = async (id: string) => {
    playClickSfx();
    const next = weapons.map((w) =>
      w.id === id ? { ...w, status: (w.status === 'Equipped' ? 'Stashed' : 'Equipped') as 'Equipped' | 'Stashed' } : w
    );
    await persistWeapons(next);
  };

  const handleUpdateSelectedWeaponField = (updates: Partial<StashWeapon>) => {
    if (!selectedWeapon) return;
    setWeapons((prev) =>
      prev.map((w) => (w.id === selectedWeapon.id ? { ...w, ...updates } : w))
    );
  };

  const handleRemoveWeapon = async (weaponId: string) => {
    playModalSfx();
    const next = weapons.filter((w) => w.id !== weaponId);
    const ok = await persistWeapons(next);
    if (ok && selectedWeaponId === weaponId) {
      setSelectedWeaponId(next[0]?.id || '');
    }
  };

  const handleAddPresetWeapon = async () => {
    const preset = PRESET_WEAPONS.find((p) => p.id === selectedPresetId);
    if (!preset) return;
    playModalSfx();
    const newStash = weaponItemToStashWeapon({
      ...preset,
      id: `${preset.id}_${Date.now()}`,
    });
    const next = [...weapons, newStash];
    const ok = await persistWeapons(next, true);
    if (ok) {
      setSelectedPresetId('');
      setSelectedWeaponId(newStash.id);
      setShowAddWeaponForm(false);
    }
  };

  const handleAddCustomWeapon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWeaponName.trim()) {
      setSaveError('Weapon name is required.');
      return;
    }
    playModalSfx();
    const parsedWeight = Math.max(0, parseFloat(newWeaponWeight) || 1.0);
    const classLabel = WEAPON_CLASSES.find((c) => c.id === newWeaponClass)?.label || 'Weapon';
    const newStash: StashWeapon = {
      id: `wpn_${Date.now()}`,
      name: newWeaponName.trim(),
      type: classLabel,
      weaponClass: newWeaponClass,
      damage: newWeaponDmg.trim() || '3D6',
      ammo: newWeaponAmmo.trim() || '12',
      weightKg: parsedWeight,
      status: 'Equipped',
      rarity: newWeaponRarity,
      description: newWeaponNotes.trim() || 'Custom campaign firearm.',
      specs: {
        damage: newWeaponDmg.trim() || '3D6',
        range: 'Medium',
        rof: '2',
        magazine: newWeaponAmmo.trim() || '12',
        weight: `${parsedWeight} kg`,
      },
      mods: [],
      attachments: {},
      condition: 100,
    };

    const next = [...weapons, newStash];
    const ok = await persistWeapons(next, true);
    if (ok) {
      setNewWeaponName('');
      setNewWeaponNotes('');
      setSelectedWeaponId(newStash.id);
      setShowAddWeaponForm(false);
    }
  };

  const handleApplyChanges = async () => {
    playModalSfx();
    const ok = await persistWeapons(weapons);
    if (ok) {
      setAppliedFeedback(true);
      setTimeout(() => setAppliedFeedback(false), 2000);
    }
  };

  const handleSaveChanges = async () => {
    playModalSfx();
    await persistWeapons(weapons, true);
  };

  const ownedArmor = activeCharacter?.characterData.inventory.gear.filter(
    (item) => inferInventoryCategory(item) === 'armor'
  ) ?? [];
  const getCurrentArmorItemId = (slot: 'head' | 'body'): string => {
    const armor = activeCharacter?.characterData.armor[slot];
    if (!armor) return '';
    const record = ownedArmor.find(
      (item) =>
        (armor.itemId ? item.id === armor.itemId : item.item.toLowerCase() === armor.name.toLowerCase()) &&
        inferArmorSlot(item) === slot
    );
    if (record) return record.id;
    return armor.name && armor.name.toLowerCase() !== 'none' ? '__existing_armor__' : '';
  };

  const handleEquipArmor = async (slot: 'head' | 'body', itemId: string) => {
    if (!activeCharacter || isSaving) return;
    const selected = itemId
      ? ownedArmor.find((item) => item.id === itemId && inferArmorSlot(item) === slot)
      : undefined;
    if (itemId && !selected) {
      setSaveError('Choose an owned armor item for the selected slot.');
      return;
    }

    const currentArmor = activeCharacter.characterData.armor[slot];
    const nextGear: InventoryGearItem[] = activeCharacter.characterData.inventory.gear.map((item) => {
      const isCurrentItem = currentArmor.itemId
        ? item.id === currentArmor.itemId
        : item.item.toLowerCase() === currentArmor.name.toLowerCase();
      if (selected?.id === item.id) {
        return { ...item, isEquipped: true, armorSlot: slot };
      }
      if (isCurrentItem || item.armorSlot === slot) {
        return { ...item, isEquipped: false, armorSlot: undefined };
      }
      return item;
    });

    const nextArmorItem = selected
      ? {
          name: selected.item,
          sp: getArmorStoppingPower(selected) ?? 0,
          penalty:
            selected.armorPenalty ??
            (currentArmor.itemId === selected.id ? currentArmor.penalty : 0),
          itemId: selected.id,
        }
      : { name: 'None', sp: 0, penalty: 0 };

    setIsSaving(true);
    setSaveError(null);
    try {
      const updatedCharacterData = {
        ...activeCharacter.characterData,
        armor: {
          ...activeCharacter.characterData.armor,
          [slot]: nextArmorItem,
        },
        inventory: {
          ...activeCharacter.characterData.inventory,
          gear: nextGear,
        },
      };
      const result = await updateActiveCharacterData(updatedCharacterData);
      if (!result.success) {
        setSaveError(result.error || 'Failed to save armor loadout.');
        return;
      }
      setIsSavedRecently(true);
      setTimeout(() => setIsSavedRecently(false), 2200);
    } catch (error: unknown) {
      setSaveError(error instanceof Error ? error.message : 'Failed to save armor loadout.');
    } finally {
      setIsSaving(false);
    }
  };

  const ownedAttachments =
    activeCharacter?.characterData.inventory.gear.filter(isWeaponAttachmentGearItem) ?? [];

  const getAttachmentCounts = (
    attachmentName: string,
    targetWeaponId: string,
    targetSlot: WeaponAttachmentSlot
  ) => {
    const targetLower = attachmentName.trim().toLowerCase();
    const totalOwned = ownedAttachments.reduce(
      (sum, item) =>
        item.item.trim().toLowerCase() === targetLower
          ? sum + Math.max(1, item.qty || 1)
          : sum,
      0
    );
    let usedElsewhere = 0;
    for (const weapon of weapons) {
      for (const { slot } of ATTACHMENT_SLOT_META) {
        if (weapon.id === targetWeaponId && slot === targetSlot) continue;
        const mounted = weapon.attachments?.[slot];
        if (mounted && mounted.trim().toLowerCase() === targetLower) {
          usedElsewhere += 1;
        }
      }
    }
    return {
      totalOwned,
      usedElsewhere,
      available: Math.max(0, totalOwned - usedElsewhere),
    };
  };

  const handleEquipWeaponAttachment = async (
    slot: WeaponAttachmentSlot,
    attachmentName: string
  ) => {
    if (!selectedWeapon || isSaving) return;
    const eligibility = isWeaponEligibleForAttachments(selectedWeapon);
    if (attachmentName && !eligibility.eligible) {
      setSaveError(eligibility.reason || 'Selected weapon cannot mount firearm attachments.');
      return;
    }
    if (attachmentName) {
      const counts = getAttachmentCounts(attachmentName, selectedWeapon.id, slot);
      const alreadyInThisSlot =
        selectedWeapon.attachments?.[slot]?.trim().toLowerCase() ===
        attachmentName.trim().toLowerCase();
      if (!alreadyInThisSlot && counts.available <= 0) {
        setSaveError(`All owned copies of "${attachmentName}" are already mounted on other weapons.`);
        return;
      }
    }

    playClickSfx();
    const nextWeapons = weapons.map((weapon) => {
      if (weapon.id !== selectedWeapon.id) return weapon;
      const nextAttachments = { ...(weapon.attachments || {}) };
      if (attachmentName) {
        nextAttachments[slot] = attachmentName;
      } else {
        delete nextAttachments[slot];
      }
      return {
        ...weapon,
        attachments: nextAttachments,
      };
    });

    await persistWeapons(nextWeapons, true);
  };

  const totalWeightKg = weapons.reduce((acc, w) => acc + (w.weightKg || 0), 0);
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
          title="WEAPON STASH"
          subtitle="MANAGE // CUSTOMIZE // ARM YOURSELF"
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

        {/* 2-Column Grid: Left Sidebar + Center Workstation */}
        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="weapons"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Error Banner */}
            {(saveError || activeCharacterError) && (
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
                <span>⚠ {saveError || activeCharacterError}</span>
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

            {playerAccessState.isFeatureLocked('weapons') ? (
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
                  ⚡ VERIFYING OPERATIVE ARSENAL ACCESS...
                </div>
              ) : (
                <LockedFeaturePreview
                  feature="weapons"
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
                    ⚡ LOADING ACTIVE CHARACTER WEAPON STASH...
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
                    <div style={{ fontSize: '34px', color: 'var(--red-neon)' }}>⚔</div>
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
                      Select an active character above or in <strong style={{ color: '#00f0ff' }}>{manageRosterLabel}</strong> to view, equip, and customize their campaign Weapon Stash.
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
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        setShowAddWeaponForm((v) => !v);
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
                      {showAddWeaponForm ? 'CLOSE ADD FORM' : '+ ADD WEAPON'}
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

                {/* Add Weapon Drawer */}
                {showAddWeaponForm && (
                  <div
                    style={{
                      background: 'rgba(12, 12, 20, 0.96)',
                      border: '1.5px solid var(--red-neon)',
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff', fontWeight: 800 }}>
                        ADD WEAPON TO {activeCharacter.characterName.toUpperCase()}
                      </span>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <select
                          value={selectedPresetId}
                          onChange={(e) => setSelectedPresetId(e.target.value)}
                          style={{
                            background: '#050508',
                            border: '1px solid var(--red-tint-border)',
                            color: '#ffffff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '12px',
                            padding: '6px 8px',
                          }}
                        >
                          <option value="">Quick Add Preset...</option>
                          {PRESET_WEAPONS.map((pw) => (
                            <option key={pw.id} value={pw.id}>
                              {pw.name} ({pw.dmg})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          disabled={!selectedPresetId || isSaving}
                          onClick={handleAddPresetWeapon}
                          style={{
                            background: 'rgba(0, 240, 255, 0.16)',
                            border: '1px solid #00f0ff',
                            color: '#00f0ff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '12px',
                            fontWeight: 700,
                            padding: '6px 12px',
                            cursor: !selectedPresetId || isSaving ? 'not-allowed' : 'pointer',
                          }}
                        >
                          + ADD PRESET
                        </button>
                      </div>
                    </div>

                    <form
                      onSubmit={handleAddCustomWeapon}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                        gap: '8px',
                        alignItems: 'end',
                      }}
                    >
                      <div>
                        <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                          NAME *
                        </label>
                        <input
                          type="text"
                          value={newWeaponName}
                          onChange={(e) => setNewWeaponName(e.target.value)}
                          placeholder="e.g. Heavy Pistol"
                          style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                          CLASS
                        </label>
                        <select
                          value={newWeaponClass}
                          onChange={(e) => setNewWeaponClass(e.target.value as WeaponClass)}
                          style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                        >
                          {WEAPON_CLASSES.filter((c) => c.id !== 'all').map((c) => (
                            <option key={c.id} value={c.id}>{c.label}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                          DAMAGE
                        </label>
                        <input
                          type="text"
                          value={newWeaponDmg}
                          onChange={(e) => setNewWeaponDmg(e.target.value)}
                          style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                          AMMO
                        </label>
                        <input
                          type="text"
                          value={newWeaponAmmo}
                          onChange={(e) => setNewWeaponAmmo(e.target.value)}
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
                          value={newWeaponWeight}
                          onChange={(e) => setNewWeaponWeight(e.target.value)}
                          style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                        />
                      </div>
                      <div>
                        <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px' }}>
                          RARITY
                        </label>
                        <select
                          value={newWeaponRarity}
                          onChange={(e) => setNewWeaponRarity(e.target.value as WeaponRarity)}
                          style={{ width: '100%', background: '#050508', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12.5px', padding: '6px 8px' }}
                        >
                          <option value="Common">Common</option>
                          <option value="Standard">Standard</option>
                          <option value="Rare">Rare</option>
                          <option value="Iconic">Iconic</option>
                          <option value="Legendary">Legendary</option>
                        </select>
                      </div>
                      <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          value={newWeaponNotes}
                          onChange={(e) => setNewWeaponNotes(e.target.value)}
                          placeholder="Notes / description (optional)"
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
                          + ADD CUSTOM WEAPON
                        </button>
                      </div>
                    </form>
                  </div>
                )}

                {/* Top Weapon Class Tabs */}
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
                  {WEAPON_CLASSES.map((wc) => {
                    const isActive = activeClass === wc.id;
                    return (
                      <button
                        key={wc.id}
                        type="button"
                        onClick={() => {
                          playClickSfx();
                          setActiveClass(wc.id);
                        }}
                        onMouseEnter={playHoverSfx}
                        style={{
                          padding: '10px 18px',
                          fontFamily: 'var(--font-display)',
                          fontSize: '13px',
                          fontWeight: 700,
                          letterSpacing: '1.2px',
                          cursor: 'pointer',
                          textTransform: 'uppercase',
                          color: isActive ? '#ffffff' : 'var(--red-bright)',
                          background: isActive
                            ? 'var(--red-neon)'
                            : 'linear-gradient(180deg, var(--red-tint-sm) 0%, rgba(10, 10, 15, 0.95) 100%)',
                          border: '1px solid ' + (isActive ? 'var(--accent-highlight)' : 'var(--red-tint-border)'),
                          borderBottom: 'none',
                          clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                          boxShadow: isActive ? '0 0 16px var(--red-tint-border-strong)' : 'none',
                          transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                          outline: 'none',
                          whiteSpace: 'nowrap',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <span>{wc.icon}</span>
                        <span>{wc.label}</span>
                      </button>
                    );
                  })}
                </nav>

                <section
                  aria-label="Armor loadout"
                  style={{
                    background: 'rgba(10, 10, 16, 0.92)',
                    border: '1px solid var(--red-border)',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div>
                    <h2 style={{ margin: 0, color: '#fff', fontFamily: 'var(--font-display)', fontSize: '15px', letterSpacing: '1px' }}>
                      ARMOR LOADOUT
                    </h2>
                    <p style={{ margin: '4px 0 0', color: '#a8a8c2', fontFamily: 'var(--font-body)', fontSize: '13px' }}>
                      Equip only armor already owned by {activeCharacter.characterName}. Body and head armor are managed independently.
                    </p>
                  </div>
                  <div className="armor-loadout-grid">
                    {(['body', 'head'] as const).map((slot) => {
                      const equipped = activeCharacter.characterData.armor[slot];
                      const slotItems = ownedArmor.filter((item) => inferArmorSlot(item) === slot);
                      const equippedRecord = ownedArmor.find(
                        (item) =>
                          (equipped.itemId ? item.id === equipped.itemId : item.item.toLowerCase() === equipped.name.toLowerCase()) &&
                          inferArmorSlot(item) === slot
                      );
                      const currentItemValue = getCurrentArmorItemId(slot);
                      const displayedSp = equippedRecord
                        ? getArmorStoppingPower(equippedRecord) ?? 'not recorded'
                        : equipped.sp;
                      const displayedPenalty = equippedRecord
                        ? equippedRecord.armorPenalty ?? 'not recorded'
                        : equipped.penalty;
                      return (
                        <label
                          key={slot}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                            padding: '12px',
                            background: '#07070b',
                            border: '1px solid var(--red-tint-strong)',
                            color: '#d8d8ec',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                          }}
                        >
                          <span style={{ color: 'var(--red-bright)', fontWeight: 800, letterSpacing: '1px' }}>
                            {slot.toUpperCase()} ARMOR
                          </span>
                          <span>
                            {equipped.name || 'None'} · SP {displayedSp} · Penalty {displayedPenalty}
                          </span>
                          <select
                            aria-label={`Select ${slot} armor`}
                            value={currentItemValue}
                            disabled={isSaving}
                            onChange={(event) => {
                              playClickSfx();
                              void handleEquipArmor(slot, event.target.value);
                            }}
                            style={{
                              width: '100%',
                              background: '#050508',
                              border: '1px solid var(--red-tint-border)',
                              color: '#fff',
                              padding: '8px',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '12px',
                            }}
                          >
                            <option value="">Unequipped</option>
                            {currentItemValue === '__existing_armor__' && (
                              <option value="__existing_armor__" disabled>
                                {equipped.name} (existing sheet item)
                              </option>
                            )}
                            {slotItems.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.item} (SP {getArmorStoppingPower(item) ?? 'not recorded'})
                              </option>
                            ))}
                          </select>
                          {slotItems.length === 0 && (
                            <span style={{ color: '#8f8fa8' }}>No owned armor for this slot.</span>
                          )}
                        </label>
                      );
                    })}
                  </div>
                </section>

                {/* Stash Content Area */}
                <div className="weapons-workstation-grid">
                  {/* Left Column: Table & Filters */}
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
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        placeholder="Search weapons..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        style={{
                          flex: 1,
                          minWidth: '130px',
                          background: '#07070b',
                          border: '1px solid var(--red-tint-border)',
                          color: '#ffffff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '13px',
                          padding: '6px 10px',
                          borderRadius: '2px',
                          outline: 'none',
                        }}
                      />
                      <select
                        value={activeClass}
                        onChange={(e) => setActiveClass(e.target.value as WeaponClass)}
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
                        <option value="all">All Types</option>
                        <option value="pistol">Pistol</option>
                        <option value="smg">SMG</option>
                        <option value="assault_rifle">Assault Rifle</option>
                        <option value="shotgun">Shotgun</option>
                        <option value="sniper">Sniper</option>
                        <option value="melee">Melee</option>
                        <option value="heavy">Heavy</option>
                      </select>
                      <select
                        value={rarityFilter}
                        onChange={(e) => setRarityFilter(e.target.value)}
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
                        <option value="all">All Rarities</option>
                        <option value="common">Common</option>
                        <option value="standard">Standard</option>
                        <option value="rare">Rare</option>
                        <option value="iconic">Iconic</option>
                      </select>
                      <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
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
                        <option value="name">Sort by: Name</option>
                        <option value="damage">Sort by: Damage</option>
                        <option value="weight">Sort by: Weight</option>
                      </select>
                    </div>

                    {/* Stash Table Header */}
                    <div
                      className="cyber-weapon-row-grid"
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
                      <span className="weapon-col-desktop-only">TYPE</span>
                      <span className="weapon-col-desktop-only" style={{ textAlign: 'center' }}>DAMAGE</span>
                      <span className="weapon-col-desktop-only" style={{ textAlign: 'center' }}>AMMO</span>
                      <span className="weapon-col-desktop-only" style={{ textAlign: 'right' }}>WEIGHT</span>
                      <span className="weapon-col-desktop-only" style={{ textAlign: 'center' }}>STATUS</span>
                      <span style={{ textAlign: 'center' }}>ACTION</span>
                    </div>

                    {/* Stash Table Rows */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '460px', overflowY: 'auto' }}>
                      {filteredWeapons.length === 0 ? (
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
                          {weapons.length === 0
                            ? `${activeCharacter.characterName} currently has no weapons. Click + ADD WEAPON above to equip one.`
                            : 'No weapons match the current filters.'}
                        </div>
                      ) : (
                        filteredWeapons.map((w) => {
                          const isSelected = selectedWeapon?.id === w.id;
                          const isEquipped = w.status === 'Equipped';
                          return (
                            <div
                              key={w.id}
                              className="cyber-weapon-row-grid"
                              onClick={() => {
                                playClickSfx();
                                setSelectedWeaponId(w.id);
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
                                  <ItemGraphic id={w.id} style={{ width: '24px', height: '18px' }} />
                                </div>
                                <div style={{ minWidth: 0, flex: 1 }}>
                                  <span style={{ display: 'block', fontFamily: 'var(--font-body)', fontSize: '13px', fontWeight: isSelected ? 700 : 500, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                    {w.name}
                                  </span>
                                  <div className="weapon-col-mobile-subline">
                                    <span>{w.type}</span>
                                    <span style={{ color: 'var(--accent-highlight)', fontWeight: 700 }}>{w.damage}</span>
                                    <span>{w.ammo}</span>
                                    <span style={{ color: isEquipped ? '#00ff66' : '#8f8fa8' }}>
                                      {isEquipped ? 'Equipped' : 'Stashed'}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <span className="weapon-col-desktop-only" style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255, 255, 255, 0.7)' }}>
                                {w.type}
                              </span>

                              <span className="weapon-col-desktop-only" style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: 'var(--accent-highlight)', fontWeight: 700, textAlign: 'center' }}>
                                {w.damage}
                              </span>

                              <span className="weapon-col-desktop-only" style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#ffffff', textAlign: 'center' }}>
                                {w.ammo}
                              </span>

                              <span className="weapon-col-desktop-only" style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)', textAlign: 'right' }}>
                                {w.weightKg} kg
                              </span>

                              <div className="weapon-col-desktop-only" style={{ textAlign: 'center' }}>
                                {isEquipped ? (
                                  <span style={{ background: 'rgba(0, 204, 85, 0.2)', border: '1px solid #00cc55', color: '#00ff66', fontSize: '10px', fontWeight: 700, padding: '2px 6px', borderRadius: '2px' }}>
                                    Equipped
                                  </span>
                                ) : (
                                  <span style={{ color: 'rgba(255, 255, 255, 0.35)', fontSize: '12px' }}>Stashed</span>
                                )}
                              </div>

                              <div style={{ display: 'flex', justifyContent: 'center', gap: '4px' }}>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    playClickSfx();
                                    setSelectedWeaponId(w.id);
                                  }}
                                  style={{
                                    background: isSelected ? 'var(--red-neon)' : 'var(--red-tint-sm)',
                                    border: '1px solid var(--red-tint-border)',
                                    color: '#ffffff',
                                    fontFamily: 'var(--font-mono)',
                                    fontSize: '10.5px',
                                    fontWeight: 700,
                                    padding: '2px 6px',
                                    cursor: 'pointer',
                                  }}
                                >
                                  EDIT
                                </button>
                                <button
                                  type="button"
                                  disabled={isSaving}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRemoveWeapon(w.id);
                                  }}
                                  title="Remove weapon from character"
                                  style={{
                                    background: 'var(--red-tint-sm)',
                                    border: '1px solid var(--red-tint-border)',
                                    color: 'var(--accent-label)',
                                    fontFamily: 'var(--font-mono)',
                                    fontSize: '10.5px',
                                    fontWeight: 700,
                                    padding: '2px 6px',
                                    cursor: isSaving ? 'not-allowed' : 'pointer',
                                  }}
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Right Column: EDIT WEAPON Customization Studio */}
                  {selectedWeapon ? (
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
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--red-tint-strong)', paddingBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ color: 'var(--red-neon)', fontSize: '15px' }}>🔧</span>
                          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 800, color: '#ffffff', letterSpacing: '1.5px', margin: 0 }}>
                            EDIT WEAPON
                          </h2>
                        </div>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleRemoveWeapon(selectedWeapon.id)}
                          style={{
                            background: 'var(--red-tint-sm)',
                            border: '1px solid var(--red-tint-border)',
                            color: 'var(--accent-label)',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '4px 8px',
                            cursor: isSaving ? 'not-allowed' : 'pointer',
                          }}
                        >
                          🗑 REMOVE
                        </button>
                      </div>

                      {/* Weapon Preview & Editable Identity */}
                      <div className="cyber-weapon-detail-split">
                        <div
                          style={{
                            height: '86px',
                            background: 'radial-gradient(circle at center, var(--red-tint-md) 0%, #060609 80%)',
                            border: '1px solid var(--red-tint-border)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '6px',
                          }}
                        >
                          <ItemGraphic id={selectedWeapon.id} style={{ width: '90%', height: '90%' }} />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                          <input
                            type="text"
                            value={selectedWeapon.name}
                            onChange={(e) => handleUpdateSelectedWeaponField({ name: e.target.value })}
                            style={{
                              background: '#050508',
                              border: '1px solid var(--red-tint-border)',
                              color: 'var(--red-neon)',
                              fontFamily: 'var(--font-display)',
                              fontSize: '17px',
                              fontWeight: 900,
                              padding: '4px 8px',
                            }}
                          />
                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
                            <input
                              type="text"
                              value={selectedWeapon.type}
                              onChange={(e) => handleUpdateSelectedWeaponField({ type: e.target.value })}
                              placeholder="Type"
                              style={{ background: '#050508', border: '1px solid var(--red-tint-md)', color: '#d8d8ec', fontFamily: 'var(--font-mono)', fontSize: '11.5px', padding: '4px 6px' }}
                            />
                            <select
                              value={selectedWeapon.rarity}
                              onChange={(e) => handleUpdateSelectedWeaponField({ rarity: e.target.value as WeaponRarity })}
                              style={{ background: '#050508', border: '1px solid var(--red-tint-md)', color: '#d8d8ec', fontFamily: 'var(--font-mono)', fontSize: '11.5px', padding: '4px 6px' }}
                            >
                              <option value="Common">Common</option>
                              <option value="Standard">Standard</option>
                              <option value="Rare">Rare</option>
                              <option value="Iconic">Iconic</option>
                              <option value="Legendary">Legendary</option>
                            </select>
                          </div>
                          <textarea
                            rows={2}
                            value={selectedWeapon.description}
                            onChange={(e) => handleUpdateSelectedWeaponField({ description: e.target.value })}
                            placeholder="Weapon notes & description..."
                            style={{
                              background: '#050508',
                              border: '1px solid var(--red-tint-md)',
                              color: 'rgba(255, 255, 255, 0.85)',
                              fontFamily: 'var(--font-body)',
                              fontSize: '13px',
                              padding: '4px 6px',
                              resize: 'vertical',
                            }}
                          />
                        </div>
                      </div>

                      {/* Editable Specs Grid */}
                      <div className="cyber-weapon-stat-trio" style={{ background: 'rgba(5, 5, 8, 0.6)', padding: '10px', border: '1px solid var(--red-tint-md)' }}>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)' }}>DAMAGE</label>
                          <input
                            type="text"
                            value={selectedWeapon.damage}
                            onChange={(e) => handleUpdateSelectedWeaponField({
                              damage: e.target.value,
                              specs: { ...selectedWeapon.specs, damage: e.target.value },
                            })}
                            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-md)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12px', padding: '3px 6px' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)' }}>AMMO</label>
                          <input
                            type="text"
                            value={selectedWeapon.ammo}
                            onChange={(e) => handleUpdateSelectedWeaponField({ ammo: e.target.value })}
                            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-md)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12px', padding: '3px 6px' }}
                          />
                        </div>
                        <div>
                          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)' }}>WEIGHT (kg)</label>
                          <input
                            type="number"
                            step="0.1"
                            min="0"
                            value={selectedWeapon.weightKg}
                            onChange={(e) => handleUpdateSelectedWeaponField({ weightKg: Math.max(0, parseFloat(e.target.value) || 0) })}
                            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-md)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12px', padding: '3px 6px' }}
                          />
                        </div>
                      </div>

                      {/* Sub-Tabs */}
                      <div style={{ display: 'flex', gap: '4px', borderBottom: '1px solid var(--red-tint-strong)', paddingBottom: '4px' }}>
                        {(['attachments', 'stats', 'mods', 'details'] as const).map((tabKey) => (
                          <button
                            key={tabKey}
                            type="button"
                            onClick={() => {
                              playClickSfx();
                              setEditingSubTab(tabKey);
                            }}
                            style={{
                              background: editingSubTab === tabKey ? 'var(--red-tint-md)' : 'transparent',
                              border: '1px solid ' + (editingSubTab === tabKey ? 'var(--red-neon)' : 'transparent'),
                              color: editingSubTab === tabKey ? '#ffffff' : 'rgba(255, 255, 255, 0.65)',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '4px 8px',
                              cursor: 'pointer',
                              textTransform: 'uppercase',
                            }}
                          >
                            {tabKey}
                          </button>
                        ))}
                      </div>

                      {editingSubTab === 'attachments' && (() => {
                        const weaponEligibility = isWeaponEligibleForAttachments(selectedWeapon);
                        return (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                              <span style={{ fontFamily: 'var(--font-display)', fontSize: '11px', color: '#00f0ff', letterSpacing: '1px' }}>
                                ATTACHMENTS // EQUIP OWNED ({ownedAttachments.length} IN INVENTORY)
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  playClickSfx();
                                  onNavigate('marketplace');
                                }}
                                style={{
                                  background: 'rgba(255, 183, 0, 0.12)',
                                  border: '1px solid rgba(255, 183, 0, 0.45)',
                                  color: '#ffd166',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '10px',
                                  padding: '3px 8px',
                                  cursor: 'pointer',
                                }}
                              >
                                + BUY ATTACHMENTS
                              </button>
                            </div>
                            {!weaponEligibility.eligible ? (
                              <p style={{ margin: 0, color: '#ffb700', fontFamily: 'var(--font-body)', fontSize: '12.5px', lineHeight: 1.45 }}>
                                {weaponEligibility.reason}
                              </p>
                            ) : (
                              <p style={{ margin: 0, color: '#a8a8c2', fontFamily: 'var(--font-body)', fontSize: '12.5px', lineHeight: 1.45 }}>
                                Mount weapon attachments owned by {activeCharacter.characterName}. Removing an attachment returns it to your available pool.
                              </p>
                            )}
                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '8px' }}>
                              {ATTACHMENT_SLOT_META.map(({ slot, label }) => {
                                const storedAttachment = selectedWeapon.attachments?.[slot] || '';
                                const slotItemsMap = new Map<string, InventoryGearItem>();
                                for (const item of ownedAttachments) {
                                  if (!inferAttachmentSlots(item).includes(slot)) continue;
                                  const key = item.item.trim().toLowerCase();
                                  if (!slotItemsMap.has(key)) slotItemsMap.set(key, item);
                                }
                                const slotItems = Array.from(slotItemsMap.values());
                                const isStoredOwned =
                                  Boolean(storedAttachment) &&
                                  slotItems.some(
                                    (item) =>
                                      item.item.trim().toLowerCase() === storedAttachment.trim().toLowerCase()
                                  );

                                return (
                                  <div
                                    key={slot}
                                    style={{
                                      background: '#07070b',
                                      border: `1px solid ${storedAttachment ? 'var(--red-neon)' : 'var(--red-tint-strong)'}`,
                                      padding: '8px 9px',
                                      display: 'flex',
                                      flexDirection: 'column',
                                      gap: '5px',
                                    }}
                                  >
                                    <label
                                      htmlFor={`weapon-attach-${slot}`}
                                      style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)', fontWeight: 700, letterSpacing: '0.6px' }}
                                    >
                                      {label.toUpperCase()}
                                    </label>
                                    <select
                                      id={`weapon-attach-${slot}`}
                                      value={storedAttachment}
                                      disabled={isSaving || (!weaponEligibility.eligible && !storedAttachment)}
                                      onChange={(event) =>
                                        void handleEquipWeaponAttachment(slot, event.target.value)
                                      }
                                      style={{
                                        width: '100%',
                                        background: '#0c0c14',
                                        border: '1px solid rgba(0, 240, 255, 0.35)',
                                        color: storedAttachment ? '#ffffff' : '#9c9cb4',
                                        fontFamily: 'var(--font-mono)',
                                        fontSize: '11px',
                                        padding: '5px 6px',
                                      }}
                                    >
                                      <option value="">Unequipped</option>
                                      {storedAttachment && !isStoredOwned && (
                                        <option value={storedAttachment}>
                                          {storedAttachment} (equipped on sheet)
                                        </option>
                                      )}
                                      {slotItems.map((item) => {
                                        const counts = getAttachmentCounts(
                                          item.item,
                                          selectedWeapon.id,
                                          slot
                                        );
                                        const isCurrent =
                                          storedAttachment.trim().toLowerCase() ===
                                          item.item.trim().toLowerCase();
                                        return (
                                          <option
                                            key={item.id}
                                            value={item.item}
                                            disabled={!isCurrent && counts.available <= 0}
                                          >
                                            {item.item}
                                            {counts.totalOwned > 1
                                              ? ` (${counts.available}/${counts.totalOwned} free)`
                                              : !isCurrent && counts.available <= 0
                                                ? ' (mounted elsewhere)'
                                                : ''}
                                          </option>
                                        );
                                      })}
                                    </select>
                                  </div>
                                );
                              })}
                            </div>
                            {selectedWeapon.mods.length > 0 && (
                              <div style={{ marginTop: '4px', background: 'rgba(5, 5, 8, 0.7)', border: '1px solid var(--red-tint-md)', padding: '8px' }}>
                                <span style={{ fontFamily: 'var(--font-display)', fontSize: '10.5px', color: 'var(--red-neon)', letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>
                                  COMPATIBILITY DATA
                                </span>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                                  {selectedWeapon.mods.map((mod) => (
                                    <span
                                      key={mod}
                                      style={{
                                        border: '1px solid rgba(0, 240, 255, 0.35)',
                                        color: '#b7f9ff',
                                        fontFamily: 'var(--font-mono)',
                                        fontSize: '10px',
                                        padding: '4px 6px',
                                      }}
                                    >
                                      {mod}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}

                      {editingSubTab === 'stats' && (
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255,255,255,0.85)', padding: '10px', background: 'rgba(5,5,8,0.7)' }}>
                          <p>Damage: {selectedWeapon.damage}</p>
                          <p>ROF: {selectedWeapon.specs.rof || '1'}</p>
                          <p>Range: {selectedWeapon.specs.range || 'Standard'}</p>
                        </div>
                      )}

                      {editingSubTab === 'mods' && (
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255,255,255,0.85)', padding: '10px', background: 'rgba(5,5,8,0.7)' }}>
                          {selectedWeapon.mods.length > 0 ? (
                            selectedWeapon.mods.map((m, i) => <p key={i}>• {m}</p>)
                          ) : (
                            <p>No custom mods attached.</p>
                          )}
                        </div>
                      )}

                      {editingSubTab === 'details' && (
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255,255,255,0.85)', padding: '10px', background: 'rgba(5,5,8,0.7)' }}>
                          <p>Character: {activeCharacter.characterName}</p>
                          <p>Condition: {selectedWeapon.condition}%</p>
                          <p>Rarity: {selectedWeapon.rarity}</p>
                        </div>
                      )}

                      {/* Actions */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.3fr', gap: '8px', marginTop: 'auto' }}>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => handleToggleEquip(selectedWeapon.id)}
                          onMouseEnter={playHoverSfx}
                          style={{
                            background: selectedWeapon.status === 'Equipped' ? 'transparent' : 'var(--red-neon)',
                            border: '1.5px solid var(--red-neon)',
                            color: '#ffffff',
                            fontFamily: 'var(--font-display)',
                            fontSize: '13px',
                            fontWeight: 700,
                            letterSpacing: '1px',
                            padding: '8px 12px',
                            cursor: isSaving ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {selectedWeapon.status === 'Equipped' ? 'UNEQUIP' : 'EQUIP'}
                        </button>
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={handleApplyChanges}
                          onMouseEnter={playHoverSfx}
                          style={{
                            background: appliedFeedback ? '#00cc55' : 'var(--red-neon)',
                            border: '1px solid ' + (appliedFeedback ? '#00ff66' : 'var(--accent-highlight)'),
                            color: '#ffffff',
                            fontFamily: 'var(--font-display)',
                            fontSize: '13px',
                            fontWeight: 700,
                            letterSpacing: '1px',
                            padding: '8px 12px',
                            cursor: isSaving ? 'not-allowed' : 'pointer',
                            boxShadow: '0 0 10px var(--red-tint-border)',
                          }}
                        >
                          {isSaving ? 'SAVING...' : appliedFeedback ? 'CHANGES APPLIED!' : 'APPLY CHANGES'}
                        </button>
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
                      Select a weapon or add a new weapon to inspect and customize attachments.
                    </div>
                  )}
                </div>

                {/* Bottom Section: Quick Access Bar & Total Weight */}
                <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '16px', marginTop: '4px' }}>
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
                        QUICK ACCESS ({weapons.slice(0, 6).length} SLOTS)
                      </h3>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '6px' }}>
                      {[0, 1, 2, 3, 4, 5].map((slotIdx) => {
                        const weapon = weapons[slotIdx];
                        return (
                          <div
                            key={slotIdx}
                            onClick={() => weapon && setSelectedWeaponId(weapon.id)}
                            style={{
                              height: '60px',
                              background: '#06060a',
                              border: '1px solid ' + (weapon ? 'var(--red-tint-border)' : 'var(--red-tint-md)'),
                              position: 'relative',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: weapon ? 'pointer' : 'default',
                              padding: '4px',
                            }}
                            title={weapon?.name || 'Empty slot'}
                          >
                            <span style={{ position: 'absolute', top: '2px', left: '4px', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-neon)', fontWeight: 800 }}>
                              {slotIdx + 1}
                            </span>
                            {weapon ? (
                              <>
                                <ItemGraphic id={weapon.id} style={{ width: '75%', height: '50%' }} />
                                <span style={{ position: 'absolute', bottom: '2px', right: '4px', fontFamily: 'var(--font-mono)', fontSize: '9px', color: '#ffffff', fontWeight: 700 }}>
                                  {weapon.damage}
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

                  {/* Total Weight Monitor */}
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                      <span style={{ color: 'var(--red-bright)', fontWeight: 700 }}>TOTAL STASH WEIGHT</span>
                      <span style={{ color: 'var(--red-neon)', fontWeight: 800 }}>{totalWeightKg.toFixed(1)} / 50.0 kg</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', background: '#111', border: '1px solid var(--red-border)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div style={{ width: `${Math.min(100, (totalWeightKg / 50.0) * 100)}%`, height: '100%', background: 'var(--red-neon)' }} />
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
            <span>WEAPON STASH</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontWeight: 700, color: '#ffffff' }}>! NIGHT CITY</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
