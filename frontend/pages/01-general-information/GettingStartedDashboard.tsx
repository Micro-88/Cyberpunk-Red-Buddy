import React from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import {
  DatabaseTopicId,
  computeOnboardingChecklist,
} from '../../utils/playerOnboarding';

interface GettingStartedDashboardProps {
  onNavigate: (routeId: string) => void;
  onHover?: () => void;
  onClickSfx?: () => void;
}

export const GettingStartedDashboard: React.FC<GettingStartedDashboardProps> = ({
  onNavigate,
  onHover,
  onClickSfx,
}) => {
  const {
    activeCampaign,
    displayName,
    playerCharacters,
    activeCharacter,
    onboardingProgress,
    skipLearnBasics,
    markLearnBasicsVisited,
    setDatabaseTopic,
    setEditingCharacter,
    setViewedCharacterId,
  } = useCampaign();

  const steps = computeOnboardingChecklist(onboardingProgress, playerCharacters);
  const completedCount = steps.filter((s) => s.isCompleted).length;

  const openDbTopic = (topic: DatabaseTopicId) => {
    onClickSfx?.();
    setDatabaseTopic(topic);
    markLearnBasicsVisited();
    onNavigate('night-city-db');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Hero Banner */}
      <div
        style={{
          background:
            'linear-gradient(125deg, var(--red-tint-md) 0%, rgba(12, 12, 22, 0.96) 55%, rgba(0, 240, 255, 0.1) 100%)',
          border: '1.5px solid var(--red-border)',
          borderLeft: '5px solid var(--red-neon)',
          padding: '24px 26px',
          position: 'relative',
          clipPath: 'polygon(0 0, calc(100% - 16px) 0, 100% 16px, 100% 100%, 0 100%)',
          boxShadow: '0 0 24px var(--red-tint-md)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            marginBottom: '8px',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              color: '#00f0ff',
              letterSpacing: '2px',
              fontWeight: 800,
            }}
          >
            OPERATIVE ONBOARDING TERMINAL // {activeCampaign?.name.toUpperCase() || 'NIGHT CITY'}
          </span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              background: 'rgba(0, 255, 136, 0.12)',
              border: '1px solid #00ff88',
              color: '#00ff88',
              padding: '3px 9px',
              fontWeight: 800,
            }}
          >
            {completedCount}/{steps.length} STEPS COMPLETE
          </span>
        </div>

        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '28px',
            fontWeight: 900,
            color: '#ffffff',
            letterSpacing: '1.8px',
            margin: '0 0 10px 0',
            textTransform: 'uppercase',
            textShadow: '0 0 12px var(--red-tint-border-strong)',
          }}
        >
          WELCOME TO NIGHT CITY, {displayName.toUpperCase()}
        </h1>

        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: '17px',
            color: '#e2e2f2',
            lineHeight: 1.55,
            maxWidth: '760px',
            margin: '0 0 18px 0',
          }}
        >
          Welcome to Night City. Your story begins here. Before hitting the streets, take a moment
          to get acquainted with the world of Cyberpunk RED.
        </p>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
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
              fontSize: '14px',
              fontWeight: 800,
              padding: '11px 22px',
              cursor: 'pointer',
              letterSpacing: '1.3px',
              boxShadow: '0 0 16px var(--red-tint-border)',
            }}
          >
            {playerCharacters.length === 0
              ? '+ CREATE YOUR FIRST CHARACTER →'
              : '+ CREATE ANOTHER CHARACTER →'}
          </button>

          <button
            type="button"
            onClick={() => openDbTopic('rules-intro')}
            onMouseEnter={onHover}
            style={{
              background: 'rgba(0, 240, 255, 0.12)',
              border: '1.5px solid #00f0ff',
              color: '#00f0ff',
              fontFamily: 'var(--font-mono)',
              fontSize: '12.5px',
              fontWeight: 800,
              padding: '11px 18px',
              cursor: 'pointer',
            }}
          >
            📚 EXPLORE NIGHT CITY DATABASE
          </button>

          <button
            type="button"
            onClick={() => {
              onClickSfx?.();
              onNavigate('marketplace');
            }}
            onMouseEnter={onHover}
            style={{
              background: 'rgba(255, 183, 0, 0.1)',
              border: '1px solid #ffb700',
              color: '#ffd27d',
              fontFamily: 'var(--font-mono)',
              fontSize: '12.5px',
              fontWeight: 700,
              padding: '11px 16px',
              cursor: 'pointer',
            }}
          >
            🛒 BROWSE 24 HOUR MARKET
          </button>
        </div>
      </div>

      {/* Interactive 4-Step Checklist */}
      <div
        style={{
          background: 'rgba(10, 10, 16, 0.94)',
          border: '1.5px solid var(--red-tint-border)',
          padding: '20px',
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
            gap: '10px',
            borderBottom: '1px solid var(--red-tint-md)',
            paddingBottom: '10px',
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '18px',
                color: '#ffffff',
                margin: 0,
                letterSpacing: '1.4px',
              }}
            >
              PROGRESSIVE ONBOARDING CHECKLIST
            </h2>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#9b9bb5' }}>
              Tracked per campaign — create multiple characters anytime without restrictions.
            </span>
          </div>
          {playerCharacters.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onClickSfx?.();
                onNavigate('home');
              }}
              style={{
                background: 'rgba(0, 240, 255, 0.12)',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '6px 12px',
                cursor: 'pointer',
              }}
            >
              OPEN CAMPAIGN DASHBOARD &rarr;
            </button>
          )}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {steps.map((step) => {
            const borderColor = step.isCompleted
              ? '#00ff88'
              : step.isRecommended
              ? 'var(--accent-highlight)'
              : !step.isUnlocked
              ? 'rgba(255, 255, 255, 0.14)'
              : 'rgba(0, 240, 255, 0.4)';

            return (
              <div
                key={step.id}
                style={{
                  background: step.isCompleted
                    ? 'rgba(0, 255, 136, 0.06)'
                    : !step.isUnlocked
                    ? 'rgba(8, 8, 12, 0.65)'
                    : 'rgba(15, 15, 24, 0.92)',
                  border: `1.5px solid ${borderColor}`,
                  padding: '15px 18px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '14px',
                  opacity: step.isUnlocked ? 1 : 0.72,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px', flex: '1 1 320px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '50%',
                      border: `2px solid ${borderColor}`,
                      background: step.isCompleted
                        ? 'rgba(0, 255, 136, 0.18)'
                        : 'var(--red-tint-sm)',
                      color: step.isCompleted ? '#00ff88' : '#ffffff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '14px',
                      fontWeight: 900,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {step.isCompleted ? '✓' : step.isUnlocked ? step.order : '🔒'}
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <h3
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '16px',
                          fontWeight: 800,
                          color: '#ffffff',
                          margin: 0,
                          letterSpacing: '0.8px',
                        }}
                      >
                        Step {step.order} — {step.title}
                      </h3>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10px',
                          fontWeight: 800,
                          padding: '2px 7px',
                          background: step.isCompleted
                            ? 'rgba(0, 255, 136, 0.16)'
                            : step.isRecommended
                            ? 'var(--red-tint-md)'
                            : 'rgba(255, 183, 0, 0.12)',
                          border: `1px solid ${borderColor}`,
                          color: step.isCompleted
                            ? '#00ff88'
                            : step.isRecommended
                            ? 'var(--accent-label)'
                            : '#ffd27d',
                        }}
                      >
                        {step.statusLabel}
                      </span>
                    </div>
                    <p
                      style={{
                        fontFamily: 'var(--font-body)',
                        fontSize: '14.5px',
                        color: '#c8c8dc',
                        margin: '5px 0 0 0',
                        lineHeight: 1.45,
                      }}
                    >
                      {step.description}
                    </p>
                  </div>
                </div>

                {/* Step Actions */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {step.id === 'learn_basics' && (
                    <>
                      <button
                        type="button"
                        onClick={() => openDbTopic('rules-intro')}
                        onMouseEnter={onHover}
                        style={{
                          background: 'rgba(0, 240, 255, 0.14)',
                          border: '1px solid #00f0ff',
                          color: '#00f0ff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          padding: '7px 12px',
                          cursor: 'pointer',
                        }}
                      >
                        CORE RULES
                      </button>
                      <button
                        type="button"
                        onClick={() => openDbTopic('rules-roles')}
                        onMouseEnter={onHover}
                        style={{
                          background: 'rgba(255, 255, 255, 0.05)',
                          border: '1px solid rgba(255, 255, 255, 0.25)',
                          color: '#ffffff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11.5px',
                          padding: '7px 12px',
                          cursor: 'pointer',
                        }}
                      >
                        ROLES &amp; LORE
                      </button>
                      {!step.isCompleted && (
                        <button
                          type="button"
                          onClick={() => {
                            onClickSfx?.();
                            skipLearnBasics();
                          }}
                          style={{
                            background: 'transparent',
                            border: 'none',
                            color: '#9b9bb5',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            textDecoration: 'underline',
                            padding: '6px 8px',
                            cursor: 'pointer',
                          }}
                        >
                          Skip Step
                        </button>
                      )}
                    </>
                  )}

                  {step.id === 'create_character' && (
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
                        border: '1.5px solid var(--accent-highlight)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '12.5px',
                        fontWeight: 800,
                        padding: '8px 14px',
                        cursor: 'pointer',
                        letterSpacing: '1px',
                      }}
                    >
                      {playerCharacters.length === 0 ? '+ CREATE CHARACTER' : '+ NEW CHARACTER'}
                    </button>
                  )}

                  {step.id === 'prepare_character' && (
                    <>
                      {!step.isUnlocked ? (
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            color: '#8f8fa8',
                          }}
                        >
                          Create a character first
                        </span>
                      ) : (
                        <>
                          {!activeCharacter && playerCharacters[0] && (
                            <button
                              type="button"
                              onClick={() => {
                                onClickSfx?.();
                                setViewedCharacterId(playerCharacters[0].id);
                                onNavigate('character-overview');
                              }}
                              style={{
                                background: 'rgba(255, 183, 0, 0.16)',
                                border: '1px solid #ffb700',
                                color: '#ffd27d',
                                fontFamily: 'var(--font-mono)',
                                fontSize: '11.5px',
                                fontWeight: 700,
                                padding: '7px 12px',
                                cursor: 'pointer',
                              }}
                            >
                              SELECT ACTIVE PC
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onClickSfx?.();
                              onNavigate('inventory');
                            }}
                            style={{
                              background: 'rgba(0, 240, 255, 0.12)',
                              border: '1px solid #00f0ff',
                              color: '#00f0ff',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '7px 11px',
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
                              background: 'var(--red-tint-sm)',
                              border: '1px solid var(--red-tint-border-strong)',
                              color: 'var(--accent-label)',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '7px 11px',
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
                              background: 'rgba(255, 255, 255, 0.06)',
                              border: '1px solid rgba(255, 255, 255, 0.25)',
                              color: '#ffffff',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '7px 11px',
                              cursor: 'pointer',
                            }}
                          >
                            WEAPONS
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Quick Knowledge Preview Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '12px',
        }}
      >
        {[
          {
            title: 'Cyberpunk RED Rules',
            desc: 'Learn STAT + SKILL + 1D10 checks, Roles, Combat Turn Order, and Humanity.',
            topic: 'rules-intro' as DatabaseTopicId,
            accent: 'var(--red-neon)',
            btn: 'OPEN RULES',
          },
          {
            title: 'Factions & Power Brokers',
            desc: 'Megacorporations, Street Gangs, Nomad Clans, and Law Enforcement forces.',
            topic: 'factions-corp' as DatabaseTopicId,
            accent: '#ffb700',
            btn: 'VIEW FACTIONS',
          },
          {
            title: 'Night City Lore & Map',
            desc: 'Explore Night City Districts, Time of the Red history, and Interactive Atlas.',
            topic: 'nightcity-districts' as DatabaseTopicId,
            accent: '#00f0ff',
            btn: 'EXPLORE CITY',
          },
        ].map((card) => (
          <div
            key={card.title}
            style={{
              background: 'rgba(10, 10, 16, 0.92)',
              border: '1px solid rgba(255, 255, 255, 0.14)',
              borderTop: `3px solid ${card.accent}`,
              padding: '16px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '10px',
            }}
          >
            <div>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '15px',
                  color: '#ffffff',
                  margin: '0 0 6px 0',
                }}
              >
                {card.title}
              </h3>
              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '14px',
                  color: '#b8b8cb',
                  margin: 0,
                  lineHeight: 1.45,
                }}
              >
                {card.desc}
              </p>
            </div>
            <button
              type="button"
              onClick={() => openDbTopic(card.topic)}
              onMouseEnter={onHover}
              style={{
                alignSelf: 'flex-start',
                background: 'rgba(255, 255, 255, 0.05)',
                border: `1px solid ${card.accent}`,
                color: card.accent,
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                fontWeight: 800,
                padding: '6px 11px',
                cursor: 'pointer',
              }}
            >
              {card.btn} &rarr;
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
