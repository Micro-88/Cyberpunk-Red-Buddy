import React, { useMemo, useState } from 'react';
import { CompleteCharacter } from '../../types/character';
import { CampaignMarketplaceItem } from '../../types/campaign';
import {
  CyberneticAssetRecord,
  CyberneticItemSpec,
  CyberneticsBodySystem,
  InstalledCyberneticView,
} from '../../types/cybernetics';
import {
  BODY_SYSTEM_DEFINITIONS,
  applyReplaceCybernetic,
  calculateArmorStats,
  calculateHumanityStats,
  computeSellValue,
  marketplaceItemToCyberneticSpec,
  validateInstallEligibility,
} from '../../utils/cyberneticsRules';
import {
  checkBorgwareRemovalConflict,
  evaluateCharacterCyberneticEffects,
} from '../../utils/cyberneticEffectProcessor';
import {
  derivePriceTier,
  getEffectiveRoleAndRank,
  getFixerHaggleStats,
  getFixerRankMechanicSummary,
  PRICE_TIER_HAGGLE_DV,
} from '../../utils/downtimeRules';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';

export const HudActionButton: React.FC<{
  children: React.ReactNode;
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md';
  disabled?: boolean;
  onClick?: () => void;
}> = ({ children, variant = 'primary', size = 'sm', disabled = false, onClick }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    style={{
      padding: size === 'sm' ? '6px 12px' : '9px 16px',
      background:
        variant === 'primary'
          ? 'linear-gradient(135deg, var(--red-tint-strong), var(--red-tint-sm))'
          : 'rgba(18, 20, 32, 0.9)',
      border: `1px solid ${variant === 'primary' ? 'var(--red-bright)' : 'rgba(0, 240, 255, 0.45)'}`,
      color: variant === 'primary' ? '#ffffff' : 'var(--cyan)',
      fontFamily: 'var(--font-mono)',
      fontSize: size === 'sm' ? '11px' : '12.5px',
      fontWeight: 800,
      letterSpacing: '0.8px',
      textTransform: 'uppercase',
      cursor: disabled ? 'not-allowed' : 'pointer',
      opacity: disabled ? 0.45 : 1,
      clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))',
      transition: 'all 0.15s ease',
      whiteSpace: 'nowrap',
    }}
  >
    {children}
  </button>
);

export function assetRecordToSpec(asset: CyberneticAssetRecord): CyberneticItemSpec {
  const snap = asset.itemSnapshot || {};
  const itemData =
    (snap.itemData as Record<string, unknown> | undefined) ||
    (snap.item_data as Record<string, unknown> | undefined) ||
    snap;
  const fakeMarket: CampaignMarketplaceItem = {
    id: asset.marketplaceItemId || asset.id,
    campaignId: asset.campaignId,
    createdBy: asset.ownerUserId || '',
    category: 'cyberware',
    itemName: asset.itemName,
    itemType: asset.slotType || 'cyberware',
    imageUrl: null,
    description: typeof snap.description === 'string' ? snap.description : 'Purchased cybernetic hardware.',
    price: asset.unitPrice,
    isAvailable: true,
    itemData: itemData as CampaignMarketplaceItem['itemData'],
    createdAt: asset.createdAt || '',
    updatedAt: asset.updatedAt || '',
  };
  const spec = marketplaceItemToCyberneticSpec(fakeMarket);
  return {
    ...spec,
    bodySystem: asset.bodySystem || spec.bodySystem,
    humanityLoss: asset.humanityLoss ?? spec.humanityLoss,
    armorSp: asset.armorSp ?? spec.armorSp,
    price: asset.unitPrice ?? spec.price,
  };
}

/**
 * Shared symmetry helper: Cybereye items work in either Right or Left Cybereye,
 * Cyberarm items work in either Right or Left Cyberarm, and Cyberleg items work in either leg.
 */
export function isSpecCompatibleWithSystem(
  specSystem: CyberneticsBodySystem,
  targetSystem: CyberneticsBodySystem
): boolean {
  if (specSystem === targetSystem) return true;
  const eyePair = specSystem === 'rightCybereye' || specSystem === 'leftCybereye';
  if (eyePair && (targetSystem === 'rightCybereye' || targetSystem === 'leftCybereye')) return true;
  const armPair = specSystem === 'rightCyberarm' || specSystem === 'leftCyberarm';
  if (armPair && (targetSystem === 'rightCyberarm' || targetSystem === 'leftCyberarm')) return true;
  const legPair = specSystem === 'rightCyberleg' || specSystem === 'leftCyberleg';
  if (legPair && (targetSystem === 'rightCyberleg' || targetSystem === 'leftCyberleg')) return true;
  return false;
}

const modalBackdropStyle: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 1200,
  background: 'rgba(3, 4, 8, 0.86)',
  backdropFilter: 'blur(4px)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: 'max(8px, var(--safe-top, 0px)) max(8px, var(--safe-right, 0px)) max(8px, var(--safe-bottom, 0px)) max(8px, var(--safe-left, 0px))',
};

