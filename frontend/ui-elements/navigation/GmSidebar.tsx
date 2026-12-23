import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { readUiPreference, writeUiPreference } from '../../../backend/cache/campaignCache';
import { DatabaseTopicId } from '../../utils/playerOnboarding';

interface GmSidebarProps {
  activeId: string;
  onNavigate: (routeId: string) => void;
  onHover?: () => void;
  onClickSfx?: () => void;
}

type GmGroupKey = 'dashboard' | 'characters' | 'management' | 'campaign' | 'reference';

function resolveGroupForRoute(
  activeId: string,
  gmRosterInitialTab: 'player_characters' | 'npcs' | 'downtime' | 'ip_management'
): GmGroupKey {
  if (activeId === 'home' || activeId === 'general') return 'dashboard';
  if (
    activeId === 'character-creator' ||
    (activeId === 'gm-roster' && gmRosterInitialTab !== 'downtime')
  ) {
    return 'characters';
  }
  if (
    activeId === 'inventory' ||
    activeId === 'weapon-stash' ||
    activeId === 'weapons' ||
    activeId === 'cybernetics' ||
    activeId === 'marketplace' ||
    activeId === 'vehicles-lifestyle' ||
    activeId === 'trading' ||
    activeId === 'trauma-team' ||
    activeId === 'downtime' ||
    (activeId === 'gm-roster' && gmRosterInitialTab === 'downtime')
  ) {
    return 'management';
  }
  if (activeId === 'map' || activeId === 'factions' || activeId === 'settings') {
    return 'campaign';
  }
  if (activeId === 'night-city-db' || activeId === 'getting-started') {
    return 'reference';
  }
  return 'dashboard';
}

