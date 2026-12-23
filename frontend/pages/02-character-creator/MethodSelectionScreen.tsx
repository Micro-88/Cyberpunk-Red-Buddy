import React, { useState } from 'react';
import { CYBERPUNK_ROLES } from './characterRulesData';
import { CreationMethod } from './characterCreatorUtils';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';

interface MethodSelectionScreenProps {
  isGmNpcMode: boolean;
  campaignName: string;
  hasSavedDraft: boolean;
  savedDraftSummary?: { name: string; role: string; method: CreationMethod } | null;
  onResumeDraft: () => void;
  onDiscardDraft: () => void;
  onSelectMethod: (method: CreationMethod, starterRole: string) => void;
  onCancel?: () => void;
  onHover?: () => void;
}

const METHOD_CARDS: {
  id: CreationMethod;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  highlights: string[];
  accent: string;
  icon: string;
}[] = [
  {
    id: 'streetrat',
    badge: 'TEMPLATES // FAST START',
    title: 'STREETRAT',
    subtitle: 'Predefined Role Package',
    description:
      'Generate an instant Cyberpunk RED operative from official Corebook 1d10 Stat Tables and balanced Role Skill Packages.',
    highlights: [
      'Rolls 1d10 on your chosen Role stat table',
      'Loads preset 86-pt Role Skill Package + Role Ability Rank 4',
      'Preloads starting Role weapons, Light Armorjack, cyberware & 500 eb',
      'Edit identity, lifepath, stats, or skills before saving',
    ],
    accent: 'var(--red-neon)',
    icon: '🎲',
  },
  {
    id: 'edgerunner',
    badge: 'ROLL-BASED // RANDOMIZED',
    title: 'EDGERUNNER',
    subtitle: 'Fast & Dirty Custom Build',
    description:
      'Use official 1d10 Role Stat Tables with randomized 86-point skill distribution for unpredictable street-built characters.',
    highlights: [
      'Rolls 1d10 on official Role Stat Tables',
      'Randomizes 86 skill points across role-weighted competencies',
      'Reroll Stats, Skills, or Lifepath independently without wiping other sections',
      'Fine-tune any permitted field before final confirmation',
    ],
    accent: '#00f0ff',
    icon: '⚡',
  },
  {
    id: 'manual',
    badge: 'COMPLETE CONTROL',
    title: 'MANUAL CREATION',
    subtitle: 'Build From Scratch',
    description:
      'Configure every Core Statistic, Role Ability rank, Skill rank, and Lifepath node manually with real-time point validation.',
    highlights: [
      'Full 62-pt Core Stat point allocation (range 2–10 per stat)',
      'Custom 86-pt Skill allocation across all categories & x2 skills',
      'Auto-calculates HP, Seriously Wounded, Death Save & Base Humanity',
      'Saves local in-progress drafts cleanly as you work',
    ],
    accent: '#ffb700',
    icon: '🛠',
  },
];