const modalCardStyle: React.CSSProperties = {
  width: '100%',
  maxWidth: '640px',
  maxHeight: 'calc(100dvh - 18px - var(--safe-top, 0px) - var(--safe-bottom, 0px))',
  overflowY: 'auto',
  background: 'rgba(10, 11, 18, 0.98)',
  border: '1.5px solid var(--red-bright)',
  boxShadow: '0 0 36px var(--red-tint-md), inset 0 0 24px rgba(0, 240, 255, 0.05)',
  padding: 'clamp(14px, 3vw, 22px)',
  position: 'relative',
  color: '#ffffff',
  fontFamily: 'var(--font-mono)',
};

const selectInputStyle: React.CSSProperties = {
  width: '100%',
  background: '#08090f',
  border: '1px solid var(--red-tint-border)',
  color: '#ffffff',
  padding: '8px 10px',
  fontFamily: 'var(--font-mono)',
  fontSize: '12.5px',
};

/* ============================================================
   1. PURCHASE CYBERNETIC MODAL (PAY IN FULL)
   ============================================================ */
interface PurchaseCyberneticModalProps {
  item: CampaignMarketplaceItem;
  characterCash: number;
  characterName: string;
  isBusy: boolean;
  onClose: () => void;
  onConfirm: (opts: { bodySystem: CyberneticsBodySystem }) => Promise<void>;
}

