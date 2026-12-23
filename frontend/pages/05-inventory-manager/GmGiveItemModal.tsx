import React, { useEffect, useMemo, useState } from 'react';
import { CampaignCharacterRecord, CampaignMarketplaceItem } from '../../types/campaign';
import {
  fetchCampaignMarketplaceItems,
  gmGiveMarketplaceItemRpc,
} from '../../../backend/campaigns/marketplaceService';
import { fetchAllCampaignCharactersForGm } from '../../../backend/campaigns/campaignCharacterService';
import { ItemGraphic } from '../../ui-elements/ItemGraphic';
import { resolveGraphicIdForItem } from '../07-marketplace/marketplaceData';

interface GmGiveItemModalProps {
  isOpen: boolean;
  campaignId: string;
  defaultCharacterId?: string;
  onClose: () => void;
  onDistributed: (message: string) => Promise<void> | void;
}

type GiveFilterCategory = 'all' | 'weapons' | 'cyberware' | 'food';

function asRecord(val: unknown): Record<string, unknown> {
  return val && typeof val === 'object' && !Array.isArray(val) ? (val as Record<string, unknown>) : {};
}

function getStr(obj: Record<string, unknown>, ...keys: string[]): string {
  for (const k of keys) {
    const v = obj[k];
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      return String(v).trim();
    }
  }
  return '';
}

function isFoodItem(item: CampaignMarketplaceItem): boolean {
  if (item.category === 'consumables') {
    const txt = `${item.itemName} ${item.itemType} ${item.description}`.toLowerCase();
    // Include Food, Drink, Kibble, Prepak, Meals, Stims, Street Drugs in consumables, prioritizing food shelf & consumables
    const shelf = getStr(asRecord(item.itemData), 'marketShelfCategory', 'catalogSeedCategory').toLowerCase();
    if (shelf === 'food_drugs' || shelf === 'consumables') return true;
    return !/\b(ammo|ammunition|arrow|bolt|slug|shell|grenade)\b/.test(txt);
  }
  const shelf = getStr(asRecord(item.itemData), 'marketShelfCategory').toLowerCase();
  if (shelf === 'food_drugs') return true;
  return /\b(kibble|prepak|food|meal|noodle|synth|burrito|drink|alcohol|coffee|water|ration)\b/i.test(
    `${item.itemName} ${item.itemType}`
  );
}