export const GmSidebar: React.FC<GmSidebarProps> = ({
  activeId,
  onNavigate,
  onHover,
  onClickSfx,
}) => {
  const { user } = useAuth();
  const {
    activeCharacter,
    activeEdition,
    activeDowntimeState,
    gmRosterInitialTab,
    setGmRosterInitialTab,
    setEditingCharacter,
    databaseTopic,
    setDatabaseTopic,
    openTour,
  } = useCampaign();

  const currentRouteGroup = resolveGroupForRoute(activeId, gmRosterInitialTab);
  const [expandedGroup, setExpandedGroup] = useState<GmGroupKey | null>(currentRouteGroup);
  const [isCompactMode, setIsCompactMode] = useState<boolean>(() =>
    readUiPreference<boolean>(user?.id, 'gm_sidebar_compact', false)
  );

  // Expand only the category matching the newly navigated page (clean accordion navigation)
  useEffect(() => {
    setExpandedGroup(resolveGroupForRoute(activeId, gmRosterInitialTab));
  }, [activeId, gmRosterInitialTab]);

  const toggleGroup = (key: GmGroupKey) => {
    onClickSfx?.();
    setExpandedGroup((prev) => (prev === key ? null : key));
  };

  const toggleCompactMode = () => {
    onClickSfx?.();
    setIsCompactMode((prev) => {
      const next = !prev;
      writeUiPreference(user?.id, 'gm_sidebar_compact', next);
      return next;
    });
  };

  const openRefTopic = (topic: DatabaseTopicId) => {
    onClickSfx?.();
    setDatabaseTopic(topic);
    onNavigate('night-city-db');
  };

  const isDashboardActive = activeId === 'home' || activeId === 'general';

  const downtimeBadge = !activeCharacter
    ? 'NONE'
    : activeCharacter.characterType === 'npc'
    ? 'NPC'
    : activeDowntimeState?.status === 'available'
    ? 'AVAIL'
    : activeDowntimeState?.status === 'cybernetics_install'
    ? 'CYBER'
    : 'LOCKED';

  const groups: Array<{
    key: GmGroupKey;
    icon: string;
    label: string;
    accent: string;
    tourId: string;
    content: React.ReactNode;
  }> = [
    {
      key: 'dashboard',
      icon: '◈',
      label: '1. DASHBOARD',
      accent: 'var(--red-neon)',
      tourId: 'gm-nav-dashboard',
      content: (
        <>
          <NavSubButton
            label="⬢ Campaign Overview"
            active={isDashboardActive}
            onClick={() => {
              onClickSfx?.();
              onNavigate('home');
            }}
            onHover={onHover}
          />
          <NavSubButton
            label="⚡ Shortcuts & Telemetry"
            active={false}
            onClick={() => {
              onClickSfx?.();
              onNavigate('home');
              setTimeout(() => {
                document.getElementById('gm-recent-activity')?.scrollIntoView({ behavior: 'smooth' });
              }, 80);
            }}
            onHover={onHover}
          />
          <NavSubButton
            label="🧭 Launch GM Guided Tour"
            active={false}
            onClick={() => {
              onClickSfx?.();
              openTour();
            }}
            onHover={onHover}
          />
        </>
      ),
    },
    {
      key: 'characters',
      icon: '👥',
      label: '2. CHARACTERS',
      accent: '#00f0ff',
      tourId: 'gm-nav-characters',
      content: (
        <>
          {activeCharacter && (
            <div
              style={{
                background: 'rgba(0, 255, 136, 0.08)',
                border: '1px solid rgba(0, 255, 136, 0.45)',
                padding: '6px 8px',
                fontFamily: 'var(--font-mono)',
                fontSize: '10.5px',
                marginBottom: '2px',
              }}
            >
              <div style={{ color: '#00ff88', fontWeight: 900 }}>
                ● TARGET ({activeCharacter.characterType.toUpperCase()}):
              </div>
              <div
                style={{
                  color: '#fff',
                  fontWeight: 700,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {activeCharacter.characterName}
              </div>
            </div>
          )}
          <NavSubButton
            label="👤 Players & Characters"
            active={activeId === 'gm-roster' && gmRosterInitialTab === 'player_characters'}
            onClick={() => {
              onClickSfx?.();
              setGmRosterInitialTab('player_characters');
              onNavigate('gm-roster');
            }}
            onHover={onHover}
          />
          <NavSubButton
            label="★ NPC Management"
            active={activeId === 'gm-roster' && gmRosterInitialTab === 'npcs'}
            onClick={() => {
              onClickSfx?.();
              setGmRosterInitialTab('npcs');
              onNavigate('gm-roster');
            }}
            onHover={onHover}
            tourId="gm-nav-npcs"
          />
          <NavSubButton
            label="◈ Improvement Points"
            active={activeId === 'gm-roster' && gmRosterInitialTab === 'ip_management'}
            onClick={() => {
              onClickSfx?.();
              setGmRosterInitialTab('ip_management');
              onNavigate('gm-roster');
            }}
            onHover={onHover}
          />
          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              setEditingCharacter(null);
              onNavigate('character-creator');
            }}
            onMouseEnter={onHover}
            style={{
              width: '100%',
              background:
                activeId === 'character-creator'
                  ? 'var(--red-neon)'
                  : 'linear-gradient(135deg, var(--red-tint-md) 0%, var(--red-dark) 100%)',
              border: '1px solid var(--accent-highlight)',
              color: activeId === 'character-creator' ? 'var(--accent-contrast-text)' : '#ffffff',
              fontFamily: 'var(--font-display)',
              fontSize: '11.5px',
              fontWeight: 800,
              padding: '7px 9px',
              cursor: 'pointer',
              textAlign: 'center',
              marginTop: '2px',
            }}
          >
            + CREATE CHARACTER / NPC
          </button>
        </>
      ),
    },
    {
      key: 'management',
      icon: '⚙',
      label: '3. MANAGEMENT',
      accent: '#ffb700',
      tourId: 'gm-nav-management',
      content: (
        <>
          <NavSubButton
            label="🎒 Inventory & Give Item"
            active={activeId === 'inventory'}
            onClick={() => {
              onClickSfx?.();
              onNavigate('inventory');
            }}
            onHover={onHover}
            tourId="gm-nav-inventory"
          />
          <NavSubButton
            label="⚔ Weapon Stash"
            active={activeId === 'weapons' || activeId === 'weapon-stash'}
            onClick={() => {
              onClickSfx?.();
              onNavigate('weapon-stash');
            }}
            onHover={onHover}
          />
          <NavSubButton
            label="🦾 Cyberware Management"
            active={activeId === 'cybernetics'}
            onClick={() => {
              onClickSfx?.();
              onNavigate('cybernetics');
            }}
            onHover={onHover}
            tourId="gm-nav-cybernetics"
          />
          <NavSubButton
            label={
              activeEdition === 'cyberpunk_edgerunners_2070s'
                ? '🛒 General Marketplace & EB'
                : '🛒 24 Hour Market & EB'
            }
            active={activeId === 'marketplace'}
            onClick={() => {
              onClickSfx?.();
              onNavigate('marketplace');
            }}
            onHover={onHover}
          />
          <NavSubButton
            label="⏳ Downtime & Healing"
            badge={downtimeBadge}
            active={
              activeId === 'downtime' ||
              (activeId === 'gm-roster' && gmRosterInitialTab === 'downtime')
            }
            onClick={() => {
              onClickSfx?.();
              setGmRosterInitialTab('downtime');
              onNavigate('gm-roster');
            }}
            onHover={onHover}
            tourId="gm-nav-downtime"
          />
          <NavSubButton
            label="🚗 Vehicles & Lifestyle"
            active={activeId === 'vehicles-lifestyle'}
            onClick={() => {
              onClickSfx?.();
              onNavigate('vehicles-lifestyle');
            }}
            onHover={onHover}
          />
          <NavSubButton
            label="⇄ Player Trading & Logs"
            active={activeId === 'trading'}
            onClick={() => {
              onClickSfx?.();
              onNavigate('trading');
            }}
            onHover={onHover}
          />
          <NavSubButton
            label="🚑 Trauma Team Plans"
            active={activeId === 'trauma-team'}
            onClick={() => {
              onClickSfx?.();
              onNavigate('trauma-team');
            }}
            onHover={onHover}
          />
        </>
      ),
    },
    {
      key: 'campaign',
      icon: '🗺',
      label: '4. CAMPAIGN',
      accent: '#00ff88',
      tourId: 'gm-nav-campaign',
      content: (
        <>
          <NavSubButton
            label="🗺 Interactive Map & Gigs"
            active={activeId === 'map'}
            onClick={() => {
              onClickSfx?.();
              onNavigate('map');
            }}
            onHover={onHover}
            tourId="gm-nav-map"
          />
          <NavSubButton
            label="🏴 Factions & Orgs"
            active={activeId === 'factions'}
            onClick={() => {
              onClickSfx?.();
              onNavigate('factions');
            }}
            onHover={onHover}
            tourId="gm-nav-factions"
          />
          <NavSubButton
            label="⚙ Campaign Settings"
            active={activeId === 'settings'}
            onClick={() => {
              onClickSfx?.();
              onNavigate('settings');
            }}
            onHover={onHover}
            tourId="gm-nav-settings"
          />
        </>
      ),
    },
    {
      key: 'reference',
      icon: '📚',
      label: '5. REFERENCE',
      accent: '#b478ff',
      tourId: 'gm-nav-reference',
      content: (
        <>
          <NavSubButton
            label="🌐 General Information"
            active={activeId === 'night-city-db' && databaseTopic === 'nightcity-world'}
            onClick={() => openRefTopic('nightcity-world')}
            onHover={onHover}
          />
          <NavSubButton
            label="📖 Core Rules"
            active={activeId === 'night-city-db' && databaseTopic === 'rules-intro'}
            onClick={() => openRefTopic('rules-intro')}
            onHover={onHover}
          />
          <NavSubButton
            label="🧬 Lifepaths & Creation"
            active={activeId === 'night-city-db' && databaseTopic === 'rules-creation'}
            onClick={() => openRefTopic('rules-creation')}
            onHover={onHover}
          />
          <NavSubButton
            label="🎭 Roles / Classes"
            active={activeId === 'night-city-db' && databaseTopic === 'rules-roles'}
            onClick={() => openRefTopic('rules-roles')}
            onHover={onHover}
          />
          <NavSubButton
            label="🏙 Cyberpunk RED Lore"
            active={activeId === 'night-city-db' && databaseTopic === 'nightcity-lore'}
            onClick={() => openRefTopic('nightcity-lore')}
            onHover={onHover}
          />
        </>
      ),
    },
  ];

  return (
    <aside
      data-tour="gm-sidebar"
      className="cyber-sidebar-scroll"
      style={{
        gap: '9px',
        width: isCompactMode ? '100%' : undefined,
      }}
    >
      {/* Compact Toggle Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '6px',
          padding: '6px 9px',
          border: '1px solid rgba(0, 240, 255, 0.3)',
          background: 'rgba(6, 6, 12, 0.94)',
          fontFamily: 'var(--font-mono)',
          fontSize: '10px',
          color: '#00f0ff',
        }}
      >
        <span style={{ fontWeight: 800, letterSpacing: '0.8px' }}>
          {isCompactMode ? 'GM RAIL' : 'GM DIRECTORY'}
        </span>
        <button
          type="button"
          onClick={toggleCompactMode}
          onMouseEnter={onHover}
          title={isCompactMode ? 'Expand sidebar labels' : 'Compact navigation mode'}
          style={{
            background: 'rgba(0, 240, 255, 0.12)',
            border: '1px solid rgba(0, 240, 255, 0.45)',
            color: '#00f0ff',
            fontFamily: 'var(--font-mono)',
            fontSize: '10px',
            fontWeight: 800,
            padding: '2px 7px',
            cursor: 'pointer',
          }}
        >
          {isCompactMode ? 'EXPAND ▸' : '◂ COMPACT'}
        </button>
      </div>

      {isCompactMode ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(54px, 1fr))', gap: '6px' }}>
          {groups.map((grp) => {
            const isActiveGroup = currentRouteGroup === grp.key;
            return (
              <button
                key={grp.key}
                type="button"
                data-tour={grp.tourId}
                title={grp.label}
                onClick={() => {
                  onClickSfx?.();
                  setIsCompactMode(false);
                  writeUiPreference(user?.id, 'gm_sidebar_compact', false);
                  setExpandedGroup(grp.key);
                }}
                style={{
                  padding: '10px 6px',
                  border: `1px solid ${isActiveGroup ? grp.accent : 'rgba(255,255,255,0.16)'}`,
                  background: isActiveGroup ? 'var(--red-tint-md)' : 'rgba(10, 10, 18, 0.92)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '10px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <span style={{ fontSize: '16px' }}>{grp.icon}</span>
                <span>{grp.label.split(' ')[1]?.slice(0, 4) || grp.key.toUpperCase()}</span>
              </button>
            );
          })}
        </div>
      ) : (
        groups.map((grp) => {
          const isOpen = expandedGroup === grp.key;
          const isActiveGroup = currentRouteGroup === grp.key;
          return (
            <div
              key={grp.key}
              data-tour={grp.tourId}
              style={{
                border: `1px solid ${isActiveGroup ? grp.accent : 'rgba(255, 255, 255, 0.16)'}`,
                background: 'rgba(8, 8, 14, 0.94)',
                boxShadow: isActiveGroup ? '0 0 12px var(--red-glow-soft)' : 'none',
              }}
            >
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleGroup(grp.key)}
                onMouseEnter={onHover}
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '9px 11px',
                  fontFamily: 'var(--font-display)',
                  fontSize: '12px',
                  fontWeight: 800,
                  letterSpacing: '1.1px',
                  textTransform: 'uppercase',
                  cursor: 'pointer',
                  border: 'none',
                  borderBottom: isOpen ? '1px solid rgba(255, 255, 255, 0.14)' : 'none',
                  background: isActiveGroup
                    ? 'linear-gradient(90deg, var(--red-tint-md) 0%, rgba(10, 10, 18, 0.96) 100%)'
                    : 'rgba(12, 12, 20, 0.96)',
                  color: '#ffffff',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                  <span>{grp.icon}</span>
                  <span>{grp.label}</span>
                </span>
                <span style={{ color: grp.accent, fontFamily: 'var(--font-mono)' }}>
                  {isOpen ? '▾' : '▸'}
                </span>
              </button>

              {isOpen && (
                <div style={{ padding: '7px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {grp.content}
                </div>
              )}
            </div>
          );
        })
      )}
    </aside>
  );
};

interface NavSubButtonProps {
  label: string;
  active: boolean;
  badge?: string;
  tourId?: string;
  onClick: () => void;
  onHover?: () => void;
}

const NavSubButton: React.FC<NavSubButtonProps> = ({
  label,
  active,
  badge,
  tourId,
  onClick,
  onHover,
}) => (
  <button
    type="button"
    data-tour={tourId}
    onClick={onClick}
    onMouseEnter={onHover}
    style={{
      width: '100%',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '8px',
      padding: '7px 10px',
      background: active ? 'var(--red-neon)' : 'rgba(12, 12, 20, 0.85)',
      border: `1px solid ${active ? 'var(--accent-highlight)' : 'rgba(255, 255, 255, 0.1)'}`,
      color: active ? 'var(--accent-contrast-text)' : '#ffffff',
      fontFamily: 'var(--font-mono)',
      fontSize: '11.5px',
      fontWeight: active ? 800 : 600,
      cursor: 'pointer',
      textAlign: 'left',
      boxShadow: active ? '0 0 10px var(--red-glow)' : 'none',
    }}
  >
    <span>{label}</span>
    {badge && (
      <span style={{ fontSize: '9.5px', color: active ? 'var(--accent-contrast-text)' : '#00f0ff', fontWeight: 800 }}>
        {badge}
      </span>
    )}
  </button>
);
