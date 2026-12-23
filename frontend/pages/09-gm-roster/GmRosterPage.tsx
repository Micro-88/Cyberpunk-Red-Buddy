import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  fetchAllCampaignCharactersForGm,
  fetchCampaignCharacterById,
  fetchCampaignMembersWithProfiles,
  fetchGmCharacterSummariesRpc,
  gmDeleteCampaignCharacterRpc,
  GmCharacterSummaryItem,
  hydrateCharacterData,
  transferCampaignCharacterRpc,
} from '../../../backend/campaigns/campaignCharacterService';
import {
  readCachedEntry,
  recordPerfEvent,
  writeCachedEntry,
} from '../../../backend/cache/campaignCache';
import {
  CampaignCharacterRecord,
  CampaignMemberRecord,
} from '../../types/campaign';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberIcon } from '../../ui-elements/cyber-decorations/CyberIcon';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { UserCrewBadge } from '../../ui-elements/navigation/UserCrewBadge';
import { UserProfileMenu } from '../../ui-elements/navigation/UserProfileMenu';
import { CampaignCrewModal } from '../../ui-elements/navigation/CampaignCrewModal';
import { CharacterSummaryCard } from '../../ui-elements/characters/CharacterSummaryCard';
import { CharacterSheetViewer } from '../../ui-elements/characters/CharacterSheetViewer';
import { GmDowntimeManagementPanel } from './GmDowntimeManagementPanel';
import { GmImprovementPointManagementPanel } from './GmImprovementPointManagementPanel';

interface GmRosterPageProps {
  onNavigate: (routeId: string) => void;
}

type RosterTab = 'player_characters' | 'npcs' | 'downtime' | 'ip_management';

function summaryItemToRosterRecord(item: GmCharacterSummaryItem): CampaignCharacterRecord {
  return {
    id: item.id,
    campaignId: item.campaignId,
    ownerUserId: item.ownerUserId,
    characterName: item.characterName,
    characterType: item.characterType,
    characterData: hydrateCharacterData(
      {
        id: item.id,
        profile: {
          name: item.characterName,
          handle: item.handle,
          role: item.role,
          roleAbilityRank: item.roleAbilityRank,
          portraitUrl: item.portraitUrl,
        },
        stats: {
          currentHp: item.currentHp,
          maxHp: item.maxHp,
        },
        inventory: {
          cash: item.cash,
        },
      },
      item.characterName,
      item.id
    ),
    createdAt: item.createdAt,
    updatedAt: item.updatedAt,
  };
}