export const GmGiveItemModal: React.FC<GmGiveItemModalProps> = ({
  isOpen,
  campaignId,
  defaultCharacterId,
  onClose,
  onDistributed,
}) => {
  const [catalog, setCatalog] = useState<CampaignMarketplaceItem[]>([]);
  const [characters, setCharacters] = useState<CampaignCharacterRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<GiveFilterCategory>('all');
  const [selectedItemId, setSelectedItemId] = useState<string>('');
  const [recipientId, setRecipientId] = useState<string>(defaultCharacterId || '');
  const [quantity, setQuantity] = useState<string>('1');
  const [isDistributing, setIsDistributing] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (defaultCharacterId) {
      setRecipientId((curr) => curr || defaultCharacterId);
    }
  }, [defaultCharacterId]);

  useEffect(() => {
    if (!isOpen || !campaignId) return;
    let mounted = true;
    setIsLoading(true);
    setLoadError(null);
    setSubmitError(null);
    setQuantity('1');

    void Promise.all([
      fetchCampaignMarketplaceItems(campaignId),
      fetchAllCampaignCharactersForGm(campaignId),
    ]).then(([catRes, charRes]) => {
      if (!mounted) return;
      if (catRes.error) setLoadError(catRes.error);
      else setCatalog(catRes.items);

      if (charRes.error) {
        setLoadError((prev) => prev || charRes.error || null);
      } else {
        const sorted = [...charRes.characters].sort((a, b) => {
          if (a.characterType !== b.characterType) return a.characterType === 'pc' ? -1 : 1;
          return a.characterName.localeCompare(b.characterName);
        });
        setCharacters(sorted);
        setRecipientId((curr) =>
          curr && sorted.some((c) => c.id === curr)
            ? curr
            : defaultCharacterId && sorted.some((c) => c.id === defaultCharacterId)
              ? defaultCharacterId
              : sorted[0]?.id ?? ''
        );
      }
      setIsLoading(false);
    });

    return () => {
      mounted = false;
    };
  }, [isOpen, campaignId, defaultCharacterId]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalog.filter((item) => {
      if (categoryFilter === 'weapons' && item.category !== 'weapons') return false;
      if (categoryFilter === 'cyberware' && item.category !== 'cyberware') return false;
      if (categoryFilter === 'food' && !isFoodItem(item)) return false;
      if (!q) return true;
      return (
        item.itemName.toLowerCase().includes(q) ||
        item.itemType.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [catalog, categoryFilter, searchQuery]);

  const selectedItem = useMemo(
    () => catalog.find((i) => i.id === selectedItemId) ?? null,
    [catalog, selectedItemId]
  );

  const selectedRecipient = useMemo(
    () => characters.find((c) => c.id === recipientId) ?? null,
    [characters, recipientId]
  );

  if (!isOpen) return null;

  const handleConfirmGive = async () => {
    if (!selectedItem || !selectedRecipient || isDistributing) return;
    const parsedQty = Number(quantity);
    if (!Number.isFinite(parsedQty) || !Number.isInteger(parsedQty) || parsedQty < 1 || parsedQty > 99) {
      setSubmitError('Quantity must be a whole number between 1 and 99.');
      return;
    }

    setIsDistributing(true);
    setSubmitError(null);
    const res = await gmGiveMarketplaceItemRpc({
      campaignId,
      characterId: selectedRecipient.id,
      itemId: selectedItem.id,
      quantity: parsedQty,
    });
    setIsDistributing(false);

    if (!res.success) {
      setSubmitError(res.error || 'Failed giving item.');
      return;
    }

    await onDistributed(
      `Gave ${parsedQty}x ${selectedItem.itemName} to ${selectedRecipient.characterName}${
        selectedItem.category === 'cyberware' ? ' (added to Owned Cyberware Inventory — not auto-installed)' : ''
      }.`
    );
    onClose();
  };

  return (
    <div
      className="cyber-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3100,
        background: 'rgba(4, 4, 9, 0.88)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={isDistributing ? undefined : onClose}
    >
      <div
        className="cyber-modal-dialog"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '940px',
          maxHeight: '90vh',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          background: '#090a10',
          border: '1.5px solid var(--red-neon)',
          padding: '20px',
          boxShadow: '0 0 32px var(--red-tint-border)',
          fontFamily: 'var(--font-mono)',
          overflowY: 'auto',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontSize: '10.5px', color: '#00f0ff', letterSpacing: '1.2px' }}>
              GM ITEM DISTRIBUTION // CAMPAIGN CATALOG
            </div>
            <h3 style={{ margin: '2px 0 0', color: '#ffffff', fontFamily: 'var(--font-display)', fontSize: '20px' }}>
              GIVE ITEM TO CHARACTER
            </h3>
          </div>
          {!isDistributing && (
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#ffffff',
                padding: '5px 11px',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          )}
        </div>

        {/* Recipient + Search + Category Tabs */}
        <div style={{ display: 'grid', gap: '10px' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '11.5px', color: '#ffd166' }}>
              RECIPIENT:
              <select
                value={recipientId}
                onChange={(e) => setRecipientId(e.target.value)}
                style={{
                  background: '#050509',
                  border: '1px solid rgba(255, 183, 0, 0.5)',
                  color: '#ffffff',
                  padding: '7px 10px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  minWidth: '210px',
                }}
              >
                {characters.length === 0 && <option value="">No characters found</option>}
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.characterName} [{c.characterType.toUpperCase()}]
                  </option>
                ))}
              </select>
            </label>

            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search item name, type, or description..."
              aria-label="Search campaign catalog items"
              style={{
                flex: '1 1 240px',
                background: '#050509',
                border: '1px solid var(--red-tint-border)',
                color: '#ffffff',
                padding: '7px 10px',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
            {(
              [
                { id: 'all', label: 'ALL ITEMS' },
                { id: 'weapons', label: 'WEAPONS' },
                { id: 'cyberware', label: 'CYBERNETICS' },
                { id: 'food', label: 'FOOD' },
              ] as const
            ).map((tab) => {
              const active = categoryFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id)}
                  style={{
                    background: active ? 'var(--red-neon)' : 'rgba(255, 255, 255, 0.04)',
                    border: `1px solid ${active ? 'var(--accent-highlight)' : 'var(--red-tint-border)'}`,
                    color: '#ffffff',
                    padding: '6px 13px',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {tab.label}
                </button>
              );
            })}
            <span style={{ fontSize: '11px', color: '#9999ad', marginLeft: 'auto' }}>
              Showing {Math.min(filteredItems.length, 150)} of {filteredItems.length} matches ({catalog.length} catalog items)
            </span>
          </div>
        </div>

        {(loadError || submitError) && (
          <div role="alert" style={{ padding: '8px 10px', border: '1px solid var(--accent-highlight)', color: '#ff8ea2', fontSize: '12px' }}>
            {submitError || loadError}
          </div>
        )}

        {/* Scrollable Results List + Selected Item Review Split */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))', gap: '12px', flex: 1, minHeight: 0, overflow: 'hidden' }}>
          {/* Results Grid/List */}
          <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '7px', paddingRight: '4px', maxHeight: '420px' }}>
            {isLoading ? (
              <div style={{ padding: '24px', textAlign: 'center', color: '#00f0ff', fontSize: '12px' }}>
                LOADING CAMPAIGN CATALOG...
              </div>
            ) : filteredItems.length === 0 ? (
              <div style={{ padding: '24px', border: '1px dashed rgba(255,255,255,0.2)', textAlign: 'center', color: '#9999ad', fontSize: '12px' }}>
                No catalog items match your search or category filter.
              </div>
            ) : (
              filteredItems.slice(0, 150).map((item) => {
                const isSelected = item.id === selectedItemId;
                const d = asRecord(item.itemData);
                const specs = asRecord(d.specs);
                const rarity = getStr(d, 'rarity', 'priceTier');
                const dmg = getStr(d, 'damage') || getStr(specs, 'damage', 'single shot damage');
                const rof = getStr(d, 'rof') || getStr(specs, 'rof');
                const mag = getStr(d, 'magazineCapacity') || getStr(specs, 'magazine');
                const hl = getStr(d, 'humanityLoss') || getStr(specs, 'humanity loss', 'hl');
                const installReq = getStr(d, 'installationRequirement') || getStr(specs, 'install location');
                const cyberSlot = getStr(d, 'cyberwareSlot') || item.itemType;

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedItemId(item.id)}
                    style={{
                      textAlign: 'left',
                      display: 'flex',
                      gap: '10px',
                      alignItems: 'flex-start',
                      padding: '9px 10px',
                      background: isSelected ? 'rgba(0, 240, 255, 0.12)' : 'rgba(255, 255, 255, 0.035)',
                      border: `1px solid ${isSelected ? '#00f0ff' : 'rgba(255, 255, 255, 0.14)'}`,
                      color: '#ffffff',
                      cursor: 'pointer',
                    }}
                  >
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.itemName}
                        style={{ width: '40px', height: '40px', objectFit: 'cover', flexShrink: 0, border: '1px solid rgba(255,255,255,0.2)' }}
                      />
                    ) : (
                      <div style={{ flexShrink: 0 }}>
                        <ItemGraphic
                          id={resolveGraphicIdForItem(item.itemName, item.category, item.itemData.graphicId ? String(item.itemData.graphicId) : undefined)}
                          width={38}
                          height={38}
                        />
                      </div>
                    )}
                    <div style={{ minWidth: 0, flex: 1, display: 'grid', gap: '3px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '12.5px', color: '#ffffff' }}>{item.itemName}</strong>
                        <span style={{ fontSize: '10px', color: '#ffb700' }}>
                          {item.category.toUpperCase()}
                          {rarity ? ` • ${rarity}` : ''}
                        </span>
                      </div>
                      {item.description && (
                        <div style={{ fontSize: '10.5px', color: '#b0b0c2', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.description}
                        </div>
                      )}
                      {item.category === 'weapons' && (
                        <div style={{ fontSize: '10px', color: '#00f0ff' }}>
                          {[
                            item.itemType,
                            dmg ? `DMG ${dmg}` : '',
                            rof ? `ROF ${rof}` : '',
                            mag ? `MAG ${mag}` : '',
                          ]
                            .filter(Boolean)
                            .join(' // ')}
                        </div>
                      )}
                      {item.category === 'cyberware' && (
                        <div style={{ fontSize: '10px', color: 'var(--accent-label)' }}>
                          {[
                            cyberSlot,
                            hl ? `HL ${hl}` : '',
                            installReq ? `REQ ${installReq}` : '',
                          ]
                            .filter(Boolean)
                            .join(' // ')}
                        </div>
                      )}
                      {item.category !== 'weapons' && item.category !== 'cyberware' && (
                        <div style={{ fontSize: '10px', color: '#00ff88' }}>
                          {item.itemType} // {(item.sourcePrice ?? item.price).toLocaleString()} eb
                        </div>
                      )}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Review & Distribution Panel */}
          <div
            style={{
              border: '1px solid rgba(255, 183, 0, 0.45)',
              background: 'rgba(12, 12, 20, 0.96)',
              padding: '14px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            {!selectedItem ? (
              <div style={{ margin: 'auto', textAlign: 'center', color: '#8f8fa0', fontSize: '12px' }}>
                Select an item from the catalog list to inspect its details and distribute it.
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gap: '8px' }}>
                  <div style={{ fontSize: '10.5px', color: '#ffb700' }}>
                    SELECTED ITEM REVIEW // {selectedItem.category.toUpperCase()}
                  </div>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    {selectedItem.imageUrl ? (
                      <img
                        src={selectedItem.imageUrl}
                        alt={selectedItem.itemName}
                        style={{ width: '54px', height: '54px', objectFit: 'cover', border: '1px solid rgba(255,255,255,0.2)' }}
                      />
                    ) : (
                      <ItemGraphic
                        id={resolveGraphicIdForItem(selectedItem.itemName, selectedItem.category, selectedItem.itemData.graphicId ? String(selectedItem.itemData.graphicId) : undefined)}
                        width={52}
                        height={52}
                      />
                    )}
                    <div>
                      <h4 style={{ margin: 0, color: '#ffffff', fontFamily: 'var(--font-display)', fontSize: '17px' }}>
                        {selectedItem.itemName}
                      </h4>
                      <div style={{ fontSize: '11px', color: '#00f0ff' }}>
                        {selectedItem.itemType} • Market Value: {(selectedItem.sourcePrice ?? selectedItem.price).toLocaleString()} eb
                      </div>
                    </div>
                  </div>
                  {selectedItem.description && (
                    <p style={{ margin: 0, fontSize: '12px', color: '#d5d5e2', lineHeight: 1.45 }}>
                      {selectedItem.description}
                    </p>
                  )}

                  {selectedItem.category === 'cyberware' && (
                    <div style={{ padding: '7px 9px', border: '1px solid rgba(0, 240, 255, 0.35)', background: 'rgba(0, 240, 255, 0.06)', fontSize: '11px', color: '#a8f8ff' }}>
                      Cyberware Note: Distributed to <strong>Owned Cyberware Inventory</strong> (not auto-installed). The character still follows normal installation &amp; Humanity Loss rules.
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', paddingTop: '6px' }}>
                    <label style={{ display: 'grid', gap: '4px', fontSize: '11px', color: '#ffd166' }}>
                      RECEIVING CHARACTER
                      <input
                        readOnly
                        value={selectedRecipient ? `${selectedRecipient.characterName} [${selectedRecipient.characterType.toUpperCase()}]` : 'None'}
                        style={{ background: '#050509', border: '1px solid rgba(255,255,255,0.2)', color: '#ffffff', padding: '7px 8px', fontSize: '11.5px' }}
                      />
                    </label>
                    <label style={{ display: 'grid', gap: '4px', fontSize: '11px', color: '#ffd166' }}>
                      QUANTITY
                      <input
                        type="number"
                        min={1}
                        max={99}
                        step={1}
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        style={{ background: '#050509', border: '1px solid rgba(255, 183, 0, 0.45)', color: '#ffffff', padding: '7px 8px', fontSize: '12px' }}
                      />
                    </label>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isDistributing || !selectedRecipient}
                  onClick={() => void handleConfirmGive()}
                  style={{
                    width: '100%',
                    background: '#00ff88',
                    border: 'none',
                    color: '#05060a',
                    fontFamily: 'var(--font-display)',
                    fontSize: '13.5px',
                    fontWeight: 900,
                    padding: '10px 14px',
                    cursor: isDistributing || !selectedRecipient ? 'not-allowed' : 'pointer',
                  }}
                >
                  {isDistributing
                    ? 'DISTRIBUTING...'
                    : `✓ CONFIRM GIVE (${quantity || '1'}x TO ${selectedRecipient?.characterName || 'CHARACTER'})`}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