export const PurchaseCyberneticModal: React.FC<PurchaseCyberneticModalProps> = ({
  item,
  characterCash,
  characterName,
  isBusy,
  onClose,
  onConfirm,
}) => {
  const spec = useMemo(() => marketplaceItemToCyberneticSpec(item), [item]);
  const [bodySystem, setBodySystem] = useState<CyberneticsBodySystem>(spec.bodySystem);
  const canAfford = characterCash >= spec.price;

  return (
    <div style={modalBackdropStyle} onClick={onClose}>
      <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div>
            <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.5px' }}>
              NIGHT MARKET RIPPERDOC // {characterName.toUpperCase()}
            </div>
            <h3 style={{ margin: '2px 0 0', fontSize: '18px', color: 'var(--red-bright)', letterSpacing: '1px' }}>
              {item.itemName}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#fff',
              padding: '4px 10px',
              cursor: 'pointer',
              fontFamily: 'var(--font-mono)',
            }}
          >
            ✕
          </button>
        </div>

        <p style={{ margin: '0 0 12px', fontSize: '12px', color: 'rgba(255,255,255,0.78)', lineHeight: 1.45 }}>
          {item.description}
        </p>

        <div
          style={{
            background: 'rgba(255, 255, 255, 0.03)',
            border: '1px solid rgba(255, 255, 255, 0.1)',
            padding: '10px 12px',
            fontSize: '12px',
            marginBottom: '14px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '8px',
          }}
        >
          <div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.55)' }}>PRICE</div>
            <div style={{ color: '#ffb700', fontWeight: 800 }}>{spec.price.toLocaleString()} eb</div>
          </div>
          <div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.55)' }}>HUMANITY LOSS</div>
            <div style={{ color: 'var(--accent-label)', fontWeight: 800 }}>-{spec.humanityLoss} ({spec.humanityLossLabel})</div>
          </div>
          <div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.55)' }}>REQUIREMENTS</div>
            <div style={{ color: 'var(--cyan)', fontWeight: 700, fontSize: '11px' }}>{spec.requirementText}</div>
          </div>
          <div>
            <div style={{ fontSize: '10px', color: 'rgba(255,255,255,0.55)' }}>WALLET BALANCE</div>
            <div style={{ color: canAfford ? '#00ff88' : 'var(--accent-highlight)', fontWeight: 800 }}>
              {characterCash.toLocaleString()} eb
            </div>
          </div>
        </div>

        <div style={{ marginBottom: '14px' }}>
          <label style={{ display: 'block', fontSize: '10.5px', color: 'var(--cyan)', marginBottom: '4px' }}>
            TARGET CYBERWARE MODULE / SLOT
          </label>
          <select
            value={bodySystem}
            onChange={(e) => setBodySystem(e.target.value as CyberneticsBodySystem)}
            style={selectInputStyle}
          >
            {BODY_SYSTEM_DEFINITIONS.map((def) => (
              <option key={def.id} value={def.id}>
                {def.title} ({def.maxSlots} slots)
              </option>
            ))}
          </select>
        </div>

        {!canAfford && (
          <div style={{ color: 'var(--accent-highlight)', fontSize: '12px', marginBottom: '10px', fontWeight: 700 }}>
            ⚠ INSUFFICIENT EUROBUCKS: Need {spec.price.toLocaleString()} eb, available {characterCash.toLocaleString()} eb.
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <HudActionButton variant="secondary" size="sm" onClick={onClose} disabled={isBusy}>
            CANCEL
          </HudActionButton>
          <HudActionButton
            variant="primary"
            size="sm"
            disabled={isBusy || !canAfford}
            onClick={() => void onConfirm({ bodySystem })}
          >
            {isBusy ? 'PROCESSING...' : `PURCHASE (-${spec.price.toLocaleString()} EB)`}
          </HudActionButton>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   2. INSTALL CYBERNETIC MODAL
   ============================================================ */
interface InstallCyberneticModalProps {
  character: CompleteCharacter;
  targetSystem: CyberneticsBodySystem;
  ownedReadyAssets: CyberneticAssetRecord[];
  marketplaceItems: CampaignMarketplaceItem[];
  isBusy: boolean;
  onClose: () => void;
  onInstallOwned: (asset: CyberneticAssetRecord, targetSystem: CyberneticsBodySystem) => Promise<void>;
  onBuyAndInstallFull: (item: CampaignMarketplaceItem, targetSystem: CyberneticsBodySystem) => Promise<void>;
}

export const InstallCyberneticModal: React.FC<InstallCyberneticModalProps> = ({
  character,
  targetSystem,
  ownedReadyAssets,
  marketplaceItems,
  isBusy,
  onClose,
  onInstallOwned,
  onBuyAndInstallFull,
}) => {
  const sysDef = BODY_SYSTEM_DEFINITIONS.find((d) => d.id === targetSystem);
  const [sourceTab, setSourceTab] = useState<'owned' | 'catalog'>(
    ownedReadyAssets.length > 0 ? 'owned' : 'catalog'
  );
  const [search, setSearch] = useState('');
  const [selectedChoiceKey, setSelectedChoiceKey] = useState<string>('');

  const compatibleOwned = useMemo(
    () => ownedReadyAssets.filter((a) => isSpecCompatibleWithSystem(a.bodySystem, targetSystem)),
    [ownedReadyAssets, targetSystem]
  );

  const compatibleCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    return marketplaceItems.filter((item) => {
      const spec = marketplaceItemToCyberneticSpec(item);
      const matchSystem =
        isSpecCompatibleWithSystem(spec.bodySystem, targetSystem) ||
        Boolean(spec.compatibleSystems?.some((cs) => isSpecCompatibleWithSystem(cs, targetSystem)));
      const matchSearch =
        !q || item.itemName.toLowerCase().includes(q) || item.description.toLowerCase().includes(q);
      return matchSystem && matchSearch;
    });
  }, [marketplaceItems, targetSystem, search]);

  const selectedOwned =
    sourceTab === 'owned'
      ? compatibleOwned.find((a) => a.id === selectedChoiceKey) || compatibleOwned[0] || null
      : null;

  const selectedMarket =
    sourceTab === 'catalog'
      ? compatibleCatalog.find((i) => i.id === selectedChoiceKey) || compatibleCatalog[0] || null
      : null;

  const previewSpec: CyberneticItemSpec | null = selectedOwned
    ? assetRecordToSpec(selectedOwned)
    : selectedMarket
    ? marketplaceItemToCyberneticSpec(selectedMarket)
    : null;

  const eligibility = previewSpec
    ? validateInstallEligibility(character, previewSpec, targetSystem)
    : { ok: false as const, reason: 'Select a cybernetic to install.' };

  const currentHumanity = calculateHumanityStats(character.stats, character.cyberware);
  const currentArmor = calculateArmorStats(character.armor, character.cyberware);
  const projectedHumanity = Math.max(0, currentHumanity.currentHumanity - (previewSpec?.humanityLoss || 0));
  const projectedBodySp = Math.max(currentArmor.effectiveBodySp, previewSpec?.armorSp || 0);
  const canAffordBuy = !selectedMarket || (character.inventory.cash || 0) >= selectedMarket.price;

  return (
    <div style={modalBackdropStyle} onClick={onClose}>
      <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <div>
            <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.5px' }}>
              RIPPERDOC OPERATING TABLE // {character.profile.name.toUpperCase()}
            </div>
            <h3 style={{ margin: '2px 0 0', fontSize: '18px', color: 'var(--red-bright)' }}>
              INSTALL INTO {sysDef?.title || targetSystem.toUpperCase()}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#fff',
              padding: '4px 10px',
              cursor: 'pointer',
              fontFamily: 'var(--font-mono)',
            }}
          >
            ✕
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
          <button
            type="button"
            onClick={() => {
              setSourceTab('owned');
              setSelectedChoiceKey('');
            }}
            style={{
              padding: '8px',
              background: sourceTab === 'owned' ? 'rgba(0, 255, 136, 0.14)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${sourceTab === 'owned' ? '#00ff88' : 'rgba(255,255,255,0.2)'}`,
              color: sourceTab === 'owned' ? '#00ff88' : '#bbb',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            OWNED STOCK ({compatibleOwned.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSourceTab('catalog');
              setSelectedChoiceKey('');
            }}
            style={{
              padding: '8px',
              background: sourceTab === 'catalog' ? 'rgba(0, 240, 255, 0.14)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${sourceTab === 'catalog' ? 'var(--cyan)' : 'rgba(255,255,255,0.2)'}`,
              color: sourceTab === 'catalog' ? 'var(--cyan)' : '#bbb',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            BUY &amp; INSTALL ({compatibleCatalog.length})
          </button>
        </div>

        {sourceTab === 'catalog' && (
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${sysDef?.shortLabel || ''} cyberware...`}
            style={{ ...selectInputStyle, marginBottom: '10px' }}
          />
        )}

        <div style={{ maxHeight: '195px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' }}>
          {sourceTab === 'owned' && compatibleOwned.length === 0 && (
            <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: 'rgba(255,255,255,0.58)', border: '1px dashed rgba(255,255,255,0.18)' }}>
              No owned hardware queued for {sysDef?.title}. Switch to BUY &amp; INSTALL to purchase from Marketplace.
            </div>
          )}

          {sourceTab === 'owned' &&
            compatibleOwned.map((asset) => {
              const isSelected = selectedOwned?.id === asset.id;
              return (
                <div
                  key={asset.id}
                  onClick={() => setSelectedChoiceKey(asset.id)}
                  style={{
                    padding: '9px 11px',
                    cursor: 'pointer',
                    background: isSelected ? 'rgba(0, 255, 136, 0.12)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${isSelected ? '#00ff88' : 'rgba(255,255,255,0.14)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '12px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: '#fff' }}>{asset.itemName}</div>
                    <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.65)' }}>
                      OWNED // HL: -{asset.humanityLoss} {asset.armorSp > 0 ? `// SP ${asset.armorSp}` : ''}
                    </div>
                  </div>
                  <span style={{ color: '#00ff88', fontWeight: 800, fontSize: '11px' }}>READY (0 eb)</span>
                </div>
              );
            })}

          {sourceTab === 'catalog' && compatibleCatalog.length === 0 && (
            <div style={{ padding: '16px', textAlign: 'center', fontSize: '12px', color: 'rgba(255,255,255,0.58)', border: '1px dashed rgba(255,255,255,0.18)' }}>
              No Cyberware Marketplace items (&lt; 500 eb) match {sysDef?.title}. Acquire 500 eb+ cyberware from the 24 Hour Market or GM assignment and equip it from OWNED STOCK.
            </div>
          )}

          {sourceTab === 'catalog' &&
            compatibleCatalog.map((item) => {
              const spec = marketplaceItemToCyberneticSpec(item);
              const isSelected = selectedMarket?.id === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => setSelectedChoiceKey(item.id)}
                  style={{
                    padding: '9px 11px',
                    cursor: 'pointer',
                    background: isSelected ? 'rgba(0, 240, 255, 0.12)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${isSelected ? 'var(--cyan)' : 'rgba(255,255,255,0.14)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '12px',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: '#fff' }}>
                      {item.itemName}{' '}
                      {spec.isHomebrew && (
                        <span style={{ color: '#00f0ff', fontSize: '9.5px' }}>[HOMEBREW]</span>
                      )}
                    </div>
                    <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.65)' }}>
                      HL: -{spec.humanityLoss} ({spec.humanityLossLabel}) {spec.armorSp > 0 ? `// SP ${spec.armorSp}` : ''} // Req: {spec.requirementText}
                    </div>
                  </div>
                  <span style={{ color: '#ffb700', fontWeight: 800, fontSize: '12px' }}>
                    {item.price.toLocaleString()} eb
                  </span>
                </div>
              );
            })}
        </div>

        {previewSpec && (
          <div
            style={{
              background: 'rgba(0, 0, 0, 0.5)',
              border: `1px solid ${eligibility.ok ? 'rgba(0, 240, 255, 0.35)' : 'var(--red-tint-border-strong)'}`,
              padding: '10px 12px',
              marginBottom: '14px',
              fontSize: '11.5px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px', marginBottom: '6px' }}>
              <span>
                HUMANITY:{' '}
                <strong style={{ color: 'var(--accent-label)' }}>
                  {currentHumanity.currentHumanity} → {projectedHumanity}
                </strong>
              </span>
              <span>
                EFFECTIVE BODY ARMOR SP:{' '}
                <strong style={{ color: 'var(--cyan)' }}>
                  {currentArmor.effectiveBodySp} → {projectedBodySp}
                </strong>
              </span>
            </div>
            {!eligibility.ok ? (
              <div style={{ color: 'var(--accent-highlight)', fontWeight: 700 }}>⛔ {eligibility.reason}</div>
            ) : (
              <div style={{ color: '#00ff88' }}>✓ Installation requirements satisfied.</div>
            )}
            {selectedMarket && !canAffordBuy && (
              <div style={{ color: '#ffb700', marginTop: '4px', fontWeight: 700 }}>
                ⚠ Insufficient funds: Wallet ({(character.inventory.cash || 0).toLocaleString()} eb) is below {selectedMarket.price.toLocaleString()} eb.
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
          <HudActionButton variant="secondary" size="sm" onClick={onClose} disabled={isBusy}>
            CANCEL
          </HudActionButton>
          {selectedOwned && (
            <HudActionButton
              variant="primary"
              size="sm"
              disabled={isBusy || !eligibility.ok}
              onClick={() => void onInstallOwned(selectedOwned, targetSystem)}
            >
              {isBusy ? 'INSTALLING...' : 'CONFIRM INSTALLATION'}
            </HudActionButton>
          )}
          {selectedMarket && (
            <HudActionButton
              variant="primary"
              size="sm"
              disabled={isBusy || !eligibility.ok || !canAffordBuy}
              onClick={() => void onBuyAndInstallFull(selectedMarket, targetSystem)}
            >
              {isBusy ? 'INSTALLING...' : `BUY & INSTALL (-${selectedMarket.price.toLocaleString()} EB)`}
            </HudActionButton>
          )}
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   3. REPLACE CYBERNETIC MODAL (20% TRADE-IN RULE)
   ============================================================ */
interface ReplaceCyberneticModalProps {
  character: CompleteCharacter;
  oldInstalled: InstalledCyberneticView;
  ownedReadyAssets: CyberneticAssetRecord[];
  marketplaceItems: CampaignMarketplaceItem[];
  isBusy: boolean;
  onClose: () => void;
  onConfirmReplace: (opts: {
    newSpec: CyberneticItemSpec;
    newMarketplaceItemId?: string;
    newAssetId?: string;
    finalCost: number;
  }) => Promise<void>;
}

export const ReplaceCyberneticModal: React.FC<ReplaceCyberneticModalProps> = ({
  character,
  oldInstalled,
  ownedReadyAssets,
  marketplaceItems,
  isBusy,
  onClose,
  onConfirmReplace,
}) => {
  const [selectedId, setSelectedId] = useState<string>('');
  const [search, setSearch] = useState('');

  const candidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list: {
      key: string;
      source: 'owned' | 'marketplace';
      spec: CyberneticItemSpec;
      marketplaceItemId?: string;
      assetId?: string;
    }[] = [];

    for (const a of ownedReadyAssets) {
      if (isSpecCompatibleWithSystem(a.bodySystem, oldInstalled.bodySystem)) {
        const spec = assetRecordToSpec(a);
        if (!q || spec.name.toLowerCase().includes(q)) {
          list.push({ key: `owned_${a.id}`, source: 'owned', spec, assetId: a.id });
        }
      }
    }

    for (const m of marketplaceItems) {
      const spec = marketplaceItemToCyberneticSpec(m);
      if (isSpecCompatibleWithSystem(spec.bodySystem, oldInstalled.bodySystem) && m.itemName !== oldInstalled.name) {
        if (!q || m.itemName.toLowerCase().includes(q)) {
          list.push({ key: `mkt_${m.id}`, source: 'marketplace', spec, marketplaceItemId: m.id });
        }
      }
    }
    return list;
  }, [ownedReadyAssets, marketplaceItems, oldInstalled, search]);

  const activeCandidate = candidates.find((c) => c.key === selectedId) || candidates[0] || null;
  const replacementCost =
    activeCandidate?.source === 'owned' ? 0 : activeCandidate?.spec.price || 0;

  const eligibility = activeCandidate
    ? validateInstallEligibility(character, activeCandidate.spec, oldInstalled.bodySystem, oldInstalled.slotId)
    : { ok: false as const, reason: 'Select a replacement cybernetic.' };

  const swapConflictReason = useMemo(() => {
    if (!activeCandidate || !eligibility.ok) return null;
    const simulated = applyReplaceCybernetic(
      character,
      oldInstalled,
      activeCandidate.spec,
      oldInstalled.bodySystem,
      character.inventory.cash || 0,
      activeCandidate.assetId
    );
    if (simulated.error || !simulated.character) {
      return simulated.error || 'Swap violates slot constraints.';
    }
    const afterSummary = evaluateCharacterCyberneticEffects(simulated.character);
    for (const cap of Object.values(afterSummary.slotCapacities)) {
      if (cap.installedCount > cap.totalCapacity) {
        return `Swap blocked: ${cap.label} would have ${cap.installedCount} installed > ${cap.totalCapacity} remaining capacity. Uninstall excess items first.`;
      }
    }
    return null;
  }, [character, oldInstalled, activeCandidate, eligibility.ok]);

  const walletCash = character.inventory.cash || 0;
  const canAfford = walletCash >= replacementCost;
  const canConfirmSwap = Boolean(activeCandidate && eligibility.ok && !swapConflictReason && canAfford);

  return (
    <div style={modalBackdropStyle} onClick={onClose}>
      <div style={modalCardStyle} onClick={(e) => e.stopPropagation()}>
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
          <div>
            <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.5px' }}>
              CYBERNETIC SWAP // REPLACED HARDWARE MOVES TO INVENTORY
            </div>
            <h3 style={{ margin: '2px 0 0', fontSize: '17px', color: '#ffb700' }}>
              REPLACE: {oldInstalled.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255,255,255,0.28)',
              color: '#fff',
              padding: '4px 10px',
              cursor: 'pointer',
              fontFamily: 'var(--font-mono)',
            }}
          >
            ✕
          </button>
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter replacement cyberware..."
          style={{ ...selectInputStyle, marginBottom: '10px' }}
        />

        <div style={{ maxHeight: '170px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '12px' }}>
          {candidates.length === 0 && (
            <div style={{ padding: '14px', textAlign: 'center', fontSize: '12px', color: 'rgba(255,255,255,0.58)' }}>
              No compatible replacement cyberware found in catalog or inventory for {oldInstalled.bodySystem}.
            </div>
          )}
          {candidates.map((c) => {
            const isSel = activeCandidate?.key === c.key;
            return (
              <div
                key={c.key}
                onClick={() => setSelectedId(c.key)}
                style={{
                  padding: '8px 10px',
                  cursor: 'pointer',
                  background: isSel ? 'rgba(255, 183, 0, 0.14)' : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${isSel ? '#ffb700' : 'rgba(255,255,255,0.14)'}`,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '12px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, color: '#fff' }}>
                    {c.spec.name}{' '}
                    {c.source === 'owned' && (
                      <span style={{ color: '#00ff88', fontSize: '10px' }}>[IN INVENTORY]</span>
                    )}
                  </div>
                  <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.62)' }}>
                    HL: -{c.spec.humanityLoss} {c.spec.armorSp > 0 ? `// SP ${c.spec.armorSp}` : ''}
                  </div>
                </div>
                <span style={{ color: '#ffb700', fontWeight: 800 }}>
                  {c.source === 'owned' ? '0 eb' : `${c.spec.price.toLocaleString()} eb`}
                </span>
              </div>
            );
          })}
        </div>

        {activeCandidate && (
          <div
            style={{
              background: 'rgba(0,0,0,0.55)',
              border: '1px solid rgba(255, 183, 0, 0.45)',
              padding: '12px',
              marginBottom: '14px',
              fontSize: '12px',
              display: 'flex',
              flexDirection: 'column',
              gap: '5px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'rgba(255,255,255,0.65)' }}>Unequipped Cyberware:</span>
              <span style={{ color: '#00ff88' }}>{oldInstalled.name} → Stored in Inventory</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'rgba(255,255,255,0.65)' }}>Replacement Cost:</span>
              <span>
                {activeCandidate.source === 'owned'
                  ? '0 eb (Already Owned)'
                  : `${replacementCost.toLocaleString()} eb`}
              </span>
            </div>
            <div
              style={{
                borderTop: '1px solid rgba(255,255,255,0.16)',
                marginTop: '4px',
                paddingTop: '6px',
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: '13.5px',
              }}
            >
              <strong style={{ color: '#ffb700' }}>TOTAL PAYABLE AMOUNT:</strong>
              <strong style={{ color: canAfford ? '#ffb700' : 'var(--accent-highlight)' }}>
                {replacementCost.toLocaleString()} eb
              </strong>
            </div>
            {!eligibility.ok && <div style={{ color: 'var(--accent-highlight)', fontWeight: 700 }}>⛔ {eligibility.reason}</div>}
            {swapConflictReason && <div style={{ color: 'var(--accent-highlight)', fontWeight: 700 }}>⛔ {swapConflictReason}</div>}
            {!canAfford && (
              <div style={{ color: 'var(--accent-highlight)', fontWeight: 700 }}>
                ⚠ Insufficient funds: Wallet has {walletCash.toLocaleString()} eb.
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <HudActionButton variant="secondary" size="sm" onClick={onClose} disabled={isBusy}>
            CANCEL
          </HudActionButton>
          <HudActionButton
            variant="primary"
            size="sm"
            disabled={isBusy || !canConfirmSwap}
            onClick={() =>
              activeCandidate &&
              void onConfirmReplace({
                newSpec: activeCandidate.spec,
                newMarketplaceItemId: activeCandidate.marketplaceItemId,
                newAssetId: activeCandidate.assetId,
                finalCost: replacementCost,
              })
            }
          >
            {isBusy ? 'REPLACING...' : `CONFIRM SWAP (-${replacementCost.toLocaleString()} EB)`}
          </HudActionButton>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   4. REMOVE CYBERNETIC CONFIRM MODAL (STORES IN INVENTORY)
   ============================================================ */
interface RemoveCyberneticModalProps {
  character: CompleteCharacter;
  installed: InstalledCyberneticView;
  isBusy: boolean;
  onClose: () => void;
  onConfirmRemove: () => Promise<void>;
}

export const RemoveCyberneticModal: React.FC<RemoveCyberneticModalProps> = ({
  character,
  installed,
  isBusy,
  onClose,
  onConfirmRemove,
}) => {
  const conflictCheck = useMemo(
    () => checkBorgwareRemovalConflict(character, installed),
    [character, installed]
  );

  return (
    <div style={modalBackdropStyle} onClick={onClose}>
      <div style={{ ...modalCardStyle, maxWidth: '520px' }} onClick={(e) => e.stopPropagation()}>
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.5px', marginBottom: '4px' }}>
          CYBERWARE EXTRACTION &amp; STORAGE
        </div>
        <h3 style={{ margin: '0 0 12px', fontSize: '18px', color: '#fff' }}>
          UNEQUIP {installed.name.toUpperCase()} TO INVENTORY?
        </h3>

        <div style={{ fontSize: '12px', color: 'rgba(255,255,255,0.8)', lineHeight: 1.5, marginBottom: '14px' }}>
          <div>• Destination: <strong style={{ color: '#00ff88' }}>Stored Cybernetics Inventory</strong> (can be re-equipped or sold for 50% later)</div>
          <div>• Humanity Loss Restored: <strong style={{ color: '#00ff88' }}>+{installed.humanityLoss}</strong></div>
          {installed.armorSp > 0 && (
            <div>• Cyberware Armor Removed: <strong style={{ color: 'var(--accent-label)' }}>SP {installed.armorSp}</strong> (recalculated against worn armor)</div>
          )}
          {installed.isFoundationalBase && installed.storageKind !== 'extra_housing' && (
            <div style={{ color: '#ffb700', marginTop: '6px' }}>
              ⚠ Removing foundational hardware will also clear option modules slotted directly into it.
            </div>
          )}
        </div>

        {conflictCheck.hasConflict && (
          <div
            style={{
              background: 'var(--red-tint-md)',
              border: '1.5px solid var(--red-bright)',
              padding: '10px 12px',
              marginBottom: '14px',
              fontSize: '11.5px',
            }}
          >
            <div style={{ fontWeight: 800, color: 'var(--accent-highlight)', marginBottom: '4px' }}>
              ⛔ REMOVAL BLOCKED — CAPACITY CONFLICT DETECTED
            </div>
            <div style={{ color: 'rgba(255,255,255,0.85)', marginBottom: '6px' }}>
              Removing <strong>{installed.name}</strong> reduces slot capacity below currently installed cybernetics. Uninstall the exceeding items below first:
            </div>
            {conflictCheck.conflicts.map((c) => (
              <div key={c.categoryKey} style={{ marginTop: '6px', paddingTop: '6px', borderTop: '1px solid rgba(255,255,255,0.12)' }}>
                <div style={{ color: '#ffb700', fontWeight: 700 }}>
                  {c.categoryLabel}: {c.currentlyInstalled} installed &gt; {c.newCapacity} remaining capacity (Exceeds by {c.exceedingCount})
                </div>
                <ul style={{ margin: '4px 0 0 16px', padding: 0, color: '#fff' }}>
                  {c.excessItems.map((ex) => (
                    <li key={ex.slotId}>{ex.name}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <HudActionButton variant="secondary" size="sm" onClick={onClose} disabled={isBusy}>
            CANCEL
          </HudActionButton>
          <HudActionButton
            variant="primary"
            size="sm"
            onClick={() => void onConfirmRemove()}
            disabled={isBusy || conflictCheck.hasConflict}
          >
            {isBusy
              ? 'STORING...'
              : conflictCheck.hasConflict
              ? 'RESOLVE CONFLICT FIRST'
              : 'STORE IN INVENTORY'}
          </HudActionButton>
        </div>
      </div>
    </div>
  );
};

/* ============================================================
   5. SELL CYBERNETIC MODAL (EQUIPPED OR STORED -> 50% EB REFUND)
   ============================================================ */
export type SellTargetInfo =
  | { kind: 'equipped'; installed: InstalledCyberneticView; resolvedPrice: number }
  | { kind: 'stored'; asset: CyberneticAssetRecord; resolvedPrice: number };

interface SellCyberneticModalProps {
  character: CompleteCharacter;
  target: SellTargetInfo;
  isBusy: boolean;
  onClose: () => void;
  onConfirmSell: (useFixerHaggle: boolean) => Promise<void>;
}

export const SellCyberneticModal: React.FC<SellCyberneticModalProps> = ({
  character,
  target,
  isBusy,
  onClose,
  onConfirmSell,
}) => {
  const [useFixerHaggle, setUseFixerHaggle] = useState(false);
  const itemName = target.kind === 'equipped' ? target.installed.name : target.asset.itemName;
  const origPrice = Math.max(0, target.resolvedPrice);
  const refund = computeSellValue(origPrice);
  const currentCash = character.inventory.cash || 0;

  const { normalizedRole, rank } = getEffectiveRoleAndRank(character);
  const rankMechanic = getFixerRankMechanicSummary(rank);
  const haggleStats = getFixerHaggleStats(character);
  const canFixerHaggleSell =
    normalizedRole === 'fixer' && rankMechanic.sellBonusRate > 0;
  const sellTier = derivePriceTier(origPrice, null);
  const sellDv = PRICE_TIER_HAGGLE_DV[sellTier];
  const haggledRefund = Math.round(refund * (1 + rankMechanic.sellBonusRate));

  const conflictCheck = useMemo(
    () =>
      target.kind === 'equipped'
        ? checkBorgwareRemovalConflict(character, target.installed)
        : { hasConflict: false, conflicts: [] },
    [character, target]
  );

  return (
    <div style={modalBackdropStyle} onClick={onClose}>
      <div style={{ ...modalCardStyle, maxWidth: '500px' }} onClick={(e) => e.stopPropagation()}>
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <div style={{ fontSize: '10px', color: '#ffb700', letterSpacing: '1.5px', marginBottom: '4px' }}>
          RIPPERDOC BUYBACK TERMINAL // 50% RESALE VALUE
        </div>
        <h3 style={{ margin: '0 0 12px', fontSize: '18px', color: '#fff' }}>
          SELL {itemName.toUpperCase()}?
        </h3>

        <div
          style={{
            background: 'rgba(0, 0, 0, 0.5)',
            border: '1px solid rgba(255, 183, 0, 0.45)',
            padding: '12px',
            marginBottom: '14px',
            fontSize: '12px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'rgba(255,255,255,0.65)' }}>Status:</span>
            <strong>{target.kind === 'equipped' ? 'Currently Equipped (Will Extract)' : 'Stored in Inventory'}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: 'rgba(255,255,255,0.65)' }}>Original Purchase Price:</span>
            <span>{origPrice.toLocaleString()} eb</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#00ff88', fontWeight: 700 }}>Resale Payout (50%):</span>
            <strong style={{ color: '#00ff88', fontSize: '14px' }}>+{refund.toLocaleString()} eb</strong>
          </div>
          {canFixerHaggleSell && (
            <div
              style={{
                background: 'rgba(255, 230, 0, 0.08)',
                border: '1px solid rgba(255, 230, 0, 0.4)',
                padding: '8px 10px',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  color: '#ffe600',
                  fontWeight: 700,
                  fontSize: '11.5px',
                }}
              >
                <input
                  type="checkbox"
                  checked={useFixerHaggle}
                  onChange={(e) => setUseFixerHaggle(e.target.checked)}
                  style={{ accentColor: '#ffe600' }}
                />
                <span>
                  Attempt Fixer Haggle (+{Math.round(rankMechanic.sellBonusRate * 100)}% → +
                  {haggledRefund.toLocaleString()} eb on success)
                </span>
              </label>
              <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.72)' }}>
                Check: 1d10 + {haggleStats.totalModifier} (COOL {haggleStats.cool} + Trading{' '}
                {haggleStats.trading} + Rank {haggleStats.fixerRank}) vs DV {sellDv}
              </div>
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.12)', paddingTop: '6px' }}>
            <span style={{ color: 'rgba(255,255,255,0.65)' }}>Wallet After Sale:</span>
            <strong style={{ color: '#ffb700' }}>
              {currentCash.toLocaleString()} eb →{' '}
              {(currentCash + (useFixerHaggle ? haggledRefund : refund)).toLocaleString()} eb
              {useFixerHaggle ? ' (if Haggle succeeds)' : ''}
            </strong>
          </div>
          {target.kind === 'equipped' && (
            <div style={{ color: '#00ff88', fontSize: '11px', marginTop: '4px' }}>
              • Restores +{target.installed.humanityLoss} Humanity Loss and recalculates Armor SP.
            </div>
          )}
        </div>

        {conflictCheck.hasConflict && (
          <div
            style={{
              background: 'var(--red-tint-md)',
              border: '1.5px solid var(--red-bright)',
              padding: '10px 12px',
              marginBottom: '14px',
              fontSize: '11.5px',
            }}
          >
            <div style={{ fontWeight: 800, color: 'var(--accent-highlight)', marginBottom: '4px' }}>
              ⛔ SALE BLOCKED — BORGWARE CAPACITY CONFLICT
            </div>
            <div style={{ color: 'rgba(255,255,255,0.85)' }}>
              Uninstall excess implants relying on <strong>{itemName}</strong> before selling it.
            </div>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
          <HudActionButton variant="secondary" size="sm" onClick={onClose} disabled={isBusy}>
            CANCEL
          </HudActionButton>
          <HudActionButton
            variant="primary"
            size="sm"
            onClick={() => void onConfirmSell(useFixerHaggle)}
            disabled={isBusy || conflictCheck.hasConflict}
          >
            {isBusy
              ? 'SELLING...'
              : useFixerHaggle
              ? `HAGGLE & SELL (+${refund.toLocaleString()}..${haggledRefund.toLocaleString()} EB)`
              : `CONFIRM SALE (+${refund.toLocaleString()} EB)`}
          </HudActionButton>
        </div>
      </div>
    </div>
  );
};
