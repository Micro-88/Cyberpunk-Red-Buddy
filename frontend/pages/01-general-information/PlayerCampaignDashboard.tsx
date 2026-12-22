import React from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  computeOnboardingChecklist,
  DatabaseTopicId,
} from '../../utils/playerOnboarding';
import { evaluateCharacterCyberneticEffects } from '../../utils/cyberneticEffectProcessor';

interface PlayerCampaignDashboardProps {
  onNavigate: (routeId: string) => void;
  onHover?: () => void;
  onClickSfx?: () => void;
}

export const PlayerCampaignDashboard: React.FC<PlayerCampaignDashboardProps> = ({
  onNavigate,
  onHover,
  onClickSfx,
}) => {
  const {
    activeCampaign,
    displayName,
    playerCharacters,
    activeCharacter,
    setActiveCharacterById,
    isUpdatingActiveCharacter,
    setViewedCharacterId,
    setEditingCharacter,
    setDatabaseTopic,
    markLearnBasicsVisited,
    onboardingProgress,
  } = useCampaign();

  const steps = computeOnboardingChecklist(onboardingProgress, playerCharacters);
  const completedCount = steps.filter((s) => s.isCompleted).length;

  const activeEffects = activeCharacter
    ? evaluateCharacterCyberneticEffects(activeCharacter.characterData)
    : null;
  const activeArmor = activeEffects?.armorSummary ?? null;

  const openDb = (topic: DatabaseTopicId) => {
    onClickSfx?.();
    setDatabaseTopic(topic);
    markLearnBasicsVisited();
    onNavigate('night-city-db');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
      {/* Header Welcome Strip */}
      <div
        data-tour="player-dashboard-hub"
        style={{
          background:
            'linear-gradient(95deg, rgba(0, 240, 255, 0.1) 0%, rgba(12, 12, 22, 0.96) 60%, var(--red-tint-sm) 100%)',
          border: '1.5px solid rgba(0, 240, 255, 0.4)',
          padding: '18px 22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: '#00f0ff',
              letterSpacing: '1.8px',
              fontWeight: 800,
            }}
          >
            CAMPAIGN TERMINAL // {activeCampaign?.name.toUpperCase() || 'NIGHT CITY'}
          </span>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '24px',
              color: '#ffffff',
              margin: '4px 0 2px 0',
              letterSpacing: '1.5px',
            }}
          >
            OPERATIVE COMMAND HUB // {displayName.toUpperCase()}
          </h1>
          <span style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: '#c8c8dc' }}>
            {playerCharacters.length}{' '}
            {playerCharacters.length === 1 ? 'character' : 'characters'} ready in this campaign
            {activeCharacter ? ` • Active: ${activeCharacter.characterName}` : ' • No Active Character set'}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            type="button"
            data-tour="player-create-btn"
            onClick={() => {
              onClickSfx?.();
              onNavigate('getting-started');
            }}
            onMouseEnter={onHover}
            style={{
              background: 'rgba(0, 240, 255, 0.1)',
              border: '1px solid #00f0ff',
              color: '#00f0ff',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              fontWeight: 700,
              padding: '8px 13px',
              cursor: 'pointer',
            }}
          >
            🧭 GETTING STARTED ({completedCount}/{steps.length})
          </button>

          <button
            type="button"
            data-tour="player-create-btn"
            onClick={() => {
              onClickSfx?.();
              setEditingCharacter(null);
              onNavigate('character-creator');
            }}
            onMouseEnter={onHover}
            style={{
              background: 'linear-gradient(135deg, var(--red-neon) 0%, #990022 100%)',
              border: '1.5px solid var(--accent-highlight)',
              color: '#ffffff',
              fontFamily: 'var(--font-display)',
              fontSize: '12.5px',
              fontWeight: 800,
              padding: '8px 16px',
              cursor: 'pointer',
              letterSpacing: '1.1px',
            }}
          >
            + CREATE NEW CHARACTER
          </button>
        </div>
      </div>

      {/* Active Character Focus Panel or Select Active Prompt */}
      {activeCharacter ? (
        <div
          style={{
            background: 'rgba(0, 255, 136, 0.06)',
            border: '1.5px solid #00ff88',
            padding: '18px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11px',
                  color: '#00ff88',
                  fontWeight: 900,
                  letterSpacing: '1.5px',
                }}
              >
                ● CURRENTLY ACTIVE CHARACTER
              </span>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '22px',
                  color: '#ffffff',
                  margin: '2px 0 0 0',
                }}
              >
                {activeCharacter.characterName}{' '}
                <span style={{ color: '#00f0ff', fontSize: '15px', fontWeight: 700 }}>
                  // {activeCharacter.characterData?.profile?.role || 'Edgerunner'}
                </span>
              </h2>
            </div>

            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => {
                  onClickSfx?.();
                  setViewedCharacterId(activeCharacter.id);
                  onNavigate('character-overview');
                }}
                style={{
                  background: 'rgba(0, 240, 255, 0.14)',
                  border: '1px solid #00f0ff',
                  color: '#00f0ff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  fontWeight: 800,
                  padding: '7px 12px',
                  cursor: 'pointer',
                }}
              >
                OVERVIEW
              </button>
              <button
                type="button"
                onClick={() => {
                  onClickSfx?.();
                  setViewedCharacterId(activeCharacter.id);
                  onNavigate('character-sheet');
                }}
                style={{
                  background: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.25)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '7px 12px',
                  cursor: 'pointer',
                }}
              >
                CHARACTER SHEET
              </button>
              <button
                type="button"
                onClick={() => {
                  onClickSfx?.();
                  onNavigate('inventory');
                }}
                style={{
                  background: 'var(--red-tint-md)',
                  border: '1px solid var(--red-tint-border-strong)',
                  color: 'var(--accent-label)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '7px 12px',
                  cursor: 'pointer',
                }}
              >
                INVENTORY
              </button>
              <button
                type="button"
                onClick={() => {
                  onClickSfx?.();
                  onNavigate('cybernetics');
                }}
                style={{
                  background: 'var(--red-tint-md)',
                  border: '1px solid var(--red-tint-border-strong)',
                  color: 'var(--accent-label)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '7px 12px',
                  cursor: 'pointer',
                }}
              >
                CYBERNETICS
              </button>
              <button
                type="button"
                onClick={() => {
                  onClickSfx?.();
                  onNavigate('weapon-stash');
                }}
                style={{
                  background: 'var(--red-tint-md)',
                  border: '1px solid var(--red-tint-border-strong)',
                  color: 'var(--accent-label)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  padding: '7px 12px',
                  cursor: 'pointer',
                }}
              >
                WEAPONS
              </button>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
              gap: '8px',
              fontFamily: 'var(--font-mono)',
            }}
          >
            <div style={{ background: 'rgba(8, 10, 16, 0.85)', border: '1px solid rgba(255,255,255,0.12)', padding: '8px 10px' }}>
              <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>HIT POINTS</div>
              <div style={{ fontSize: '16px', fontWeight: 900, color: '#00ff88' }}>
                {activeCharacter.characterData?.stats?.currentHp ?? 0} / {activeCharacter.characterData?.stats?.maxHp ?? 0}
              </div>
            </div>
            <div style={{ background: 'rgba(8, 10, 16, 0.85)', border: '1px solid rgba(255,255,255,0.12)', padding: '8px 10px' }}>
              <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>HUMANITY</div>
              <div style={{ fontSize: '16px', fontWeight: 900, color: '#00f0ff' }}>
                {activeEffects?.humanitySummary.currentHumanity ?? 0} / {activeEffects?.humanitySummary.effectiveMaxHumanity ?? 0}
              </div>
            </div>
            <div style={{ background: 'rgba(8, 10, 16, 0.85)', border: '1px solid rgba(255,255,255,0.12)', padding: '8px 10px' }}>
              <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>ARMOR (BODY / HEAD)</div>
              <div style={{ fontSize: '16px', fontWeight: 900, color: '#ffffff' }}>
                SP {activeArmor?.effectiveBodySp ?? 0} / {activeArmor?.effectiveHeadSp ?? 0}
              </div>
            </div>
            <div style={{ background: 'rgba(8, 10, 16, 0.85)', border: '1px solid rgba(255,255,255,0.12)', padding: '8px 10px' }}>
              <div style={{ fontSize: '9.5px', color: '#9b9bb5' }}>EUROBUCKS</div>
              <div style={{ fontSize: '16px', fontWeight: 900, color: '#ffb700' }}>
                {(activeCharacter.characterData?.inventory?.cash ?? 0).toLocaleString()} eb
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            background: 'rgba(255, 183, 0, 0.1)',
            border: '1.5px solid #ffb700',
            padding: '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: '#ffd27d', fontWeight: 800 }}>
            ⚠ NO ACTIVE CHARACTER SELECTED
          </div>
          <p style={{ fontFamily: 'var(--font-body)', fontSize: '15px', color: '#e2e2f2', margin: 0 }}>
            You already have {playerCharacters.length} campaign{' '}
            {playerCharacters.length === 1 ? 'character' : 'characters'}. Choose which character is
            currently active for Inventory Manager, Cybernetics, Weapon Stash, and Marketplace purchases:
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {playerCharacters.map((c) => (
              <button
                key={c.id}
                type="button"
                disabled={isUpdatingActiveCharacter}
                onClick={() => void setActiveCharacterById(c.id)}
                style={{
                  background: 'rgba(0, 255, 136, 0.14)',
                  border: '1px solid #00ff88',
                  color: '#00ff88',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  fontWeight: 800,
                  padding: '7px 14px',
                  cursor: isUpdatingActiveCharacter ? 'not-allowed' : 'pointer',
                }}
              >
                ● SET ACTIVE: {c.characterName.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Your Campaign Characters Quick Cards */}
      <div
        style={{
          background: 'rgba(10, 10, 16, 0.94)',
          border: '1px solid var(--red-tint-border)',
          padding: '18px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#ffffff', margin: 0, letterSpacing: '1.2px' }}>
            YOUR CAMPAIGN CHARACTERS ({playerCharacters.length})
          </h3>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#9b9bb5' }}>
            Clicking a character opens their Overview without switching Active Character
          </span>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
            gap: '12px',
          }}
        >
          {playerCharacters.map((char) => {
            const isActive = activeCharacter?.id === char.id;
            const roleName = char.characterData?.profile?.role || 'Edgerunner';
            const cash = char.characterData?.inventory?.cash ?? 0;

            return (
              <div
                key={char.id}
                style={{
                  background: isActive ? 'rgba(0, 255, 136, 0.06)' : 'rgba(14, 15, 24, 0.92)',
                  border: `1.5px solid ${isActive ? '#00ff88' : 'var(--red-tint-border)'}`,
                  padding: '13px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                  <div>
                    <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 800, color: '#ffffff' }}>
                      {char.characterName}
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff' }}>
                      {roleName} • {cash.toLocaleString()} eb
                    </div>
                  </div>
                  {isActive && (
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '9.5px',
                        fontWeight: 900,
                        background: 'rgba(0, 255, 136, 0.18)',
                        border: '1px solid #00ff88',
                        color: '#00ff88',
                        padding: '2px 6px',
                      }}
                    >
                      ACTIVE
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      onClickSfx?.();
                      setViewedCharacterId(char.id);
                      onNavigate('character-overview');
                    }}
                    style={{
                      flex: 1,
                      background: 'rgba(0, 240, 255, 0.12)',
                      border: '1px solid #00f0ff',
                      color: '#00f0ff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      fontWeight: 700,
                      padding: '6px 8px',
                      cursor: 'pointer',
                    }}
                  >
                    OVERVIEW
                  </button>
                  {!isActive && (
                    <button
                      type="button"
                      disabled={isUpdatingActiveCharacter}
                      onClick={() => void setActiveCharacterById(char.id)}
                      style={{
                        background: 'rgba(0, 255, 136, 0.14)',
                        border: '1px solid #00ff88',
                        color: '#00ff88',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11px',
                        fontWeight: 800,
                        padding: '6px 9px',
                        cursor: isUpdatingActiveCharacter ? 'not-allowed' : 'pointer',
                      }}
                    >
                      SET ACTIVE
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Night City Resources Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '10px',
        }}
      >
        {[
          { label: 'Core Rules & Combat', sub: '1D10 DVs, Roles, Cyberware', action: () => openDb('rules-intro') },
          { label: 'Factions & Orgs', sub: 'Megacorps, Gangs, Nomads', action: () => onNavigate('factions') },
          { label: 'Night City Map', sub: 'Interactive District Atlas', action: () => onNavigate('map') },
          { label: '24 Hour Market', sub: 'Campaign stock that refreshes every day', action: () => onNavigate('marketplace') },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={item.action}
            onMouseEnter={onHover}
            style={{
              background: 'rgba(12, 12, 20, 0.92)',
              border: '1px solid var(--red-tint-strong)',
              padding: '12px 14px',
              textAlign: 'left',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '3px',
            }}
          >
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff', fontWeight: 800 }}>
              {item.label} &rarr;
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#9b9bb5' }}>
              {item.sub}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