export const MethodSelectionScreen: React.FC<MethodSelectionScreenProps> = ({
  isGmNpcMode,
  campaignName,
  hasSavedDraft,
  savedDraftSummary,
  onResumeDraft,
  onDiscardDraft,
  onSelectMethod,
  onCancel,
  onHover,
}) => {
  const [starterRole, setStarterRole] = useState<string>('Solo');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', fontFamily: 'var(--font-mono)' }}>
      {/* Intro Banner + Starting Role Selector */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid var(--red-border)',
          padding: '16px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '14px',
          position: 'relative',
        }}
      >
        <div style={{ maxWidth: '640px' }}>
          <div style={{ fontSize: '11px', color: 'var(--cyan)', letterSpacing: '1.5px', fontWeight: 700 }}>
            {isGmNpcMode ? 'GM NPC CREATION PROTOCOL' : 'OPERATIVE INTAKE PROTOCOL'} // {campaignName.toUpperCase()}
          </div>
          <h2
            style={{
              margin: '4px 0 6px',
              fontFamily: 'var(--font-display)',
              fontSize: '21px',
              color: '#ffffff',
              letterSpacing: '1.4px',
            }}
          >
            SELECT CHARACTER CREATION METHOD
          </h2>
          <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '15px', color: 'rgba(255,255,255,0.75)' }}>
            Establish identity, attributes, role ability, skills, and lifepath here. Gear, Weapons, and Cybernetics are managed on their dedicated terminals once saved.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <label
              htmlFor="starter-role-select"
              style={{ display: 'block', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '4px', fontWeight: 700 }}
            >
              STARTING ROLE (FOR TEMPLATES)
            </label>
            <select
              id="starter-role-select"
              value={starterRole}
              onChange={(e) => setStarterRole(e.target.value)}
              style={{
                background: '#07080d',
                border: '1px solid var(--red-border)',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '13px',
                fontWeight: 700,
                padding: '7px 12px',
                minWidth: '175px',
                cursor: 'pointer',
              }}
            >
              {CYBERPUNK_ROLES.map((r) => (
                <option key={r.id} value={r.name}>
                  {r.name} ({r.ability})
                </option>
              ))}
            </select>
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              onMouseEnter={onHover}
              style={{
                alignSelf: 'flex-end',
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#d0d0e0',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                padding: '8px 14px',
                cursor: 'pointer',
              }}
            >
              &larr; BACK TO TERMINAL
            </button>
          )}
        </div>
      </div>

      {/* Resume Unsaved Draft Banner */}
      {hasSavedDraft && savedDraftSummary && (
        <div
          style={{
            background: 'rgba(0, 240, 255, 0.08)',
            border: '1.5px solid #00f0ff',
            padding: '12px 18px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div>
            <div style={{ fontSize: '11px', color: '#00f0ff', fontWeight: 800, letterSpacing: '1px' }}>
              ● IN-PROGRESS DRAFT DETECTED
            </div>
            <div style={{ fontSize: '13.5px', color: '#ffffff', marginTop: '2px' }}>
              <strong>{savedDraftSummary.name || 'Unnamed Operative'}</strong> —{' '}
              {savedDraftSummary.role || 'No Role'} ({savedDraftSummary.method.toUpperCase()} mode)
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={onResumeDraft}
              onMouseEnter={onHover}
              style={{
                background: '#00f0ff',
                border: 'none',
                color: '#05060b',
                fontFamily: 'var(--font-display)',
                fontSize: '12.5px',
                fontWeight: 800,
                padding: '8px 16px',
                cursor: 'pointer',
                letterSpacing: '1px',
              }}
            >
              RESUME DRAFT &rarr;
            </button>
            <button
              type="button"
              onClick={onDiscardDraft}
              onMouseEnter={onHover}
              style={{
                background: 'transparent',
                border: '1px solid var(--red-tint-border-strong)',
                color: 'var(--accent-label)',
                fontFamily: 'var(--font-mono)',
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '8px 12px',
                cursor: 'pointer',
              }}
            >
              DISCARD DRAFT
            </button>
          </div>
        </div>
      )}

      {/* 3 Selection Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 290px), 1fr))',
          gap: '16px',
          alignItems: 'stretch',
        }}
      >
        {METHOD_CARDS.map((card) => (
          <article
            key={card.id}
            onMouseEnter={onHover}
            style={{
              background: 'rgba(10, 11, 18, 0.95)',
              border: `1.5px solid ${card.accent}`,
              padding: '20px',
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '16px',
              clipPath:
                'polygon(0 0, calc(100% - 14px) 0, 100% 14px, 100% 100%, 14px 100%, 0 calc(100% - 14px))',
              boxShadow: 'inset 0 0 24px rgba(0, 0, 0, 0.7)',
            }}
          >
            <CyberCorner position="tl" />
            <CyberCorner position="br" />

            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                <span
                  style={{
                    fontSize: '10.5px',
                    fontWeight: 800,
                    letterSpacing: '1.2px',
                    color: card.accent,
                    border: `1px solid ${card.accent}`,
                    padding: '2px 8px',
                    background: 'rgba(255, 255, 255, 0.03)',
                  }}
                >
                  {card.badge}
                </span>
                <span style={{ fontSize: '20px' }}>{card.icon}</span>
              </div>

              <h3
                style={{
                  margin: '0 0 2px',
                  fontFamily: 'var(--font-display)',
                  fontSize: '22px',
                  fontWeight: 900,
                  color: '#ffffff',
                  letterSpacing: '1.5px',
                }}
              >
                {card.title}
              </h3>
              <div style={{ fontSize: '12px', color: card.accent, fontWeight: 700, marginBottom: '10px' }}>
                {card.subtitle}
              </div>

              <p
                style={{
                  margin: '0 0 12px',
                  fontFamily: 'var(--font-body)',
                  fontSize: '14.5px',
                  color: 'rgba(255,255,255,0.8)',
                  lineHeight: 1.45,
                }}
              >
                {card.description}
              </p>

              <ul
                style={{
                  margin: 0,
                  paddingLeft: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                  fontSize: '12px',
                  color: 'rgba(255,255,255,0.72)',
                }}
              >
                {card.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onSelectMethod(card.id, starterRole)}
              style={{
                width: '100%',
                padding: '11px 14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: `1.5px solid ${card.accent}`,
                color: '#ffffff',
                fontFamily: 'var(--font-display)',
                fontSize: '13.5px',
                fontWeight: 800,
                letterSpacing: '1.2px',
                cursor: 'pointer',
                textTransform: 'uppercase',
              }}
            >
              START {card.title} &rarr;
            </button>
          </article>
        ))}
      </div>
    </div>
  );
};
