import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  createCampaignPlayerTrade,
  fetchCampaignTradeRecipients,
  fetchTradeableCharacterItems,
  listCampaignPlayerTrades,
  respondCampaignPlayerTrade,
} from '../../../backend/campaigns/tradingService';
import { useCyberAudio } from '../../audio/useCyberAudio';
import {
  CampaignTradeRecipient,
  PlayerTradeMode,
  PlayerTradeRecord,
  TradeAssetKind,
  TradeAssetSelection,
} from '../../types/trading';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';

interface PlayerTradingPageProps {
  onNavigate: (routeId: string) => void;
}

type TradeTab = 'new_trade' | 'inbox' | 'history';
type ItemForEbDirection = 'sell_item_for_eb' | 'offer_eb_for_item';

const TRADE_MODE_META: Array<{
  mode: PlayerTradeMode;
  label: string;
  shortDesc: string;
  badge: string;
}> = [
  {
    mode: 'item_for_item',
    label: 'ITEMS ↔ ITEMS',
    shortDesc: 'Swap weapons, gear, ammo, or uninstalled cyberware directly.',
    badge: 'BARTER',
  },
  {
    mode: 'item_for_eb',
    label: 'ITEMS ↔ EB',
    shortDesc: 'Sell your items for Eurobucks or buy partner gear with EB.',
    badge: 'P2P SALE',
  },
  {
    mode: 'eb_for_eb',
    label: 'EB ↔ EB',
    shortDesc: 'Exchange Eurobuck amounts mutually between characters.',
    badge: 'EXCHANGE',
  },
  {
    mode: 'give',
    label: 'GIVE / GIFT',
    shortDesc: 'Transfer items and/or Eurobucks freely with nothing requested back.',
    badge: 'GIFT',
  },
];

function kindBadgeColor(kind: TradeAssetKind): string {
  switch (kind) {
    case 'weapon':
      return '#ff4d79';
    case 'cyberware':
      return '#00f0ff';
    case 'ammo':
      return '#ffb700';
    default:
      return '#00ff88';
  }
}

function tradeModeLabel(mode: PlayerTradeMode): string {
  switch (mode) {
    case 'item_for_item':
      return 'ITEMS ↔ ITEMS';
    case 'item_for_eb':
      return 'ITEMS ↔ EB';
    case 'eb_for_eb':
      return 'EB ↔ EB';
    case 'give':
      return 'GIVE / GIFT';
  }
}

function statusBadgeColors(status: PlayerTradeRecord['status']): { border: string; color: string; bg: string } {
  switch (status) {
    case 'accepted':
      return { border: '#00ff88', color: '#00ff88', bg: 'rgba(0, 255, 136, 0.12)' };
    case 'declined':
      return { border: '#ff4d79', color: '#ff8da6', bg: 'rgba(255, 77, 121, 0.14)' };
    case 'cancelled':
      return { border: 'rgba(255,255,255,0.3)', color: '#b8b8cb', bg: 'rgba(255,255,255,0.06)' };
    default:
      return { border: '#ffb700', color: '#ffb700', bg: 'rgba(255, 183, 0, 0.12)' };
  }
}

interface AssetSelectorColumnProps {
  title: string;
  accentColor: string;
  ownerLabel: string;
  availableCash: number;
  items: TradeAssetSelection[];
  selectedItems: TradeAssetSelection[];
  isLoading?: boolean;
  onToggleItem: (item: TradeAssetSelection) => void;
  onChangeQty: (kind: TradeAssetKind, id: string, qty: number, maxQty: number) => void;
}

