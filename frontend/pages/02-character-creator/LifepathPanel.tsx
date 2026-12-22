import React from 'react';
import { LifepathData } from '../../types/character';
import { LIFEPATH_TABLES } from './characterRulesData';

interface LifepathPanelProps {
  lifepath: LifepathData;
  onChange: (updated: Partial<LifepathData>) => void;
  onHover?: () => void;
}

export const LifepathPanel: React.FC<LifepathPanelProps> = ({
  lifepath,
  onChange,
  onHover
}) => {
  const rollRandomLifepath = () => {
    const pickRandom = (arr: any[]) => arr[Math.floor(Math.random() * arr.length)];
    onChange({
      culturalOrigins: pickRandom(LIFEPATH_TABLES.culturalOrigins),
      personality: pickRandom(LIFEPATH_TABLES.personalities),
      clothingStyle: pickRandom(LIFEPATH_TABLES.clothingStyles),
      hairstyle: pickRandom(LIFEPATH_TABLES.hairstyles),
      valueMost: pickRandom(LIFEPATH_TABLES.valueMost),
      feelingsAboutPeople: pickRandom(LIFEPATH_TABLES.feelingsAboutPeople),
      mostValuedPerson: pickRandom(LIFEPATH_TABLES.mostValuedPerson),
      mostValuedPossession: pickRandom(LIFEPATH_TABLES.mostValuedPossession),
      familyBackground: pickRandom(LIFEPATH_TABLES.familyBackgrounds),
      childhoodEnvironment: pickRandom(LIFEPATH_TABLES.childhoodEnvironments),
      familyCrisis: pickRandom(LIFEPATH_TABLES.familyCrises),
      lifeGoals: pickRandom(LIFEPATH_TABLES.lifeGoals)
    });
  };

  return (
    <div
      style={{
        border: '1px solid var(--red-border)',
        background: 'rgba(10, 10, 15, 0.92)',
        padding: '14px 16px',
        position: 'relative',
        boxShadow: '0 0 15px var(--red-tint-sm)',
        clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '14px',
          paddingBottom: '8px',
          borderBottom: '1px solid var(--red-tint-md)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: 'var(--red-neon)', fontSize: '13px' }}>📜</span>
          <h2
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '14px',
              fontWeight: 800,
              letterSpacing: '1.5px',
              color: '#ffffff',
              textTransform: 'uppercase',
              margin: 0
            }}
          >
            LIFEPATH &amp; REPUTATION
          </h2>
        </div>

        <button
          type="button"
          onClick={rollRandomLifepath}
          onMouseEnter={onHover}
          style={{
            background: 'var(--red-tint-md)',
            border: '1px solid var(--red-border)',
            color: '#ffffff',
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            fontWeight: 700,
            padding: '4px 10px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <span>🎲</span>
          <span>ROLL LIFEPATH</span>
        </button>
      </div>

      {/* Reputation Bar */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 140px 100px 1fr',
          gap: '10px',
          marginBottom: '14px',
          background: '#07070a',
          padding: '8px 10px',
          border: '1px solid var(--red-tint-strong)'
        }}
      >
        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)', marginBottom: '2px' }}>
            Aliases
          </label>
          <input
            type="text"
            value={lifepath.aliases}
            onChange={(e) => onChange({ aliases: e.target.value })}
            style={{ width: '100%', background: 'transparent', border: 'none', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)', marginBottom: '2px' }}>
            Improvement Points (IP)
          </label>
          <input
            type="number"
            min={0}
            value={lifepath.improvementPoints}
            onChange={(e) => onChange({ improvementPoints: parseInt(e.target.value, 10) || 0 })}
            style={{ width: '100%', background: 'transparent', border: 'none', color: 'var(--red-neon)', fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: '12px', outline: 'none' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)', marginBottom: '2px' }}>
            Reputation
          </label>
          <input
            type="number"
            min={0}
            max={10}
            value={lifepath.reputation}
            onChange={(e) => onChange({ reputation: parseInt(e.target.value, 10) || 0 })}
            style={{ width: '100%', background: 'transparent', border: 'none', color: '#ffffff', fontWeight: 700, fontFamily: 'var(--font-mono)', fontSize: '12px', outline: 'none' }}
          />
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)', marginBottom: '2px' }}>
            Reputation Events
          </label>
          <input
            type="text"
            value={lifepath.reputationEvents}
            onChange={(e) => onChange({ reputationEvents: e.target.value })}
            style={{ width: '100%', background: 'transparent', border: 'none', color: '#dedede', fontFamily: 'var(--font-mono)', fontSize: '11px', outline: 'none' }}
          />
        </div>
      </div>

      {/* Lifepath Grid: 2 columns of 6 dropdowns/inputs */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Cultural Origins
          </label>
          <select
            value={lifepath.culturalOrigins}
            onChange={(e) => onChange({ culturalOrigins: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.culturalOrigins.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Personality
          </label>
          <select
            value={lifepath.personality}
            onChange={(e) => onChange({ personality: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.personalities.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Clothing Style
          </label>
          <select
            value={lifepath.clothingStyle}
            onChange={(e) => onChange({ clothingStyle: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.clothingStyles.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Hairstyle
          </label>
          <select
            value={lifepath.hairstyle}
            onChange={(e) => onChange({ hairstyle: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.hairstyles.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            What Do You Value Most?
          </label>
          <select
            value={lifepath.valueMost}
            onChange={(e) => onChange({ valueMost: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.valueMost.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Feelings About People?
          </label>
          <select
            value={lifepath.feelingsAboutPeople}
            onChange={(e) => onChange({ feelingsAboutPeople: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.feelingsAboutPeople.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Most Valued Person
          </label>
          <select
            value={lifepath.mostValuedPerson}
            onChange={(e) => onChange({ mostValuedPerson: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.mostValuedPerson.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Most Valued Possession
          </label>
          <select
            value={lifepath.mostValuedPossession}
            onChange={(e) => onChange({ mostValuedPossession: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.mostValuedPossession.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Family Background
          </label>
          <select
            value={lifepath.familyBackground}
            onChange={(e) => onChange({ familyBackground: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.familyBackgrounds.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Childhood Environment
          </label>
          <select
            value={lifepath.childhoodEnvironment}
            onChange={(e) => onChange({ childhoodEnvironment: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.childhoodEnvironments.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Family Crisis
          </label>
          <select
            value={lifepath.familyCrisis}
            onChange={(e) => onChange({ familyCrisis: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.familyCrises.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)', marginBottom: '3px' }}>
            Life Goals
          </label>
          <select
            value={lifepath.lifeGoals}
            onChange={(e) => onChange({ lifeGoals: e.target.value })}
            style={{ width: '100%', background: '#07070b', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '5px', borderRadius: '2px' }}
          >
            {LIFEPATH_TABLES.lifeGoals.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        </div>
      </div>

      {/* Role-Specific Lifepath */}
      <div style={{ background: '#07070a', border: '1px solid var(--red-tint-strong)', padding: '10px' }}>
        <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)', fontWeight: 700, marginBottom: '4px' }}>
          Role Specific Lifepath
        </label>
        <textarea
          rows={2}
          value={lifepath.roleSpecificLifepath}
          onChange={(e) => onChange({ roleSpecificLifepath: e.target.value })}
          placeholder="Personal code, moral boundaries, faction loyalties, corporate sponsorship..."
          style={{ width: '100%', background: '#09090e', border: '1px solid var(--red-tint-strong)', color: '#ffffff', fontFamily: 'var(--font-mono)', fontSize: '11px', padding: '6px 8px', outline: 'none', resize: 'vertical' }}
        />
      </div>
    </div>
  );
};
