import React, { useState } from 'react';
import { CYBERPUNK_HISTORICAL_ERAS } from './loreKnowledgeData';

export const LoreModalContent: React.FC = () => {
  const [selectedEraId, setSelectedEraId] = useState<string>('fall-of-the-towers');

  const currentEra = CYBERPUNK_HISTORICAL_ERAS.find(e => e.id === selectedEraId) || CYBERPUNK_HISTORICAL_ERAS[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', fontFamily: 'var(--font-body)', color: '#ffffff' }}>
      {/* Era Navigation Pills */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid var(--red-tint-border)',
          paddingBottom: '10px',
          overflowX: 'auto'
        }}
      >
        {CYBERPUNK_HISTORICAL_ERAS.map((era) => {
          const isSelected = era.id === selectedEraId;
          return (
            <button
              key={era.id}
              type="button"
              onClick={() => setSelectedEraId(era.id)}
              style={{
                background: isSelected ? 'var(--red-neon)' : 'var(--red-tint-sm)',
                border: '1.5px solid ' + (isSelected ? 'var(--accent-highlight)' : 'var(--red-tint-border)'),
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '15px',
                fontWeight: 800,
                padding: '10px 18px',
                cursor: 'pointer',
                clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)',
                boxShadow: isSelected ? '0 0 12px var(--red-tint-border-strong)' : 'none',
                whiteSpace: 'nowrap'
              }}
            >
              {era.title.split('(')[0].trim()}
            </button>
          );
        })}
      </div>

      {/* Main Era Banner */}
      <div
        style={{
          background: 'linear-gradient(90deg, var(--red-tint-md) 0%, rgba(12, 12, 20, 0.95) 100%)',
          borderLeft: '5px solid var(--red-neon)',
          borderRight: '1px solid var(--red-tint-strong)',
          padding: '20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#00f0ff', letterSpacing: '1.5px' }}>
            HISTORICAL TIMELINE // {currentEra.period}
          </span>
          <span style={{ background: 'var(--red-neon)', color: '#fff', fontFamily: 'var(--font-mono)', fontSize: '12px', fontWeight: 800, padding: '3px 10px' }}>
            CRITICAL CANON
          </span>
        </div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', fontWeight: 900, color: '#ffffff', letterSpacing: '1.5px', margin: 0 }}>
          {currentEra.title}
        </h2>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', color: 'var(--red-bright)' }}>
          {currentEra.subtitle}
        </span>
        <p style={{ fontFamily: 'var(--font-body)', fontSize: '16px', color: 'rgba(255, 255, 255, 0.92)', lineHeight: '1.6', margin: '8px 0 0 0' }}>
          {currentEra.summary}
        </p>
      </div>

      {/* Key Events Chronology */}
      <div style={{ background: 'rgba(10, 10, 16, 0.95)', border: '1px solid var(--red-border)', padding: '18px 20px' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16.5px', color: 'var(--red-bright)', letterSpacing: '1px', margin: '0 0 12px 0' }}>
          CHRONOLOGY OF CRITICAL EVENTS
        </h3>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {currentEra.keyEvents.map((evt, idx) => (
            <div key={idx} style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
              <span style={{ color: 'var(--red-neon)', fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '15px' }}>0{idx + 1}.</span>
              <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '15.5px', lineHeight: '1.55', color: 'rgba(255,255,255,0.9)' }}>
                {evt}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Key Figures & Major Factions */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '14px' }}>
        {/* Key Figures */}
        <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid var(--red-tint-strong)', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <span style={{ color: '#00f0ff', fontSize: '17px' }}>👤</span>
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: '#00f0ff', letterSpacing: '1px', margin: 0 }}>
              KEY FIGURES INVOLVED
            </h4>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {currentEra.keyFigures.map((fig, i) => (
              <div key={i} style={{ background: 'rgba(5, 5, 8, 0.7)', padding: '8px 12px', borderLeft: '2px solid #00f0ff', fontFamily: 'var(--font-mono)', fontSize: '14.5px', color: 'rgba(255,255,255,0.9)' }}>
                {fig}
              </div>
            ))}
          </div>
        </div>

        {/* Major Factions */}
        <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid var(--red-tint-strong)', padding: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <span style={{ color: 'var(--red-neon)', fontSize: '17px' }}>🏢</span>
            <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: 'var(--red-neon)', letterSpacing: '1px', margin: 0 }}>
              MAJOR FACTIONS OF THE ERA
            </h4>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {currentEra.majorFactions.map((fac, i) => (
              <div key={i} style={{ background: 'rgba(5, 5, 8, 0.7)', padding: '8px 12px', borderLeft: '2px solid var(--red-neon)', fontFamily: 'var(--font-mono)', fontSize: '14.5px', color: 'rgba(255,255,255,0.9)' }}>
                {fac}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Impact on Night City */}
      <div style={{ background: 'rgba(255, 183, 0, 0.08)', border: '1px solid #ffb700', padding: '14px 18px' }}>
        <span style={{ fontFamily: 'var(--font-display)', fontSize: '14.5px', color: '#ffb700', fontWeight: 800, letterSpacing: '1px', display: 'block', marginBottom: '6px' }}>
          IMPACT ON NIGHT CITY &amp; THE MODERN ERA
        </span>
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '15px', color: 'rgba(255,255,255,0.92)', lineHeight: '1.55' }}>
          {currentEra.impactOnNightCity}
        </p>
      </div>
    </div>
  );
};
