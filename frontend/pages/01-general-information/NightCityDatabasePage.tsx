import React, { useEffect } from 'react';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import {
  DATABASE_TOPICS_META,
  DatabaseTopicId,
} from '../../utils/playerOnboarding';
import { RulesModalContent } from './KnowledgeModals/RulesModalContent';
import { ClassesModalContent } from './KnowledgeModals/ClassesModalContent';
import { CombatModalContent } from './KnowledgeModals/CombatModalContent';
import { LifepathsModalContent } from './KnowledgeModals/LifepathsModalContent';
import { LoreModalContent } from './KnowledgeModals/LoreModalContent';
import {
  CHARACTER_CREATION_METHODS,
  CORE_STATS_GUIDE,
  DIFFICULTY_VALUES_TABLE,
} from './KnowledgeModals/rulesKnowledgeData';
import { FACTION_GANGS, FACTION_MEGACORPS } from '../04-factions/factionsData';

interface NightCityDatabasePageProps {
  onNavigate: (routeId: string) => void;
}

const TOPICS_BY_CATEGORY: Record<
  'rules' | 'factions' | 'nightcity',
  Array<{ id: DatabaseTopicId; label: string }>
> = {
  rules: [
    { id: 'rules-intro', label: 'Introduction to Cyberpunk RED' },
    { id: 'rules-roleplaying', label: 'Roleplaying Guide' },
    { id: 'rules-creation', label: 'Character Creation Guide' },
    { id: 'rules-roles', label: 'Roles & Classes' },
    { id: 'rules-combat', label: 'Combat Rules' },
    { id: 'rules-skills', label: 'Skills & Statistics' },
    { id: 'rules-gear', label: 'Equipment & Gear' },
    { id: 'rules-humanity', label: 'Humanity & Cyberware' },
  ],
  factions: [
    { id: 'factions-corp', label: 'Corporations' },
    { id: 'factions-gang', label: 'Gangs' },
    { id: 'factions-nomads', label: 'Nomads' },
    { id: 'factions-law', label: 'Law Enforcement' },
    { id: 'factions-other', label: 'Other Organizations' },
  ],
  nightcity: [
    { id: 'nightcity-districts', label: 'Districts & Locations' },
    { id: 'nightcity-lore', label: 'History & Lore' },
    { id: 'nightcity-world', label: 'General World Info' },
  ],
};

