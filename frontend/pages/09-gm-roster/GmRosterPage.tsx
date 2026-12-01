import React, { useState, useEffect, useCallback } from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  deleteCampaignNpc,
  fetchCampaignMembersWithProfiles,
  fetchCampaignNpcs,
  fetchPlayerCharactersByOwner,
  transferCampaignCharacterRpc,
} from '../../../backend/campaigns/campaignCharacterService';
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

interface GmRosterPageProps {
  onNavigate: (routeId: string) => void;
}

type RosterTab = 'player_characters' | 'npcs';

export const GmRosterPage: React.FC<GmRosterPageProps> = ({ onNavigate }) => {
  const {
    activeCampaign,
    setEditingCharacter,
    activeCharacter,
    isUpdatingActiveCharacter,
    activeCharacterError,
    setActiveCharacterById,
    refreshActiveCharacter,
  } = useCampaign();
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const [activeTab, setActiveTab] = useState<RosterTab>('player_characters');
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<string | null>(null);

  // Player Characters tab state
  const [players, setPlayers] = useState<CampaignMemberRecord[]>([]);
  const [gmUserIds, setGmUserIds] = useState<string[]>([]);
  const [isLoadingPlayers, setIsLoadingPlayers] = useState(false);
  const [playersError, setPlayersError] = useState<string | null>(null);

  const [selectedPlayer, setSelectedPlayer] = useState<CampaignMemberRecord | null>(null);
  const [playerCharacters, setPlayerCharacters] = useState<CampaignCharacterRecord[]>([]);
  const [isLoadingPlayerChars, setIsLoadingPlayerChars] = useState(false);
  const [playerCharsError, setPlayerCharsError] = useState<string | null>(null);
  const [selectedPlayerChar, setSelectedPlayerChar] = useState<CampaignCharacterRecord | null>(null);

  // NPCs tab state
  const [npcs, setNpcs] = useState<CampaignCharacterRecord[]>([]);
  const [npcSearchQuery, setNpcSearchQuery] = useState('');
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

  const normalizedNpcSearch = npcSearchQuery.trim().toLowerCase();
  const filteredNpcs = normalizedNpcSearch
    ? npcs.filter((npc) => {
        const nameMatch = npc.characterName.toLowerCase().includes(normalizedNpcSearch);
        const roleMatch = (npc.characterData.profile.role || '').toLowerCase().includes(normalizedNpcSearch);
        const handleMatch = (npc.characterData.profile.handle || '').toLowerCase().includes(normalizedNpcSearch);
        return nameMatch || roleMatch || handleMatch;
      })
    : npcs;

  const loadMembers = useCallback(async () => {
    if (!activeCampaign) return;
    setIsLoadingPlayers(true);
    setPlayersError(null);
    try {
      const res = await fetchCampaignMembersWithProfiles(activeCampaign.id);
      if (res.error) {
        setPlayersError(res.error);
        setPlayers([]);
        setGmUserIds([]);
      } else {
        setPlayers(res.members.filter((m) => m.role === 'player'));
        setGmUserIds(res.members.filter((m) => m.role === 'gm').map((m) => m.userId));
      }
    } catch (err: unknown) {
      setPlayersError(err instanceof Error ? err.message : 'Unable to load campaign players.');
      setPlayers([]);
    } finally {
      setIsLoadingPlayers(false);
    }
  }, [activeCampaign?.id]);

  const loadNpcs = useCallback(async (knownGmIds?: string[]) => {
    if (!activeCampaign) return;
    setIsLoadingNpcs(true);
    setNpcsError(null);
    try {
      const res = await fetchCampaignNpcs(activeCampaign.id, knownGmIds ?? gmUserIds);
      if (res.error) {
        setNpcsError(res.error);
        setNpcs([]);
      } else {
        setNpcs(res.npcs);
      }
    } catch (err: unknown) {
      setNpcsError(err instanceof Error ? err.message : 'Unable to load campaign NPCs.');
      setNpcs([]);
    } finally {
      setIsLoadingNpcs(false);
    }
  }, [activeCampaign?.id, gmUserIds]);

  const loadCharactersForPlayer = useCallback(
    async (player: CampaignMemberRecord) => {
      if (!activeCampaign) return;
      setIsLoadingPlayerChars(true);
      setPlayerCharsError(null);
      try {
        const res = await fetchPlayerCharactersByOwner(activeCampaign.id, player.userId);
        if (res.error) {
          setPlayerCharsError(res.error);
          setPlayerCharacters([]);
        } else {
          setPlayerCharacters(res.characters);
        }
      } catch (err: unknown) {
        setPlayerCharsError(
          err instanceof Error ? err.message : 'Unable to load characters for this player.'
        );
        setPlayerCharacters([]);
      } finally {
        setIsLoadingPlayerChars(false);
      }
    },
    [activeCampaign?.id]
  );

  // Reset all selections when switching campaigns
  useEffect(() => {
    setSelectedPlayer(null);
    setPlayerCharacters([]);
    setSelectedPlayerChar(null);
    setSelectedNpc(null);
    setNpcSearchQuery('');
    setNpcs([]);
    setPlayers([]);
    setPlayersError(null);
    setPlayerCharsError(null);
    setNpcsError(null);

    if (activeCampaign) {
      (async () => {
        setIsLoadingPlayers(true);
        const memRes = await fetchCampaignMembersWithProfiles(activeCampaign.id);
        let gms: string[] = [];
        if (memRes.error) {
          setPlayersError(memRes.error);
        } else {
          setPlayers(memRes.members.filter((m) => m.role === 'player'));
          gms = memRes.members.filter((m) => m.role === 'gm').map((m) => m.userId);
          setGmUserIds(gms);
        }
        setIsLoadingPlayers(false);

        setIsLoadingNpcs(true);
        const npcRes = await fetchCampaignNpcs(activeCampaign.id, gms);
        if (npcRes.error) {
          setNpcsError(npcRes.error);
        } else {
          setNpcs(npcRes.npcs);
        }
        setIsLoadingNpcs(false);
      })();
    }
  }, [activeCampaign?.id]);

  const handleSelectPlayer = (player: CampaignMemberRecord) => {
    playClickSfx();
    setSelectedPlayer(player);
    setSelectedPlayerChar(null);
    loadCharactersForPlayer(player);
  };

  const handleCreateNpc = () => {
    playClickSfx();
    setEditingCharacter(null);
    onNavigate('character-creator');
  };

  const handleEditCharacter = (charRecord: CampaignCharacterRecord) => {
    playClickSfx();
    setEditingCharacter(charRecord);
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
        loadNpcs(),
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
    if (!selectedPlayer) return;
    playModalSfx();
    setTransferError(null);
    setTakeModalPc({ record: pc, owner: selectedPlayer });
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
        loadNpcs(),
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

  const handleDeleteNpc = async (npc: CampaignCharacterRecord) => {
    if (!activeCampaign || deletingNpcId) return;
    if (!window.confirm(`Delete NPC "${npc.characterName}" from ${activeCampaign.name}? This action cannot be undone.`)) {
      return;
    }

    setDeletingNpcId(npc.id);
    setNpcsError(null);
    try {
      const res = await deleteCampaignNpc(activeCampaign.id, npc.id);
      if (!res.success) {
        setNpcsError(res.error || 'Failed to delete NPC.');
      } else {
        if (selectedNpc?.id === npc.id) {
          setSelectedNpc(null);
        }
        if (activeCharacter?.id === npc.id) {
          await refreshActiveCharacter();
        }
        await loadNpcs();
      }
    } catch (err: unknown) {
      setNpcsError(err instanceof Error ? err.message : 'Unable to delete NPC.');
    } finally {
      setDeletingNpcId(null);
    }
  };

  return (
    <div style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.96)',
          boxShadow: '0 0 25px rgba(255, 0, 60, 0.15), inset 0 0 35px rgba(255, 0, 60, 0.04)',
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
                textShadow: '0 0 10px rgba(255, 0, 60, 0.65)',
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
                border: `1px solid ${activeCharacter ? '#00ff88' : 'rgba(255, 0, 60, 0.35)'}`,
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
                          ? 'rgba(255, 0, 60, 0.2)'
                          : 'rgba(0, 240, 255, 0.14)',
                      border: `1px solid ${
                        activeCharacter.characterType === 'npc' ? 'var(--red-neon)' : '#00f0ff'
                      }`,
                      color: activeCharacter.characterType === 'npc' ? '#ff4d6d' : '#00f0ff',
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
                    border: '1px solid rgba(255, 0, 60, 0.5)',
                    color: '#ff6685',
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
                  background: 'rgba(255, 0, 60, 0.14)',
                  border: '1px solid #ff003c',
                  padding: '10px 14px',
                  color: '#ff6685',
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
                    (activeTab === 'player_characters' ? '#ff3366' : 'rgba(0, 240, 255, 0.4)'),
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
                      : 'rgba(255, 0, 60, 0.08)',
                  border:
                    '1px solid ' +
                    (activeTab === 'npcs' ? '#ff3366' : 'rgba(216, 17, 36, 0.45)'),
                  borderBottom: 'none',
                  clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
                }}
              >
                ★ NPCs ({npcs.length})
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
                        <span style={{ color: '#ff4d6d', fontWeight: 700 }}>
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
                        loadCharactersForPlayer(selectedPlayer);
                      } else {
                        loadMembers();
                      }
                    }}
                    style={{
                      background: 'transparent',
                      border: '1px solid rgba(255, 0, 60, 0.4)',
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
                {selectedPlayerChar && selectedPlayer ? (
                  <CharacterSheetViewer
                    record={selectedPlayerChar}
                    ownerLabel={`${selectedPlayer.displayName || selectedPlayer.username} (@${selectedPlayer.username})`}
                    onBack={() => setSelectedPlayerChar(null)}
                    backLabel={`← BACK TO ${(selectedPlayer.displayName || selectedPlayer.username).toUpperCase()}'S CHARACTERS`}
                    onEdit={handleEditCharacter}
                    editLabel="✎ EDIT CHARACTER"
                    onTakeFromPlayer={handleOpenTakeModal}
                    isTransferring={isTransferring}
                    isActiveCharacter={activeCharacter?.id === selectedPlayerChar.id}
                    onSetActive={handleSetActive}
                    onClearActive={handleClearActive}
                    isSettingActive={isUpdatingActiveCharacter}
                    onHover={playHoverSfx}
                    onClickSfx={playClickSfx}
                  />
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
                          border: '1px solid rgba(255, 0, 60, 0.45)',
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
                          background: 'rgba(255, 0, 60, 0.14)',
                          border: '1px solid #ff003c',
                          padding: '12px 14px',
                          color: '#ff6685',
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
                          <CharacterSummaryCard
                            key={charRecord.id}
                            record={charRecord}
                            onView={(r) => setSelectedPlayerChar(r)}
                            onEdit={handleEditCharacter}
                            isActiveCharacter={activeCharacter?.id === charRecord.id}
                            onSetActive={handleSetActive}
                            onClearActive={handleClearActive}
                            isSettingActive={isUpdatingActiveCharacter}
                            onHover={playHoverSfx}
                            onClickSfx={playClickSfx}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  /* Level 1: Player List */
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                    <h2
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '18px',
                        color: '#ffffff',
                        margin: 0,
                        letterSpacing: '1.2px',
                      }}
                    >
                      PLAYER LIST ({players.length})
                    </h2>

                    {playersError && (
                      <div
                        style={{
                          background: 'rgba(255, 0, 60, 0.14)',
                          border: '1px solid #ff003c',
                          padding: '12px 14px',
                          color: '#ff6685',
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
                          border: '1px dashed rgba(255, 0, 60, 0.35)',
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
                  </div>
                )}
              </div>
            )}

            {/* ── TAB 2: NPCs ── */}
            {activeTab === 'npcs' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {selectedNpc ? (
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
                    onHover={playHoverSfx}
                    onClickSfx={playClickSfx}
                  />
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
                        border: '1px solid rgba(255, 0, 60, 0.4)',
                        padding: '12px 16px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flex: 1, flexWrap: 'wrap' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', color: '#c8c8dc', whiteSpace: 'nowrap' }}>
                          CAMPAIGN NPCs:{' '}
                          <strong style={{ color: '#ff4d6d' }}>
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
                              border: '1px solid rgba(255, 0, 60, 0.45)',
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
                                background: 'rgba(255, 0, 60, 0.14)',
                                border: '1px solid rgba(255, 0, 60, 0.45)',
                                color: '#ff6685',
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
                      </div>

                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => {
                            playClickSfx();
                            loadNpcs();
                          }}
                          disabled={isLoadingNpcs}
                          onMouseEnter={playHoverSfx}
                          style={{
                            background: 'transparent',
                            border: '1px solid rgba(255, 0, 60, 0.45)',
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
                            border: '1.5px solid #ff3366',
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
                          background: 'rgba(255, 0, 60, 0.14)',
                          border: '1.5px solid #ff003c',
                          padding: '12px 16px',
                          color: '#ff6685',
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
                          color: '#ff4d6d',
                          border: '1px dashed rgba(255, 0, 60, 0.35)',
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
                          border: '1.5px dashed rgba(255, 0, 60, 0.45)',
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
                            border: '1.5px solid #ff3366',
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
                          border: '1.5px dashed rgba(255, 0, 60, 0.45)',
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
                            background: 'rgba(255, 0, 60, 0.14)',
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
                          <CharacterSummaryCard
                            key={npc.id}
                            record={npc}
                            onView={(r) => setSelectedNpc(r)}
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
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>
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
            style={{
              width: 'min(100%, 480px)',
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
                  color: '#ff6685',
                  border: '1px solid #ff003c',
                  background: 'rgba(255, 0, 60, 0.12)',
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
                  background: 'rgba(255, 0, 60, 0.14)',
                  border: '1px solid #ff003c',
                  padding: '9px 12px',
                  color: '#ff6685',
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
            style={{
              width: 'min(100%, 480px)',
              background: '#0a0a10',
              border: '1.5px solid var(--red-neon)',
              boxShadow: '0 0 30px rgba(255, 0, 60, 0.3)',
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
                color: '#ff4d6d',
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
                background: 'rgba(255, 0, 60, 0.1)',
                border: '1px solid rgba(255, 0, 60, 0.45)',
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
                  background: 'rgba(255, 0, 60, 0.14)',
                  border: '1px solid #ff003c',
                  padding: '9px 12px',
                  color: '#ff6685',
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
                  border: '1.5px solid #ff3366',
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
    </div>
  );
};
