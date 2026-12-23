import React, { useState } from 'react';
import { LIFEPATHS_KNOWLEDGE_DATA, LifepathCategoryInfo } from './lifepathsKnowledgeData';

export const LifepathsModalContent: React.FC = () => {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('cultural_origins');
  const [rolledNumber, setRolledNumber] = useState<number | null>(null);

  const currentCategory: LifepathCategoryInfo =
    LIFEPATHS_KNOWLEDGE_DATA.find((c) => c.id === selectedCategoryId) || LIFEPATHS_KNOWLEDGE_DATA[0];

  const handleRollDice = () => {
    const roll = Math.floor(Math.random() * 10) + 1;
    setRolledNumber(roll);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontFamily: 'var(--font-body)' }}>
      {/* Category Pills Header */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          paddingBottom: '12px',
          borderBottom: '1px solid var(--red-tint-strong)',
          scrollbarWidth: 'thin'
        }}
      >
        {LIFEPATHS_KNOWLEDGE_DATA.map((cat) => {
          const isSelected = cat.id === selectedCategoryId;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategoryId(cat.id);
                setRolledNumber(null);
              }}
              style={{
                background: isSelected ? 'var(--red-neon)' : 'var(--red-tint-sm)',
                border: '1.5px solid ' + (isSelected ? '#ffffff' : 'var(--red-tint-border)'),
                color: isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.85)',
                fontFamily: 'var(--font-mono)',
                fontSize: '15px',
                fontWeight: 800,
                padding: '10px 18px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.18s ease',
                clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)',
                boxShadow: isSelected ? '0 0 14px var(--red-tint-border-strong)' : 'none'
              }}
            >
              {cat.title.split('.')[1]?.trim().toUpperCase() || cat.title.toUpperCase()}
            </button>
          );
        })}
      </div>

      {/* Category Info Header Banner */}
      <div
        style={{
          background: 'rgba(15, 15, 26, 0.95)',
          borderLeft: '5px solid #00f0ff',
          borderRight: '1px solid var(--red-tint-strong)',
          borderTop: '1px solid var(--red-tint-strong)',
          borderBottom: '1px solid var(--red-tint-strong)',
          padding: '20px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px'
        }}
      >
        <div>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13.5px', color: '#00f0ff', letterSpacing: '2px', textTransform: 'uppercase', fontWeight: 'bold' }}>
            TABLETOP LIFEPATH TABLE // {currentCategory.rollDice}
          </span>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', color: '#ffffff', margin: '6px 0 0 0', letterSpacing: '2px', fontWeight: 900 }}>
            {currentCategory.title.toUpperCase()}
          </h2>
          <p style={{ margin: '8px 0 0 0', fontSize: '16px', color: '#cccccc', lineHeight: '1.5' }}>
            {currentCategory.description}
          </p>
        </div>

        {/* Dice Roller Button */}
        <button
          type="button"
          onClick={handleRollDice}
          style={{
            background: 'rgba(0, 240, 255, 0.15)',
            border: '1.5px solid #00f0ff',
            color: '#00f0ff',
            fontFamily: 'var(--font-mono)',
            fontSize: '15px',
            fontWeight: 800,
            padding: '12px 24px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)',
            boxShadow: '0 0 18px rgba(0, 240, 255, 0.35)'
          }}
        >
          <span style={{ fontSize: '20px' }}>🎲</span>
          <span>ROLL {currentCategory.rollDice}</span>
          {rolledNumber !== null && (
            <span
              style={{
                background: 'var(--red-neon)',
                color: '#ffffff',
                padding: '4px 10px',
                borderRadius: '2px',
                fontWeight: 900,
                fontSize: '15px'
              }}
            >
              #{rolledNumber}
            </span>
          )}
        </button>
      </div>

      {/* Lifepath Table Entries */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '14px' }}>
        {currentCategory.entries.map((entry, idx) => {
          const isHighlighted = rolledNumber !== null && entry.roll === rolledNumber;
          return (
            <div
              key={idx}
              style={{
                background: isHighlighted ? 'var(--red-tint-md)' : 'rgba(10, 10, 18, 0.85)',
                border: '1.5px solid ' + (isHighlighted ? 'var(--red-neon)' : 'var(--red-tint-md)'),
                padding: '16px 18px',
                borderRadius: '2px',
                transition: 'all 0.2s ease',
                boxShadow: isHighlighted ? '0 0 18px var(--red-tint-border-strong)' : 'none',
                position: 'relative'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '8px' }}>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13.5px',
                    fontWeight: 900,
                    color: isHighlighted ? '#ffffff' : 'var(--red-bright)',
                    padding: '3px 9px',
                    background: isHighlighted ? 'var(--red-neon)' : 'var(--red-tint-sm)',
                    border: '1px solid var(--red-tint-border)'
                  }}
                >
                  [{entry.roll}]
                </span>
                <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '16.5px', color: isHighlighted ? '#ffffff' : '#f0f0fa' }}>
                  {entry.name}
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '15px', color: '#c5c5d8', lineHeight: '1.55' }}>
                {entry.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Direct CTA to Character Creator */}
      <div
        style={{
          borderTop: '1px solid var(--red-tint-border)',
          paddingTop: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14.5px', color: '#bbbbcc' }}>
          Roll and customize your complete interactive lifepath in the full Character Sheet.
        </span>
        <button
          type="button"
          onClick={() => {
            window.location.hash = '#character-creator';
          }}
          style={{
            background: 'var(--red-neon)',
            border: '1.5px solid var(--accent-highlight)',
            color: '#ffffff',
            fontFamily: 'var(--font-display)',
            fontSize: '15px',
            fontWeight: 800,
            letterSpacing: '1.5px',
            padding: '12px 24px',
            cursor: 'pointer',
            clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
            boxShadow: '0 0 18px var(--red-tint-border-strong)'
          }}
        >
          OPEN CHARACTER CREATOR LIFEPATH &#8599;
        </button>
      </div>
    </div>
  );
};