const AssetSelectorColumn: React.FC<AssetSelectorColumnProps> = ({
  title,
  accentColor,
  ownerLabel,
  availableCash,
  items,
  selectedItems,
  isLoading = false,
  onToggleItem,
  onChangeQty,
}) => {
  const [search, setSearch] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | TradeAssetKind>('all');

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      if (kindFilter !== 'all' && it.kind !== kindFilter) return false;
      if (!q) return true;
      return (
        it.name.toLowerCase().includes(q) ||
        it.category.toLowerCase().includes(q) ||
        (it.summary || '').toLowerCase().includes(q)
      );
    });
  }, [items, search, kindFilter]);

  return (
    <div
      style={{
        background: 'rgba(10, 11, 18, 0.94)',
        border: `1px solid ${accentColor}`,
        padding: '12px',
        display: 'flex',
        flexDirection: 'column',
        gap: '10px',
        minWidth: 0,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '14px', fontWeight: 800, color: accentColor }}>
            {title}
          </div>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255,255,255,0.72)' }}>
            {ownerLabel} • Balance: <strong style={{ color: '#ffb700' }}>{availableCash.toLocaleString()} eb</strong>
          </div>
        </div>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            fontWeight: 800,
            padding: '3px 8px',
            border: `1px solid ${accentColor}`,
            color: accentColor,
          }}
        >
          {selectedItems.length} SELECTED
        </span>
      </div>

      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search weapons, gear, ammo, cyberware..."
          style={{
            flex: '1 1 180px',
            minWidth: 0,
            background: '#06070c',
            border: '1px solid rgba(255,255,255,0.2)',
            color: '#ffffff',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            padding: '7px 10px',
          }}
        />
        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as 'all' | TradeAssetKind)}
          style={{
            background: '#06070c',
            border: '1px solid rgba(255,255,255,0.2)',
            color: '#ffffff',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            padding: '7px 8px',
          }}
        >
          <option value="all">ALL TYPES</option>
          <option value="weapon">WEAPONS</option>
          <option value="gear">GEAR &amp; ARMOR</option>
          <option value="ammo">AMMO</option>
          <option value="cyberware">CYBERWARE (UNINSTALLED)</option>
        </select>
      </div>

      {isLoading ? (
        <div style={{ padding: '20px', textAlign: 'center', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#00f0ff' }}>
          LOADING TRADEABLE INVENTORY...
        </div>
      ) : filteredItems.length === 0 ? (
        <div
          style={{
            padding: '18px 12px',
            textAlign: 'center',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            color: '#9b9bb5',
            border: '1px dashed rgba(255,255,255,0.14)',
          }}
        >
          No matching tradeable items found. (Installed cyberware must be uninstalled before trading.)
        </div>
      ) : (
        <div
          style={{
            maxHeight: '290px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
            paddingRight: '2px',
          }}
        >
          {filteredItems.map((item) => {
            const picked = selectedItems.find((s) => s.kind === item.kind && s.id === item.id);
            const isSelected = Boolean(picked);
            const badgeColor = kindBadgeColor(item.kind);
            const canPickQty = item.qty > 1 && (item.kind === 'gear' || item.kind === 'ammo');

            return (
              <div
                key={`${item.kind}:${item.id}`}
                style={{
                  background: isSelected ? 'rgba(0, 240, 255, 0.08)' : 'rgba(6, 7, 12, 0.9)',
                  border: `1px solid ${isSelected ? accentColor : 'rgba(255,255,255,0.12)'}`,
                  padding: '8px 10px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  flexWrap: 'wrap',
                }}
              >
                <button
                  type="button"
                  onClick={() => onToggleItem(item)}
                  style={{
                    flex: '1 1 180px',
                    minWidth: 0,
                    minHeight: '36px',
                    background: 'transparent',
                    border: 'none',
                    padding: 0,
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '9.5px',
                        fontWeight: 900,
                        color: badgeColor,
                        border: `1px solid ${badgeColor}`,
                        padding: '1px 5px',
                        textTransform: 'uppercase',
                      }}
                    >
                      {item.kind}
                    </span>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: 700, color: '#ffffff' }}>
                      {item.name}
                    </span>
                    {item.qty > 1 && (
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffb700', fontWeight: 800 }}>
                        x{item.qty}
                      </span>
                    )}
                  </div>
                  {item.summary && (
                    <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'rgba(255,255,255,0.62)' }}>
                      {item.summary}
                    </span>
                  )}
                </button>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                  {isSelected && canPickQty && (
                    <label style={{ display: 'flex', alignItems: 'center', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#b8b8cb' }}>
                      QTY
                      <input
                        type="number"
                        min={1}
                        max={item.qty}
                        value={picked?.qty ?? 1}
                        onChange={(e) => {
                          const v = parseInt(e.target.value, 10);
                          onChangeQty(item.kind, item.id, isNaN(v) ? 1 : v, item.qty);
                        }}
                        style={{
                          width: '52px',
                          background: '#05060a',
                          border: `1px solid ${accentColor}`,
                          color: '#ffffff',
                          textAlign: 'center',
                          fontWeight: 800,
                          padding: '4px',
                        }}
                      />
                    </label>
                  )}

                  <button
                    type="button"
                    onClick={() => onToggleItem(item)}
                    style={{
                      minHeight: '34px',
                      padding: '4px 10px',
                      background: isSelected ? accentColor : 'rgba(255,255,255,0.06)',
                      border: `1px solid ${isSelected ? accentColor : 'rgba(255,255,255,0.25)'}`,
                      color: isSelected ? '#05070c' : '#ffffff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      fontWeight: 900,
                      cursor: 'pointer',
                    }}
                  >
                    {isSelected ? '✓ ADDED' : '+ ADD'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const PlayerTradingPage: React.FC<PlayerTradingPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const {
    activeCampaign,
    activeRole,
    activeCharacter,
    playerCharacters,
    refreshActiveCharacter,
    refreshPlayerCharacters,
  } = useCampaign();
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const isGm = activeRole === 'gm';
  const [activeTab, setActiveTab] = useState<TradeTab>('new_trade');
  const [recipients, setRecipients] = useState<CampaignTradeRecipient[]>([]);
  const [trades, setTrades] = useState<PlayerTradeRecord[]>([]);
  const [isLoadingInitial, setIsLoadingInitial] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Composer state
  const [initiatorCharacterId, setInitiatorCharacterId] = useState<string>('');
  const [recipientCharacterId, setRecipientCharacterId] = useState<string>('');
  const [tradeMode, setTradeMode] = useState<PlayerTradeMode>('item_for_item');
  const [itemForEbDirection, setItemForEbDirection] = useState<ItemForEbDirection>('sell_item_for_eb');
  const [executeGiftImmediately, setExecuteGiftImmediately] = useState<boolean>(true);

  const [initiatorItems, setInitiatorItems] = useState<TradeAssetSelection[]>([]);
  const [initiatorCash, setInitiatorCash] = useState<number>(0);
  const [isLoadingInitItems, setIsLoadingInitItems] = useState(false);

  const [recipientItems, setRecipientItems] = useState<TradeAssetSelection[]>([]);
  const [recipientCash, setRecipientCash] = useState<number>(0);
  const [isLoadingRecItems, setIsLoadingRecItems] = useState(false);

  const [offeredItems, setOfferedItems] = useState<TradeAssetSelection[]>([]);
  const [requestedItems, setRequestedItems] = useState<TradeAssetSelection[]>([]);
  const [offeredEb, setOfferedEb] = useState<string>('0');
  const [requestedEb, setRequestedEb] = useState<string>('0');
  const [tradeNote, setTradeNote] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [respondingTradeId, setRespondingTradeId] = useState<string | null>(null);

  const loadWorkspaceData = useCallback(async () => {
    if (!activeCampaign?.id) return;
    setIsLoadingInitial(true);
    setPageError(null);
    const [recRes, trdRes] = await Promise.all([
      fetchCampaignTradeRecipients(activeCampaign.id),
      listCampaignPlayerTrades(activeCampaign.id, 80),
    ]);
    if (recRes.error) {
      setPageError(recRes.error);
    } else {
      setRecipients(recRes.recipients);
    }
    if (trdRes.error) {
      setPageError((prev) => prev || trdRes.error || null);
    } else {
      setTrades(trdRes.trades);
    }
    setIsLoadingInitial(false);
  }, [activeCampaign?.id]);

  useEffect(() => {
    void loadWorkspaceData();
  }, [loadWorkspaceData]);

  // Own PCs eligible to initiate trades (or any PC for GM preview/facilitation)
  const senderCandidates = useMemo(() => {
    if (isGm) return recipients;
    return recipients.filter((r) => r.isOwnCharacter);
  }, [isGm, recipients]);

  const partnerCandidates = useMemo(() => {
    return recipients.filter((r) => r.characterId !== initiatorCharacterId);
  }, [recipients, initiatorCharacterId]);

  useEffect(() => {
    if (senderCandidates.length === 0) {
      setInitiatorCharacterId('');
      return;
    }
    if (
      initiatorCharacterId &&
      senderCandidates.some((c) => c.characterId === initiatorCharacterId)
    ) {
      return;
    }
    const activeMatch =
      activeCharacter &&
      activeCharacter.characterType === 'pc' &&
      senderCandidates.find((c) => c.characterId === activeCharacter.id);
    setInitiatorCharacterId(activeMatch ? activeMatch.characterId : senderCandidates[0].characterId);
  }, [senderCandidates, activeCharacter, initiatorCharacterId]);

  useEffect(() => {
    if (partnerCandidates.length === 0) {
      setRecipientCharacterId('');
      return;
    }
    if (
      recipientCharacterId &&
      partnerCandidates.some((c) => c.characterId === recipientCharacterId)
    ) {
      return;
    }
    const externalPartner = partnerCandidates.find((c) => !c.isOwnCharacter);
    setRecipientCharacterId(
      externalPartner ? externalPartner.characterId : partnerCandidates[0].characterId
    );
  }, [partnerCandidates, recipientCharacterId]);

  const loadInitiatorCatalog = useCallback(async () => {
    if (!activeCampaign?.id || !initiatorCharacterId) {
      setInitiatorItems([]);
      setInitiatorCash(0);
      return;
    }
    setIsLoadingInitItems(true);
    const res = await fetchTradeableCharacterItems(activeCampaign.id, initiatorCharacterId);
    if (res.catalog) {
      setInitiatorItems(res.catalog.items);
      setInitiatorCash(res.catalog.cash);
    } else if (res.error) {
      setPageError(res.error);
    }
    setOfferedItems([]);
    setIsLoadingInitItems(false);
  }, [activeCampaign?.id, initiatorCharacterId]);

  const loadRecipientCatalog = useCallback(async () => {
    if (!activeCampaign?.id || !recipientCharacterId) {
      setRecipientItems([]);
      setRecipientCash(0);
      return;
    }
    setIsLoadingRecItems(true);
    const res = await fetchTradeableCharacterItems(activeCampaign.id, recipientCharacterId);
    if (res.catalog) {
      setRecipientItems(res.catalog.items);
      setRecipientCash(res.catalog.cash);
    } else if (res.error) {
      setPageError(res.error);
    }
    setRequestedItems([]);
    setIsLoadingRecItems(false);
  }, [activeCampaign?.id, recipientCharacterId]);

  useEffect(() => {
    void loadInitiatorCatalog();
  }, [loadInitiatorCatalog]);

  useEffect(() => {
    void loadRecipientCatalog();
  }, [loadRecipientCatalog]);

  const toggleSelection = (
    setter: React.Dispatch<React.SetStateAction<TradeAssetSelection[]>>,
    item: TradeAssetSelection
  ) => {
    playClickSfx();
    setter((prev) => {
      const exists = prev.some((p) => p.kind === item.kind && p.id === item.id);
      if (exists) {
        return prev.filter((p) => !(p.kind === item.kind && p.id === item.id));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateSelectionQty = (
    setter: React.Dispatch<React.SetStateAction<TradeAssetSelection[]>>,
    kind: TradeAssetKind,
    id: string,
    qty: number,
    maxQty: number
  ) => {
    const safeQty = Math.max(1, Math.min(maxQty, qty));
    setter((prev) =>
      prev.map((p) => (p.kind === kind && p.id === id ? { ...p, qty: safeQty } : p))
    );
  };

  const handleModeSwitch = (nextMode: PlayerTradeMode) => {
    playClickSfx();
    setTradeMode(nextMode);
    setFeedback(null);
    if (nextMode === 'item_for_item') {
      setOfferedEb('0');
      setRequestedEb('0');
    } else if (nextMode === 'eb_for_eb') {
      setOfferedItems([]);
      setRequestedItems([]);
    } else if (nextMode === 'give') {
      setRequestedItems([]);
      setRequestedEb('0');
    }
  };

  const incomingPendingTrades = useMemo(
    () =>
      trades.filter(
        (t) =>
          t.status === 'pending' &&
          (t.recipientUserId === user?.id || (isGm && t.initiatorUserId !== user?.id))
      ),
    [trades, user?.id, isGm]
  );

  const outgoingPendingTrades = useMemo(
    () => trades.filter((t) => t.status === 'pending' && t.initiatorUserId === user?.id),
    [trades, user?.id]
  );

  const historicalTrades = useMemo(
    () => trades.filter((t) => t.status !== 'pending'),
    [trades]
  );

  const initiatorMeta = senderCandidates.find((r) => r.characterId === initiatorCharacterId);
  const recipientMeta = partnerCandidates.find((r) => r.characterId === recipientCharacterId);

  const handleSubmitTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCampaign?.id || !initiatorCharacterId || !recipientCharacterId || isSubmitting) return;

    setFeedback(null);
    const parsedOfferedEb = Math.max(0, parseInt(offeredEb, 10) || 0);
    const parsedRequestedEb = Math.max(0, parseInt(requestedEb, 10) || 0);

    let payloadOfferedItems = offeredItems;
    let payloadRequestedItems = requestedItems;
    let payloadOfferedEb = parsedOfferedEb;
    let payloadRequestedEb = parsedRequestedEb;

    if (tradeMode === 'item_for_item') {
      payloadOfferedEb = 0;
      payloadRequestedEb = 0;
    } else if (tradeMode === 'item_for_eb') {
      if (itemForEbDirection === 'sell_item_for_eb') {
        payloadOfferedEb = 0;
        payloadRequestedItems = [];
      } else {
        payloadOfferedItems = [];
        payloadRequestedEb = 0;
      }
    } else if (tradeMode === 'eb_for_eb') {
      payloadOfferedItems = [];
      payloadRequestedItems = [];
    } else if (tradeMode === 'give') {
      payloadRequestedItems = [];
      payloadRequestedEb = 0;
    }

    setIsSubmitting(true);
    playModalSfx();
    const res = await createCampaignPlayerTrade({
      campaignId: activeCampaign.id,
      initiatorCharacterId,
      recipientCharacterId,
      tradeMode,
      offeredEb: payloadOfferedEb,
      requestedEb: payloadRequestedEb,
      offeredItems: payloadOfferedItems,
      requestedItems: payloadRequestedItems,
      note: tradeNote,
      executeImmediately: tradeMode === 'give' && executeGiftImmediately,
    });
    setIsSubmitting(false);

    if (res.error) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    setOfferedItems([]);
    setRequestedItems([]);
    setOfferedEb('0');
    setRequestedEb('0');
    setTradeNote('');

    await Promise.all([
      loadWorkspaceData(),
      loadInitiatorCatalog(),
      loadRecipientCatalog(),
      refreshPlayerCharacters(),
      refreshActiveCharacter(),
    ]);

    if (res.status === 'accepted') {
      setFeedback({
        type: 'success',
        text: `Gift delivered directly to ${recipientMeta?.characterName || 'recipient'}! Inventories and Eurobucks updated.`,
      });
    } else {
      setFeedback({
        type: 'success',
        text: `Trade offer sent to ${recipientMeta?.characterName || 'recipient'}. They can accept or decline anytime outside Downtime.`,
      });
      setActiveTab('inbox');
    }
  };

  const handleRespondTrade = async (trade: PlayerTradeRecord, action: 'accept' | 'decline' | 'cancel') => {
    if (!activeCampaign?.id || respondingTradeId) return;
    setFeedback(null);
    setRespondingTradeId(trade.id);
    playModalSfx();

    const res = await respondCampaignPlayerTrade(activeCampaign.id, trade.id, action);
    setRespondingTradeId(null);

    if (res.error) {
      setFeedback({ type: 'error', text: res.error });
      return;
    }

    await Promise.all([
      loadWorkspaceData(),
      loadInitiatorCatalog(),
      loadRecipientCatalog(),
      refreshPlayerCharacters(),
      refreshActiveCharacter(),
    ]);

    setFeedback({
      type: 'success',
      text:
        action === 'accept'
          ? `Trade completed between ${trade.initiatorCharacterName} and ${trade.recipientCharacterName}.`
          : action === 'decline'
          ? `Trade offer from ${trade.initiatorCharacterName} declined.`
          : 'Trade offer cancelled.',
    });
  };

  const renderTradeCard = (trade: PlayerTradeRecord) => {
    const isIncoming = trade.recipientUserId === user?.id;
    const isOutgoing = trade.initiatorUserId === user?.id;
    const colors = statusBadgeColors(trade.status);
    const busy = respondingTradeId === trade.id;

    return (
      <div
        key={trade.id}
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: `1px solid ${trade.status === 'pending' && isIncoming ? '#00f0ff' : 'var(--red-tint-border)'}`,
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                fontWeight: 900,
                padding: '2px 7px',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                background: 'rgba(0, 240, 255, 0.1)',
              }}
            >
              {tradeModeLabel(trade.tradeMode)}
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '10px',
                fontWeight: 900,
                padding: '2px 7px',
                border: `1px solid ${colors.border}`,
                color: colors.color,
                background: colors.bg,
                textTransform: 'uppercase',
              }}
            >
              {trade.status}
            </span>
          </div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#9b9bb5' }}>
            {trade.createdAt ? new Date(trade.createdAt).toLocaleString() : ''}
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
            gap: '10px',
          }}
        >
          {/* Initiator Side */}
          <div style={{ background: 'rgba(6, 7, 12, 0.9)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff', fontWeight: 800 }}>
              OFFERED BY {trade.initiatorCharacterName.toUpperCase()} ({trade.initiatorOwnerName})
            </div>
            <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
              {trade.offeredEb > 0 && (
                <div style={{ color: '#ffb700', fontWeight: 800 }}>
                  💶 {trade.offeredEb.toLocaleString()} eb
                </div>
              )}
              {trade.offeredItems.map((it, idx) => (
                <div key={`${it.id}-${idx}`} style={{ color: '#ffffff' }}>
                  • [{it.kind.toUpperCase()}] {it.name} {it.qty > 1 ? `×${it.qty}` : ''}
                </div>
              ))}
              {trade.offeredEb === 0 && trade.offeredItems.length === 0 && (
                <div style={{ color: '#8f8fa8' }}>Nothing offered</div>
              )}
            </div>
          </div>

          {/* Recipient Side */}
          <div style={{ background: 'rgba(6, 7, 12, 0.9)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00ff88', fontWeight: 800 }}>
              {trade.tradeMode === 'give'
                ? `RECIPIENT: ${trade.recipientCharacterName.toUpperCase()} (${trade.recipientOwnerName})`
                : `REQUESTED FROM ${trade.recipientCharacterName.toUpperCase()} (${trade.recipientOwnerName})`}
            </div>
            <div style={{ marginTop: '6px', display: 'flex', flexDirection: 'column', gap: '4px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
              {trade.tradeMode === 'give' ? (
                <div style={{ color: '#00ff88' }}>🎁 Gift (no return payment requested)</div>
              ) : (
                <>
                  {trade.requestedEb > 0 && (
                    <div style={{ color: '#ffb700', fontWeight: 800 }}>
                      💶 {trade.requestedEb.toLocaleString()} eb
                    </div>
                  )}
                  {trade.requestedItems.map((it, idx) => (
                    <div key={`${it.id}-${idx}`} style={{ color: '#ffffff' }}>
                      • [{it.kind.toUpperCase()}] {it.name} {it.qty > 1 ? `×${it.qty}` : ''}
                    </div>
                  ))}
                  {trade.requestedEb === 0 && trade.requestedItems.length === 0 && (
                    <div style={{ color: '#8f8fa8' }}>Nothing requested</div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>

        {trade.note && (
          <div style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: 'rgba(255,255,255,0.8)', borderLeft: '2px solid #00f0ff', paddingLeft: '8px' }}>
            “{trade.note}”
          </div>
        )}

        {trade.status === 'pending' && (
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {(isIncoming || isGm) && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRespondTrade(trade, 'decline')}
                  style={{
                    minHeight: '38px',
                    padding: '6px 14px',
                    background: 'transparent',
                    border: '1px solid #ff4d79',
                    color: '#ff8da6',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: busy ? 'not-allowed' : 'pointer',
                  }}
                >
                  DECLINE
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRespondTrade(trade, 'accept')}
                  style={{
                    minHeight: '38px',
                    padding: '6px 16px',
                    background: '#00ff88',
                    border: 'none',
                    color: '#05070c',
                    fontFamily: 'var(--font-display)',
                    fontSize: '12.5px',
                    fontWeight: 900,
                    cursor: busy ? 'not-allowed' : 'pointer',
                  }}
                >
                  {busy ? 'PROCESSING...' : '✓ ACCEPT & SWAP'}
                </button>
              </>
            )}

            {(isOutgoing || isGm) && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRespondTrade(trade, 'cancel')}
                style={{
                  minHeight: '38px',
                  padding: '6px 14px',
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.28)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: busy ? 'not-allowed' : 'pointer',
                }}
              >
                CANCEL OFFER
              </button>
            )}
          </div>
        )}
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

        <PageTopHeader
          title="CREW TRADING EXCHANGE"
          subtitle="BARTER // BUY & SELL // TRANSFER OUTSIDE DOWNTIME"
          characterName={initiatorMeta?.characterName || activeCharacter?.characterName || ''}
          readOnlyName
          progress={100}
          onHover={playHoverSfx}
          actionRight={
            <button
              type="button"
              onClick={() => {
                playClickSfx();
                void loadWorkspaceData();
              }}
              style={{
                background: 'rgba(0, 240, 255, 0.12)',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                padding: '8px 14px',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              ⟳ SYNC TRADES
            </button>
          }
        />

        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="trading"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0, maxWidth: '100%' }}>
            {/* Outside Downtime Banner */}
            <div
              style={{
                background: 'rgba(0, 240, 255, 0.08)',
                border: '1px solid rgba(0, 240, 255, 0.45)',
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: '#e6faff' }}>
                <strong style={{ color: '#00f0ff', fontFamily: 'var(--font-mono)' }}>● OPEN 24/7 (OUTSIDE DOWNTIME):</strong>{' '}
                Trade items, weapons, uninstalled cyberware, or Eurobucks with fellow Player Characters anytime — no Downtime action required.
              </div>
              {playerCharacters.length === 0 && !isGm && (
                <button
                  type="button"
                  onClick={() => onNavigate('character-creator')}
                  style={{
                    background: 'var(--red-neon)',
                    border: 'none',
                    color: '#fff',
                    fontFamily: 'var(--font-display)',
                    fontSize: '12px',
                    fontWeight: 800,
                    padding: '7px 14px',
                    cursor: 'pointer',
                  }}
                >
                  + CREATE CHARACTER FIRST
                </button>
              )}
            </div>

            {(pageError || feedback) && (
              <div
                style={{
                  background:
                    feedback?.type === 'success'
                      ? 'rgba(0, 255, 136, 0.12)'
                      : 'var(--red-tint-sm)',
                  border: `1.5px solid ${
                    feedback?.type === 'success' ? '#00ff88' : 'var(--red-neon)'
                  }`,
                  padding: '11px 14px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  color: feedback?.type === 'success' ? '#b7ffd9' : '#ffd0da',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <span>{feedback ? feedback.text : pageError}</span>
                <button
                  type="button"
                  onClick={() => {
                    setFeedback(null);
                    setPageError(null);
                  }}
                  style={{ background: 'none', border: 'none', color: '#ffffff', cursor: 'pointer', fontWeight: 900 }}
                >
                  ✕
                </button>
              </div>
            )}

            {/* Navigation Tabs */}
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {[
                { id: 'new_trade' as const, label: '⇄ NEW TRADE / GIFT' },
                {
                  id: 'inbox' as const,
                  label: `📥 PENDING OFFERS (${incomingPendingTrades.length + outgoingPendingTrades.length})`,
                },
                { id: 'history' as const, label: `📜 TRADE HISTORY (${historicalTrades.length})` },
              ].map((t) => {
                const active = activeTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      setActiveTab(t.id);
                    }}
                    style={{
                      minHeight: '42px',
                      padding: '8px 16px',
                      background: active ? 'var(--red-neon)' : 'rgba(10, 11, 18, 0.94)',
                      border: `1px solid ${active ? 'var(--accent-highlight)' : 'var(--red-tint-border)'}`,
                      color: '#ffffff',
                      fontFamily: 'var(--font-display)',
                      fontSize: '13px',
                      fontWeight: 800,
                      letterSpacing: '0.8px',
                      cursor: 'pointer',
                    }}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>

            {isLoadingInitial ? (
              <div style={{ padding: '40px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: '#00f0ff' }}>
                ⚡ INITIALIZING CREW TRADING EXCHANGE...
              </div>
            ) : activeTab === 'new_trade' ? (
              senderCandidates.length === 0 || partnerCandidates.length === 0 ? (
                <div
                  style={{
                    padding: '32px 20px',
                    textAlign: 'center',
                    background: 'rgba(10, 11, 18, 0.9)',
                    border: '1px dashed var(--red-tint-border)',
                    fontFamily: 'var(--font-mono)',
                    color: '#d0d0e0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    alignItems: 'center',
                  }}
                >
                  <strong style={{ fontSize: '15px', color: '#ffffff' }}>
                    {senderCandidates.length === 0
                      ? 'YOU NEED A PLAYER CHARACTER TO TRADE'
                      : 'NO OTHER PLAYER CHARACTERS IN CAMPAIGN YET'}
                  </strong>
                  <span style={{ fontSize: '12.5px', color: '#9b9bb5', maxWidth: '500px' }}>
                    {senderCandidates.length === 0
                      ? 'Create a Player Character first, then return here anytime to trade gear or Eurobucks with crewmates.'
                      : 'At least two Player Characters must exist in the campaign to exchange items or Eurobucks.'}
                  </span>
                </div>
              ) : (
                <form onSubmit={(e) => void handleSubmitTrade(e)} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* Step 1: Trade Mode */}
                  <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid var(--red-border)', padding: '14px' }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff', fontWeight: 800, marginBottom: '8px' }}>
                      STEP 1 // CHOOSE TRADE AGREEMENT TYPE
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '8px' }}>
                      {TRADE_MODE_META.map((opt) => {
                        const selected = tradeMode === opt.mode;
                        return (
                          <button
                            key={opt.mode}
                            type="button"
                            onClick={() => handleModeSwitch(opt.mode)}
                            style={{
                              textAlign: 'left',
                              padding: '10px',
                              minHeight: '44px',
                              cursor: 'pointer',
                              background: selected
                                ? 'linear-gradient(135deg, var(--red-tint-md), rgba(14, 15, 24, 0.96))'
                                : 'rgba(6, 7, 12, 0.9)',
                              border: `1.5px solid ${selected ? 'var(--red-neon)' : 'rgba(255,255,255,0.14)'}`,
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '4px',
                            }}
                          >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                              <span style={{ fontFamily: 'var(--font-display)', fontSize: '13.5px', fontWeight: 800, color: '#ffffff' }}>
                                {opt.label}
                              </span>
                              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9.5px', color: selected ? '#00f0ff' : '#ffb700', fontWeight: 800 }}>
                                {opt.badge}
                              </span>
                            </div>
                            <span style={{ fontFamily: 'var(--font-body)', fontSize: '12.5px', color: 'rgba(255,255,255,0.72)' }}>
                              {opt.shortDesc}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Step 2: Select Characters */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '12px' }}>
                    <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid rgba(0, 240, 255, 0.45)', padding: '12px' }}>
                      <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff', fontWeight: 800, marginBottom: '6px' }}>
                        STEP 2A // YOUR CHARACTER
                      </label>
                      <select
                        value={initiatorCharacterId}
                        onChange={(e) => setInitiatorCharacterId(e.target.value)}
                        style={{
                          width: '100%',
                          background: '#06070c',
                          border: '1px solid #00f0ff',
                          color: '#ffffff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '13px',
                          padding: '9px',
                        }}
                      >
                        {senderCandidates.map((c) => (
                          <option key={c.characterId} value={c.characterId}>
                            {c.characterName} ({c.characterRole}) — {c.cash.toLocaleString()} eb{c.isActiveForOwner ? ' ★ ACTIVE' : ''}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid rgba(0, 255, 136, 0.45)', padding: '12px' }}>
                      <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00ff88', fontWeight: 800, marginBottom: '6px' }}>
                        STEP 2B // RECIPIENT / TRADING PARTNER
                      </label>
                      <select
                        value={recipientCharacterId}
                        onChange={(e) => setRecipientCharacterId(e.target.value)}
                        style={{
                          width: '100%',
                          background: '#06070c',
                          border: '1px solid #00ff88',
                          color: '#ffffff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '13px',
                          padding: '9px',
                        }}
                      >
                        {partnerCandidates.map((c) => (
                          <option key={c.characterId} value={c.characterId}>
                            {c.characterName} — {c.ownerDisplayName} ({c.characterRole}, {c.cash.toLocaleString()} eb)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Step 3: Configure Mode Details */}
                  {tradeMode === 'item_for_eb' && (
                    <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid rgba(255, 183, 0, 0.45)', padding: '12px', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#ffb700', fontWeight: 800 }}>
                        ITEM ↔ EB DIRECTION:
                      </span>
                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => {
                            playClickSfx();
                            setItemForEbDirection('sell_item_for_eb');
                            setRequestedItems([]);
                            setOfferedEb('0');
                          }}
                          style={{
                            minHeight: '38px',
                            padding: '6px 12px',
                            background: itemForEbDirection === 'sell_item_for_eb' ? '#ffb700' : 'transparent',
                            border: '1px solid #ffb700',
                            color: itemForEbDirection === 'sell_item_for_eb' ? '#05070c' : '#ffb700',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11.5px',
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          SELL MY ITEM(S) FOR PARTNER&apos;S EB
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playClickSfx();
                            setItemForEbDirection('offer_eb_for_item');
                            setOfferedItems([]);
                            setRequestedEb('0');
                          }}
                          style={{
                            minHeight: '38px',
                            padding: '6px 12px',
                            background: itemForEbDirection === 'offer_eb_for_item' ? '#00f0ff' : 'transparent',
                            border: '1px solid #00f0ff',
                            color: itemForEbDirection === 'offer_eb_for_item' ? '#05070c' : '#00f0ff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11.5px',
                            fontWeight: 900,
                            cursor: 'pointer',
                          }}
                        >
                          OFFER MY EB FOR PARTNER&apos;S ITEM(S)
                        </button>
                      </div>
                    </div>
                  )}

                  {/* EB inputs where active */}
                  {(tradeMode === 'eb_for_eb' || tradeMode === 'give' || tradeMode === 'item_for_eb') && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '12px' }}>
                      {(tradeMode === 'eb_for_eb' ||
                        tradeMode === 'give' ||
                        (tradeMode === 'item_for_eb' && itemForEbDirection === 'offer_eb_for_item')) && (
                        <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid #00f0ff', padding: '12px' }}>
                          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff', fontWeight: 800, marginBottom: '6px' }}>
                            EUROBUCKS YOU SEND (MAX {initiatorCash.toLocaleString()} eb)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={initiatorCash}
                            value={offeredEb}
                            onChange={(e) => setOfferedEb(e.target.value)}
                            style={{
                              width: '100%',
                              background: '#06070c',
                              border: '1px solid #ffb700',
                              color: '#ffb700',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '16px',
                              fontWeight: 900,
                              padding: '8px 10px',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                      )}

                      {(tradeMode === 'eb_for_eb' ||
                        (tradeMode === 'item_for_eb' && itemForEbDirection === 'sell_item_for_eb')) && (
                        <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid #00ff88', padding: '12px' }}>
                          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00ff88', fontWeight: 800, marginBottom: '6px' }}>
                            EUROBUCKS YOU REQUEST FROM {recipientMeta?.characterName.toUpperCase() || 'PARTNER'} (HAS {recipientCash.toLocaleString()} eb)
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={recipientCash}
                            value={requestedEb}
                            onChange={(e) => setRequestedEb(e.target.value)}
                            style={{
                              width: '100%',
                              background: '#06070c',
                              border: '1px solid #ffb700',
                              color: '#ffb700',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '16px',
                              fontWeight: 900,
                              padding: '8px 10px',
                              boxSizing: 'border-box',
                            }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Item selectors where active */}
                  {tradeMode !== 'eb_for_eb' && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '12px' }}>
                      {(tradeMode === 'item_for_item' ||
                        tradeMode === 'give' ||
                        (tradeMode === 'item_for_eb' && itemForEbDirection === 'sell_item_for_eb')) && (
                        <AssetSelectorColumn
                          title="YOUR OFFERED ITEMS"
                          accentColor="#00f0ff"
                          ownerLabel={initiatorMeta?.characterName || 'Your Character'}
                          availableCash={initiatorCash}
                          items={initiatorItems}
                          selectedItems={offeredItems}
                          isLoading={isLoadingInitItems}
                          onToggleItem={(it) => toggleSelection(setOfferedItems, it)}
                          onChangeQty={(k, id, qty, maxQty) =>
                            updateSelectionQty(setOfferedItems, k, id, qty, maxQty)
                          }
                        />
                      )}

                      {(tradeMode === 'item_for_item' ||
                        (tradeMode === 'item_for_eb' && itemForEbDirection === 'offer_eb_for_item')) && (
                        <AssetSelectorColumn
                          title="REQUESTED FROM PARTNER"
                          accentColor="#00ff88"
                          ownerLabel={recipientMeta?.characterName || 'Partner Character'}
                          availableCash={recipientCash}
                          items={recipientItems}
                          selectedItems={requestedItems}
                          isLoading={isLoadingRecItems}
                          onToggleItem={(it) => toggleSelection(setRequestedItems, it)}
                          onChangeQty={(k, id, qty, maxQty) =>
                            updateSelectionQty(setRequestedItems, k, id, qty, maxQty)
                          }
                        />
                      )}
                    </div>
                  )}

                  {/* Note + Gift Delivery Mode + Submit */}
                  <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid var(--red-border)', padding: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {tradeMode === 'give' && (
                      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#00ff88', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={executeGiftImmediately}
                          onChange={(e) => setExecuteGiftImmediately(e.target.checked)}
                        />
                        <span>Deliver gift immediately (uncheck to send as a pending gift offer for recipient confirmation)</span>
                      </label>
                    )}

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                      <input
                        type="text"
                        value={tradeNote}
                        onChange={(e) => setTradeNote(e.target.value)}
                        placeholder="Optional note for your crewmate (e.g. 'Split loot from Arasaka warehouse')..."
                        style={{
                          flex: '1 1 240px',
                          minWidth: 0,
                          background: '#06070c',
                          border: '1px solid rgba(255,255,255,0.2)',
                          color: '#ffffff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12.5px',
                          padding: '10px',
                        }}
                      />

                      <button
                        type="submit"
                        disabled={isSubmitting}
                        style={{
                          minHeight: '44px',
                          padding: '10px 22px',
                          background: 'var(--red-neon)',
                          border: '1px solid var(--accent-highlight)',
                          color: '#ffffff',
                          fontFamily: 'var(--font-display)',
                          fontSize: '13.5px',
                          fontWeight: 900,
                          letterSpacing: '1px',
                          cursor: isSubmitting ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {isSubmitting
                          ? 'SENDING...'
                          : tradeMode === 'give' && executeGiftImmediately
                          ? '🎁 SEND GIFT NOW'
                          : '⇄ SEND TRADE OFFER'}
                      </button>
                    </div>
                  </div>
                </form>
              )
            ) : activeTab === 'inbox' ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '15px', color: '#00f0ff', letterSpacing: '1px' }}>
                    INCOMING OFFERS AWAITING YOUR RESPONSE ({incomingPendingTrades.length})
                  </h2>
                  {incomingPendingTrades.length === 0 ? (
                    <div style={{ padding: '18px', border: '1px dashed rgba(255,255,255,0.15)', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9b9bb5' }}>
                      No incoming trade offers waiting for you right now.
                    </div>
                  ) : (
                    incomingPendingTrades.map(renderTradeCard)
                  )}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '15px', color: '#ffb700', letterSpacing: '1px' }}>
                    YOUR OUTGOING PENDING OFFERS ({outgoingPendingTrades.length})
                  </h2>
                  {outgoingPendingTrades.length === 0 ? (
                    <div style={{ padding: '18px', border: '1px dashed rgba(255,255,255,0.15)', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9b9bb5' }}>
                      No outgoing pending offers.
                    </div>
                  ) : (
                    outgoingPendingTrades.map(renderTradeCard)
                  )}
                </div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '15px', color: '#ffffff', letterSpacing: '1px' }}>
                  COMPLETED, DECLINED &amp; CANCELLED TRADES ({historicalTrades.length})
                </h2>
                {historicalTrades.length === 0 ? (
                  <div style={{ padding: '24px', border: '1px dashed rgba(255,255,255,0.15)', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9b9bb5' }}>
                    No past trades recorded in this campaign yet.
                  </div>
                ) : (
                  historicalTrades.map(renderTradeCard)
                )}
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};
