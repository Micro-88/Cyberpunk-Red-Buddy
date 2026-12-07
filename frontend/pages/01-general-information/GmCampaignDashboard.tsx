import React, { useEffect, useMemo, useState } from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  fetchAllCampaignCharactersForGm,
  fetchCampaignMembersWithProfiles,
} from '../../../backend/campaigns/campaignCharacterService';
import { fetchCampaignMarketplacePurchases } from '../../../backend/campaigns/marketplaceService';
import { fetchCampaignFactionsHybrid } from '../../../backend/campaigns/factionsService';
import { fetchGmDowntimeManagementBundle } from '../../../backend/campaigns/downtimeService';
import {
  CampaignCharacterRecord,
  CampaignMarketplacePurchase,
  CampaignMemberRecord,
} from '../../types/campaign';
import { DowntimeActivityHistoryRecord } from '../../types/downtime';
import { HybridFactionRecord } from '../../types/factions';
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
  const {
    activeCampaign,
    displayName,
    activeCharacter,
    setActiveCharacterById,
    setEditingCharacter,
    setGmRosterInitialTab,
    setPendingFactionCreateCategory,
  } = useCampaign();

  const [members, setMembers] = useState<CampaignMemberRecord[]>([]);
  const [characters, setCharacters] = useState<CampaignCharacterRecord[]>([]);
  const [purchases, setPurchases] = useState<CampaignMarketplacePurchase[]>([]);
  const [downtimeHistory, setDowntimeHistory] = useState<DowntimeActivityHistoryRecord[]>([]);
  const [factions, setFactions] = useState<HybridFactionRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      if (!activeCampaign?.id) {
        if (active) setIsLoading(false);
        return;
      }
      setIsLoading(true);
      const [membersRes, charsRes, purchRes, downtimeRes, factionsRes] = await Promise.all([
        fetchCampaignMembersWithProfiles(activeCampaign.id),
        fetchAllCampaignCharactersForGm(activeCampaign.id),
        fetchCampaignMarketplacePurchases(activeCampaign.id),
        fetchGmDowntimeManagementBundle(activeCampaign.id),
        fetchCampaignFactionsHybrid(activeCampaign.id),
      ]);
      if (!active) return;
      setMembers(membersRes.members || []);
      setCharacters(charsRes.characters || []);
      setPurchases(purchRes.purchases || []);
      setDowntimeHistory(downtimeRes.history || []);
      setFactions(factionsRes.factions || []);
      setIsLoading(false);
    };
    void loadDashboard();
    return () => {
      active = false;
    };
  }, [activeCampaign?.id]);

  const players = useMemo(() => members.filter((m) => m.role === 'player'), [members]);
  const pcs = useMemo(() => characters.filter((c) => c.characterType === 'pc'), [characters]);
  const npcs = useMemo(() => characters.filter((c) => c.characterType === 'npc'), [characters]);

  const factionStats = useMemo(() => {
    const activeInCampaign = factions.filter((f) => f.isActiveInCampaign).length;
    const customOrModified = factions.filter(
      (f) => f.entryKind === 'customized' || f.entryKind === 'custom'
    ).length;
    return {
      total: factions.length,
      activeInCampaign,
      customOrModified,
    };
  }, [factions]);

  const recentActivity = useMemo(
    () =>
      buildGmRecentActivity({
        purchases,
        characters,
        members,
        downtimeHistory,
        factions,
        limit: 10,
      }),
    [purchases, characters, members, downtimeHistory, factions]
  );

  const copyJoinCode = () => {
    if (!activeCampaign?.joinCode) return;
    onClickSfx?.();
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(activeCampaign.joinCode);
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const quickActivateCharacter = async (char: CampaignCharacterRecord, nextRoute: string) => {
    onClickSfx?.();
    const res = await setActiveCharacterById(char.id);
    if (res.success) {
      setNotice(`Active target set to ${char.characterName}.`);
      onNavigate(nextRoute);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Top GM Command Strip */}
      <div
        style={{
          background:
            'linear-gradient(95deg, rgba(255, 0, 60, 0.16) 0%, rgba(12, 12, 22, 0.96) 55%, rgba(0, 240, 255, 0.1) 100%)',
          border: '1.5px solid rgba(255, 0, 60, 0.5)',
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
            GAME MASTER COMMAND HUB // {activeCampaign?.name.toUpperCase() || 'CAMPAIGN'}
          </span>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '24px',
              color: '#ffffff',
              margin: '4px 0 4px 0',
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
              : `GM ${displayName} • Manage players, PCs, NPCs, factions, downtime, and marketplace supply.`}
          </p>
        </div>

        {/* Invite Code + Quick Actions */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
          {activeCampaign?.joinCode && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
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
            </div>
          )}

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                setEditingCharacter(null);
                onNavigate('character-creator');
              }}
              onMouseEnter={onHover}
              style={{
                background: 'var(--red-neon)',
                border: '1px solid #ff4d79',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 800,
                padding: '7px 12px',
                cursor: 'pointer',
              }}
            >
              + CREATE NPC
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                setPendingFactionCreateCategory('faction');
                onNavigate('factions');
              }}
              onMouseEnter={onHover}
              style={{
                background: 'rgba(180, 120, 255, 0.16)',
                border: '1px solid #b478ff',
                color: '#e0c6ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 800,
                padding: '7px 12px',
                cursor: 'pointer',
              }}
            >
              + ADD FACTION
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                setPendingFactionCreateCategory('organization');
                onNavigate('factions');
              }}
              onMouseEnter={onHover}
              style={{
                background: 'rgba(0, 240, 255, 0.12)',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 800,
                padding: '7px 12px',
                cursor: 'pointer',
              }}
            >
              + ADD ORGANIZATION
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('settings');
              }}
              onMouseEnter={onHover}
              style={{
                background: 'rgba(255, 183, 0, 0.12)',
                border: '1px solid #ffb700',
                color: '#ffd27d',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 800,
                padding: '7px 12px',
                cursor: 'pointer',
              }}
            >
              ⚙ CAMPAIGN SETTINGS
            </button>
          </div>
        </div>
      </div>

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
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '12px' }}>
        <div style={{ background: 'rgba(10, 10, 18, 0.94)', border: '1px solid rgba(0, 240, 255, 0.35)', padding: '14px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#00f0ff', letterSpacing: '1px' }}>
            CAMPAIGN PLAYERS
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '26px', color: '#ffffff', fontWeight: 900, marginTop: '4px' }}>
            {isLoading ? '...' : players.length}
          </div>
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              setGmRosterInitialTab('player_characters');
              onNavigate('gm-roster');
            }}
            style={{ background: 'transparent', border: 'none', padding: 0, color: '#00f0ff', fontFamily: 'var(--font-mono)', fontSize: '11px', cursor: 'pointer', marginTop: '4px' }}
          >
            MANAGE PLAYERS →
          </button>
        </div>

        <div style={{ background: 'rgba(10, 10, 18, 0.94)', border: '1px solid rgba(255, 0, 60, 0.4)', padding: '14px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ff6685', letterSpacing: '1px' }}>
            PLAYER CHARACTERS (PC)
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '26px', color: '#ffffff', fontWeight: 900, marginTop: '4px' }}>
            {isLoading ? '...' : pcs.length}
          </div>
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              setGmRosterInitialTab('player_characters');
              onNavigate('gm-roster');
            }}
            style={{ background: 'transparent', border: 'none', padding: 0, color: '#ff6685', fontFamily: 'var(--font-mono)', fontSize: '11px', cursor: 'pointer', marginTop: '4px' }}
          >
            MANAGE PCs →
          </button>
        </div>

        <div style={{ background: 'rgba(10, 10, 18, 0.94)', border: '1px solid rgba(0, 255, 136, 0.35)', padding: '14px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#00ff88', letterSpacing: '1px' }}>
            GM NPC ROSTER
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '26px', color: '#ffffff', fontWeight: 900, marginTop: '4px' }}>
            {isLoading ? '...' : npcs.length}
          </div>
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              setGmRosterInitialTab('npcs');
              onNavigate('gm-roster');
            }}
            style={{ background: 'transparent', border: 'none', padding: 0, color: '#00ff88', fontFamily: 'var(--font-mono)', fontSize: '11px', cursor: 'pointer', marginTop: '4px' }}
          >
            MANAGE NPCs →
          </button>
        </div>

        <div style={{ background: 'rgba(10, 10, 18, 0.94)', border: '1px solid rgba(180, 120, 255, 0.4)', padding: '14px' }}>
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#b478ff', letterSpacing: '1px' }}>
            ACTIVE FACTIONS / ORGS
          </div>
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '26px', color: '#ffffff', fontWeight: 900, marginTop: '4px' }}>
            {isLoading ? '...' : `${factionStats.activeInCampaign}/${factionStats.total}`}
          </div>
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              onNavigate('factions');
            }}
            style={{ background: 'transparent', border: 'none', padding: 0, color: '#b478ff', fontFamily: 'var(--font-mono)', fontSize: '11px', cursor: 'pointer', marginTop: '4px' }}
          >
            OPEN FACTIONS ({factionStats.customOrModified} CUSTOM) →
          </button>
        </div>
      </div>

      {/* Main Two-Column Section: Player Roster + Recent Activity */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '14px' }}>
        {/* Player Roster Overview */}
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
              PLAYER ROSTER OVERVIEW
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
              FULL ROSTER
            </button>
          </div>

          {isLoading ? (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9c9cb4' }}>Loading roster...</div>
          ) : players.length === 0 ? (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9c9cb4' }}>
              No players have joined yet. Share your campaign invite code to onboard your crew.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {players.map((p) => {
                const ownedPcs = pcs.filter((c) => c.ownerUserId === p.userId);
                return (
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
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: '#ffffff', fontWeight: 800 }}>
                        {p.displayName || p.username}
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#a8a8be', marginTop: '2px' }}>
                        {ownedPcs.length} PC{ownedPcs.length === 1 ? '' : 's'}
                        {p.activeCharacter ? ` • Active: ${p.activeCharacter.characterName}` : ' • No active PC'}
                      </div>
                    </div>
                    {p.activeCharacter && (
                      <button
                        type="button"
                        onClick={() => void quickActivateCharacter(p.activeCharacter!, 'inventory')}
                        style={{
                          background: 'rgba(255, 0, 60, 0.14)',
                          border: '1px solid var(--red-neon)',
                          color: '#ff6685',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10.5px',
                          fontWeight: 700,
                          padding: '5px 8px',
                          cursor: 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        GEAR
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Real Recent Activity */}
        <div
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
          ) : recentActivity.length === 0 ? (
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9c9cb4' }}>
              No recorded campaign transactions, character updates, or downtime events yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '7px', maxHeight: '290px', overflowY: 'auto' }}>
              {recentActivity.map((ev) => (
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

      {/* Bottom Row: NPCs + Active GM Target Shortcuts */}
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
            NPC &amp; ACTIVE CHARACTER WORKBENCH
          </h2>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#d0d0e4' }}>
            Current Active Target:{' '}
            <strong style={{ color: '#ffb700' }}>
              {activeCharacter ? `${activeCharacter.characterName} (${activeCharacter.characterType.toUpperCase()})` : 'None'}
            </strong>
          </span>
        </div>

        {npcs.length === 0 ? (
          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9c9cb4' }}>
            No NPCs created yet. Click <strong>+ CREATE NPC</strong> to generate an NPC and manage their inventory, weapons, or cybernetics.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '10px' }}>
            {npcs.slice(0, 6).map((npc) => {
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
                      {npc.characterData?.profile?.role || 'NPC'} • {npc.characterData?.inventory?.cash ?? 0} eb
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => void quickActivateCharacter(npc, 'inventory')}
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
                      onClick={() => void quickActivateCharacter(npc, 'weapon-stash')}
                      style={{
                        background: 'rgba(255, 0, 60, 0.12)',
                        border: '1px solid var(--red-neon)',
                        color: '#ff6685',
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
                      onClick={() => void quickActivateCharacter(npc, 'cybernetics')}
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
