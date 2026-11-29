import React, { useState } from 'react';
import { CyberCorner } from '../../components/atoms/CyberCorner/CyberCorner';
import { CyberSidebar } from '../../components/molecules/CyberSidebar/CyberSidebar';
import { PageTopHeader } from '../../components/molecules/PageTopHeader/PageTopHeader';
import { FactionLogo } from '../../components/atoms/FactionLogo/FactionLogo';
import { FACTION_MEGACORPS, FACTION_GANGS } from '../../data/factionsData';
import { FactionCategory, FactionEntry, ThreatLevel } from '../../types/factions';
import { useCyberAudio } from '../../hooks/useCyberAudio';

interface FactionsPageProps {
  onNavigate: (routeId: string) => void;
}

export const FactionsPage: React.FC<FactionsPageProps> = ({ onNavigate }) => {
  const { playClickSfx, playHoverSfx } = useCyberAudio();

  const [activeTab, setActiveTab] = useState<FactionCategory>('megacorp');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [threatFilter, setThreatFilter] = useState<string>('all');
  const [selectedFactionId, setSelectedFactionId] = useState<string>('arasaka');

  // Choose list by tab
  const currentList = activeTab === 'megacorp' ? FACTION_MEGACORPS : FACTION_GANGS;

  // Filtered factions
  const filteredFactions = currentList.filter(f => {
    const matchesSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          f.alias.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          f.territory.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          f.specialties.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesThreat = threatFilter === 'all' || f.threatLevel.toLowerCase() === threatFilter.toLowerCase();
    return matchesSearch && matchesThreat;
  });

  const selectedFaction: FactionEntry = currentList.find(f => f.id === selectedFactionId) || filteredFactions[0] || currentList[0];

  const handleTabChange = (tab: FactionCategory) => {
    playClickSfx();
    setActiveTab(tab);
    // Switch to first item in that tab
    if (tab === 'megacorp') {
      setSelectedFactionId('arasaka');
    } else {
      setSelectedFactionId('maelstrom');
    }
  };

  const getThreatBadgeStyle = (level: ThreatLevel) => {
    switch (level) {
      case 'Extreme':
        return { bg: 'rgba(255, 0, 60, 0.2)', border: '#ff003c', color: '#ff3366' };
      case 'Very High':
        return { bg: 'rgba(255, 120, 0, 0.2)', border: '#ff7700', color: '#ff9900' };
      case 'High':
        return { bg: 'rgba(255, 183, 0, 0.2)', border: '#ffb700', color: '#ffcc00' };
      case 'Moderate':
        return { bg: 'rgba(0, 240, 255, 0.2)', border: '#00f0ff', color: '#00f0ff' };
      default:
        return { bg: 'rgba(0, 204, 85, 0.2)', border: '#00cc55', color: '#00ff66' };
    }
  };

  return (
    <div style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.95)',
          boxShadow: '0 0 25px rgba(255, 0, 60, 0.15), inset 0 0 35px rgba(255, 0, 60, 0.04)',
          padding: '16px 22px 14px 22px'
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Top Header */}
        <PageTopHeader
          title="FACTIONS ARCHIVE"
          subtitle="MEGACORPORATE HEGEMONS // STREET GANG WARLORDS"
          characterName="Raven Cruz"
          progress={83}
          onHover={playHoverSfx}
        />

        {/* Main 2-Column Grid: Left Navigation + Center Content */}
        <main style={{ display: 'grid', gridTemplateColumns: '310px 1fr', gap: '20px' }}>
          {/* Left Sidebar */}
          <CyberSidebar
            activeId="factions"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          {/* Right Workstation */}
          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {/* Top 2 Primary Tabs: MEGACORPS & GANGS */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                borderBottom: '1.5px solid var(--red-border)',
                paddingBottom: '2px'
              }}
            >
              {[
                { id: 'megacorp' as FactionCategory, label: 'MEGACORPS', icon: '🏢', count: FACTION_MEGACORPS.length },
                { id: 'gang' as FactionCategory, label: 'GANGS', icon: '☠', count: FACTION_GANGS.length }
              ].map(tab => {
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabChange(tab.id)}
                    onMouseEnter={playHoverSfx}
                    style={{
                      padding: '12px 28px',
                      fontFamily: 'var(--font-display)',
                      fontSize: '15px',
                      fontWeight: 800,
                      letterSpacing: '1.5px',
                      cursor: 'pointer',
                      textTransform: 'uppercase',
                      color: isActive ? '#ffffff' : 'var(--red-bright)',
                      background: isActive
                        ? 'var(--red-neon)'
                        : 'linear-gradient(180deg, rgba(255, 0, 60, 0.08) 0%, rgba(10, 10, 15, 0.95) 100%)',
                      border: '1px solid ' + (isActive ? '#ff3366' : 'rgba(216, 17, 36, 0.4)'),
                      borderBottom: 'none',
                      clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
                      boxShadow: isActive ? '0 0 16px rgba(255, 0, 60, 0.65)' : 'none',
                      transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
                      outline: 'none',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px'
                    }}
                  >
                    <span>{tab.icon}</span>
                    <span>{tab.label}</span>
                    <span
                      style={{
                        background: isActive ? '#ffffff' : 'rgba(255, 0, 60, 0.2)',
                        color: isActive ? '#ff003c' : 'var(--red-bright)',
                        fontSize: '11px',
                        padding: '1px 6px',
                        borderRadius: '2px',
                        fontWeight: 800,
                        marginLeft: '4px'
                      }}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Search & Filter Toolbar */}
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder={`Search ${activeTab === 'megacorp' ? 'megacorporations' : 'gangs'}, territories, specialties...`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{
                  flex: 1,
                  minWidth: '220px',
                  background: '#07070b',
                  border: '1px solid rgba(255, 0, 60, 0.4)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  padding: '7px 12px',
                  borderRadius: '2px',
                  outline: 'none'
                }}
              />
              <select
                value={threatFilter}
                onChange={(e) => setThreatFilter(e.target.value)}
                style={{
                  background: '#07070b',
                  border: '1px solid rgba(255, 0, 60, 0.4)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  padding: '7px 10px',
                  borderRadius: '2px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="all">All Threat Levels</option>
                <option value="extreme">Extreme</option>
                <option value="very high">Very High</option>
                <option value="high">High</option>
                <option value="moderate">Moderate</option>
              </select>
            </div>

            {/* Split View: Faction Cards Grid (Left) + Tactical Dossier (Right) */}
            <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1.35fr', gap: '16px' }}>
              {/* Left Column: Faction Cards List */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  maxHeight: '750px',
                  overflowY: 'auto',
                  paddingRight: '6px'
                }}
              >
                {filteredFactions.map(faction => {
                  const isSelected = selectedFactionId === faction.id;
                  const threatBadge = getThreatBadgeStyle(faction.threatLevel);
                  return (
                    <div
                      key={faction.id}
                      onClick={() => {
                        playClickSfx();
                        setSelectedFactionId(faction.id);
                      }}
                      onMouseEnter={playHoverSfx}
                      style={{
                        background: isSelected ? 'rgba(255, 0, 60, 0.2)' : 'rgba(10, 10, 16, 0.85)',
                        border: '1.5px solid ' + (isSelected ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.25)'),
                        padding: '12px 14px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '8px',
                        cursor: 'pointer',
                        clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
                        boxShadow: isSelected ? '0 0 15px rgba(255, 0, 60, 0.45)' : 'none',
                        transition: 'all 0.15s ease'
                      }}
                    >
                      {/* Top Header: Logo + Name + Threat Badge */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <FactionLogo id={faction.id} size={36} color={faction.accentColor} />
                          <div>
                            <h3
                              style={{
                                fontFamily: 'var(--font-display)',
                                fontSize: '15px',
                                fontWeight: 800,
                                color: '#ffffff',
                                letterSpacing: '1px',
                                margin: 0
                              }}
                            >
                              {faction.name}
                            </h3>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255, 255, 255, 0.6)' }}>
                              {faction.alias}
                            </span>
                          </div>
                        </div>

                        {/* Threat Level Badge */}
                        <span
                          style={{
                            background: threatBadge.bg,
                            border: `1px solid ${threatBadge.border}`,
                            color: threatBadge.color,
                            fontFamily: 'var(--font-mono)',
                            fontSize: '10.5px',
                            fontWeight: 800,
                            padding: '2px 8px',
                            letterSpacing: '0.8px',
                            borderRadius: '2px',
                            whiteSpace: 'nowrap'
                          }}
                        >
                          THREAT: {faction.threatLevel.toUpperCase()}
                        </span>
                      </div>

                      {/* Creed */}
                      <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: 'var(--red-bright)', margin: 0, fontStyle: 'italic' }}>
                        "{faction.creed}"
                      </p>

                      {/* Territory & HQ */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>
                        <div>
                          <span style={{ color: 'rgba(255,255,255,0.5)' }}>TERRITORY: </span>
                          <span style={{ color: '#ffffff' }}>{faction.territory}</span>
                        </div>
                      </div>

                      {/* Specialties Tags */}
                      <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap', marginTop: '2px' }}>
                        {faction.specialties.slice(0, 3).map((spec, i) => (
                          <span
                            key={i}
                            style={{
                              background: 'rgba(255, 0, 60, 0.08)',
                              border: '1px solid rgba(255, 0, 60, 0.3)',
                              color: '#ffffff',
                              fontFamily: 'var(--font-mono)',
                              fontSize: '10px',
                              padding: '2px 6px'
                            }}
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Column: Full Detailed Tactical Dossier */}
              {selectedFaction && (
                <div
                  style={{
                    background: 'rgba(10, 10, 16, 0.95)',
                    border: '1.5px solid var(--red-border)',
                    padding: '20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '14px',
                    maxHeight: '750px',
                    overflowY: 'auto',
                    position: 'relative',
                    boxShadow: '0 0 20px rgba(255, 0, 60, 0.25)',
                    clipPath: 'polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 0 100%)'
                  }}
                >
                  {/* Dossier Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', borderBottom: '1px solid rgba(255, 0, 60, 0.35)', paddingBottom: '14px' }}>
                    <div style={{ padding: '8px', background: '#050508', border: '1.5px solid ' + selectedFaction.accentColor, boxShadow: `0 0 15px ${selectedFaction.accentColor}40` }}>
                      <FactionLogo id={selectedFaction.id} size={54} color={selectedFaction.accentColor} />
                    </div>
                    <div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff', letterSpacing: '1.5px' }}>
                        INTELLIGENCE ARCHIVE // {selectedFaction.type === 'megacorp' ? 'MEGACORPORATION' : 'NIGHT CITY GANG'}
                      </span>
                      <h2
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '24px',
                          fontWeight: 900,
                          color: '#ffffff',
                          letterSpacing: '1.5px',
                          margin: '2px 0 0 0',
                          textShadow: '0 0 10px rgba(255, 0, 60, 0.5)'
                        }}
                      >
                        {selectedFaction.name}
                      </h2>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)' }}>
                        {selectedFaction.alias}
                      </span>
                    </div>
                  </div>

                  {/* Telemetry Strip */}
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(2, 1fr)',
                      gap: '8px',
                      background: 'rgba(5, 5, 8, 0.7)',
                      padding: '10px 12px',
                      border: '1px solid rgba(255, 0, 60, 0.25)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px'
                    }}
                  >
                    <div>
                      <span style={{ color: 'var(--red-bright)' }}>THREAT RATING: </span>
                      <strong style={{ color: getThreatBadgeStyle(selectedFaction.threatLevel).color }}>
                        {selectedFaction.threatLevel.toUpperCase()}
                      </strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--red-bright)' }}>INFLUENCE: </span>
                      <strong style={{ color: '#ffffff' }}>{selectedFaction.influenceLevel}</strong>
                    </div>
                    <div>
                      <span style={{ color: 'var(--red-bright)' }}>PRIMARY TURF: </span>
                      <span style={{ color: '#ffffff' }}>{selectedFaction.territory}</span>
                    </div>
                    <div>
                      <span style={{ color: 'var(--red-bright)' }}>HQ / BASE: </span>
                      <span style={{ color: '#ffffff' }}>{selectedFaction.headquarters}</span>
                    </div>
                  </div>

                  {/* Creed */}
                  <div style={{ background: 'rgba(255, 0, 60, 0.08)', borderLeft: '3px solid var(--red-neon)', padding: '8px 12px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(255,255,255,0.5)', letterSpacing: '1px', display: 'block' }}>
                      ORGANIZATIONAL DOCTRINE / MOTTO
                    </span>
                    <span style={{ fontFamily: 'var(--font-display)', fontSize: '13.5px', color: '#ffffff', fontWeight: 700 }}>
                      "{selectedFaction.creed}"
                    </span>
                  </div>

                  {/* Leadership & Personnel */}
                  <div>
                    <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '12.5px', color: 'var(--red-bright)', letterSpacing: '1px', margin: '0 0 6px 0' }}>
                      KEY LEADERSHIP & COMMANDERS
                    </h4>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {selectedFaction.leaders.map((ldr, i) => (
                        <span
                          key={i}
                          style={{
                            background: '#09090e',
                            border: '1px solid rgba(255, 0, 60, 0.35)',
                            color: '#ffffff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            fontWeight: 700,
                            padding: '4px 8px'
                          }}
                        >
                          👤 {ldr}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Overview */}
                  <div>
                    <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '12.5px', color: 'var(--red-bright)', letterSpacing: '1px', margin: '0 0 4px 0' }}>
                      OPERATIONAL OVERVIEW
                    </h4>
                    <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: '1.6', color: 'rgba(255, 255, 255, 0.85)', margin: 0 }}>
                      {selectedFaction.overview}
                    </p>
                  </div>

                  {/* Historical Context */}
                  <div>
                    <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '12.5px', color: 'var(--red-bright)', letterSpacing: '1px', margin: '0 0 4px 0' }}>
                      HISTORICAL BACKGROUND & WAR TRAJECTORY
                    </h4>
                    <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: '1.6', color: 'rgba(255, 255, 255, 0.85)', margin: 0 }}>
                      {selectedFaction.history}
                    </p>
                  </div>

                  {/* Tactical Combat Profile */}
                  <div style={{ background: 'rgba(5, 5, 8, 0.7)', padding: '10px 12px', border: '1px solid rgba(255, 0, 60, 0.25)' }}>
                    <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '12.5px', color: '#00f0ff', letterSpacing: '1px', margin: '0 0 4px 0' }}>
                      TACTICAL COMBAT PROFILE
                    </h4>
                    <p style={{ fontFamily: 'var(--font-body)', fontSize: '12.5px', lineHeight: '1.5', color: 'rgba(255, 255, 255, 0.85)', margin: 0 }}>
                      {selectedFaction.tacticalProfile}
                    </p>
                  </div>

                  {/* Signature Gear & Cyberware */}
                  <div>
                    <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '12.5px', color: 'var(--red-bright)', letterSpacing: '1px', margin: '0 0 6px 0' }}>
                      SIGNATURE GEAR & TECH SPECIALTIES
                    </h4>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {selectedFaction.signatureGear.map((gear, i) => (
                        <span
                          key={i}
                          style={{
                            background: 'rgba(0, 240, 255, 0.08)',
                            border: '1px solid rgba(0, 240, 255, 0.35)',
                            color: '#00f0ff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            padding: '3px 8px'
                          }}
                        >
                          ⚡ {gear}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Relations: Allies & Enemies */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div style={{ background: 'rgba(0, 204, 85, 0.08)', border: '1px solid rgba(0, 204, 85, 0.3)', padding: '8px 10px' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '11px', color: '#00ff66', fontWeight: 800, letterSpacing: '1px', display: 'block', marginBottom: '4px' }}>
                        ALLIES & SYMPATHIZERS
                      </span>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255,255,255,0.85)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        {selectedFaction.allies.map((al, i) => (
                          <div key={i}>✓ {al}</div>
                        ))}
                      </div>
                    </div>

                    <div style={{ background: 'rgba(255, 0, 60, 0.08)', border: '1px solid rgba(255, 0, 60, 0.3)', padding: '8px 10px' }}>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '11px', color: 'var(--red-neon)', fontWeight: 800, letterSpacing: '1px', display: 'block', marginBottom: '4px' }}>
                        ENEMIES & RIVALS
                      </span>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255,255,255,0.85)', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        {selectedFaction.enemies.map((en, i) => (
                          <div key={i}>✕ {en}</div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Edgerunner Survival Advisory */}
                  <div
                    style={{
                      background: 'rgba(255, 183, 0, 0.1)',
                      border: '1.5px solid #ffb700',
                      padding: '10px 14px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      marginTop: '4px'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ color: '#ffb700', fontSize: '13px' }}>⚠️</span>
                      <span style={{ fontFamily: 'var(--font-display)', fontSize: '11.5px', color: '#ffb700', fontWeight: 800, letterSpacing: '1px' }}>
                        EDGERUNNER SURVIVAL ADVISORY
                      </span>
                    </div>
                    <p style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: 'rgba(255, 255, 255, 0.9)', margin: 0, lineHeight: '1.4' }}>
                      {selectedFaction.edgerunnerAdvisory}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        </main>

        {/* Footer */}
        <footer
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingTop: '12px',
            marginTop: '16px',
            borderTop: '1px solid var(--red-border)',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            letterSpacing: '2px',
            color: 'var(--red-bright)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>CYBERPUNK RED</span>
            <span>//</span>
            <span>FACTIONS INTELLIGENCE ARCHIVE</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontWeight: 700, color: '#ffffff' }}>! NIGHT CITY</span>
          </div>
        </footer>
      </div>
    </div>
  );
};
