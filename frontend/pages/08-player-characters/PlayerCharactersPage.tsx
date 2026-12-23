import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { fetchPlayerCharactersByOwner } from '../../../backend/campaigns/campaignCharacterService';
import { CampaignCharacterRecord } from '../../types/campaign';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { UserCrewBadge } from '../../ui-elements/navigation/UserCrewBadge';
import { UserProfileMenu } from '../../ui-elements/navigation/UserProfileMenu';
import { CampaignCrewModal } from '../../ui-elements/navigation/CampaignCrewModal';
import { CharacterSummaryCard } from '../../ui-elements/characters/CharacterSummaryCard';
import { CharacterSheetViewer } from '../../ui-elements/characters/CharacterSheetViewer';

interface PlayerCharactersPageProps {
  onNavigate: (routeId: string) => void;
}

export const PlayerCharactersPage: React.FC<PlayerCharactersPageProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const {
    activeCampaign,
    displayName,
    activeCharacter,
    isUpdatingActiveCharacter,
    activeCharacterError,
    setActiveCharacterById,
    refreshActiveCharacter,
    refreshPlayerCharacters,
    setEditingCharacter,
    setViewedCharacterId,
  } = useCampaign();
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const [characters, setCharacters] = useState<CampaignCharacterRecord[]>([]);
  const [selectedCharacter, setSelectedCharacter] = useState<CampaignCharacterRecord | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeToast, setActiveToast] = useState<string | null>(null);
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);

  const showActiveToast = (msg: string) => {
    setActiveToast(msg);
    setTimeout(() => setActiveToast(null), 3500);
  };

  const handleSetActive = async (record: CampaignCharacterRecord) => {
    const res = await setActiveCharacterById(record.id);
    if (res.success) {
      playModalSfx();
      showActiveToast(`✓ ACTIVE CHARACTER SET: ${record.characterName.toUpperCase()}`);
    } else if (res.error) {
      setErrorMessage(res.error);
    }
  };

  const handleClearActive = async () => {
    const res = await setActiveCharacterById(null);
    if (res.success) {
      playClickSfx();
      showActiveToast('ACTIVE CHARACTER CLEARED');
    } else if (res.error) {
      setErrorMessage(res.error);
    }
  };

  const loadCharacters = useCallback(async () => {
    if (!activeCampaign) {
      setCharacters([]);
      setErrorMessage('No active campaign selected.');
      return;
    }
    if (!user || user.isGuest) {
      setCharacters([]);
      setErrorMessage('Sign in with a registered operative account to access campaign characters.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchPlayerCharactersByOwner(activeCampaign.id, user.id);
      if (res.error) {
        setErrorMessage(res.error);
        setCharacters([]);
      } else {
        setCharacters(res.characters);
        void refreshPlayerCharacters();
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load player characters.');
      setCharacters([]);
    } finally {
      setIsLoading(false);
    }
  }, [activeCampaign?.id, user?.id, user?.isGuest]);

  useEffect(() => {
    setSelectedCharacter(null);
    loadCharacters();
    refreshActiveCharacter();
  }, [loadCharacters, refreshActiveCharacter]);

  const handleEditOwnCharacter = (record: CampaignCharacterRecord) => {
    playClickSfx();
    setEditingCharacter(record);
    onNavigate('character-creator');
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
                color: '#00f0ff',
                letterSpacing: '2px',
                textTransform: 'uppercase',
                margin: 0,
                textShadow: '0 0 12px rgba(0, 240, 255, 0.45)',
              }}
            >
              PLAYER CHARACTERS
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
              CAMPAIGN: {activeCampaign?.name.toUpperCase() || 'NONE'} // OPERATIVE: {displayName.toUpperCase()}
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
            activeId="player-characters"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Active Character Status Bar */}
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
                border: `1px solid ${activeCharacter ? '#00ff88' : 'var(--red-tint-strong)'}`,
                padding: '10px 14px',
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ color: activeCharacter ? '#00ff88' : '#8f8fa8', fontWeight: 700 }}>
                  {activeCharacter ? '● ACTIVE CHARACTER:' : '○ ACTIVE CHARACTER:'}
                </span>
                <span style={{ color: '#ffffff', fontWeight: 800 }}>
                  {activeCharacter ? activeCharacter.characterName : 'None selected'}
                </span>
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

            {selectedCharacter ? (
              <CharacterSheetViewer
                record={selectedCharacter}
                ownerLabel={displayName}
                onBack={() => setSelectedCharacter(null)}
                backLabel="← BACK TO PLAYER CHARACTERS"
                onEdit={handleEditOwnCharacter}
                editLabel="✎ EDIT CHARACTER"
                isActiveCharacter={activeCharacter?.id === selectedCharacter.id}
                onSetActive={handleSetActive}
                onClearActive={handleClearActive}
                isSettingActive={isUpdatingActiveCharacter}
                onHover={playHoverSfx}
                onClickSfx={playClickSfx}
              />
            ) : (
              <>
                {/* Toolbar */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '12px',
                    background: 'rgba(12, 12, 20, 0.9)',
                    border: '1px solid rgba(0, 240, 255, 0.35)',
                    padding: '12px 16px',
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', color: '#c8c8dc' }}>
                    YOUR CAMPAIGN ROSTER:{' '}
                    <strong style={{ color: '#00f0ff' }}>
                      {characters.length} {characters.length === 1 ? 'CHARACTER' : 'CHARACTERS'}
                    </strong>
                  </div>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        loadCharacters();
                      }}
                      disabled={isLoading}
                      onMouseEnter={playHoverSfx}
                      style={{
                        background: 'transparent',
                        border: '1px solid var(--red-tint-border)',
                        color: '#e0e0f0',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13px',
                        padding: '8px 14px',
                        cursor: isLoading ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {isLoading ? 'SYNCING...' : '↻ REFRESH'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        setEditingCharacter(null);
                        onNavigate('character-creator');
                      }}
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
                      + CREATE CHARACTER
                    </button>
                  </div>
                </div>

                {errorMessage && (
                  <div
                    style={{
                      background: 'var(--red-tint-sm)',
                      border: '1.5px solid var(--red-neon)',
                      padding: '14px 16px',
                      color: 'var(--accent-label)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '14px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                    }}
                  >
                    <span>⚠ {errorMessage}</span>
                    <button
                      type="button"
                      onClick={loadCharacters}
                      style={{
                        background: 'var(--red-neon)',
                        border: 'none',
                        color: '#ffffff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12px',
                        padding: '6px 12px',
                        cursor: 'pointer',
                      }}
                    >
                      RETRY
                    </button>
                  </div>
                )}

                {isLoading ? (
                  <div
                    style={{
                      minHeight: '260px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      background: 'rgba(10, 10, 16, 0.75)',
                      border: '1px dashed rgba(0, 240, 255, 0.35)',
                      fontFamily: 'var(--font-mono)',
                      color: '#00f0ff',
                      fontSize: '15px',
                    }}
                  >
                    ⚡ LOADING YOUR CHARACTERS...
                  </div>
                ) : characters.length === 0 ? (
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
                      border: '1.5px dashed rgba(0, 240, 255, 0.4)',
                    }}
                  >
                    <div style={{ fontSize: '32px', color: '#00f0ff' }}>◈</div>
                    <h3
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '20px',
                        color: '#ffffff',
                        margin: 0,
                      }}
                    >
                      NO CHARACTERS IN THIS CAMPAIGN YET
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
                      You haven&apos;t created any Player Characters for <strong style={{ color: '#ffffff' }}>{activeCampaign?.name}</strong>. Open the Character Creator to build and save your Edgerunner.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        setEditingCharacter(null);
                        onNavigate('character-creator');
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
                        letterSpacing: '1.5px',
                      }}
                    >
                      OPEN CHARACTER CREATOR &rarr;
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
                    {characters.map((record) => (
                      <CharacterSummaryCard
                        key={record.id}
                        record={record}
                        onView={(r) => {
                          setViewedCharacterId(r.id);
                          onNavigate('character-overview');
                        }}
                        onEdit={handleEditOwnCharacter}
                        isActiveCharacter={activeCharacter?.id === record.id}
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
          </section>
        </main>
      </div>

      <CampaignCrewModal
        isOpen={isCrewModalOpen}
        onClose={() => setIsCrewModalOpen(false)}
        onHover={playHoverSfx}
      />
    </div>
  );
};
