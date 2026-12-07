import React, { useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { ActiveCampaignPill } from './ActiveCampaignPill';
import { getAssetUrl } from '../../utils/assets';
import { DatabaseTopicId } from '../../utils/playerOnboarding';

interface PlayerSidebarProps {
  activeId: string;
  onNavigate: (routeId: string) => void;
  onHover?: () => void;
  onClickSfx?: () => void;
}

const RULES_TOPICS: Array<{ id: DatabaseTopicId; label: string }> = [
  { id: 'rules-intro', label: 'Introduction to Cyberpunk RED' },
  { id: 'rules-roleplaying', label: 'Roleplaying Guide' },
  { id: 'rules-creation', label: 'Character Creation Guide' },
  { id: 'rules-roles', label: 'Roles & Classes' },
  { id: 'rules-combat', label: 'Combat Rules' },
  { id: 'rules-skills', label: 'Skills & Statistics' },
  { id: 'rules-gear', label: 'Equipment & Gear' },
  { id: 'rules-humanity', label: 'Humanity & Cyberware' },
];

const FACTIONS_TOPICS: Array<{ id: DatabaseTopicId; label: string }> = [
  { id: 'factions-corp', label: 'Corporations' },
  { id: 'factions-gang', label: 'Gangs' },
  { id: 'factions-nomads', label: 'Nomads' },
  { id: 'factions-law', label: 'Law Enforcement' },
  { id: 'factions-other', label: 'Other Organizations' },
];

const NIGHT_CITY_TOPICS: Array<{ id: DatabaseTopicId; label: string }> = [
  { id: 'nightcity-districts', label: 'Districts & Locations' },
  { id: 'nightcity-lore', label: 'History & Lore' },
  { id: 'nightcity-world', label: 'General World Info' },
];

export const PlayerSidebar: React.FC<PlayerSidebarProps> = ({
  activeId,
  onNavigate,
  onHover,
  onClickSfx,
}) => {
  const { user, signOut } = useAuth();
  const {
    playerCharacters,
    activeCharacter,
    viewedCharacterId,
    setViewedCharacterId,
    setRequestedSubmenuCharacterId,
    setEditingCharacter,
    databaseTopic,
    setDatabaseTopic,
    markLearnBasicsVisited,
    playerAccessState,
    activeDowntimeState,
  } = useCampaign();

  const [isDatabaseOpen, setIsDatabaseOpen] = useState<boolean>(
    activeId === 'night-city-db' || activeId === 'factions' || activeId === 'map'
  );
  const [openDbSubgroups, setOpenDbSubgroups] = useState<Record<'rules' | 'factions' | 'nightcity', boolean>>({
    rules: true,
    factions: activeId === 'factions',
    nightcity: activeId === 'map',
  });

  // Track expanded character submenus locally — toggling NEVER changes activeCharacter
  const [expandedCharacterIds, setExpandedCharacterIds] = useState<Record<string, boolean>>({});

  const toggleCharacterExpand = (characterId: string) => {
    onClickSfx?.();
    setExpandedCharacterIds((prev) => ({
      ...prev,
      [characterId]: !prev[characterId],
    }));
  };

  const handleOpenDatabaseTopic = (topic: DatabaseTopicId) => {
    onClickSfx?.();
    setDatabaseTopic(topic);
    markLearnBasicsVisited();
    onNavigate('night-city-db');
  };

  const handleOpenCharacterOverview = (characterId: string) => {
    onClickSfx?.();
    // Rule: Clicking character name opens Overview and DOES NOT auto-activate!
    setViewedCharacterId(characterId);
    onNavigate('character-overview');
  };

  const handleSubmenuAction = (
    characterId: string,
    target: 'overview' | 'sheet' | 'inventory' | 'cybernetics' | 'weapons' | 'marketplace'
  ) => {
    onClickSfx?.();
    if (target === 'overview') {
      setViewedCharacterId(characterId);
      onNavigate('character-overview');
      return;
    }
    if (target === 'sheet') {
      setViewedCharacterId(characterId);
      onNavigate('character-sheet');
      return;
    }
    // Management tools operate against active character; set requested ID cleanly without auto-switching
    setRequestedSubmenuCharacterId(characterId);
    if (target === 'inventory') {
      onNavigate('inventory');
    } else if (target === 'cybernetics') {
      onNavigate('cybernetics');
    } else if (target === 'weapons') {
      onNavigate('weapon-stash');
    } else if (target === 'marketplace') {
      onNavigate('marketplace');
    }
  };

  const handleCreateNewCharacter = () => {
    onClickSfx?.();
    setEditingCharacter(null);
    onNavigate('character-creator');
  };

  const sectionHeaderBtnStyle: React.CSSProperties = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 12px',
    fontFamily: 'var(--font-display)',
    fontSize: '13.5px',
    fontWeight: 800,
    letterSpacing: '1.2px',
    textTransform: 'uppercase',
    cursor: 'pointer',
    border: '1px solid rgba(216, 17, 36, 0.45)',
    background: 'linear-gradient(90deg, rgba(255, 0, 60, 0.14) 0%, rgba(10, 10, 16, 0.96) 100%)',
    color: '#ffffff',
    clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
  };

  const isDashboardActive = activeId === 'home' || activeId === 'general';

  return (
    <aside style={{ display: 'flex', flexDirection: 'column', gap: '12px', height: '100%' }}>
      {/* Logo */}
      <div
        onClick={() => {
          onClickSfx?.();
          onNavigate('home');
        }}
        onMouseEnter={onHover}
        style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', marginBottom: '2px' }}
      >
        <img
          src={getAssetUrl('/images/logo.png')}
          alt="CYBERPUNK RED"
          style={{
            height: '46px',
            objectFit: 'contain',
            filter: 'drop-shadow(0 0 8px rgba(255, 0, 60, 0.6))',
          }}
        />
      </div>

      {/* A. DASHBOARD */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
        <button
          type="button"
          onClick={() => {
            onClickSfx?.();
            onNavigate('home');
          }}
          onMouseEnter={onHover}
          style={{
            ...sectionHeaderBtnStyle,
            background: isDashboardActive
              ? 'var(--red-neon)'
              : sectionHeaderBtnStyle.background,
            borderColor: isDashboardActive ? '#ff4d79' : 'rgba(216, 17, 36, 0.45)',
            boxShadow: isDashboardActive ? '0 0 14px rgba(255, 0, 60, 0.5)' : 'none',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>◈</span>
            <span>DASHBOARD</span>
          </span>
          {!playerAccessState.hasCharacters && (
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '9.5px',
                background: 'rgba(0, 240, 255, 0.16)',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                padding: '1px 5px',
              }}
            >
              START
            </span>
          )}
        </button>

        {playerAccessState.hasCharacters && (
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              onNavigate('getting-started');
            }}
            onMouseEnter={onHover}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '6px 10px',
              background:
                activeId === 'getting-started'
                  ? 'rgba(0, 240, 255, 0.16)'
                  : 'rgba(10, 10, 16, 0.85)',
              border: `1px solid ${
                activeId === 'getting-started'
                  ? '#00f0ff'
                  : 'rgba(255, 255, 255, 0.12)'
              }`,
              color: activeId === 'getting-started' ? '#00f0ff' : '#b8b8cb',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <span>🧭 Getting Started Guide</span>
            <span style={{ fontSize: '10px', opacity: 0.8 }}>REVISIT</span>
          </button>
        )}
      </div>

      {/* B. NIGHT CITY DATABASE */}
      <div
        style={{
          border: '1px solid rgba(216, 17, 36, 0.4)',
          background: 'rgba(8, 8, 14, 0.92)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <button
          type="button"
          aria-expanded={isDatabaseOpen}
          onClick={() => {
            onClickSfx?.();
            setIsDatabaseOpen((v) => !v);
          }}
          onMouseEnter={onHover}
          style={{
            ...sectionHeaderBtnStyle,
            border: 'none',
            borderBottom: isDatabaseOpen ? '1px solid rgba(255, 0, 60, 0.35)' : 'none',
            clipPath: 'none',
          }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>📚</span>
            <span>NIGHT CITY DATABASE</span>
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#00f0ff' }}>
            {isDatabaseOpen ? '▾' : '▸'}
          </span>
        </button>

        {isDatabaseOpen && (
          <div style={{ padding: '8px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {/* Group 1: Cyberpunk RED Rules */}
            <div>
              <button
                type="button"
                onClick={() => {
                  onClickSfx?.();
                  setOpenDbSubgroups((p) => ({ ...p, rules: !p.rules }));
                }}
                style={{
                  width: '100%',
                  background: 'rgba(255, 0, 60, 0.08)',
                  border: '1px solid rgba(255, 0, 60, 0.25)',
                  color: 'var(--red-bright)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '5px 8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                }}
              >
                <span>CYBERPUNK RED RULES</span>
                <span>{openDbSubgroups.rules ? '▾' : '▸'}</span>
              </button>
              {openDbSubgroups.rules && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px', paddingLeft: '6px' }}>
                  {RULES_TOPICS.map((t) => {
                    const isSelected = activeId === 'night-city-db' && databaseTopic === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleOpenDatabaseTopic(t.id)}
                        onMouseEnter={onHover}
                        style={{
                          textAlign: 'left',
                          background: isSelected ? 'rgba(0, 240, 255, 0.14)' : 'transparent',
                          border: 'none',
                          borderLeft: `2px solid ${isSelected ? '#00f0ff' : 'rgba(255, 0, 60, 0.28)'}`,
                          color: isSelected ? '#ffffff' : '#c6c6da',
                          fontFamily: 'var(--font-body)',
                          fontSize: '12.5px',
                          padding: '4px 8px',
                          cursor: 'pointer',
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Group 2: Factions & Organizations */}
            <div>
              <button
                type="button"
                onClick={() => {
                  onClickSfx?.();
                  setOpenDbSubgroups((p) => ({ ...p, factions: !p.factions }));
                }}
                style={{
                  width: '100%',
                  background: 'rgba(255, 0, 60, 0.08)',
                  border: '1px solid rgba(255, 0, 60, 0.25)',
                  color: 'var(--red-bright)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '5px 8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                }}
              >
                <span>FACTIONS &amp; ORGS</span>
                <span>{openDbSubgroups.factions ? '▾' : '▸'}</span>
              </button>
              {openDbSubgroups.factions && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px', paddingLeft: '6px' }}>
                  {FACTIONS_TOPICS.map((t) => {
                    const isSelected = activeId === 'night-city-db' && databaseTopic === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleOpenDatabaseTopic(t.id)}
                        onMouseEnter={onHover}
                        style={{
                          textAlign: 'left',
                          background: isSelected ? 'rgba(0, 240, 255, 0.14)' : 'transparent',
                          border: 'none',
                          borderLeft: `2px solid ${isSelected ? '#00f0ff' : 'rgba(255, 0, 60, 0.28)'}`,
                          color: isSelected ? '#ffffff' : '#c6c6da',
                          fontFamily: 'var(--font-body)',
                          fontSize: '12.5px',
                          padding: '4px 8px',
                          cursor: 'pointer',
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      onClickSfx?.();
                      markLearnBasicsVisited();
                      onNavigate('factions');
                    }}
                    onMouseEnter={onHover}
                    style={{
                      textAlign: 'left',
                      background: activeId === 'factions' ? 'rgba(0, 240, 255, 0.14)' : 'transparent',
                      border: 'none',
                      borderLeft: `2px solid ${activeId === 'factions' ? '#00f0ff' : '#ffb700'}`,
                      color: activeId === 'factions' ? '#ffffff' : '#ffd27d',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '4px 8px',
                      cursor: 'pointer',
                    }}
                  >
                    ↗ Full Factions Archive
                  </button>
                </div>
              )}
            </div>

            {/* Group 3: Night City */}
            <div>
              <button
                type="button"
                onClick={() => {
                  onClickSfx?.();
                  setOpenDbSubgroups((p) => ({ ...p, nightcity: !p.nightcity }));
                }}
                style={{
                  width: '100%',
                  background: 'rgba(255, 0, 60, 0.08)',
                  border: '1px solid rgba(255, 0, 60, 0.25)',
                  color: 'var(--red-bright)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '5px 8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  cursor: 'pointer',
                }}
              >
                <span>NIGHT CITY</span>
                <span>{openDbSubgroups.nightcity ? '▾' : '▸'}</span>
              </button>
              {openDbSubgroups.nightcity && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '4px', paddingLeft: '6px' }}>
                  {NIGHT_CITY_TOPICS.map((t) => {
                    const isSelected = activeId === 'night-city-db' && databaseTopic === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => handleOpenDatabaseTopic(t.id)}
                        onMouseEnter={onHover}
                        style={{
                          textAlign: 'left',
                          background: isSelected ? 'rgba(0, 240, 255, 0.14)' : 'transparent',
                          border: 'none',
                          borderLeft: `2px solid ${isSelected ? '#00f0ff' : 'rgba(255, 0, 60, 0.28)'}`,
                          color: isSelected ? '#ffffff' : '#c6c6da',
                          fontFamily: 'var(--font-body)',
                          fontSize: '12.5px',
                          padding: '4px 8px',
                          cursor: 'pointer',
                        }}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => {
                      onClickSfx?.();
                      markLearnBasicsVisited();
                      onNavigate('map');
                    }}
                    onMouseEnter={onHover}
                    style={{
                      textAlign: 'left',
                      background: activeId === 'map' ? 'rgba(0, 240, 255, 0.14)' : 'transparent',
                      border: 'none',
                      borderLeft: `2px solid ${activeId === 'map' ? '#00f0ff' : '#ffb700'}`,
                      color: activeId === 'map' ? '#ffffff' : '#ffd27d',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '4px 8px',
                      cursor: 'pointer',
                    }}
                  >
                    🗺 Interactive Tactical Map
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* C. CHARACTERS */}
      <div
        style={{
          border: '1px solid rgba(0, 240, 255, 0.38)',
          background: 'rgba(8, 10, 16, 0.94)',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          padding: '10px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid rgba(0, 240, 255, 0.25)',
            paddingBottom: '6px',
          }}
        >
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              onNavigate('player-characters');
            }}
            style={{
              background: 'none',
              border: 'none',
              padding: 0,
              fontFamily: 'var(--font-display)',
              fontSize: '13.5px',
              fontWeight: 800,
              color: activeId === 'player-characters' ? '#00f0ff' : '#ffffff',
              letterSpacing: '1.2px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>👤</span>
            <span>CHARACTERS</span>
          </button>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '10.5px',
              color: '#00f0ff',
              fontWeight: 800,
            }}
          >
            {playerCharacters.length}
          </span>
        </div>

        {/* Active Character Summary Strip */}
        {activeCharacter && (
          <div
            style={{
              background: 'rgba(0, 255, 136, 0.09)',
              border: '1px solid rgba(0, 255, 136, 0.45)',
              padding: '7px 9px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '6px',
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '9px', fontWeight: 900, color: '#00ff88', letterSpacing: '0.8px' }}>
                ● ACTIVE OPERATIVE
              </div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: '12px', fontWeight: 800, color: '#ffffff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {activeCharacter.characterName}
              </div>
            </div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ffb700', fontWeight: 800, flexShrink: 0 }}>
              {(activeCharacter.characterData?.inventory?.cash ?? 0).toLocaleString()} eb
            </span>
          </div>
        )}

        {/* Dynamic list of ALL player characters in active campaign */}
        {playerCharacters.length === 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div
              style={{
                padding: '8px 10px',
                background: 'rgba(5, 5, 10, 0.85)',
                border: '1px dashed rgba(255, 0, 60, 0.35)',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                color: '#b8b8cb',
                lineHeight: 1.4,
              }}
            >
              No characters yet. Create one or more characters anytime below.
            </div>

            {/* Progressive Access Locked/Preview Tools */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '9.5px',
                  color: '#8f8fa8',
                  letterSpacing: '1px',
                }}
              >
                CHARACTER TOOLS (LOCKED PREVIEW):
              </span>
              {[
                { id: 'character-sheet', label: 'Character Sheet', locked: true },
                { id: 'inventory', label: 'Inventory Manager', locked: true },
                { id: 'cybernetics', label: 'Cybernetics', locked: true },
                { id: 'weapons', label: 'Weapon Stash', locked: true },
                { id: 'marketplace', label: 'Marketplace (Browse)', locked: false },
              ].map((tool) => {
                const isActive = activeId === tool.id || (tool.id === 'weapons' && activeId === 'weapon-stash');
                return (
                  <button
                    key={tool.id}
                    type="button"
                    onClick={() => {
                      onClickSfx?.();
                      onNavigate(tool.id === 'weapons' ? 'weapon-stash' : tool.id);
                    }}
                    onMouseEnter={onHover}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '5px 8px',
                      background: isActive ? 'rgba(255, 183, 0, 0.14)' : 'rgba(255, 255, 255, 0.02)',
                      border: `1px solid ${
                        isActive ? '#ffb700' : 'rgba(255, 255, 255, 0.1)'
                      }`,
                      color: tool.locked ? '#8f8fa8' : '#00f0ff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <span>{tool.label}</span>
                    {tool.locked ? (
                      <span style={{ fontSize: '10px', color: '#ffb700' }}>🔒</span>
                    ) : (
                      <span style={{ fontSize: '9.5px', color: '#00ff88' }}>OPEN</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
            {!activeCharacter && (
              <div
                style={{
                  background: 'rgba(255, 183, 0, 0.12)',
                  border: '1px solid rgba(255, 183, 0, 0.55)',
                  padding: '6px 8px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10.5px',
                  color: '#ffd27d',
                }}
              >
                ⚠ No Active Character set. Open a character to set Active.
              </div>
            )}

            {playerCharacters.map((char) => {
              const isActive = activeCharacter?.id === char.id;
              const isViewed =
                (activeId === 'character-overview' || activeId === 'character-sheet') &&
                viewedCharacterId === char.id;
              const isExpanded = Boolean(expandedCharacterIds[char.id]);
              const roleName = char.characterData?.profile?.role || 'Edgerunner';
              const portraitUrl = char.characterData?.profile?.portraitUrl;
              const initials = char.characterName.trim().slice(0, 2).toUpperCase() || 'PC';

              return (
                <div
                  key={char.id}
                  style={{
                    border: `1px solid ${
                      isActive
                        ? '#00ff88'
                        : isViewed
                        ? '#00f0ff'
                        : 'rgba(255, 0, 60, 0.35)'
                    }`,
                    background: isActive
                      ? 'rgba(0, 255, 136, 0.06)'
                      : 'rgba(12, 12, 20, 0.9)',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  {/* Row: Click Name -> Overview (NO auto-activate) | Click Arrow -> Toggle submenu */}
                  <div style={{ display: 'flex', alignItems: 'stretch' }}>
                    <button
                      type="button"
                      onClick={() => handleOpenCharacterOverview(char.id)}
                      onMouseEnter={onHover}
                      title={`View ${char.characterName} overview`}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        background: 'transparent',
                        border: 'none',
                        padding: '7px 8px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      {portraitUrl ? (
                        <img
                          src={portraitUrl}
                          alt={char.characterName}
                          style={{
                            width: '30px',
                            height: '30px',
                            objectFit: 'cover',
                            borderRadius: '2px',
                            border: `1px solid ${isActive ? '#00ff88' : 'rgba(255, 0, 60, 0.5)'}`,
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '30px',
                            height: '30px',
                            background: 'rgba(255, 0, 60, 0.16)',
                            border: `1px solid ${isActive ? '#00ff88' : 'rgba(255, 0, 60, 0.5)'}`,
                            color: '#ffffff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            fontWeight: 900,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                          }}
                        >
                          {initials}
                        </div>
                      )}

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '12.5px',
                            fontWeight: 800,
                            color: '#ffffff',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {char.characterName}
                        </div>
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '5px',
                            flexWrap: 'wrap',
                            marginTop: '1px',
                          }}
                        >
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '10px',
                              color: '#00f0ff',
                            }}
                          >
                            {roleName}
                          </span>
                          {isActive && (
                            <span
                              style={{
                                fontFamily: 'var(--font-mono)',
                                fontSize: '9px',
                                fontWeight: 900,
                                background: 'rgba(0, 255, 136, 0.2)',
                                border: '1px solid #00ff88',
                                color: '#00ff88',
                                padding: '0px 4px',
                              }}
                            >
                              ACTIVE
                            </span>
                          )}
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      aria-label={`Toggle submenu for ${char.characterName}`}
                      aria-expanded={isExpanded}
                      onClick={() => toggleCharacterExpand(char.id)}
                      onMouseEnter={onHover}
                      style={{
                        width: '30px',
                        background: 'rgba(255, 255, 255, 0.03)',
                        border: 'none',
                        borderLeft: '1px solid rgba(255, 255, 255, 0.1)',
                        color: isExpanded ? '#00f0ff' : '#b8b8cb',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13px',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {isExpanded ? '▾' : '▸'}
                    </button>
                  </div>

                  {/* 6-Item Character Submenu */}
                  {isExpanded && (
                    <div
                      style={{
                        borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                        background: 'rgba(5, 6, 11, 0.92)',
                        padding: '5px 6px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '3px',
                      }}
                    >
                      {[
                        { key: 'overview' as const, label: 'Character Overview', icon: '◈' },
                        { key: 'sheet' as const, label: 'Character Sheet', icon: '📄' },
                        { key: 'inventory' as const, label: 'Inventory Manager', icon: '🎒' },
                        { key: 'cybernetics' as const, label: 'Cybernetics', icon: '🦾' },
                        { key: 'weapons' as const, label: 'Weapon Stash', icon: '⚔' },
                        { key: 'marketplace' as const, label: 'Marketplace', icon: '🛒' },
                      ].map((sub) => {
                        const subActive =
                          (sub.key === 'overview' && activeId === 'character-overview' && viewedCharacterId === char.id) ||
                          (sub.key === 'sheet' && activeId === 'character-sheet' && viewedCharacterId === char.id) ||
                          (isActive &&
                            ((sub.key === 'inventory' && activeId === 'inventory') ||
                              (sub.key === 'cybernetics' && activeId === 'cybernetics') ||
                              (sub.key === 'weapons' && (activeId === 'weapon-stash' || activeId === 'weapons')) ||
                              (sub.key === 'marketplace' && activeId === 'marketplace')));

                        return (
                          <button
                            key={sub.key}
                            type="button"
                            onClick={() => handleSubmenuAction(char.id, sub.key)}
                            onMouseEnter={onHover}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '7px',
                              padding: '5px 7px',
                              background: subActive ? 'rgba(0, 240, 255, 0.14)' : 'transparent',
                              border: 'none',
                              borderLeft: `2px solid ${subActive ? '#00f0ff' : 'rgba(255, 0, 60, 0.25)'}`,
                              color: subActive ? '#ffffff' : '#d0d0e4',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '11px',
                              cursor: 'pointer',
                              textAlign: 'left',
                            }}
                          >
                            <span style={{ fontSize: '11px' }}>{sub.icon}</span>
                            <span>{sub.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Always-available + Create New Character action */}
        <button
          type="button"
          onClick={handleCreateNewCharacter}
          onMouseEnter={onHover}
          style={{
            width: '100%',
            background: 'linear-gradient(135deg, rgba(255, 0, 60, 0.22) 0%, rgba(153, 0, 34, 0.35) 100%)',
            border: '1.5px solid #ff3366',
            color: '#ffffff',
            fontFamily: 'var(--font-display)',
            fontSize: '12px',
            fontWeight: 800,
            padding: '8px 10px',
            cursor: 'pointer',
            letterSpacing: '1px',
            textAlign: 'center',
          }}
        >
          + CREATE NEW CHARACTER
        </button>
      </div>

      {/* D. DOWNTIME (Directly below Dynamic Characters box) */}
      {(() => {
        const hasEligibleActivePc = Boolean(
          activeCharacter && activeCharacter.characterType === 'pc'
        );
        const dtStatus = activeDowntimeState?.status ?? 'locked';
        const badgeText = !hasEligibleActivePc
          ? 'NO ACTIVE PC'
          : dtStatus === 'available'
          ? 'AVAILABLE'
          : dtStatus === 'cybernetics_install'
          ? 'CYBER INSTALL'
          : 'LOCKED';
        const badgeColor = !hasEligibleActivePc
          ? '#ffb700'
          : dtStatus === 'available'
          ? '#00ff88'
          : dtStatus === 'cybernetics_install'
          ? '#00f0ff'
          : '#ff6685';
        const isDowntimeActive = activeId === 'downtime';

        return (
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              onNavigate('downtime');
            }}
            onMouseEnter={onHover}
            style={{
              ...sectionHeaderBtnStyle,
              background: isDowntimeActive
                ? 'var(--red-neon)'
                : 'rgba(12, 12, 20, 0.94)',
              borderColor: isDowntimeActive
                ? '#ff4d79'
                : dtStatus === 'available' && hasEligibleActivePc
                ? 'rgba(0, 255, 136, 0.6)'
                : 'rgba(216, 17, 36, 0.45)',
              boxShadow: isDowntimeActive
                ? '0 0 14px rgba(255, 0, 60, 0.5)'
                : 'none',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>⏳</span>
              <span>DOWNTIME</span>
            </span>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '9.5px',
                fontWeight: 900,
                padding: '1px 6px',
                background: 'rgba(0, 0, 0, 0.45)',
                border: `1px solid ${badgeColor}`,
                color: badgeColor,
              }}
            >
              {badgeText}
            </span>
          </button>
        );
      })()}

      {/* E. MARKETPLACE (Immediately below Downtime) */}
      <button
        type="button"
        onClick={() => {
          onClickSfx?.();
          onNavigate('marketplace');
        }}
        onMouseEnter={onHover}
        style={{
          ...sectionHeaderBtnStyle,
          background:
            activeId === 'marketplace'
              ? 'var(--red-neon)'
              : 'rgba(12, 12, 20, 0.94)',
          borderColor: activeId === 'marketplace' ? '#ff4d79' : 'rgba(255, 183, 0, 0.45)',
          boxShadow: activeId === 'marketplace' ? '0 0 14px rgba(255, 0, 60, 0.5)' : 'none',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>🛒</span>
          <span>MARKETPLACE</span>
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9.5px', color: '#ffb700' }}>
          SHOP
        </span>
      </button>

      {/* F. NIGHT CITY MAP (Immediately below Marketplace) */}
      <button
        type="button"
        onClick={() => {
          onClickSfx?.();
          onNavigate('map');
        }}
        onMouseEnter={onHover}
        style={{
          ...sectionHeaderBtnStyle,
          background:
            activeId === 'map'
              ? 'var(--red-neon)'
              : 'rgba(12, 12, 20, 0.94)',
          borderColor: activeId === 'map' ? '#ff4d79' : 'rgba(0, 240, 255, 0.4)',
          boxShadow: activeId === 'map' ? '0 0 14px rgba(255, 0, 60, 0.5)' : 'none',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>🗺</span>
          <span>NIGHT CITY MAP</span>
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9.5px', color: '#00f0ff' }}>
          ATLAS
        </span>
      </button>

      {/* G. TRAUMA TEAM */}
      <button
        type="button"
        onClick={() => {
          onClickSfx?.();
          onNavigate('trauma-team');
        }}
        onMouseEnter={onHover}
        style={{
          ...sectionHeaderBtnStyle,
          background:
            activeId === 'trauma-team'
              ? 'var(--red-neon)'
              : 'rgba(12, 12, 20, 0.94)',
          borderColor: activeId === 'trauma-team' ? '#ff4d79' : 'rgba(255, 0, 60, 0.4)',
          boxShadow: activeId === 'trauma-team' ? '0 0 14px rgba(255, 0, 60, 0.5)' : 'none',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>🚑</span>
          <span>TRAUMA TEAM</span>
        </span>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9.5px', color: '#ff6685' }}>
          MEDEVAC
        </span>
      </button>

      {/* H. SETTINGS */}
      <button
        type="button"
        onClick={() => {
          onClickSfx?.();
          onNavigate('settings');
        }}
        onMouseEnter={onHover}
        style={{
          ...sectionHeaderBtnStyle,
          background:
            activeId === 'settings'
              ? 'var(--red-neon)'
              : 'rgba(12, 12, 20, 0.92)',
          borderColor: activeId === 'settings' ? '#ff4d79' : 'rgba(255, 255, 255, 0.22)',
          boxShadow: activeId === 'settings' ? '0 0 12px rgba(255, 0, 60, 0.45)' : 'none',
        }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span>⚙</span>
          <span>SETTINGS</span>
        </span>
      </button>

      {/* Campaign Switcher */}
      <ActiveCampaignPill onHover={onHover} onClickSfx={onClickSfx} />

      {/* Operative Account Pill */}
      {user && (
        <div
          style={{
            background: 'rgba(255, 0, 60, 0.08)',
            border: '1px solid rgba(255, 0, 60, 0.35)',
            padding: '8px 10px',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '6px',
          }}
        >
          <div style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            <span style={{ color: '#888899', display: 'block', fontSize: '9px' }}>
              LINKED OPERATIVE:
            </span>
            <span style={{ color: '#00f0ff', fontWeight: 700 }}>
              {user.username.toUpperCase()}
            </span>
          </div>
          <button
            type="button"
            onClick={() => signOut()}
            title="Disconnect"
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--red-bright)',
              cursor: 'pointer',
              fontSize: '11px',
              padding: '2px 4px',
              fontFamily: 'var(--font-mono)',
              textDecoration: 'underline',
            }}
          >
            EXIT
          </button>
        </div>
      )}
    </aside>
  );
};
