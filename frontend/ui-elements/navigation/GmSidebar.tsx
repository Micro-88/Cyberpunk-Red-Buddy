import React, { useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { ActiveCampaignPill } from './ActiveCampaignPill';
import { getAssetUrl } from '../../utils/assets';

interface GmSidebarProps {
  activeId: string;
  onNavigate: (routeId: string) => void;
  onHover?: () => void;
  onClickSfx?: () => void;
}

export const GmSidebar: React.FC<GmSidebarProps> = ({
  activeId,
  onNavigate,
  onHover,
  onClickSfx,
}) => {
  const { user, signOut } = useAuth();
  const {
    activeCharacter,
    activeDowntimeState,
    gmRosterInitialTab,
    setGmRosterInitialTab,
    setEditingCharacter,
  } = useCampaign();

  const [openGroups, setOpenGroups] = useState<{
    campaign: boolean;
    characters: boolean;
    equipment: boolean;
    economy: boolean;
    gmTools: boolean;
  }>({
    campaign: true,
    characters: true,
    equipment: true,
    economy: true,
    gmTools: true,
  });

  const toggleGroup = (key: keyof typeof openGroups) => {
    onClickSfx?.();
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const sectionHeaderStyle: React.CSSProperties = {
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 11px',
    fontFamily: 'var(--font-display)',
    fontSize: '12px',
    fontWeight: 800,
    letterSpacing: '1.2px',
    textTransform: 'uppercase',
    cursor: 'pointer',
    border: 'none',
    borderBottom: '1px solid rgba(255, 0, 60, 0.28)',
    background: 'linear-gradient(90deg, rgba(255, 0, 60, 0.14) 0%, rgba(10, 10, 16, 0.96) 100%)',
    color: '#ffffff',
  };

  const itemBtnStyle = (isSelected: boolean): React.CSSProperties => ({
    width: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    padding: '7px 10px',
    background: isSelected
      ? 'var(--red-neon)'
      : 'rgba(12, 12, 20, 0.85)',
    border: `1px solid ${isSelected ? '#ff4d79' : 'rgba(255, 255, 255, 0.1)'}`,
    color: '#ffffff',
    fontFamily: 'var(--font-mono)',
    fontSize: '11.5px',
    fontWeight: isSelected ? 800 : 600,
    cursor: 'pointer',
    textAlign: 'left',
    boxShadow: isSelected ? '0 0 12px rgba(255, 0, 60, 0.45)' : 'none',
  });

  const isDashboardActive = activeId === 'home' || activeId === 'general';

  const downtimeBadge = !activeCharacter
    ? 'NO ACTIVE'
    : activeCharacter.characterType === 'npc'
    ? 'NPC N/A'
    : activeDowntimeState?.status === 'available'
    ? 'AVAIL'
    : activeDowntimeState?.status === 'cybernetics_install'
    ? 'CYBER'
    : 'LOCKED';

  return (
    <aside style={{ display: 'flex', flexDirection: 'column', gap: '11px', height: '100%' }}>
      {/* Logo */}
      <div
        onClick={() => {
          onClickSfx?.();
          onNavigate('home');
        }}
        onMouseEnter={onHover}
        style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', marginBottom: '2px', gap: '8px' }}
      >
        <img
          src={getAssetUrl('/images/logo.png')}
          alt="CYBERPUNK RED"
          style={{
            height: '44px',
            objectFit: 'contain',
            filter: 'drop-shadow(0 0 8px rgba(255, 0, 60, 0.6))',
          }}
        />
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '10px',
            fontWeight: 900,
            padding: '2px 7px',
            background: 'rgba(255, 0, 60, 0.18)',
            border: '1px solid #ff3366',
            color: '#ff6685',
            letterSpacing: '1px',
          }}
        >
          GM MODE
        </span>
      </div>

      {/* SECTION 1: CAMPAIGN */}
      <div style={{ border: '1px solid rgba(216, 17, 36, 0.4)', background: 'rgba(8, 8, 14, 0.92)' }}>
        <button
          type="button"
          aria-expanded={openGroups.campaign}
          onClick={() => toggleGroup('campaign')}
          onMouseEnter={onHover}
          style={sectionHeaderStyle}
        >
          <span>◈ CAMPAIGN</span>
          <span style={{ color: '#00f0ff', fontFamily: 'var(--font-mono)' }}>
            {openGroups.campaign ? '▾' : '▸'}
          </span>
        </button>
        {openGroups.campaign && (
          <div style={{ padding: '7px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('home');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(isDashboardActive)}
            >
              <span>⬢ GM Dashboard</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('night-city-db');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'night-city-db')}
            >
              <span>📚 General Information</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('factions');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'factions')}
            >
              <span>🏴 Factions &amp; Orgs</span>
            </button>
          </div>
        )}
      </div>

      {/* SECTION 2: CHARACTERS */}
      <div style={{ border: '1px solid rgba(0, 240, 255, 0.35)', background: 'rgba(8, 8, 14, 0.92)' }}>
        <button
          type="button"
          aria-expanded={openGroups.characters}
          onClick={() => toggleGroup('characters')}
          onMouseEnter={onHover}
          style={{
            ...sectionHeaderStyle,
            background: 'linear-gradient(90deg, rgba(0, 240, 255, 0.12) 0%, rgba(10, 10, 16, 0.96) 100%)',
            borderBottom: '1px solid rgba(0, 240, 255, 0.25)',
          }}
        >
          <span>👤 CHARACTERS</span>
          <span style={{ color: '#00f0ff', fontFamily: 'var(--font-mono)' }}>
            {openGroups.characters ? '▾' : '▸'}
          </span>
        </button>
        {openGroups.characters && (
          <div style={{ padding: '7px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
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
                  ● ACTIVE ({activeCharacter.characterType.toUpperCase()}):
                </div>
                <div style={{ color: '#fff', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {activeCharacter.characterName}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                setGmRosterInitialTab('player_characters');
                onNavigate('gm-roster');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'gm-roster' && gmRosterInitialTab === 'player_characters')}
            >
              <span>👥 Player Characters</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                setGmRosterInitialTab('npcs');
                onNavigate('gm-roster');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'gm-roster' && gmRosterInitialTab === 'npcs')}
            >
              <span>★ NPCs Roster</span>
            </button>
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
                background: 'linear-gradient(135deg, rgba(255, 0, 60, 0.2) 0%, rgba(153, 0, 34, 0.35) 100%)',
                border: '1px solid #ff3366',
                color: '#ffffff',
                fontFamily: 'var(--font-display)',
                fontSize: '11.5px',
                fontWeight: 800,
                padding: '7px 9px',
                cursor: 'pointer',
                textAlign: 'center',
                marginTop: '2px',
              }}
            >
              + CREATE NPC
            </button>
          </div>
        )}
      </div>

      {/* SECTION 3: INVENTORY & EQUIPMENT */}
      <div style={{ border: '1px solid rgba(216, 17, 36, 0.35)', background: 'rgba(8, 8, 14, 0.92)' }}>
        <button
          type="button"
          aria-expanded={openGroups.equipment}
          onClick={() => toggleGroup('equipment')}
          onMouseEnter={onHover}
          style={sectionHeaderStyle}
        >
          <span>🎒 INVENTORY &amp; GEAR</span>
          <span style={{ color: '#00f0ff', fontFamily: 'var(--font-mono)' }}>
            {openGroups.equipment ? '▾' : '▸'}
          </span>
        </button>
        {openGroups.equipment && (
          <div style={{ padding: '7px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('inventory');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'inventory')}
            >
              <span>🎒 Inventory Manager</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('weapon-stash');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'weapons' || activeId === 'weapon-stash')}
            >
              <span>⚔ Weapon Stash</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('cybernetics');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'cybernetics')}
            >
              <span>🦾 Cybernetics</span>
            </button>
          </div>
        )}
      </div>

      {/* SECTION 4: DOWNTIME, MARKETPLACE & MAP (Exact Unified Navigation Order) */}
      <div style={{ border: '1px solid rgba(255, 183, 0, 0.35)', background: 'rgba(8, 8, 14, 0.92)' }}>
        <button
          type="button"
          aria-expanded={openGroups.economy}
          onClick={() => toggleGroup('economy')}
          onMouseEnter={onHover}
          style={{
            ...sectionHeaderStyle,
            background: 'linear-gradient(90deg, rgba(255, 183, 0, 0.14) 0%, rgba(10, 10, 16, 0.96) 100%)',
            borderBottom: '1px solid rgba(255, 183, 0, 0.25)',
          }}
        >
          <span>🛒 OPERATIONS &amp; WORLD</span>
          <span style={{ color: '#ffb700', fontFamily: 'var(--font-mono)' }}>
            {openGroups.economy ? '▾' : '▸'}
          </span>
        </button>
        {openGroups.economy && (
          <div style={{ padding: '7px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('downtime');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'downtime')}
            >
              <span>⏳ Downtime</span>
              <span style={{ fontSize: '9.5px', color: '#00f0ff' }}>{downtimeBadge}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('marketplace');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'marketplace')}
            >
              <span>🛒 Marketplace</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('map');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'map')}
            >
              <span>🗺 Night City Map</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('trauma-team');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'trauma-team')}
            >
              <span>🚑 Trauma Team</span>
            </button>
          </div>
        )}
      </div>

      {/* SECTION 5: GAME MASTER TOOLS */}
      <div style={{ border: '1px solid rgba(0, 255, 136, 0.35)', background: 'rgba(8, 8, 14, 0.92)' }}>
        <button
          type="button"
          aria-expanded={openGroups.gmTools}
          onClick={() => toggleGroup('gmTools')}
          onMouseEnter={onHover}
          style={{
            ...sectionHeaderStyle,
            background: 'linear-gradient(90deg, rgba(0, 255, 136, 0.12) 0%, rgba(10, 10, 16, 0.96) 100%)',
            borderBottom: '1px solid rgba(0, 255, 136, 0.25)',
          }}
        >
          <span>🛡 GM TOOLS</span>
          <span style={{ color: '#00ff88', fontFamily: 'var(--font-mono)' }}>
            {openGroups.gmTools ? '▾' : '▸'}
          </span>
        </button>
        {openGroups.gmTools && (
          <div style={{ padding: '7px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                setGmRosterInitialTab('downtime');
                onNavigate('gm-roster');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'gm-roster' && gmRosterInitialTab === 'downtime')}
            >
              <span>⏳ Downtime Controls</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('settings');
              }}
              onMouseEnter={onHover}
              style={itemBtnStyle(activeId === 'settings')}
            >
              <span>⚙ Campaign Settings</span>
            </button>
          </div>
        )}
      </div>

      {/* Active Campaign Pill */}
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
              GAME MASTER:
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