export const GmRosterPage: React.FC<GmRosterPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const {
    activeCampaign,
    setEditingCharacter,
    activeCharacter,
    isUpdatingActiveCharacter,
    activeCharacterError,
    setActiveCharacterById,
    refreshActiveCharacter,
    refreshActiveDowntimeState,
    gmRosterInitialTab,
  } = useCampaign();
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const [activeTab, setActiveTab] = useState<RosterTab>(gmRosterInitialTab || 'player_characters');

  useEffect(() => {
    setActiveTab(gmRosterInitialTab);
  }, [gmRosterInitialTab]);
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<string | null>(null);

  // Player Characters tab state
  const [players, setPlayers] = useState<CampaignMemberRecord[]>([]);
  const [gmUserIds, setGmUserIds] = useState<string[]>([]);
  const [isLoadingPlayers, setIsLoadingPlayers] = useState(false);
  const [playersError, setPlayersError] = useState<string | null>(null);

  const [selectedPlayer, setSelectedPlayer] = useState<CampaignMemberRecord | null>(null);
  const [playerCharacters, setPlayerCharacters] = useState<CampaignCharacterRecord[]>([]);
  const [allPcs, setAllPcs] = useState<CampaignCharacterRecord[]>([]);
  const [isLoadingAllPcs, setIsLoadingAllPcs] = useState(false);
  const [pcViewMode, setPcViewMode] = useState<'by_player' | 'all_pcs'>('by_player');
  const [pcSearchQuery, setPcSearchQuery] = useState('');
  const [pcOwnerFilter, setPcOwnerFilter] = useState<string>('ALL');
  const [isLoadingPlayerChars, setIsLoadingPlayerChars] = useState(false);
  const [playerCharsError, setPlayerCharsError] = useState<string | null>(null);
  const [selectedPlayerChar, setSelectedPlayerChar] = useState<CampaignCharacterRecord | null>(null);

  // NPCs tab state
  const [npcs, setNpcs] = useState<CampaignCharacterRecord[]>([]);
  const [npcSearchQuery, setNpcSearchQuery] = useState('');
  const [npcRoleFilter, setNpcRoleFilter] = useState<string>('ALL');
  const [isLoadingNpcs, setIsLoadingNpcs] = useState(false);
  const [npcsError, setNpcsError] = useState<string | null>(null);
  const [selectedNpc, setSelectedNpc] = useState<CampaignCharacterRecord | null>(null);
  const [deletingNpcId, setDeletingNpcId] = useState<string | null>(null);

  // Character Transfer modal state (Give NPC to Player / Take PC from Player)
  const [giveModalNpc, setGiveModalNpc] = useState<CampaignCharacterRecord | null>(null);
  const [giveRecipientId, setGiveRecipientId] = useState<string>('');
  const [takeModalPc, setTakeModalPc] = useState<{
    record: CampaignCharacterRecord;
    owner: CampaignMemberRecord;
  } | null>(null);
  const [isTransferring, setIsTransferring] = useState(false);
  const [transferError, setTransferError] = useState<string | null>(null);
  const [confirmDeleteChar, setConfirmDeleteChar] = useState<CampaignCharacterRecord | null>(null);

  const showActiveToast = (msg: string) => {
    setActiveToast(msg);
    setTimeout(() => setActiveToast(null), 3500);
  };

  const handleSetActive = async (record: CampaignCharacterRecord) => {
    const res = await setActiveCharacterById(record.id);
    if (res.success) {
      playModalSfx();
      showActiveToast(
        `✓ ACTIVE GM CHARACTER SET: ${record.characterName.toUpperCase()} (${record.characterType.toUpperCase()})`
      );
    } else if (res.error) {
      setNpcsError(res.error);
    }
  };

  const handleClearActive = async () => {
    const res = await setActiveCharacterById(null);
    if (res.success) {
      playClickSfx();
      showActiveToast('ACTIVE GM CHARACTER CLEARED');
    }
  };

  const handleActivateAndNavigate = async (record: CampaignCharacterRecord, nextRoute: string) => {
    const res = await setActiveCharacterById(record.id);
    if (res.success) {
      playClickSfx();
      onNavigate(nextRoute);
    } else if (res.error) {
      setNpcsError(res.error);
    }
  };

  const npcRoles = Array.from(
    new Set(npcs.map((n) => (n.characterData.profile.role || '').trim()).filter(Boolean))
  ).sort();

  const normalizedNpcSearch = npcSearchQuery.trim().toLowerCase();
  const filteredNpcs = npcs.filter((npc) => {
    const roleVal = (npc.characterData.profile.role || '').trim();
    if (npcRoleFilter !== 'ALL' && roleVal !== npcRoleFilter) return false;
    if (!normalizedNpcSearch) return true;
    const nameMatch = npc.characterName.toLowerCase().includes(normalizedNpcSearch);
    const roleMatch = roleVal.toLowerCase().includes(normalizedNpcSearch);
    const handleMatch = (npc.characterData.profile.handle || '').toLowerCase().includes(normalizedNpcSearch);
    return nameMatch || roleMatch || handleMatch;
  });

  const normalizedPcSearch = pcSearchQuery.trim().toLowerCase();
  const filteredAllPcs = allPcs.filter((pc) => {
    if (pcOwnerFilter !== 'ALL' && pc.ownerUserId !== pcOwnerFilter) return false;
    if (!normalizedPcSearch) return true;
    const roleVal = (pc.characterData.profile.role || '').toLowerCase();
    const handleVal = (pc.characterData.profile.handle || '').toLowerCase();
    return (
      pc.characterName.toLowerCase().includes(normalizedPcSearch) ||
      roleVal.includes(normalizedPcSearch) ||
      handleVal.includes(normalizedPcSearch)
    );
  });

  const hydrateSingleFullRecord = useCallback(
    async (record: CampaignCharacterRecord): Promise<CampaignCharacterRecord> => {
      if (!activeCampaign) return record;
      const uid = user?.id || '';
      if (uid) {
        const cached = await readCachedEntry<CampaignCharacterRecord>(
          uid,
          activeCampaign.id,
          'character-by-id',
          record.id,
          true
        );
        if (cached.entry && cached.isFresh) {
          return cached.entry.data;
        }
      }
      const res = await fetchCampaignCharacterById(activeCampaign.id, record.id, gmUserIds);
      if (res.character) {
        if (uid) {
          await writeCachedEntry(uid, activeCampaign.id, 'character-by-id', res.character, 60_000, record.id);
        }
        return res.character;
      }
      return record;
    },
    [activeCampaign?.id, gmUserIds, user?.id]
  );

  const handleInspectPlayerChar = async (record: CampaignCharacterRecord) => {
    playClickSfx();
    setSelectedPlayerChar(record);
    const full = await hydrateSingleFullRecord(record);
    setSelectedPlayerChar((curr) => (curr?.id === full.id ? full : curr));
  };

  const handleInspectNpc = async (record: CampaignCharacterRecord) => {
    playClickSfx();
    setSelectedNpc(record);
    const full = await hydrateSingleFullRecord(record);
    setSelectedNpc((curr) => (curr?.id === full.id ? full : curr));
  };

  const loadRosterData = useCallback(async () => {
    if (!activeCampaign) return;
    const campaignId = activeCampaign.id;
    const uid = user?.id || '';

    // 1. Instant SWR render from IndexedDB if cached
    let hadCache = false;
    if (uid) {
      const [cachedMembers, cachedChars] = await Promise.all([
        readCachedEntry<CampaignMemberRecord[]>(uid, campaignId, 'campaign-members', 'all', true),
        readCachedEntry<CampaignCharacterRecord[]>(uid, campaignId, 'gm-character-summaries', 'all', true),
      ]);
      if (cachedMembers.entry) {
        setPlayers(cachedMembers.entry.data.filter((m) => m.role === 'player'));
        setGmUserIds(cachedMembers.entry.data.filter((m) => m.role === 'gm').map((m) => m.userId));
        hadCache = true;
      }
      if (cachedChars.entry) {
        setNpcs(cachedChars.entry.data.filter((c) => c.characterType === 'npc'));
        setAllPcs(cachedChars.entry.data.filter((c) => c.characterType === 'pc'));
        hadCache = true;
      }
    }

    if (!hadCache) {
      setIsLoadingPlayers(true);
      setIsLoadingNpcs(true);
      setIsLoadingAllPcs(true);
    }
    setPlayersError(null);
    setNpcsError(null);
    setPlayerCharsError(null);

    try {
      const t0 = performance.now();
      const [memRes, sumRes] = await Promise.all([
        fetchCampaignMembersWithProfiles(campaignId),
        fetchGmCharacterSummariesRpc(campaignId),
      ]);
      recordPerfEvent('gm-character-summaries', 'fetch', performance.now() - t0);

      let resolvedGmIds: string[] = [];
      if (memRes.error) {
        setPlayersError(memRes.error);
      } else {
        setPlayers(memRes.members.filter((m) => m.role === 'player'));
        resolvedGmIds = memRes.members.filter((m) => m.role === 'gm').map((m) => m.userId);
        setGmUserIds(resolvedGmIds);
        if (uid) {
          await writeCachedEntry(uid, campaignId, 'campaign-members', memRes.members, 90_000, 'all');
        }
      }

      let mappedCharacters: CampaignCharacterRecord[] = [];
      if (!sumRes.rpcMissing && !sumRes.error) {
        mappedCharacters = sumRes.summaries.map(summaryItemToRosterRecord);
      } else {
        const fullFallback = await fetchAllCampaignCharactersForGm(campaignId, resolvedGmIds);
        if (fullFallback.error) {
          setNpcsError(fullFallback.error);
          setPlayerCharsError(fullFallback.error);
          return;
        }
        mappedCharacters = fullFallback.characters;
      }

      const nextNpcs = mappedCharacters.filter((c) => c.characterType === 'npc');
      const nextPcs = mappedCharacters.filter((c) => c.characterType === 'pc');
      setNpcs(nextNpcs);
      setAllPcs(nextPcs);
      if (selectedPlayer) {
        setPlayerCharacters(nextPcs.filter((c) => c.ownerUserId === selectedPlayer.userId));
      }
      if (uid) {
        await writeCachedEntry(uid, campaignId, 'gm-character-summaries', mappedCharacters, 60_000, 'all');
      }

      if (selectedPlayerChar) {
        const refreshed = await fetchCampaignCharacterById(campaignId, selectedPlayerChar.id, resolvedGmIds);
        if (refreshed.character) {
          setSelectedPlayerChar(refreshed.character);
          if (uid) {
            await writeCachedEntry(uid, campaignId, 'character-by-id', refreshed.character, 60_000, refreshed.character.id);
          }
        }
      }
      if (selectedNpc) {
        const refreshed = await fetchCampaignCharacterById(campaignId, selectedNpc.id, resolvedGmIds);
        if (refreshed.character) {
          setSelectedNpc(refreshed.character);
          if (uid) {
            await writeCachedEntry(uid, campaignId, 'character-by-id', refreshed.character, 60_000, refreshed.character.id);
          }
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load campaign roster.';
      setNpcsError(msg);
      setPlayerCharsError(msg);
    } finally {
      setIsLoadingPlayers(false);
      setIsLoadingNpcs(false);
      setIsLoadingAllPcs(false);
    }
  }, [activeCampaign?.id, user?.id]);

  const loadCampaignCharacters = useCallback(async (_knownGmIds: string[]) => {
    await loadRosterData();
  }, [loadRosterData]);

  const loadCharactersForPlayer = useCallback(
    async (player: CampaignMemberRecord) => {
      setIsLoadingPlayerChars(false);
      setPlayerCharsError(null);
      setPlayerCharacters(allPcs.filter((c) => c.ownerUserId === player.userId));
    },
    [allPcs]
  );

  // Reset selections when switching campaigns and fetch lightweight summaries in parallel
  useEffect(() => {
    setSelectedPlayer(null);
    setPlayerCharacters([]);
    setAllPcs([]);
    setSelectedPlayerChar(null);
    setSelectedNpc(null);
    setNpcSearchQuery('');
    setNpcRoleFilter('ALL');
    setPcSearchQuery('');
    setPcOwnerFilter('ALL');
    setNpcs([]);
    setPlayers([]);
    setPlayersError(null);
    setPlayerCharsError(null);
    setNpcsError(null);
    setGmUserIds([]);

    if (activeCampaign) {
      void loadRosterData();
    }
  }, [activeCampaign?.id, loadRosterData]);

  const handleSelectPlayer = (player: CampaignMemberRecord) => {
    playClickSfx();
    setSelectedPlayer(player);
    setSelectedPlayerChar(null);
    setPlayerCharsError(null);
    setPlayerCharacters(allPcs.filter((c) => c.ownerUserId === player.userId));
  };

  const handleCreateNpc = () => {
    playClickSfx();
    setEditingCharacter(null);
    onNavigate('character-creator');
  };

  const handleEditCharacter = async (charRecord: CampaignCharacterRecord) => {
    playClickSfx();
    const full = await hydrateSingleFullRecord(charRecord);
    setEditingCharacter(full);
    onNavigate('character-creator');
  };

  const handleOpenGiveModal = (npc: CampaignCharacterRecord) => {
    playModalSfx();
    setTransferError(null);
    setGiveModalNpc(npc);
    setGiveRecipientId(players[0]?.userId || '');
  };

  const handleConfirmGiveToPlayer = async () => {
    if (!activeCampaign || !giveModalNpc || !giveRecipientId || isTransferring) return;
    setIsTransferring(true);
    setTransferError(null);
    try {
      const res = await transferCampaignCharacterRpc(
        activeCampaign.id,
        giveModalNpc.id,
        giveRecipientId
      );
      if (!res.success) {
        setTransferError(res.error || 'Failed to transfer character to player.');
        return;
      }

      const targetPlayer = players.find((p) => p.userId === giveRecipientId);
      const targetName = targetPlayer ? targetPlayer.displayName || targetPlayer.username : 'selected player';
      const movedName = giveModalNpc.characterName;
      const movedId = giveModalNpc.id;

      setGiveModalNpc(null);
      setSelectedNpc(null);

      await Promise.all([
        loadCampaignCharacters(gmUserIds),
        selectedPlayer && selectedPlayer.userId === giveRecipientId
          ? loadCharactersForPlayer(selectedPlayer)
          : Promise.resolve(),
        activeCharacter?.id === movedId ? refreshActiveCharacter() : Promise.resolve(),
      ]);

      playModalSfx();
      showActiveToast(`✓ TRANSFERRED "${movedName.toUpperCase()}" TO ${targetName.toUpperCase()} (NOW PC)`);
    } catch (err: unknown) {
      setTransferError(err instanceof Error ? err.message : 'Character transfer failed.');
    } finally {
      setIsTransferring(false);
    }
  };

  const handleOpenTakeModal = (pc: CampaignCharacterRecord) => {
    const owner =
      selectedPlayer || players.find((p) => p.userId === pc.ownerUserId);
    if (!owner) return;
    playModalSfx();
    setTransferError(null);
    setTakeModalPc({ record: pc, owner });
  };

  const handleConfirmTakeFromPlayer = async () => {
    if (!activeCampaign || !takeModalPc || isTransferring) return;
    setIsTransferring(true);
    setTransferError(null);
    try {
      const res = await transferCampaignCharacterRpc(
        activeCampaign.id,
        takeModalPc.record.id,
        null
      );
      if (!res.success) {
        setTransferError(res.error || 'Failed to take character from player.');
        return;
      }

      const takenName = takeModalPc.record.characterName;
      const takenId = takeModalPc.record.id;
      const ownerRecord = takeModalPc.owner;

      setTakeModalPc(null);
      setSelectedPlayerChar(null);

      await Promise.all([
        loadCharactersForPlayer(ownerRecord),
        loadCampaignCharacters(gmUserIds),
        activeCharacter?.id === takenId ? refreshActiveCharacter() : Promise.resolve(),
      ]);

      playModalSfx();
      showActiveToast(`✓ CONVERTED "${takenName.toUpperCase()}" INTO CAMPAIGN NPC`);
    } catch (err: unknown) {
      setTransferError(err instanceof Error ? err.message : 'Failed to convert character to NPC.');
    } finally {
      setIsTransferring(false);
    }
  };

  const handleDeleteNpc = (character: CampaignCharacterRecord) => {
    if (!activeCampaign || deletingNpcId) return;
    playModalSfx();
    setConfirmDeleteChar(character);
  };

  const handleConfirmDeleteCharacter = async () => {
    if (!activeCampaign || !confirmDeleteChar || deletingNpcId) return;
    const target = confirmDeleteChar;
    setDeletingNpcId(target.id);
    setNpcsError(null);
    setPlayerCharsError(null);
    try {
      const res = await gmDeleteCampaignCharacterRpc(activeCampaign.id, target.id);
      if (!res.success) {
        const msg = res.error || `Failed to delete ${target.characterType.toUpperCase()}.`;
        if (target.characterType === 'npc') setNpcsError(msg);
        else setPlayerCharsError(msg);
      } else {
        setConfirmDeleteChar(null);
        if (selectedNpc?.id === target.id) setSelectedNpc(null);
        if (selectedPlayerChar?.id === target.id) setSelectedPlayerChar(null);
        if (activeCharacter?.id === target.id) {
          await refreshActiveCharacter();
        }
        await Promise.all([
          loadCampaignCharacters(gmUserIds),
          selectedPlayer ? loadCharactersForPlayer(selectedPlayer) : Promise.resolve(),
        ]);
        showActiveToast(`✕ DELETED ${target.characterType.toUpperCase()}: "${target.characterName.toUpperCase()}"`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to delete character.';
      if (target.characterType === 'npc') setNpcsError(msg);
      else setPlayerCharsError(msg);
    } finally {
      setDeletingNpcId(null);
    }
  };

  return (
    <div className="cyber-mobile-page-shell" style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        className="cyber-mobile-page-frame"
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.96)',
          boxShadow: '0 0 25px var(--red-tint-md), inset 0 0 35px var(--red-tint-xs)',
          padding: '16px 22px 20px 22px',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Header */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            borderBottom: '1.5px solid var(--red-border)',
            paddingBottom: '12px',
            marginBottom: '16px',
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '26px',
                fontWeight: 900,
                color: 'var(--red-neon)',
                letterSpacing: '2px',
                textTransform: 'uppercase',
                margin: 0,
                textShadow: '0 0 10px var(--red-tint-border-strong)',
              }}
            >
              NPCs &amp; PLAYERS
            </h1>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12.5px',
                color: 'var(--red-bright)',
                letterSpacing: '1.5px',
                display: 'block',
                marginTop: '2px',
              }}
            >
              GM COMMAND TERMINAL // CAMPAIGN: {activeCampaign?.name.toUpperCase() || 'NONE'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <UserCrewBadge
              onClick={() => {
                playModalSfx();
                setIsCrewModalOpen(true);
              }}
              onHover={playHoverSfx}
            />
            <UserProfileMenu
              onHover={playHoverSfx}
              onClickSfx={playClickSfx}
            />
          </div>
        </header>

        {/* 2-Column Layout */}
        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="gm-roster"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* GM Active Character Banner */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '10px',
                background: activeCharacter
                  ? 'rgba(0, 255, 136, 0.08)'
                  : 'rgba(12, 12, 20, 0.85)',
                border: `1px solid ${activeCharacter ? '#00ff88' : 'var(--red-tint-border)'}`,
                padding: '10px 14px',
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ color: activeCharacter ? '#00ff88' : '#8f8fa8', fontWeight: 700 }}>
                  {activeCharacter ? '● GM ACTIVE CHARACTER:' : '○ GM ACTIVE CHARACTER:'}
                </span>
                <span style={{ color: '#ffffff', fontWeight: 800 }}>
                  {activeCharacter ? activeCharacter.characterName : 'None selected'}
                </span>
                {activeCharacter && (
                  <span
                    style={{
                      fontSize: '10.5px',
                      fontWeight: 800,
                      padding: '2px 7px',
                      background:
                        activeCharacter.characterType === 'npc'
                          ? 'var(--red-tint-md)'
                          : 'rgba(0, 240, 255, 0.14)',
                      border: `1px solid ${
                        activeCharacter.characterType === 'npc' ? 'var(--red-neon)' : '#00f0ff'
                      }`,
                      color: activeCharacter.characterType === 'npc' ? 'var(--accent-highlight)' : '#00f0ff',
                    }}
                  >
                    {activeCharacter.characterType === 'npc' ? 'NPC' : 'PC'}
                  </span>
                )}
              </div>

              {activeCharacter && (
                <button
                  type="button"
                  disabled={isUpdatingActiveCharacter}
                  onClick={handleClearActive}
                  style={{
                    background: 'transparent',
                    border: '1px solid var(--red-tint-border-strong)',
                    color: 'var(--accent-label)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    cursor: isUpdatingActiveCharacter ? 'not-allowed' : 'pointer',
                  }}
                >
                  {isUpdatingActiveCharacter ? 'CLEARING...' : 'CLEAR ACTIVE'}
                </button>
              )}
            </div>

            {activeToast && (
              <div
                style={{
                  background: 'rgba(0, 255, 136, 0.14)',
                  border: '1.5px solid #00ff88',
                  padding: '10px 14px',
                  color: '#00ff88',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13.5px',
                  fontWeight: 700,
                }}
              >
                {activeToast}
              </div>
            )}

            {activeCharacterError && (
              <div
                style={{
                  background: 'var(--red-tint-sm)',
                  border: '1px solid var(--red-neon)',
                  padding: '10px 14px',
                  color: 'var(--accent-label)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13.5px',
                }}
              >
                ⚠ {activeCharacterError}
              </div>
            )}

            {/* Top Management Tabs */}
            <nav
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                borderBottom: '1.5px solid var(--red-border)',
                paddingBottom: '2px',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  playClickSfx();
                  setActiveTab('player_characters');
                }}
                onMouseEnter={playHoverSfx}
                style={{
                  padding: '11px 22px',
                  fontFamily: 'var(--font-display)',
                  fontSize: '14px',
                  fontWeight: 800,
                  letterSpacing: '1.4px',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  color: activeTab === 'player_characters' ? '#ffffff' : '#00f0ff',
                  background:
                    activeTab === 'player_characters'
                      ? 'var(--red-neon)'
                      : 'rgba(0, 240, 255, 0.08)',
                  border:
                    '1px solid ' +
                    (activeTab === 'player_characters' ? 'var(--accent-highlight)' : 'rgba(0, 240, 255, 0.4)'),
                  borderBottom: 'none',
                  clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
                }}
              >
                ◈ PLAYER CHARACTERS ({players.length} {players.length === 1 ? 'PLAYER' : 'PLAYERS'})
              </button>

              <button
                type="button"
                onClick={() => {
                  playClickSfx();
                  setActiveTab('npcs');
                }}
                onMouseEnter={playHoverSfx}
                style={{
                  padding: '11px 22px',
                  fontFamily: 'var(--font-display)',
                  fontSize: '14px',
                  fontWeight: 800,
                  letterSpacing: '1.4px',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  color: activeTab === 'npcs' ? '#ffffff' : 'var(--red-bright)',
                  background:
                    activeTab === 'npcs'
                      ? 'var(--red-neon)'
                      : 'var(--red-tint-sm)',
                  border:
                    '1px solid ' +
                    (activeTab === 'npcs' ? 'var(--accent-highlight)' : 'var(--red-tint-border)'),
                  borderBottom: 'none',
                  clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
                }}
              >
                ★ NPCs ({npcs.length})
              </button>

              <button
                type="button"
                onClick={() => {
                  playClickSfx();
                  setActiveTab('downtime');
                }}
                onMouseEnter={playHoverSfx}
                style={{
                  padding: '11px 22px',
                  fontFamily: 'var(--font-display)',
                  fontSize: '14px',
                  fontWeight: 800,
                  letterSpacing: '1.4px',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  color: activeTab === 'downtime' ? '#ffffff' : '#00ff88',
                  background:
                    activeTab === 'downtime'
                      ? 'var(--red-neon)'
                      : 'rgba(0, 255, 136, 0.08)',
                  border:
                    '1px solid ' +
                    (activeTab === 'downtime' ? 'var(--accent-highlight)' : 'rgba(0, 255, 136, 0.45)'),
                  borderBottom: 'none',
                  clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
                }}
              >
                ⏳ DOWNTIME MANAGEMENT
              </button>

              <button
                type="button"
                onClick={() => {
                  playClickSfx();
                  setActiveTab('ip_management');
                }}
                onMouseEnter={playHoverSfx}
                style={{
                  padding: '11px 22px',
                  fontFamily: 'var(--font-display)',
                  fontSize: '14px',
                  fontWeight: 800,
                  letterSpacing: '1.4px',
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                  color: activeTab === 'ip_management' ? '#ffffff' : '#f5cb4b',
                  background:
                    activeTab === 'ip_management'
                      ? 'var(--red-neon)'
                      : 'rgba(245, 203, 75, 0.08)',
                  border:
                    '1px solid ' +
                    (activeTab === 'ip_management' ? 'var(--accent-highlight)' : 'rgba(245, 203, 75, 0.45)'),
                  borderBottom: 'none',
                  clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
                }}
              >
                ◈ IP MANAGEMENT
              </button>
            </nav>

            {/* ── TAB 1: PLAYER CHARACTERS (Player List -> Player's Characters -> Read-Only Sheet) ── */}
            {activeTab === 'player_characters' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {/* Breadcrumb / Navigation Header */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    background: 'rgba(12, 12, 20, 0.9)',
                    border: '1px solid rgba(0, 240, 255, 0.35)',
                    padding: '10px 14px',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        setSelectedPlayer(null);
                        setSelectedPlayerChar(null);
                      }}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: selectedPlayer ? '#00f0ff' : '#ffffff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: selectedPlayer ? 'pointer' : 'default',
                        textDecoration: selectedPlayer ? 'underline' : 'none',
                      }}
                    >
                      PLAYER LIST
                    </button>

                    {selectedPlayer && (
                      <>
                        <span style={{ color: '#6b6b82' }}>/</span>
                        <button
                          type="button"
                          onClick={() => {
                            playClickSfx();
                            setSelectedPlayerChar(null);
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: selectedPlayerChar ? '#00f0ff' : '#ffffff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '13px',
                            fontWeight: 700,
                            cursor: selectedPlayerChar ? 'pointer' : 'default',
                            textDecoration: selectedPlayerChar ? 'underline' : 'none',
                          }}
                        >
                          {(selectedPlayer.displayName || selectedPlayer.username).toUpperCase()}&apos;S CHARACTERS
                        </button>
                      </>
                    )}

                    {selectedPlayerChar && (
                      <>
                        <span style={{ color: '#6b6b82' }}>/</span>
                        <span style={{ color: 'var(--accent-highlight)', fontWeight: 700 }}>
                          {selectedPlayerChar.characterName.toUpperCase()}
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      if (selectedPlayer) {
                        void loadRosterData();
                      } else {
                        void loadRosterData();
                      }
                    }}
                    style={{
                      background: 'transparent',
                      border: '1px solid var(--red-tint-border)',
                      color: '#e0e0f0',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      padding: '5px 10px',
                      cursor: 'pointer',
                    }}
                  >
                    ↻ REFRESH
                  </button>
                </div>

                {/* Level 3: Player Character Sheet (GM View & Edit) */}
                {selectedPlayerChar ? (
                  (() => {
                    const sheetOwner =
                      selectedPlayer ||
                      players.find((p) => p.userId === selectedPlayerChar.ownerUserId);
                    const ownerName = sheetOwner
                      ? sheetOwner.displayName || sheetOwner.username
                      : 'Player';
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', padding: '10px 12px', background: 'rgba(10,10,16,0.9)', border: '1px solid rgba(0, 240, 255, 0.3)', alignItems: 'center', justifyContent: 'space-between' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff', fontWeight: 800 }}>
                            CONTEXTUAL WORKBENCH // {selectedPlayerChar.characterName.toUpperCase()}
                          </span>
                          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <button type="button" onClick={() => void handleActivateAndNavigate(selectedPlayerChar, 'inventory')} style={{ background: 'rgba(0,240,255,0.12)', border: '1px solid #00f0ff', color: '#00f0ff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, padding: '5px 10px', cursor: 'pointer' }}>🎒 MANAGE INVENTORY</button>
                            <button type="button" onClick={() => void handleActivateAndNavigate(selectedPlayerChar, 'weapon-stash')} style={{ background: 'var(--red-tint-sm)', border: '1px solid var(--red-neon)', color: 'var(--accent-label)', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, padding: '5px 10px', cursor: 'pointer' }}>⚔ WEAPON STASH</button>
                            <button type="button" onClick={() => void handleActivateAndNavigate(selectedPlayerChar, 'cybernetics')} style={{ background: 'rgba(0,255,136,0.12)', border: '1px solid #00ff88', color: '#00ff88', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, padding: '5px 10px', cursor: 'pointer' }}>🦾 CYBERWARE</button>
                          </div>
                        </div>
                        <CharacterSheetViewer
                          record={selectedPlayerChar}
                        ownerLabel={
                          sheetOwner
                            ? `${ownerName} (@${sheetOwner.username})`
                            : 'PLAYER CHARACTER'
                        }
                        onBack={() => setSelectedPlayerChar(null)}
                        backLabel={
                          selectedPlayer
                            ? `← BACK TO ${ownerName.toUpperCase()}'S CHARACTERS`
                            : '← BACK TO ALL CAMPAIGN PCs'
                        }
                        onEdit={handleEditCharacter}
                        editLabel="✎ EDIT CHARACTER"
                        onTakeFromPlayer={handleOpenTakeModal}
                        isTransferring={isTransferring}
                        onDelete={handleDeleteNpc}
                        isDeleting={deletingNpcId === selectedPlayerChar.id}
                        isActiveCharacter={activeCharacter?.id === selectedPlayerChar.id}
                        onSetActive={handleSetActive}
                        onClearActive={handleClearActive}
                        isSettingActive={isUpdatingActiveCharacter}
                        onRefreshRecord={() => loadCampaignCharacters(gmUserIds)}
                        onHover={playHoverSfx}
                        onClickSfx={playClickSfx}
                      />
                      </div>
                    );
                  })()
                ) : selectedPlayer ? (
                  /* Level 2: Selected Player's Characters */
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                      <h2
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '18px',
                          color: '#00f0ff',
                          margin: 0,
                          letterSpacing: '1.2px',
                        }}
                      >
                        {(selectedPlayer.displayName || selectedPlayer.username).toUpperCase()}&apos;S CHARACTERS ({playerCharacters.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() => {
                          playClickSfx();
                          setSelectedPlayer(null);
                          setPlayerCharacters([]);
                        }}
                        style={{
                          background: 'transparent',
                          border: '1px solid var(--red-tint-border)',
                          color: 'var(--red-bright)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12.5px',
                          padding: '6px 12px',
                          cursor: 'pointer',
                        }}
                      >
                        ← BACK TO PLAYER LIST
                      </button>
                    </div>

                    {playerCharsError && (
                      <div
                        style={{
                          background: 'var(--red-tint-sm)',
                          border: '1px solid var(--red-neon)',
                          padding: '12px 14px',
                          color: 'var(--accent-label)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '14px',
                        }}
                      >
                        ⚠ {playerCharsError}
                      </div>
                    )}

                    {isLoadingPlayerChars ? (
                      <div
                        style={{
                          padding: '40px',
                          textAlign: 'center',
                          fontFamily: 'var(--font-mono)',
                          color: '#00f0ff',
                          border: '1px dashed rgba(0, 240, 255, 0.35)',
                        }}
                      >
                        ⚡ LOADING PLAYER CHARACTERS...
                      </div>
                    ) : playerCharacters.length === 0 ? (
                      <div
                        style={{
                          padding: '36px 24px',
                          textAlign: 'center',
                          background: 'rgba(10, 10, 16, 0.85)',
                          border: '1px dashed rgba(0, 240, 255, 0.35)',
                          fontFamily: 'var(--font-body)',
                          fontSize: '16px',
                          color: '#b8b8cb',
                        }}
                      >
                        <strong style={{ color: '#ffffff', display: 'block', marginBottom: '6px' }}>
                          NO CHARACTERS FOUND
                        </strong>
                        {selectedPlayer.displayName || selectedPlayer.username} has not created any Player Characters in this campaign yet.
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))',
                          gap: '16px',
                        }}
                      >
                        {playerCharacters.map((charRecord) => (
                          <div key={charRecord.id} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <CharacterSummaryCard
                              record={charRecord}
                              onView={(r) => void handleInspectPlayerChar(r)}
                              onEdit={handleEditCharacter}
                              onDelete={handleDeleteNpc}
                              isDeleting={deletingNpcId === charRecord.id}
                              isActiveCharacter={activeCharacter?.id === charRecord.id}
                              onSetActive={handleSetActive}
                              onClearActive={handleClearActive}
                              isSettingActive={isUpdatingActiveCharacter}
                              onHover={playHoverSfx}
                              onClickSfx={playClickSfx}
                            />
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => void handleActivateAndNavigate(charRecord, 'inventory')}
                                style={{ background: 'rgba(0, 240, 255, 0.1)', border: '1px solid rgba(0, 240, 255, 0.45)', color: '#00f0ff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, padding: '4px 9px', cursor: 'pointer' }}
                              >
                                🎒 MANAGE INVENTORY
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleActivateAndNavigate(charRecord, 'weapon-stash')}
                                style={{ background: 'var(--red-tint-sm)', border: '1px solid var(--red-tint-border)', color: 'var(--accent-label)', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, padding: '4px 9px', cursor: 'pointer' }}
                              >
                                ⌖ WEAPONS
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleActivateAndNavigate(charRecord, 'cybernetics')}
                                style={{ background: 'rgba(0, 255, 136, 0.1)', border: '1px solid rgba(0, 255, 136, 0.45)', color: '#00ff88', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, padding: '4px 9px', cursor: 'pointer' }}
                              >
                                ◈ CYBERNETICS
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  /* Level 1: Player List + All Campaign PCs Directory */
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <h2
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '18px',
                          color: '#ffffff',
                          margin: 0,
                          letterSpacing: '1.2px',
                        }}
                      >
                        {pcViewMode === 'by_player'
                          ? `PLAYER LIST (${players.length})`
                          : `ALL CAMPAIGN PCs (${filteredAllPcs.length})`}
                      </h2>

                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            playClickSfx();
                            setPcViewMode('by_player');
                          }}
                          style={{
                            background: pcViewMode === 'by_player' ? '#00f0ff' : 'rgba(12, 12, 20, 0.9)',
                            border: '1px solid rgba(0, 240, 255, 0.5)',
                            color: pcViewMode === 'by_player' ? '#050508' : '#00f0ff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            fontWeight: 800,
                            padding: '6px 11px',
                            cursor: 'pointer',
                          }}
                        >
                          BY PLAYER ({players.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            playClickSfx();
                            setPcViewMode('all_pcs');
                            void loadCampaignCharacters(gmUserIds);
                          }}
                          style={{
                            background: pcViewMode === 'all_pcs' ? '#00f0ff' : 'rgba(12, 12, 20, 0.9)',
                            border: '1px solid rgba(0, 240, 255, 0.5)',
                            color: pcViewMode === 'all_pcs' ? '#050508' : '#00f0ff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            fontWeight: 800,
                            padding: '6px 11px',
                            cursor: 'pointer',
                          }}
                        >
                          ALL PCs ({allPcs.length})
                        </button>
                      </div>
                    </div>

                    {pcViewMode === 'all_pcs' ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          <input
                            type="text"
                            value={pcSearchQuery}
                            onChange={(e) => setPcSearchQuery(e.target.value)}
                            placeholder="Search all PCs by name, role, or handle..."
                            style={{
                              flex: '1 1 220px',
                              background: '#050508',
                              border: '1px solid rgba(0, 240, 255, 0.45)',
                              color: '#ffffff',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '12.5px',
                              padding: '7px 11px',
                            }}
                          />
                          <select
                            value={pcOwnerFilter}
                            onChange={(e) => setPcOwnerFilter(e.target.value)}
                            style={{
                              background: '#050508',
                              border: '1px solid rgba(0, 240, 255, 0.45)',
                              color: '#00f0ff',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '12px',
                              padding: '7px 11px',
                            }}
                          >
                            <option value="ALL">OWNER: ALL PLAYERS</option>
                            {players.map((p) => (
                              <option key={p.userId} value={p.userId}>
                                {p.displayName || p.username}
                              </option>
                            ))}
                          </select>
                        </div>

                        {isLoadingAllPcs ? (
                          <div style={{ padding: '32px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: '#00f0ff' }}>
                            ⚡ LOADING ALL PLAYER CHARACTERS...
                          </div>
                        ) : filteredAllPcs.length === 0 ? (
                          <div style={{ padding: '28px', textAlign: 'center', fontFamily: 'var(--font-mono)', color: '#9c9cb4', border: '1px dashed rgba(0, 240, 255, 0.35)' }}>
                            No Player Characters match the current filter.
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))', gap: '16px' }}>
                            {filteredAllPcs.map((pc) => {
                              const owner = players.find((p) => p.userId === pc.ownerUserId);
                              return (
                                <div key={pc.id} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff', paddingLeft: '2px' }}>
                                    PLAYER: {owner ? owner.displayName || owner.username : 'Unknown'}
                                  </div>
                                  <CharacterSummaryCard
                                    record={pc}
                                    onView={(r) => void handleInspectPlayerChar(r)}
                                    onEdit={handleEditCharacter}
                                    onDelete={handleDeleteNpc}
                                    isDeleting={deletingNpcId === pc.id}
                                    isActiveCharacter={activeCharacter?.id === pc.id}
                                    onSetActive={handleSetActive}
                                    onClearActive={handleClearActive}
                                    isSettingActive={isUpdatingActiveCharacter}
                                    onHover={playHoverSfx}
                                    onClickSfx={playClickSfx}
                                  />
                                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                    <button
                                      type="button"
                                      onClick={() => void handleActivateAndNavigate(pc, 'inventory')}
                                      style={{ background: 'rgba(0, 240, 255, 0.1)', border: '1px solid rgba(0, 240, 255, 0.45)', color: '#00f0ff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, padding: '4px 9px', cursor: 'pointer' }}
                                    >
                                      🎒 INVENTORY
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleActivateAndNavigate(pc, 'weapon-stash')}
                                      style={{ background: 'var(--red-tint-sm)', border: '1px solid var(--red-tint-border)', color: 'var(--accent-label)', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, padding: '4px 9px', cursor: 'pointer' }}
                                    >
                                      ⌖ WEAPONS
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleActivateAndNavigate(pc, 'cybernetics')}
                                      style={{ background: 'rgba(0, 255, 136, 0.1)', border: '1px solid rgba(0, 255, 136, 0.45)', color: '#00ff88', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, padding: '4px 9px', cursor: 'pointer' }}
                                    >
                                      ◈ CYBERNETICS
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    ) : (
                      <>

                    {playersError && (
                      <div
                        style={{
                          background: 'var(--red-tint-sm)',
                          border: '1px solid var(--red-neon)',
                          padding: '12px 14px',
                          color: 'var(--accent-label)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '14px',
                        }}
                      >
                        ⚠ {playersError}
                      </div>
                    )}

                    {isLoadingPlayers ? (
                      <div
                        style={{
                          padding: '40px',
                          textAlign: 'center',
                          fontFamily: 'var(--font-mono)',
                          color: '#00f0ff',
                          border: '1px dashed rgba(0, 240, 255, 0.35)',
                        }}
                      >
                        ⚡ LOADING CAMPAIGN PLAYERS...
                      </div>
                    ) : players.length === 0 ? (
                      <div
                        style={{
                          padding: '36px 24px',
                          textAlign: 'center',
                          background: 'rgba(10, 10, 16, 0.85)',
                          border: '1px dashed var(--red-tint-border)',
                          fontFamily: 'var(--font-body)',
                          fontSize: '16px',
                          color: '#b8b8cb',
                        }}
                      >
                        <strong style={{ color: '#ffffff', display: 'block', marginBottom: '6px' }}>
                          NO PLAYERS IN THIS CAMPAIGN YET
                        </strong>
                        Share your campaign invitation code from the Campaign Dashboard so players can join.
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
                          gap: '14px',
                        }}
                      >
                        {players.map((player) => (
                          <button
                            key={player.userId}
                            type="button"
                            onClick={() => handleSelectPlayer(player)}
                            onMouseEnter={playHoverSfx}
                            style={{
                              textAlign: 'left',
                              background: 'rgba(12, 12, 20, 0.94)',
                              border: '1.5px solid rgba(0, 240, 255, 0.4)',
                              padding: '16px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '12px',
                              transition: 'all 0.2s ease',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                              <div
                                style={{
                                  width: '44px',
                                  height: '44px',
                                  borderRadius: '50%',
                                  border: '2px solid #00f0ff',
                                  background: '#050508',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  overflow: 'hidden',
                                  flexShrink: 0,
                                }}
                              >
                                {player.avatarUrl ? (
                                  <img
                                    src={player.avatarUrl}
                                    alt={player.username}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                  />
                                ) : (
                                  <CyberIcon name="user" size={22} color="#00f0ff" />
                                )}
                              </div>

                              <div style={{ minWidth: 0 }}>
                                <div
                                  style={{
                                    fontFamily: 'var(--font-display)',
                                    fontSize: '16px',
                                    fontWeight: 800,
                                    color: '#ffffff',
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                    whiteSpace: 'nowrap',
                                  }}
                                >
                                  {player.displayName || player.username}
                                </div>
                                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#9b9bb5' }}>
                                  @{player.username} • PLAYER
                                </div>
                              </div>
                            </div>

                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#00f0ff', fontWeight: 700 }}>
                              VIEW PCs &rarr;
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                      </>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 2: NPCs ── */}
            {activeTab === 'npcs' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {selectedNpc ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', padding: '10px 12px', background: 'rgba(10,10,16,0.9)', border: '1px solid var(--red-tint-border)', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--accent-label)', fontWeight: 800 }}>
                        NPC CONTEXTUAL WORKBENCH // {selectedNpc.characterName.toUpperCase()}
                      </span>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <button type="button" onClick={() => void handleActivateAndNavigate(selectedNpc, 'inventory')} style={{ background: 'rgba(0,240,255,0.12)', border: '1px solid #00f0ff', color: '#00f0ff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, padding: '5px 10px', cursor: 'pointer' }}>🎒 INVENTORY</button>
                        <button type="button" onClick={() => void handleActivateAndNavigate(selectedNpc, 'weapon-stash')} style={{ background: 'var(--red-tint-sm)', border: '1px solid var(--red-neon)', color: 'var(--accent-label)', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, padding: '5px 10px', cursor: 'pointer' }}>⚔ WEAPONS</button>
                        <button type="button" onClick={() => void handleActivateAndNavigate(selectedNpc, 'cybernetics')} style={{ background: 'rgba(0,255,136,0.12)', border: '1px solid #00ff88', color: '#00ff88', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 800, padding: '5px 10px', cursor: 'pointer' }}>🦾 CYBERWARE</button>
                      </div>
                    </div>
                    <CharacterSheetViewer
                      record={selectedNpc}
                    ownerLabel="CAMPAIGN NPC (GM MANAGED)"
                    onBack={() => setSelectedNpc(null)}
                    backLabel="← BACK TO NPCs"
                    onEdit={handleEditCharacter}
                    editLabel="✎ EDIT NPC"
                    onGiveToPlayer={handleOpenGiveModal}
                    isTransferring={isTransferring}
                    onDelete={handleDeleteNpc}
                    isDeleting={deletingNpcId === selectedNpc.id}
                    isActiveCharacter={activeCharacter?.id === selectedNpc.id}
                    onSetActive={handleSetActive}
                    onClearActive={handleClearActive}
                    isSettingActive={isUpdatingActiveCharacter}
                    onRefreshRecord={() => loadCampaignCharacters(gmUserIds)}
                    onHover={playHoverSfx}
                    onClickSfx={playClickSfx}
                  />
                  </div>
                ) : (
                  <>
                    {/* NPCs Toolbar + Search */}
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '12px',
                        background: 'rgba(12, 12, 20, 0.9)',
                        border: '1px solid var(--red-tint-border)',
                        padding: '12px 16px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, flexWrap: 'wrap' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', color: '#c8c8dc', whiteSpace: 'nowrap' }}>
                          CAMPAIGN NPCs:{' '}
                          <strong style={{ color: 'var(--accent-highlight)' }}>
                            {filteredNpcs.length}
                            {normalizedNpcSearch ? ` / ${npcs.length}` : ''}{' '}
                            {filteredNpcs.length === 1 ? 'NPC' : 'NPCs'}
                          </strong>
                        </div>

                        {/* GM NPC Search Input */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flex: 1, minWidth: '220px', maxWidth: '380px' }}>
                          <input
                            type="text"
                            value={npcSearchQuery}
                            onChange={(e) => setNpcSearchQuery(e.target.value)}
                            placeholder="Search NPCs by name, role, or handle..."
                            aria-label="Search NPCs"
                            style={{
                              width: '100%',
                              background: '#050508',
                              border: '1px solid var(--red-tint-border)',
                              color: '#ffffff',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '13px',
                              padding: '7px 11px',
                              outline: 'none',
                            }}
                          />
                          {npcSearchQuery && (
                            <button
                              type="button"
                              onClick={() => setNpcSearchQuery('')}
                              title="Clear NPC search"
                              style={{
                                background: 'var(--red-tint-sm)',
                                border: '1px solid var(--red-tint-border)',
                                color: 'var(--accent-label)',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '12px',
                                padding: '7px 10px',
                                cursor: 'pointer',
                              }}
                            >
                              ✕
                            </button>
                          )}
                        </div>

                        <select
                          value={npcRoleFilter}
                          onChange={(e) => setNpcRoleFilter(e.target.value)}
                          aria-label="Filter NPCs by role"
                          style={{
                            background: '#050508',
                            border: '1px solid var(--red-tint-border)',
                            color: '#ff96ab',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '12px',
                            padding: '7px 10px',
                          }}
                        >
                          <option value="ALL">ROLE: ALL</option>
                          {npcRoles.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => {
                            playClickSfx();
                            loadCampaignCharacters(gmUserIds);
                          }}
                          disabled={isLoadingNpcs}
                          onMouseEnter={playHoverSfx}
                          style={{
                            background: 'transparent',
                            border: '1px solid var(--red-tint-border)',
                            color: '#e0e0f0',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '13px',
                            padding: '8px 14px',
                            cursor: isLoadingNpcs ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {isLoadingNpcs ? 'SYNCING...' : '↻ REFRESH'}
                        </button>

                        <button
                          type="button"
                          onClick={handleCreateNpc}
                          onMouseEnter={playHoverSfx}
                          style={{
                            background: 'linear-gradient(135deg, var(--red-neon) 0%, #990022 100%)',
                            border: '1.5px solid var(--accent-highlight)',
                            color: '#ffffff',
                            fontFamily: 'var(--font-display)',
                            fontSize: '13px',
                            fontWeight: 800,
                            padding: '8px 16px',
                            cursor: 'pointer',
                            letterSpacing: '1.2px',
                          }}
                        >
                          + CREATE NPC
                        </button>
                      </div>
                    </div>

                    {npcsError && (
                      <div
                        style={{
                          background: 'var(--red-tint-sm)',
                          border: '1.5px solid var(--red-neon)',
                          padding: '12px 16px',
                          color: 'var(--accent-label)',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '14px',
                        }}
                      >
                        ⚠ {npcsError}
                      </div>
                    )}

                    {isLoadingNpcs ? (
                      <div
                        style={{
                          padding: '40px',
                          textAlign: 'center',
                          fontFamily: 'var(--font-mono)',
                          color: 'var(--accent-highlight)',
                          border: '1px dashed var(--red-tint-border)',
                        }}
                      >
                        ⚡ LOADING CAMPAIGN NPCs...
                      </div>
                    ) : npcs.length === 0 ? (
                      <div
                        style={{
                          minHeight: '280px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          padding: '32px 24px',
                          gap: '14px',
                          background: 'rgba(10, 10, 16, 0.85)',
                          border: '1.5px dashed var(--red-tint-border)',
                        }}
                      >
                        <div style={{ fontSize: '32px', color: 'var(--red-neon)' }}>★</div>
                        <h3
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '20px',
                            color: '#ffffff',
                            margin: 0,
                          }}
                        >
                          NO NPCs IN THIS CAMPAIGN YET
                        </h3>
                        <p
                          style={{
                            fontFamily: 'var(--font-body)',
                            fontSize: '16.5px',
                            color: '#b8b8cb',
                            maxWidth: '500px',
                            margin: 0,
                          }}
                        >
                          Create NPCs for <strong style={{ color: '#ffffff' }}>{activeCampaign?.name}</strong> using the Character Creator. Any character you save as Game Master is automatically registered as a campaign NPC.
                        </p>
                        <button
                          type="button"
                          onClick={handleCreateNpc}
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
                            letterSpacing: '1.5px',
                          }}
                        >
                          + CREATE FIRST NPC &rarr;
                        </button>
                      </div>
                    ) : filteredNpcs.length === 0 ? (
                      <div
                        style={{
                          minHeight: '220px',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          padding: '28px 24px',
                          gap: '12px',
                          background: 'rgba(10, 10, 16, 0.85)',
                          border: '1.5px dashed var(--red-tint-border)',
                        }}
                      >
                        <div style={{ fontSize: '26px', color: 'var(--red-neon)' }}>⌕</div>
                        <h3
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '18px',
                            color: '#ffffff',
                            margin: 0,
                          }}
                        >
                          NO NPCs MATCH &ldquo;{npcSearchQuery.trim()}&rdquo;
                        </h3>
                        <p
                          style={{
                            fontFamily: 'var(--font-body)',
                            fontSize: '16px',
                            color: '#b8b8cb',
                            margin: 0,
                          }}
                        >
                          Try another name, role, or handle, or clear the search filter.
                        </p>
                        <button
                          type="button"
                          onClick={() => setNpcSearchQuery('')}
                          style={{
                            background: 'var(--red-tint-sm)',
                            border: '1px solid var(--red-neon)',
                            color: '#ffffff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            padding: '8px 16px',
                            cursor: 'pointer',
                          }}
                        >
                          CLEAR SEARCH
                        </button>
                      </div>
                    ) : (
                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))',
                          gap: '16px',
                        }}
                      >
                        {filteredNpcs.map((npc) => (
                          <div key={npc.id} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                            <CharacterSummaryCard
                              record={npc}
                              onView={(r) => void handleInspectNpc(r)}
                              onEdit={handleEditCharacter}
                              onDelete={handleDeleteNpc}
                              isDeleting={deletingNpcId === npc.id}
                              isActiveCharacter={activeCharacter?.id === npc.id}
                              onSetActive={handleSetActive}
                              onClearActive={handleClearActive}
                              isSettingActive={isUpdatingActiveCharacter}
                              onHover={playHoverSfx}
                              onClickSfx={playClickSfx}
                            />
                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                onClick={() => void handleActivateAndNavigate(npc, 'inventory')}
                                style={{ background: 'rgba(0, 240, 255, 0.1)', border: '1px solid rgba(0, 240, 255, 0.45)', color: '#00f0ff', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, padding: '4px 9px', cursor: 'pointer' }}
                              >
                                🎒 INVENTORY
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleActivateAndNavigate(npc, 'weapon-stash')}
                                style={{ background: 'var(--red-tint-sm)', border: '1px solid var(--red-tint-border)', color: 'var(--accent-label)', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, padding: '4px 9px', cursor: 'pointer' }}
                              >
                                ⌖ WEAPONS
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleActivateAndNavigate(npc, 'cybernetics')}
                                style={{ background: 'rgba(0, 255, 136, 0.1)', border: '1px solid rgba(0, 255, 136, 0.45)', color: '#00ff88', fontFamily: 'var(--font-mono)', fontSize: '10.5px', fontWeight: 700, padding: '4px 9px', cursor: 'pointer' }}
                              >
                                ◈ CYBERNETICS
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* ── TAB 3: DOWNTIME MANAGEMENT ── */}
            {activeTab === 'downtime' && activeCampaign && (
              <GmDowntimeManagementPanel
                campaignId={activeCampaign.id}
                campaignName={activeCampaign.name}
                members={players}
                eligiblePcs={allPcs}
                onRefreshParentActiveDowntime={refreshActiveDowntimeState}
                onHover={playHoverSfx}
                onClickSfx={playClickSfx}
              />
            )}

            {activeTab === 'ip_management' && activeCampaign && (
              <GmImprovementPointManagementPanel
                campaignId={activeCampaign.id}
                members={players}
                gmUserIds={gmUserIds}
                characters={[...allPcs, ...npcs]}
              />
            )}
          </section>
        </main>
      </div>

      <CampaignCrewModal
        isOpen={isCrewModalOpen}
        onClose={() => setIsCrewModalOpen(false)}
        onHover={playHoverSfx}
      />

      {/* Give NPC to Player Modal */}
      {giveModalNpc && (
        <div
          className="cyber-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 2, 6, 0.85)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            className="cyber-modal-dialog"
            style={{
              width: 'min(100%, 480px)',
              overflowY: 'auto',
              background: '#0a0a10',
              border: '1.5px solid #00f0ff',
              boxShadow: '0 0 30px rgba(0, 240, 255, 0.25)',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              position: 'relative',
            }}
          >
            <h3
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '19px',
                fontWeight: 900,
                color: '#00f0ff',
                margin: 0,
                letterSpacing: '1.2px',
              }}
            >
              ⇄ GIVE CHARACTER TO PLAYER
            </h3>

            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12.5px',
                color: '#d4d4e4',
                background: 'rgba(0, 240, 255, 0.06)',
                border: '1px solid rgba(0, 240, 255, 0.28)',
                padding: '10px 12px',
              }}
            >
              <div>
                CHARACTER: <strong style={{ color: '#ffffff' }}>{giveModalNpc.characterName}</strong>
              </div>
              <div style={{ marginTop: '4px', color: '#9b9bb5' }}>
                This will convert the NPC into a Player Character assigned to the chosen player, preserving all stats, cyberware, inventory, cash, and weapons while clearing stale active selections.
              </div>
            </div>

            {players.length === 0 ? (
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  color: 'var(--accent-label)',
                  border: '1px solid var(--red-neon)',
                  background: 'var(--red-tint-sm)',
                  padding: '10px 12px',
                }}
              >
                No players have joined this campaign yet. Invite a player first before transferring an NPC.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <label
                  htmlFor="give-recipient-select"
                  style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#00f0ff', fontWeight: 700 }}
                >
                  SELECT RECIPIENT PLAYER:
                </label>
                <select
                  id="give-recipient-select"
                  value={giveRecipientId}
                  onChange={(e) => setGiveRecipientId(e.target.value)}
                  disabled={isTransferring}
                  style={{
                    background: '#050508',
                    border: '1px solid rgba(0, 240, 255, 0.45)',
                    color: '#ffffff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13px',
                    padding: '9px 10px',
                    outline: 'none',
                  }}
                >
                  {players.map((p) => (
                    <option key={p.userId} value={p.userId}>
                      {(p.displayName || p.username)} (@{p.username})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {transferError && (
              <div
                style={{
                  background: 'var(--red-tint-sm)',
                  border: '1px solid var(--red-neon)',
                  padding: '9px 12px',
                  color: 'var(--accent-label)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                }}
              >
                ⚠ {transferError}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={isTransferring}
                onClick={() => {
                  playClickSfx();
                  setGiveModalNpc(null);
                  setTransferError(null);
                }}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#d4d4e4',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  padding: '8px 14px',
                  cursor: isTransferring ? 'not-allowed' : 'pointer',
                }}
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={isTransferring || !giveRecipientId || players.length === 0}
                onClick={handleConfirmGiveToPlayer}
                style={{
                  background: 'rgba(0, 240, 255, 0.18)',
                  border: '1.5px solid #00f0ff',
                  color: '#ffffff',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '8px 18px',
                  cursor: isTransferring || !giveRecipientId || players.length === 0 ? 'not-allowed' : 'pointer',
                  letterSpacing: '1px',
                }}
              >
                {isTransferring ? 'TRANSFERRING...' : 'CONFIRM TRANSFER TO PLAYER'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Take Player Character from Player Confirmation Modal */}
      {takeModalPc && (
        <div
          className="cyber-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 2, 6, 0.85)',
            zIndex: 1200,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            className="cyber-modal-dialog"
            style={{
              width: 'min(100%, 480px)',
              overflowY: 'auto',
              background: '#0a0a10',
              border: '1.5px solid var(--red-neon)',
              boxShadow: '0 0 30px var(--red-tint-strong)',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              position: 'relative',
            }}
          >
            <h3
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '19px',
                fontWeight: 900,
                color: 'var(--accent-highlight)',
                margin: 0,
                letterSpacing: '1.2px',
              }}
            >
              ⇄ TAKE CHARACTER FROM PLAYER
            </h3>

            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12.5px',
                color: '#e6e6f2',
                background: 'var(--red-tint-sm)',
                border: '1px solid var(--red-tint-border)',
                padding: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
              }}
            >
              <div>
                CHARACTER: <strong style={{ color: '#ffffff' }}>{takeModalPc.record.characterName}</strong>
              </div>
              <div>
                CURRENT OWNER:{' '}
                <strong style={{ color: '#00f0ff' }}>
                  {takeModalPc.owner.displayName || takeModalPc.owner.username} (@{takeModalPc.owner.username})
                </strong>
              </div>
              <div style={{ marginTop: '4px', color: '#ffb3c1', lineHeight: 1.45 }}>
                ⚠ WARNING: Taking this character will convert it into a GM-controlled NPC.{' '}
                <strong>{takeModalPc.owner.displayName || takeModalPc.owner.username}</strong> will immediately lose access to view, edit, or activate it, and all active-character selections pointing to it will be cleared. All stats, equipment, inventory, and cash will be preserved.
              </div>
            </div>

            {transferError && (
              <div
                style={{
                  background: 'var(--red-tint-sm)',
                  border: '1px solid var(--red-neon)',
                  padding: '9px 12px',
                  color: 'var(--accent-label)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                }}
              >
                ⚠ {transferError}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '4px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={isTransferring}
                onClick={() => {
                  playClickSfx();
                  setTakeModalPc(null);
                  setTransferError(null);
                }}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#d4d4e4',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  padding: '8px 14px',
                  cursor: isTransferring ? 'not-allowed' : 'pointer',
                }}
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={isTransferring}
                onClick={handleConfirmTakeFromPlayer}
                style={{
                  background: 'var(--red-neon)',
                  border: '1.5px solid var(--accent-highlight)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '8px 18px',
                  cursor: isTransferring ? 'not-allowed' : 'pointer',
                  letterSpacing: '1px',
                }}
              >
                {isTransferring ? 'CONVERTING...' : 'CONFIRM CONVERT TO NPC'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Modal: Confirm Delete Character (PC or NPC) */}
      {confirmDeleteChar && (
        <div
          className="cyber-modal-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(2, 2, 6, 0.85)',
            zIndex: 1300,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            className="cyber-modal-dialog"
            style={{
              width: 'min(100%, 480px)',
              overflowY: 'auto',
              background: '#0a0a10',
              border: '1.5px solid var(--red-neon)',
              boxShadow: '0 0 32px var(--red-tint-strong)',
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '19px', fontWeight: 900, color: 'var(--accent-highlight)', margin: 0 }}>
              ✕ DELETE {confirmDeleteChar.characterType === 'npc' ? 'CAMPAIGN NPC' : 'PLAYER CHARACTER'}
            </h3>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: '#e6e6f2', margin: 0, lineHeight: 1.5 }}>
              Permanently delete <strong style={{ color: '#ffffff' }}>{confirmDeleteChar.characterName}</strong> from{' '}
              <strong>{activeCampaign?.name}</strong>? All character stats, inventory, weapons, and cybernetics will be removed. Active character selections pointing to this record will be cleared.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
              <button
                type="button"
                disabled={Boolean(deletingNpcId)}
                onClick={() => setConfirmDeleteChar(null)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#d4d4e4',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  padding: '8px 14px',
                  cursor: deletingNpcId ? 'not-allowed' : 'pointer',
                }}
              >
                CANCEL
              </button>
              <button
                type="button"
                disabled={Boolean(deletingNpcId)}
                onClick={() => void handleConfirmDeleteCharacter()}
                style={{
                  background: 'var(--red-neon)',
                  border: '1.5px solid var(--accent-highlight)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '8px 18px',
                  cursor: deletingNpcId ? 'not-allowed' : 'pointer',
                }}
              >
                {deletingNpcId ? 'DELETING...' : 'CONFIRM DELETE'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
