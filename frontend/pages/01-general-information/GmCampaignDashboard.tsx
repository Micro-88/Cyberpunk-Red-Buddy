import React, { useMemo, useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCachedCampaignQuery } from '../../../backend/cache/useCachedCampaignQuery';
import { campaignQueryKeys } from '../../../backend/campaigns/campaignQueryKeys';
import {
  fetchAllCampaignCharactersForGm,
  fetchCampaignMembersWithProfiles,
  fetchGmDashboardSummaryRpc,
  GmDashboardSummaryPayload,
} from '../../../backend/campaigns/campaignCharacterService';
import { fetchCampaignMarketplacePurchases } from '../../../backend/campaigns/marketplaceService';
import { fetchCampaignFactionsHybrid } from '../../../backend/campaigns/factionsService';
import { fetchGmDowntimeManagementBundle } from '../../../backend/campaigns/downtimeService';
import { buildGmRecentActivity, formatGmActivityTimestamp } from '../../utils/gmDashboardUtils';

interface GmCampaignDashboardProps {
  onNavigate: (routeId: string) => void;
  onHover?: () => void;
  onClickSfx?: () => void;
}

export const GmCampaignDashboard: React.FC<GmCampaignDashboardProps> = ({
  onNavigate,
  onHover,
  onClickSfx,
}) => {
  const { user } = useAuth();
  const {
    activeCampaign,
    displayName,
    activeCharacter,
    setActiveCharacterById,
    setEditingCharacter,
    setGmRosterInitialTab,
    setPendingFactionCreateCategory,
    openTour,
  } = useCampaign();

  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const campaignId = activeCampaign?.id ?? '';
  const userId = user?.id ?? '';

  // Single lightweight SWR query (IndexedDB cached + background refresh)
  const { data: summary, isLoading, isFetching, refresh } = useCachedCampaignQuery<GmDashboardSummaryPayload>({
    queryKey: campaignQueryKeys.gmDashboardSummary(campaignId, userId),
    userId,
    campaignId,
    domain: 'gm-dashboard-summary',
    staleTimeMs: 25_000,
    idbTtlMs: 5 * 60_000,
    enabled: Boolean(campaignId && userId),
    fetcher: async () => {
      const rpcRes = await fetchGmDashboardSummaryRpc(campaignId);
      if (!rpcRes.rpcMissing && rpcRes.summary) {
        return rpcRes.summary;
      }

      // Fallback only if performance_and_tour_migration.sql has not been executed yet
      const [membersRes, charsRes, purchRes, downtimeRes, factionsRes] = await Promise.all([
        fetchCampaignMembersWithProfiles(campaignId),
        fetchAllCampaignCharactersForGm(campaignId),
        fetchCampaignMarketplacePurchases(campaignId),
        fetchGmDowntimeManagementBundle(campaignId),
        fetchCampaignFactionsHybrid(campaignId),
      ]);

      const chars = charsRes.characters || [];
      const members = membersRes.members || [];
      const pcs = chars.filter((c) => c.characterType === 'pc');
      const npcs = chars.filter((c) => c.characterType === 'npc');
      const factions = factionsRes.factions || [];

      const recentActivity = buildGmRecentActivity({
        purchases: purchRes.purchases || [],
        characters: chars,
        members,
        downtimeHistory: downtimeRes.history || [],
        factions,
        limit: 12,
      });

      return {
        counts: {
          players: members.filter((m) => m.role === 'player').length,
          pcs: pcs.length,
          npcs: npcs.length,
          activeCharacters: members.filter((m) => Boolean(m.activeCharacter)).length,
          totalFactions: factions.length,
          activeFactions: factions.filter((f) => f.isActiveInCampaign).length,
          customFactions: factions.filter((f) => f.entryKind === 'customized' || f.entryKind === 'custom').length,
          pendingDowntime: Object.values(downtimeRes.statesByCharacterId || {}).filter(
            (s) => s.status === 'available'
          ).length,
          unstabilizedInjured: 0,
        },
        members: members.map((m) => ({
          userId: m.userId,
          role: m.role,
          username: m.username,
          displayName: m.displayName,
          avatarUrl: m.avatarUrl,
          joinedAt: m.joinedAt,
          ownedPcCount: pcs.filter((c) => c.ownerUserId === m.userId).length,
          activeCharacterId: m.activeCharacter?.id ?? null,
          activeCharacterName: m.activeCharacter?.characterName ?? null,
          activeCharacterType: m.activeCharacter?.characterType ?? null,
          activeCharacterRole: m.activeCharacter?.characterData?.profile?.role ?? null,
          activeCharacterCash: m.activeCharacter?.characterData?.inventory?.cash ?? 0,
        })),
        npcPreviews: npcs.slice(0, 8).map((n) => ({
          id: n.id,
          characterName: n.characterName,
          characterType: 'npc' as const,
          role: n.characterData?.profile?.role || 'NPC',
          roleRank: n.characterData?.profile?.roleAbilityRank ?? 4,
          cash: n.characterData?.inventory?.cash ?? 0,
          currentHp: n.characterData?.stats?.currentHp ?? 40,
          maxHp: n.characterData?.stats?.maxHp ?? 40,
          updatedAt: n.updatedAt || n.createdAt,
        })),
        recentActivity: recentActivity.map((ev) => ({
          id: ev.id,
          timestamp: ev.timestamp,
          type: ev.type,
          title: ev.title,
          detail: ev.detail,
          accent: ev.accent,
          routeTarget: ev.routeTarget,
        })),
      };
    },
  });

  const players = useMemo(
    () => (summary?.members ?? []).filter((m) => m.role === 'player'),
    [summary?.members]
  );

  const counts = summary?.counts ?? {
    players: 0,
    pcs: 0,
    npcs: 0,
    activeCharacters: 0,
    totalFactions: 0,
    activeFactions: 0,
    customFactions: 0,
    pendingDowntime: 0,
    unstabilizedInjured: 0,
  };

  const copyJoinCode = () => {
    if (!activeCampaign?.joinCode) return;
    onClickSfx?.();
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(activeCampaign.joinCode);
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const quickActivateCharacterId = async (charId: string, charName: string, nextRoute: string) => {
    onClickSfx?.();
    const res = await setActiveCharacterById(charId);
    if (res.success) {
      setNotice(`Active target set to ${charName}.`);
      onNavigate(nextRoute);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Zone 1: Campaign Overview Command Banner */}
      <div
        data-tour="gm-dashboard-overview"
        style={{
          background:
            'linear-gradient(95deg, var(--red-tint-md) 0%, rgba(12, 12, 22, 0.96) 55%, rgba(0, 240, 255, 0.1) 100%)',
          border: '1.5px solid var(--red-tint-border-strong)',
          padding: '18px 22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ flex: '1 1 320px', minWidth: 0 }}>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: '#00f0ff',
              letterSpacing: '1.8px',
              fontWeight: 800,
            }}
          >
            GAME MASTER CONTROL CENTER // {activeCampaign?.name.toUpperCase() || 'CAMPAIGN'}
            {isFetching && !isLoading ? ' • SYNCING...' : ''}
          </span>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '24px',
              color: '#ffffff',
              margin: '4px 0',
              letterSpacing: '1.4px',
            }}
          >
            {activeCampaign?.name || 'NIGHT CITY CAMPAIGN'}
          </h1>
          <p
            style={{
              fontFamily: 'var(--font-body)',
              fontSize: '14.5px',
              color: '#c8c8dc',
              margin: 0,
              lineHeight: 1.4,
            }}
          >
            {activeCampaign?.description?.trim()
              ? activeCampaign.description
              : `GM ${displayName} • Streamlined campaign overview, contextual crew actions, and real-time event telemetry.`}
          </p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            {activeCampaign?.joinCode && (
              <>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px',
                    color: '#a8a8be',
                    background: 'rgba(6, 6, 12, 0.9)',
                    border: '1px solid rgba(0, 240, 255, 0.35)',
                    padding: '6px 10px',
                  }}
                >
                  INVITE CODE: <strong style={{ color: '#00f0ff' }}>{activeCampaign.joinCode}</strong>
                </span>
                <button
                  type="button"
                  onClick={copyJoinCode}
                  onMouseEnter={onHover}
                  style={{
                    background: copiedCode ? 'rgba(0, 255, 136, 0.18)' : 'rgba(0, 240, 255, 0.14)',
                    border: `1px solid ${copiedCode ? '#00ff88' : '#00f0ff'}`,
                    color: copiedCode ? '#00ff88' : '#00f0ff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    fontWeight: 800,
                    padding: '6px 10px',
                    cursor: 'pointer',
                  }}
                >
                  {copiedCode ? '✓ COPIED' : 'COPY CODE'}
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                openTour();
              }}
              onMouseEnter={onHover}
              style={{
                background: 'rgba(180, 120, 255, 0.16)',
                border: '1px solid #b478ff',
                color: '#e5ccff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                fontWeight: 800,
                padding: '6px 10px',
                cursor: 'pointer',
              }}
            >
              🧭 GM TOUR
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                void refresh();
              }}
              style={{
                background: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(255, 255, 255, 0.22)',
                color: '#d0d0e4',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                padding: '6px 9px',
                cursor: 'pointer',
              }}
            >
              ↻ REFRESH
            </button>
          </div>
        </div>
      </div>

      {/* Notifications Strip (real pending downtime / injury alerts) */}
      {(counts.pendingDowntime > 0 || counts.unstabilizedInjured > 0) && (
        <div
          style={{
            display: 'flex',
            gap: '10px',
            flexWrap: 'wrap',
            padding: '10px 14px',
            background: 'rgba(255, 183, 0, 0.1)',
            border: '1px solid rgba(255, 183, 0, 0.45)',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#ffd27d', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
            {counts.pendingDowntime > 0 && (
              <span>⏳ <strong>{counts.pendingDowntime}</strong> PC(s) awaiting Downtime resolution</span>
            )}
            {counts.unstabilizedInjured > 0 && (
              <span style={{ color: 'var(--accent-label)' }}>
                🩹 <strong>{counts.unstabilizedInjured}</strong> injured PC(s) unstabilized (0 natural HP recovery)
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              setGmRosterInitialTab('downtime');
              onNavigate('gm-roster');
            }}
            style={{
              background: 'rgba(255, 183, 0, 0.18)',
              border: '1px solid #ffb700',
              color: '#ffb700',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 800,
              padding: '5px 10px',
              cursor: 'pointer',
            }}
          >
            OPEN DOWNTIME &amp; HEALING →
          </button>
        </div>
      )}

      {notice && (
        <div
          style={{
            background: 'rgba(0, 255, 136, 0.12)',
            border: '1px solid #00ff88',
            color: '#00ff88',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            fontWeight: 700,
            padding: '8px 12px',
          }}
        >
          ✓ {notice}
        </div>
      )}

      {/* Campaign KPI Overview Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '10px' }}>
        <KpiCard
          label="PLAYERS"
          value={isLoading ? '...' : counts.players}
          accent="#00f0ff"
          actionLabel="MANAGE PLAYERS →"
          onAction={() => {
            onClickSfx?.();
            setGmRosterInitialTab('player_characters');
            onNavigate('gm-roster');
          }}
        />
        <KpiCard
          label="ACTIVE CHARACTERS"
          value={isLoading ? '...' : counts.activeCharacters}
          accent="#ffb700"
          actionLabel="CREW ROSTER →"
          onAction={() => {
            onClickSfx?.();
            setGmRosterInitialTab('player_characters');
            onNavigate('gm-roster');
          }}
        />
        <KpiCard
          label="PLAYER CHARACTERS"
          value={isLoading ? '...' : counts.pcs}
          accent="var(--accent-label)"
          actionLabel="INSPECT PCs →"
          onAction={() => {
            onClickSfx?.();
            setGmRosterInitialTab('player_characters');
            onNavigate('gm-roster');
          }}
        />
        <KpiCard
          label="CAMPAIGN NPCs"
          value={isLoading ? '...' : counts.npcs}
          accent="#00ff88"
          actionLabel="MANAGE NPCs →"
          onAction={() => {
            onClickSfx?.();
            setGmRosterInitialTab('npcs');
            onNavigate('gm-roster');
          }}
        />
        <KpiCard
          label="ACTIVE FACTIONS"
          value={isLoading ? '...' : `${counts.activeFactions}/${counts.totalFactions}`}
          accent="#b478ff"
          actionLabel={`${counts.customFactions} CUSTOMIZED →`}
          onAction={() => {
            onClickSfx?.();
            onNavigate('factions');
          }}
        />
      </div>

      {/* Zone 2: Quick Actions & Shortcuts */}
      <div
        data-tour="gm-quick-actions"
        style={{
          background: 'rgba(10, 10, 18, 0.94)',
          border: '1px solid var(--red-tint-border)',
          padding: '14px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: '#ffffff', margin: 0, letterSpacing: '1px' }}>
            QUICK GM ACTIONS &amp; SHORTCUTS
          </h2>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#8e8ea8' }}>
            DIRECT WORKFLOW ACCESS
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '8px' }}>
          <QuickActionTile
            icon="👥"
            label="Manage Players"
            sub="Sheets, transfers & IP"
            accent="#00f0ff"
            onClick={() => {
              onClickSfx?.();
              setGmRosterInitialTab('player_characters');
              onNavigate('gm-roster');
            }}
            onHover={onHover}
          />
          <QuickActionTile
            icon="★"
            label="Manage NPCs"
            sub="Roster & quick create"
            accent="var(--red-neon)"
            onClick={() => {
              onClickSfx?.();
              setGmRosterInitialTab('npcs');
              onNavigate('gm-roster');
            }}
            onHover={onHover}
          />
          <QuickActionTile
            icon="🎁"
            label="Give Item"
            sub="Weapons, cyber & food"
            accent="#00ff88"
            onClick={() => {
              onClickSfx?.();
              onNavigate('inventory');
            }}
            onHover={onHover}
          />
          <QuickActionTile
            icon="💰"
            label="Adjust Player EB"
            sub="Add/deduct & ledger"
            accent="#ffb700"
            onClick={() => {
              onClickSfx?.();
              onNavigate('inventory');
            }}
            onHover={onHover}
          />
          <QuickActionTile
            icon="🗺"
            label="Campaign Map & Gigs"
            sub="POIs, missions & drawings"
            accent="#00f0ff"
            onClick={() => {
              onClickSfx?.();
              onNavigate('map');
            }}
            onHover={onHover}
          />
          <QuickActionTile
            icon="🏴"
            label="Factions & Orgs"
            sub="Hybrid campaign edits"
            accent="#b478ff"
            onClick={() => {
              onClickSfx?.();
              setPendingFactionCreateCategory(null);
              onNavigate('factions');
            }}
            onHover={onHover}
          />
          <QuickActionTile
            icon="✚"
            label="Create NPC"
            sub="Open character builder"
            accent="var(--accent-highlight)"
            onClick={() => {
              onClickSfx?.();
              setEditingCharacter(null);
              onNavigate('character-creator');
            }}
            onHover={onHover}
          />
          <QuickActionTile
            icon="⚙"
            label="Campaign Settings"
            sub="Invite code & audio"
            accent="#ffb700"
            onClick={() => {
              onClickSfx?.();
              onNavigate('settings');
            }}
            onHover={onHover}
          />
        </div>
      </div>

      {/* Zone 3: Player Crew Overview + Recent Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: '14px' }}>
        <div
          style={{
            background: 'rgba(10, 10, 18, 0.94)',
            border: '1px solid rgba(0, 240, 255, 0.35)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#00f0ff', margin: 0 }}>
              CREW STATUS OVERVIEW
            </h2>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                setGmRosterInitialTab('player_characters');
                onNavigate('gm-roster');
              }}
              style={{
                background: 'rgba(0, 240, 255, 0.12)',
                border: '1px solid rgba(0, 240, 255, 0.45)',
                color: '#00f0ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '10.5px',
                fontWeight: 800,
                padding: '4px 9px',
                cursor: 'pointer',
              }}
            >
              OPEN ROSTER
            </button>
          </div>

          {isLoading ? (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9c9cb4' }}>Loading crew summary...</div>
          ) : players.length === 0 ? (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9c9cb4' }}>
              No players have joined yet. Share your campaign invite code above to onboard players.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {players.map((p) => (
                <div
                  key={p.userId}
                  style={{
                    background: 'rgba(6, 6, 12, 0.9)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    padding: '10px 12px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: '#ffffff', fontWeight: 800 }}>
                      {p.displayName || p.username}
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#a8a8be', marginTop: '2px' }}>
                      {p.ownedPcCount} PC{p.ownedPcCount === 1 ? '' : 's'}
                      {p.activeCharacterName
                        ? ` • Active: ${p.activeCharacterName} (${p.activeCharacterCash.toLocaleString()} eb)`
                        : ' • No active PC'}
                    </div>
                  </div>
                  {p.activeCharacterId && p.activeCharacterName && (
                    <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                      <button
                        type="button"
                        onClick={() =>
                          void quickActivateCharacterId(p.activeCharacterId!, p.activeCharacterName!, 'inventory')
                        }
                        style={{
                          background: 'var(--red-tint-sm)',
                          border: '1px solid var(--red-neon)',
                          color: 'var(--accent-label)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '5px 8px',
                          cursor: 'pointer',
                        }}
                      >
                        GEAR / EB
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void quickActivateCharacterId(p.activeCharacterId!, p.activeCharacterName!, 'cybernetics')
                        }
                        style={{
                          background: 'rgba(0, 255, 136, 0.12)',
                          border: '1px solid #00ff88',
                          color: '#00ff88',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '5px 8px',
                          cursor: 'pointer',
                        }}
                      >
                        CYBER
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Activity Telemetry */}
        <div
          id="gm-recent-activity"
          style={{
            background: 'rgba(10, 10, 18, 0.94)',
            border: '1px solid rgba(255, 183, 0, 0.35)',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#ffb700', margin: 0 }}>
              RECENT CAMPAIGN ACTIVITY
            </h2>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#8e8ea8' }}>
              LIVE TELEMETRY
            </span>
          </div>

          {isLoading ? (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9c9cb4' }}>Loading telemetry...</div>
          ) : !summary || summary.recentActivity.length === 0 ? (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9c9cb4' }}>
              No recorded campaign transactions, character updates, healing actions, or downtime events yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', maxHeight: '290px', overflowY: 'auto' }}>
              {summary.recentActivity.map((ev) => (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => {
                    onClickSfx?.();
                    onNavigate(ev.routeTarget);
                  }}
                  style={{
                    background: 'rgba(6, 6, 12, 0.9)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderLeft: `3px solid ${ev.accent}`,
                    padding: '8px 10px',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '2px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', alignItems: 'center' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#ffffff', fontWeight: 700 }}>
                      {ev.title}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#8e8ea8', flexShrink: 0 }}>
                      {formatGmActivityTimestamp(ev.timestamp)}
                    </span>
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#a8a8be' }}>
                    {ev.detail}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Zone 4: NPC Quick Target Strip */}
      <div
        style={{
          background: 'rgba(10, 10, 18, 0.94)',
          border: '1px solid rgba(0, 255, 136, 0.35)',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#00ff88', margin: 0 }}>
            NPC &amp; ACTIVE TARGET WORKBENCH
          </h2>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#d0d0e4' }}>
            Current Active Target:{' '}
            <strong style={{ color: '#ffb700' }}>
              {activeCharacter ? `${activeCharacter.characterName} (${activeCharacter.characterType.toUpperCase()})` : 'None'}
            </strong>
          </span>
        </div>

        {isLoading ? (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9c9cb4' }}>Loading NPCs...</div>
        ) : !summary || summary.npcPreviews.length === 0 ? (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9c9cb4' }}>
            No NPCs created yet. Click <strong>Create NPC</strong> above to add campaign NPCs.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(225px, 1fr))', gap: '10px' }}>
            {summary.npcPreviews.slice(0, 6).map((npc) => {
              const isSelected = activeCharacter?.id === npc.id;
              return (
                <div
                  key={npc.id}
                  style={{
                    background: 'rgba(6, 6, 12, 0.9)',
                    border: `1px solid ${isSelected ? '#00ff88' : 'rgba(255, 255, 255, 0.12)'}`,
                    padding: '10px 12px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px',
                  }}
                >
                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: '#ffffff', fontWeight: 800 }}>
                      {npc.characterName}
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#9c9cb4' }}>
                      {npc.role} • HP {npc.currentHp}/{npc.maxHp} • {npc.cash.toLocaleString()} eb
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => void quickActivateCharacterId(npc.id, npc.characterName, 'inventory')}
                      style={{
                        background: 'rgba(0, 240, 255, 0.12)',
                        border: '1px solid #00f0ff',
                        color: '#00f0ff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '4px 7px',
                        cursor: 'pointer',
                      }}
                    >
                      INV
                    </button>
                    <button
                      type="button"
                      onClick={() => void quickActivateCharacterId(npc.id, npc.characterName, 'weapon-stash')}
                      style={{
                        background: 'var(--red-tint-sm)',
                        border: '1px solid var(--red-neon)',
                        color: 'var(--accent-label)',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '4px 7px',
                        cursor: 'pointer',
                      }}
                    >
                      WEAPONS
                    </button>
                    <button
                      type="button"
                      onClick={() => void quickActivateCharacterId(npc.id, npc.characterName, 'cybernetics')}
                      style={{
                        background: 'rgba(0, 255, 136, 0.12)',
                        border: '1px solid #00ff88',
                        color: '#00ff88',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '4px 7px',
                        cursor: 'pointer',
                      }}
                    >
                      CYBER
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

const KpiCard: React.FC<{
  label: string;
  value: string | number;
  accent: string;
  actionLabel: string;
  onAction: () => void;
}> = ({ label, value, accent, actionLabel, onAction }) => (
  <div style={{ background: 'rgba(10, 10, 18, 0.94)', border: `1px solid ${accent}`, padding: '12px 14px' }}>
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: accent, letterSpacing: '0.9px' }}>
      {label}
    </div>
    <div style={{ fontFamily: 'var(--font-display)', fontSize: '24px', color: '#ffffff', fontWeight: 900, marginTop: '3px' }}>
      {value}
    </div>
    <button
      type="button"
      onClick={onAction}
      style={{
        background: 'transparent',
        border: 'none',
        padding: 0,
        color: accent,
        fontFamily: 'var(--font-mono)',
        fontSize: '10.5px',
        fontWeight: 800,
        cursor: 'pointer',
        marginTop: '4px',
      }}
    >
      {actionLabel}
    </button>
  </div>
);

const QuickActionTile: React.FC<{
  icon: string;
  label: string;
  sub: string;
  accent: string;
  onClick: () => void;
  onHover?: () => void;
}> = ({ icon, label, sub, accent, onClick, onHover }) => (
  <button
    type="button"
    onClick={onClick}
    onMouseEnter={onHover}
    style={{
      background: 'rgba(8, 8, 14, 0.92)',
      border: '1px solid rgba(255, 255, 255, 0.14)',
      borderLeft: `3px solid ${accent}`,
      padding: '10px 12px',
      textAlign: 'left',
      cursor: 'pointer',
      display: 'flex',
      flexDirection: 'column',
      gap: '3px',
    }}
  >
    <div style={{ fontFamily: 'var(--font-display)', fontSize: '13px', fontWeight: 800, color: '#ffffff' }}>
      {icon} {label}
    </div>
    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#a8a8be' }}>{sub}</div>
  </button>
);