export const NightCityDatabasePage: React.FC<NightCityDatabasePageProps> = ({
  onNavigate,
}) => {
  const {
    activeCampaign,
    databaseTopic,
    setDatabaseTopic,
    markLearnBasicsVisited,
    setEditingCharacter,
  } = useCampaign();
  const { playClickSfx, playHoverSfx } = useCyberAudio();

  useEffect(() => {
    markLearnBasicsVisited();
  }, [databaseTopic, markLearnBasicsVisited]);

  const currentMeta = DATABASE_TOPICS_META[databaseTopic];
  const activeCategory = currentMeta.category;

  const handleSelectCategory = (cat: 'rules' | 'factions' | 'nightcity') => {
    playClickSfx();
    const firstTopic = TOPICS_BY_CATEGORY[cat][0].id;
    setDatabaseTopic(firstTopic);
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

        <PageTopHeader
          title="NIGHT CITY DATABASE"
          subtitle={`CYBERPUNK RED COMPENDIUM // ${activeCampaign?.name.toUpperCase() || 'ARCHIVES'}`}
          characterName={currentMeta.label.toUpperCase()}
          readOnlyName
          progress={100}
          onHover={playHoverSfx}
        />

        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="night-city-db"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
            {/* Top 3 Primary Database Categories */}
            <div
              style={{
                display: 'flex',
                gap: '8px',
                borderBottom: '1.5px solid var(--red-border)',
                paddingBottom: '4px',
                flexWrap: 'wrap',
              }}
            >
              {[
                { id: 'rules' as const, label: 'CYBERPUNK RED RULES', icon: '📖' },
                { id: 'factions' as const, label: 'FACTIONS & ORGANIZATIONS', icon: '🏢' },
                { id: 'nightcity' as const, label: 'NIGHT CITY', icon: '🌆' },
              ].map((cat) => {
                const isSelected = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleSelectCategory(cat.id)}
                    onMouseEnter={playHoverSfx}
                    style={{
                      padding: '10px 18px',
                      fontFamily: 'var(--font-display)',
                      fontSize: '13.5px',
                      fontWeight: 800,
                      letterSpacing: '1.2px',
                      cursor: 'pointer',
                      color: isSelected ? '#ffffff' : 'var(--red-bright)',
                      background: isSelected
                        ? 'var(--red-neon)'
                        : 'var(--red-tint-sm)',
                      border: `1px solid ${isSelected ? 'var(--accent-highlight)' : 'var(--red-tint-border)'}`,
                      clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                    }}
                  >
                    {cat.icon} {cat.label}
                  </button>
                );
              })}
            </div>

            {/* Sub-Topic Selector Bar */}
            <div
              style={{
                display: 'flex',
                gap: '6px',
                flexWrap: 'wrap',
                background: 'rgba(12, 12, 20, 0.92)',
                border: '1px solid rgba(0, 240, 255, 0.25)',
                padding: '10px',
              }}
            >
              {TOPICS_BY_CATEGORY[activeCategory].map((topic) => {
                const isTopicActive = databaseTopic === topic.id;
                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      setDatabaseTopic(topic.id);
                    }}
                    onMouseEnter={playHoverSfx}
                    style={{
                      background: isTopicActive
                        ? 'rgba(0, 240, 255, 0.16)'
                        : 'rgba(255, 255, 255, 0.03)',
                      border: `1px solid ${
                        isTopicActive ? '#00f0ff' : 'rgba(255, 255, 255, 0.16)'
                      }`,
                      color: isTopicActive ? '#ffffff' : '#b8b8cb',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      fontWeight: isTopicActive ? 800 : 500,
                      padding: '6px 11px',
                      cursor: 'pointer',
                    }}
                  >
                    {topic.label}
                  </button>
                );
              })}
            </div>

            {/* Topic Body Content */}
            <div
              style={{
                background: 'rgba(10, 10, 16, 0.94)',
                border: '1.5px solid var(--red-tint-strong)',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              {databaseTopic === 'rules-intro' && <RulesModalContent />}

              {databaseTopic === 'rules-roleplaying' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div
                    style={{
                      background: 'var(--red-tint-sm)',
                      borderLeft: '4px solid var(--red-neon)',
                      padding: '16px 20px',
                    }}
                  >
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#00f0ff', letterSpacing: '1.5px' }}>
                      ATTITUDE &amp; STYLE OVER SUBSTANCE
                    </span>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: '4px 0 8px 0' }}>
                      ROLEPLAYING IN THE DARK FUTURE
                    </h2>
                    <p style={{ fontFamily: 'var(--font-body)', fontSize: '15.5px', color: '#d8d8ec', lineHeight: 1.6, margin: 0 }}>
                      In Cyberpunk RED, survival depends on Reputation, personal Lifepath ties, and how you handle pressure when a gig goes sideways. Embrace risk, keep your crew&apos;s trust, and remember: Fixers remember who delivers and who folds.
                    </p>
                  </div>
                  <LifepathsModalContent />
                </div>
              )}

              {databaseTopic === 'rules-creation' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                      CHARACTER CREATION METHODS
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        playClickSfx();
                        setEditingCharacter(null);
                        onNavigate('character-creator');
                      }}
                      style={{
                        background: 'var(--red-neon)',
                        border: '1px solid var(--accent-highlight)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-display)',
                        fontSize: '12.5px',
                        fontWeight: 800,
                        padding: '8px 16px',
                        cursor: 'pointer',
                      }}
                    >
                      OPEN CHARACTER CREATOR &rarr;
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '12px' }}>
                    {CHARACTER_CREATION_METHODS.map((m) => (
                      <div key={m.name} style={{ background: 'rgba(15, 15, 24, 0.9)', border: '1px solid var(--red-tint-border)', padding: '14px' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff' }}>{m.type}</span>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#ffffff', margin: '4px 0 6px 0' }}>{m.name}</h3>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: '#d0d0e4', lineHeight: 1.5, margin: 0 }}>{m.summary}</p>
                        <div style={{ marginTop: '8px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00ff88' }}>✓ {m.pros}</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {databaseTopic === 'rules-roles' && (
                <ClassesModalContent
                  onSelectRoleInCreator={() => {
                    setEditingCharacter(null);
                    onNavigate('character-creator');
                  }}
                />
              )}

              {databaseTopic === 'rules-combat' && <CombatModalContent />}

              {databaseTopic === 'rules-skills' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                    CORE STATS, SKILLS &amp; DIFFICULTY VALUES
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '10px' }}>
                    {CORE_STATS_GUIDE.map((s) => (
                      <div key={s.stat} style={{ background: 'rgba(14, 15, 24, 0.92)', border: '1px solid var(--red-tint-strong)', padding: '12px' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 800, color: '#00f0ff' }}>
                          {s.stat} ({s.fullName})
                        </div>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14px', color: '#d0d0e4', margin: '6px 0' }}>{s.description}</p>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)' }}>
                          Key Skills: {s.usedFor}
                        </div>
                      </div>
                    ))}
                  </div>

                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: 'var(--red-bright)', margin: '4px 0 0 0' }}>
                    DIFFICULTY VALUE (DV) REFERENCE
                  </h3>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                    {DIFFICULTY_VALUES_TABLE.map((d) => (
                      <div key={d.dv} style={{ background: 'rgba(10, 10, 18, 0.9)', border: '1px solid rgba(0, 240, 255, 0.25)', padding: '10px 12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                          <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--red-neon)' }}>DV {d.dv}</strong>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff' }}>{d.label}</span>
                        </div>
                        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#d0d0e4' }}>{d.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {databaseTopic === 'rules-gear' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                      EQUIPMENT, ARMOR &amp; WEAPONRY
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('marketplace')}
                      style={{
                        background: 'rgba(0, 240, 255, 0.14)',
                        border: '1px solid #00f0ff',
                        color: '#00f0ff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12px',
                        fontWeight: 800,
                        padding: '7px 14px',
                        cursor: 'pointer',
                      }}
                    >
                      BROWSE 24 HOUR MARKET &rarr;
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' }}>
                    {[
                      { title: 'Armor & Stopping Power (SP)', body: 'Armor reduces incoming damage by its SP. Whenever damage penetrates your armor, SP ablates by 1 point. Multiple armors do not stack — only the highest SP in a location applies.' },
                      { title: 'Weapons & Rate of Fire (ROF)', body: 'Light/Medium Pistols & Melee typically fire at ROF 2 (two attacks per Action), while Heavy Pistols, Rifles, and Shotguns hit harder at ROF 1.' },
                      { title: 'Everyday Survival Gear', body: 'Every Edgerunner relies on an Agent AI smartphone, Cryopump/Medtech supplies, grappling guns, and tech tools bought with Eurodollars (eb).' },
                    ].map((card) => (
                      <div key={card.title} style={{ background: 'rgba(14, 15, 24, 0.92)', border: '1px solid var(--red-tint-strong)', padding: '14px' }}>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: '#ffb700', margin: '0 0 6px 0' }}>{card.title}</h3>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#d0d0e4', lineHeight: 1.5, margin: 0 }}>{card.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {databaseTopic === 'rules-humanity' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                    HUMANITY &amp; CYBERWARE ARCHITECTURE
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' }}>
                    <div style={{ background: 'var(--red-tint-sm)', border: '1px solid var(--red-tint-border)', padding: '14px' }}>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15.5px', color: 'var(--red-bright)', margin: '0 0 6px 0' }}>
                        MAX HUMANITY &amp; EMPATHY LOSS
                      </h3>
                      <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#d8d8ec', lineHeight: 1.5, margin: 0 }}>
                        Maximum Humanity equals EMP × 10. Every installed piece of cyberware reduces current Humanity by its Humanity Loss (HL) and reduces your Maximum Humanity cap permanently (2 per Cyberware, 4 per Borgware). Every 10 points of Humanity lost lowers your effective EMP by 1.
                      </p>
                    </div>
                    <div style={{ background: 'rgba(0, 240, 255, 0.08)', border: '1px solid rgba(0, 240, 255, 0.4)', padding: '14px' }}>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15.5px', color: '#00f0ff', margin: '0 0 6px 0' }}>
                        FOUNDATIONAL BASES &amp; SLOTS
                      </h3>
                      <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#d8d8ec', lineHeight: 1.5, margin: 0 }}>
                        Option cyberware mounts inside Foundational platforms: Neural Link (5 slots), Cyberaudio Suite (3 slots), Cybereyes (3 slots each), Cyberarms (4 slots each), and Cyberlegs (3 slots each).
                      </p>
                    </div>
                    <div style={{ background: 'rgba(255, 183, 0, 0.08)', border: '1px solid rgba(255, 183, 0, 0.4)', padding: '14px' }}>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15.5px', color: '#ffb700', margin: '0 0 6px 0' }}>
                        CYBERPSYCHOSIS THRESHOLD
                      </h3>
                      <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#d8d8ec', lineHeight: 1.5, margin: 0 }}>
                        At 0 Humanity or EMP 0, an operative enters full Cyberpsychosis. Seek Therapy from a Medtech or uninstall non-essential chrome at a Ripperdoc clinic!
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {databaseTopic === 'factions-corp' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                      MEGACORPORATIONS ({FACTION_MEGACORPS.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('factions')}
                      style={{
                        background: 'rgba(0, 240, 255, 0.14)',
                        border: '1px solid #00f0ff',
                        color: '#00f0ff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        padding: '6px 12px',
                        cursor: 'pointer',
                      }}
                    >
                      OPEN FULL FACTIONS ARCHIVE &rarr;
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: '10px' }}>
                    {FACTION_MEGACORPS.map((corp) => (
                      <div key={corp.id} style={{ background: 'rgba(14, 15, 24, 0.92)', border: '1px solid var(--red-tint-border)', padding: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: '#ffffff' }}>{corp.name}</strong>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ffb700' }}>{corp.threatLevel}</span>
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff', marginTop: '3px' }}>{corp.alias}</div>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#c8c8dc', margin: '6px 0 0 0', lineHeight: 1.4 }}>{corp.overview}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {databaseTopic === 'factions-gang' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                      NIGHT CITY STREET GANGS ({FACTION_GANGS.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('factions')}
                      style={{
                        background: 'rgba(0, 240, 255, 0.14)',
                        border: '1px solid #00f0ff',
                        color: '#00f0ff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        padding: '6px 12px',
                        cursor: 'pointer',
                      }}
                    >
                      OPEN FULL FACTIONS ARCHIVE &rarr;
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 260px), 1fr))', gap: '10px' }}>
                    {FACTION_GANGS.map((gang) => (
                      <div key={gang.id} style={{ background: 'rgba(14, 15, 24, 0.92)', border: '1px solid var(--red-tint-border)', padding: '12px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: '#ffffff' }}>{gang.name}</strong>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--accent-label)' }}>{gang.threatLevel}</span>
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff', marginTop: '3px' }}>{gang.territory}</div>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#c8c8dc', margin: '6px 0 0 0', lineHeight: 1.4 }}>{gang.overview}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {databaseTopic === 'factions-nomads' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                    NOMAD NATIONS &amp; BADLANDS CLANS
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' }}>
                    {[
                      { name: 'Aldecaldos', area: 'Badlands & Cargo Routes', desc: 'Honorable family nation renowned for smuggling critical medical cargo and building the Post-War supply web.' },
                      { name: 'Raffen Shiv (Wraiths)', area: 'Eastern Badlands & Highways', desc: 'Outcast marauders exiled from Nomad Nations who raid corporate convoys and isolated settlements.' },
                      { name: 'Snake Nation & Blood Nation', area: 'Continental Transport Corridors', desc: 'Mobile logistics powerhouses maintaining Night City’s overland trade during the Time of the Red.' },
                    ].map((n) => (
                      <div key={n.name} style={{ background: 'rgba(14, 15, 24, 0.92)', border: '1px solid rgba(255, 183, 0, 0.35)', padding: '14px' }}>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#ffb700', margin: '0 0 4px 0' }}>{n.name}</h3>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff', marginBottom: '6px' }}>{n.area}</div>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#d0d0e4', lineHeight: 1.5, margin: 0 }}>{n.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {databaseTopic === 'factions-law' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                    LAW ENFORCEMENT &amp; SECURITY FORCES
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' }}>
                    {[
                      { name: 'NCPD (Night City Police Dept.)', desc: 'Underfunded municipal force stretched thin across Corporate Center and Watson, supplemented by private security contracts.' },
                      { name: 'MAX-TAC (Psycho Squad)', desc: 'Heavily augmented elite tactical response unit deployed strictly when full-conversion cyberpsychos tear through city blocks.' },
                      { name: 'NetWatch', desc: 'Global cyber-policing organization guarding humanity behind the Blackwall against rogue Artificial Intelligences from the Old NET.' },
                    ].map((l) => (
                      <div key={l.name} style={{ background: 'rgba(14, 15, 24, 0.92)', border: '1px solid rgba(0, 240, 255, 0.35)', padding: '14px' }}>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#00f0ff', margin: '0 0 6px 0' }}>{l.name}</h3>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#d0d0e4', lineHeight: 1.5, margin: 0 }}>{l.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {databaseTopic === 'factions-other' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                    KEY ORGANIZATIONS &amp; FIXER NETWORKS
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' }}>
                    {[
                      { name: 'Trauma Team International', desc: 'Armed combat paramedics deploying AV-4 extraction gunships within minutes for Gold & Platinum policyholders.' },
                      { name: 'Danger Gal', desc: 'Michiko Sanderson’s high-end detective & private security agency operating across Night City from corporate high-rises to street alleys.' },
                      { name: 'Fixer Night Markets', desc: 'Popup black markets appearing across cargo lots and bombed plazas where rare weapons and high-grade cyberware trade hands.' },
                    ].map((o) => (
                      <div key={o.name} style={{ background: 'rgba(14, 15, 24, 0.92)', border: '1px solid var(--red-tint-border)', padding: '14px' }}>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: 'var(--red-bright)', margin: '0 0 6px 0' }}>{o.name}</h3>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#d0d0e4', lineHeight: 1.5, margin: 0 }}>{o.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {databaseTopic === 'nightcity-districts' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                      NIGHT CITY DISTRICTS &amp; SECTORS
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('map')}
                      style={{
                        background: 'rgba(0, 240, 255, 0.14)',
                        border: '1px solid #00f0ff',
                        color: '#00f0ff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '12px',
                        fontWeight: 800,
                        padding: '8px 14px',
                        cursor: 'pointer',
                      }}
                    >
                      🗺 OPEN INTERACTIVE TACTICAL MAP &rarr;
                    </button>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(235px, 1fr))', gap: '10px' }}>
                    {[
                      { name: 'Watson Development', threat: 'Moderate–High', desc: 'Rebuild-zone megabuildings, Kabuki markets, and NCPD precincts rebuilt on former corporate docks.' },
                      { name: 'City Center & Executive Zone', threat: 'Corporate Controlled', desc: 'Heavily patrolled glass towers rising out of the Hot Zone ruins around Night City University & Corpo Plaza.' },
                      { name: 'Westbrook & Japantown', threat: 'Moderate', desc: 'Neon nightlife, Tyger Claws turf, high-end cyber-clinics, and luxury enclaves.' },
                      { name: 'Heywood', threat: 'High', desc: 'Industrial blocks, dense apartments, and Valentinos strongholds guarding South Night City.' },
                      { name: 'Santo Domingo', threat: 'High', desc: 'Power plants, factories, cargo yards, and 6th Street vigilante patrols.' },
                      { name: 'Old Combat Zone & Pacifica', threat: 'Extreme', desc: 'Zero NCPD response, abandoned resorts, Voodoo Boys net-fortresses, and constant turf war.' },
                    ].map((d) => (
                      <div key={d.name} style={{ background: 'rgba(14, 15, 24, 0.92)', border: '1px solid rgba(0, 240, 255, 0.25)', padding: '13px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                          <strong style={{ fontFamily: 'var(--font-display)', fontSize: '14.5px', color: '#ffffff' }}>{d.name}</strong>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#ffb700' }}>{d.threat}</span>
                        </div>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: '#c8c8dc', margin: '6px 0 0 0', lineHeight: 1.4 }}>{d.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {databaseTopic === 'nightcity-lore' && <LoreModalContent />}

              {databaseTopic === 'nightcity-world' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0 }}>
                    LIFE IN THE TIME OF THE RED (2045–2077)
                  </h2>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '12px' }}>
                    {[
                      { title: 'Economy & Eurodollars (eb)', body: 'Traditional global trade fractured after the 4th Corporate War. Local CitiNets, Nomad convoys, and Fixer Night Markets keep ammo, cyberware, and fresh food flowing for Eurobucks.' },
                      { title: 'Housing, Kibble & Lifestyle', body: 'Edgerunners pay monthly rent—from cramped Cargo Containers in Combat Zones (1,000 eb/mo) to Luxury Suites (5,000+ eb/mo)—and pick monthly Lifestyle quality.' },
                      { title: 'The DataKrash & CitiNet', body: 'Rache Bartmoss’s R.A.B.I.D.S. shattered the global Old NET. Modern Netrunners use localized Architecture nodes with Neural Links and Virtuality goggles at short physical range.' },
                    ].map((w) => (
                      <div key={w.title} style={{ background: 'rgba(14, 15, 24, 0.92)', border: '1px solid var(--red-tint-border)', padding: '14px' }}>
                        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15.5px', color: 'var(--red-bright)', margin: '0 0 6px 0' }}>{w.title}</h3>
                        <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: '#d0d0e4', lineHeight: 1.5, margin: 0 }}>{w.body}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
};
