import React, { useState } from 'react';
import { EnemyEntry, LifepathData } from '../../../types/character';
import { LIFEPATH_TABLES } from '../characterRulesData';
import { pickRandomEntry, rerollAllLifepathFields } from '../characterCreatorUtils';

interface LifepathSectionProps {
  lifepath: LifepathData;
  roleName: string;
  isProgressionLocked?: boolean;
  isIpEditable?: boolean;
  onChangeLifepath: (updated: Partial<LifepathData>) => void;
  onBack: () => void;
  onContinue: () => void;
  onHover?: () => void;
}

type LifepathSelectField =
  | 'culturalOrigins'
  | 'personality'
  | 'clothingStyle'
  | 'hairstyle'
  | 'valueMost'
  | 'feelingsAboutPeople'
  | 'mostValuedPerson'
  | 'mostValuedPossession'
  | 'familyBackground'
  | 'childhoodEnvironment'
  | 'familyCrisis'
  | 'lifeGoals';

const FIELD_CONFIG: Record<
  LifepathSelectField,
  { label: string; table: string[]; placeholder: string }
> = {
  culturalOrigins: {
    label: 'Cultural Origin',
    table: LIFEPATH_TABLES.culturalOrigins,
    placeholder: 'Select or type cultural region...',
  },
  personality: {
    label: 'Personality',
    table: LIFEPATH_TABLES.personalities,
    placeholder: 'Select or enter demeanor...',
  },
  clothingStyle: {
    label: 'Clothing Style',
    table: LIFEPATH_TABLES.clothingStyles,
    placeholder: 'Select or describe attire...',
  },
  hairstyle: {
    label: 'Hairstyle & Affectation',
    table: LIFEPATH_TABLES.hairstyles,
    placeholder: 'Select or describe hairstyle...',
  },
  valueMost: {
    label: 'What Do You Value Most?',
    table: LIFEPATH_TABLES.valueMost,
    placeholder: 'Core driving value...',
  },
  feelingsAboutPeople: {
    label: 'Feelings About People',
    table: LIFEPATH_TABLES.feelingsAboutPeople,
    placeholder: 'Attitude toward strangers...',
  },
  mostValuedPerson: {
    label: 'Most Valued Person',
    table: LIFEPATH_TABLES.mostValuedPerson,
    placeholder: 'Key personal anchor...',
  },
  mostValuedPossession: {
    label: 'Most Valued Possession',
    table: LIFEPATH_TABLES.mostValuedPossession,
    placeholder: 'Signature cherished item...',
  },
  familyBackground: {
    label: 'Original Family Background',
    table: LIFEPATH_TABLES.familyBackgrounds,
    placeholder: 'Family tier and origins...',
  },
  childhoodEnvironment: {
    label: 'Childhood Environment',
    table: LIFEPATH_TABLES.childhoodEnvironments,
    placeholder: 'Where you grew up...',
  },
  familyCrisis: {
    label: 'Family Crisis',
    table: LIFEPATH_TABLES.familyCrises,
    placeholder: 'What broke or shaped your home...',
  },
  lifeGoals: {
    label: 'Life Goals',
    table: LIFEPATH_TABLES.lifeGoals,
    placeholder: 'Ultimate ambition in Night City...',
  },
};

export const LifepathSection: React.FC<LifepathSectionProps> = ({
  lifepath,
  roleName,
  isProgressionLocked = false,
  isIpEditable = true,
  onChangeLifepath,
  onBack,
  onContinue,
  onHover,
}) => {
  const [customInputMode, setCustomInputMode] = useState<Record<string, boolean>>({});
  const [newFriendText, setNewFriendText] = useState('');
  const [newRomanceText, setNewRomanceText] = useState('');

  const rerollSingleField = (field: LifepathSelectField) => {
    const picked = pickRandomEntry(FIELD_CONFIG[field].table, lifepath[field]);
    onChangeLifepath({ [field]: picked });
  };

  const rerollGroup = (fields: LifepathSelectField[]) => {
    const patch: Partial<LifepathData> = {};
    for (const f of fields) {
      patch[f] = pickRandomEntry(FIELD_CONFIG[f].table, lifepath[f]);
    }
    onChangeLifepath(patch);
  };

  const handleRollAll = () => {
    onChangeLifepath(rerollAllLifepathFields(lifepath));
  };

  const renderField = (field: LifepathSelectField) => {
    const cfg = FIELD_CONFIG[field];
    const currentValue = lifepath[field] || '';
    const isCustomValue = Boolean(currentValue && !cfg.table.includes(currentValue));
    const showTextInput = Boolean(customInputMode[field] || isCustomValue);

    return (
      <div key={field} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
          <label style={{ fontSize: '11.5px', color: 'var(--red-bright)', fontWeight: 700 }}>
            {cfg.label}
          </label>
          <div style={{ display: 'flex', gap: '4px' }}>
            <button
              type="button"
              onClick={() =>
                setCustomInputMode((prev) => ({ ...prev, [field]: !showTextInput }))
              }
              title="Toggle table dropdown or custom text input"
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.2)',
                color: 'rgba(255,255,255,0.72)',
                fontSize: '9.5px',
                padding: '1px 6px',
                cursor: 'pointer',
              }}
            >
              {showTextInput ? 'TABLE' : 'EDIT TEXT'}
            </button>
            <button
              type="button"
              onClick={() => rerollSingleField(field)}
              title={`Reroll ${cfg.label}`}
              style={{
                background: 'rgba(0, 240, 255, 0.1)',
                border: '1px solid rgba(0, 240, 255, 0.4)',
                color: '#00f0ff',
                fontSize: '9.5px',
                fontWeight: 700,
                padding: '1px 6px',
                cursor: 'pointer',
              }}
            >
              🎲
            </button>
          </div>
        </div>

        {showTextInput ? (
          <input
            type="text"
            value={currentValue}
            placeholder={cfg.placeholder}
            onChange={(e) => onChangeLifepath({ [field]: e.target.value })}
            style={{
              width: '100%',
              background: '#07070c',
              border: '1px solid rgba(0, 240, 255, 0.4)',
              color: '#ffffff',
              fontFamily: 'var(--font-body)',
              fontSize: '13.5px',
              padding: '7px 9px',
              boxSizing: 'border-box',
            }}
          />
        ) : (
          <select
            value={currentValue}
            onChange={(e) => onChangeLifepath({ [field]: e.target.value })}
            style={{
              width: '100%',
              background: '#07070c',
              border: '1px solid var(--red-tint-border)',
              color: '#ffffff',
              fontFamily: 'var(--font-body)',
              fontSize: '13.5px',
              padding: '7px 8px',
            }}
          >
            <option value="">-- Select or Roll --</option>
            {cfg.table.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        )}
      </div>
    );
  };

  const roleKey = roleName.toLowerCase().trim() as keyof typeof LIFEPATH_TABLES.roleSpecificBackstories;
  const rolePromptHint =
    LIFEPATH_TABLES.roleSpecificBackstories[roleKey] ||
    'Describe your personal code, faction loyalties, or career defining event.';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontFamily: 'var(--font-mono)' }}>
      {/* Header */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid var(--red-border)',
          padding: '14px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '12px',
        }}
      >
        <div>
          <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.3px', fontWeight: 700 }}>
            SECTION 04 // PERSONAL HISTORY &amp; CONNECTIONS
          </div>
          <h2
            style={{
              margin: '3px 0 4px',
              fontFamily: 'var(--font-display)',
              fontSize: '19px',
              color: '#ffffff',
              letterSpacing: '1.2px',
            }}
          >
            LIFEPATH
          </h2>
          <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14.5px', color: 'rgba(255,255,255,0.72)' }}>
            Generate or hand-craft your background. Reroll individual cards or entries without resetting unrelated sections.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRollAll}
          onMouseEnter={onHover}
          style={{
            background: 'var(--red-tint-md)',
            border: '1px solid var(--red-neon)',
            color: '#ffffff',
            fontFamily: 'var(--font-mono)',
            fontSize: '11.5px',
            fontWeight: 800,
            padding: '8px 14px',
            cursor: 'pointer',
          }}
        >
          🎲 ROLL ALL CORE LIFEPATH
        </button>
      </div>

      {/* Group 1 & 2: Origins + Personal Values */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '14px' }}>
        <div
          style={{
            background: 'rgba(10, 11, 18, 0.94)',
            border: '1px solid var(--red-tint-strong)',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '6px' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff' }}>
              ORIGINS &amp; APPEARANCE
            </h3>
            <button
              type="button"
              onClick={() => rerollGroup(['culturalOrigins', 'personality', 'clothingStyle', 'hairstyle'])}
              style={{
                background: 'rgba(0, 240, 255, 0.1)',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                fontSize: '10px',
                fontWeight: 700,
                padding: '3px 8px',
                cursor: 'pointer',
              }}
            >
              🎲 REROLL GROUP
            </button>
          </div>
          {renderField('culturalOrigins')}
          {renderField('personality')}
          {renderField('clothingStyle')}
          {renderField('hairstyle')}
        </div>

        <div
          style={{
            background: 'rgba(10, 11, 18, 0.94)',
            border: '1px solid var(--red-tint-strong)',
            padding: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '6px' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff' }}>
              VALUES &amp; MOTIVATIONS
            </h3>
            <button
              type="button"
              onClick={() => rerollGroup(['valueMost', 'feelingsAboutPeople', 'mostValuedPerson', 'mostValuedPossession'])}
              style={{
                background: 'rgba(0, 240, 255, 0.1)',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                fontSize: '10px',
                fontWeight: 700,
                padding: '3px 8px',
                cursor: 'pointer',
              }}
            >
              🎲 REROLL GROUP
            </button>
          </div>
          {renderField('valueMost')}
          {renderField('feelingsAboutPeople')}
          {renderField('mostValuedPerson')}
          {renderField('mostValuedPossession')}
        </div>
      </div>

      {/* Group 3: Family, Childhood & Goals */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid var(--red-tint-strong)',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '6px' }}>
          <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffffff' }}>
            FAMILY, UPBRINGING &amp; LIFE GOALS
          </h3>
          <button
            type="button"
            onClick={() => rerollGroup(['familyBackground', 'childhoodEnvironment', 'familyCrisis', 'lifeGoals'])}
            style={{
              background: 'rgba(0, 240, 255, 0.1)',
              border: '1px solid #00f0ff',
              color: '#00f0ff',
              fontSize: '10px',
              fontWeight: 700,
              padding: '3px 8px',
              cursor: 'pointer',
            }}
          >
            🎲 REROLL GROUP
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '12px' }}>
          {renderField('familyBackground')}
          {renderField('childhoodEnvironment')}
          {renderField('familyCrisis')}
          {renderField('lifeGoals')}
        </div>
      </div>

      {/* Group 4: Friends, Romance, Enemies */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 270px), 1fr))', gap: '14px' }}>
        {/* Friends */}
        <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid rgba(0, 255, 136, 0.28)', padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '13.5px', color: '#00ff88' }}>
              FRIENDS ({lifepath.friends.length})
            </h3>
            <button
              type="button"
              onClick={() =>
                onChangeLifepath({
                  friends: [...lifepath.friends, pickRandomEntry(LIFEPATH_TABLES.friends)],
                })
              }
              style={{
                background: 'rgba(0, 255, 136, 0.12)',
                border: '1px solid #00ff88',
                color: '#00ff88',
                fontSize: '10px',
                fontWeight: 700,
                padding: '3px 8px',
                cursor: 'pointer',
              }}
            >
              🎲 + ROLL FRIEND
            </button>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              value={newFriendText}
              onChange={(e) => setNewFriendText(e.target.value)}
              placeholder="Custom friend description..."
              style={{ flex: 1, background: '#07070c', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: '12px', padding: '5px 8px' }}
            />
            <button
              type="button"
              disabled={!newFriendText.trim()}
              onClick={() => {
                onChangeLifepath({ friends: [...lifepath.friends, newFriendText.trim()] });
                setNewFriendText('');
              }}
              style={{ background: 'rgba(0,255,136,0.18)', border: '1px solid #00ff88', color: '#fff', fontSize: '11px', padding: '5px 9px', cursor: newFriendText.trim() ? 'pointer' : 'not-allowed' }}
            >
              +
            </button>
          </div>
          {lifepath.friends.map((fr, idx) => (
            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', background: '#07080e', padding: '6px 8px', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(255,255,255,0.84)' }}>
              <span>• {fr}</span>
              <button
                type="button"
                onClick={() => onChangeLifepath({ friends: lifepath.friends.filter((_, i) => i !== idx) })}
                style={{ background: 'none', border: 'none', color: 'var(--accent-label)', cursor: 'pointer', fontWeight: 800 }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {/* Tragic Love Affairs */}
        <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid rgba(255, 0, 128, 0.3)', padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '13.5px', color: '#ff77aa' }}>
              ROMANCE / TRAGIC LOVE ({lifepath.tragicLoveAffairs.length})
            </h3>
            <button
              type="button"
              onClick={() =>
                onChangeLifepath({
                  tragicLoveAffairs: [
                    ...lifepath.tragicLoveAffairs,
                    pickRandomEntry(LIFEPATH_TABLES.tragicLoveAffairs),
                  ],
                })
              }
              style={{
                background: 'rgba(255, 0, 128, 0.14)',
                border: '1px solid #ff77aa',
                color: '#ff77aa',
                fontSize: '10px',
                fontWeight: 700,
                padding: '3px 8px',
                cursor: 'pointer',
              }}
            >
              🎲 + ROLL ROMANCE
            </button>
          </div>
          <div style={{ display: 'flex', gap: '6px' }}>
            <input
              type="text"
              value={newRomanceText}
              onChange={(e) => setNewRomanceText(e.target.value)}
              placeholder="Custom romantic history..."
              style={{ flex: 1, background: '#07070c', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', fontSize: '12px', padding: '5px 8px' }}
            />
            <button
              type="button"
              disabled={!newRomanceText.trim()}
              onClick={() => {
                onChangeLifepath({
                  tragicLoveAffairs: [...lifepath.tragicLoveAffairs, newRomanceText.trim()],
                });
                setNewRomanceText('');
              }}
              style={{ background: 'rgba(255, 0, 128, 0.2)', border: '1px solid #ff77aa', color: '#fff', fontSize: '11px', padding: '5px 9px', cursor: newRomanceText.trim() ? 'pointer' : 'not-allowed' }}
            >
              +
            </button>
          </div>
          {lifepath.tragicLoveAffairs.map((rom, idx) => (
            <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', background: '#07080e', padding: '6px 8px', fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(255,255,255,0.84)' }}>
              <span>• {rom}</span>
              <button
                type="button"
                onClick={() =>
                  onChangeLifepath({
                    tragicLoveAffairs: lifepath.tragicLoveAffairs.filter((_, i) => i !== idx),
                  })
                }
                style={{ background: 'none', border: 'none', color: 'var(--accent-label)', cursor: 'pointer', fontWeight: 800 }}
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        {/* Enemies */}
        <div style={{ background: 'rgba(10, 11, 18, 0.94)', border: '1px solid var(--red-tint-border)', padding: '14px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '13.5px', color: 'var(--accent-label)' }}>
              ENEMIES ({lifepath.enemies.length})
            </h3>
            <div style={{ display: 'flex', gap: '5px' }}>
              <button
                type="button"
                onClick={() => {
                  const rolled = pickRandomEntry(LIFEPATH_TABLES.enemies);
                  const entry: EnemyEntry = { ...rolled, id: `en_${Date.now()}_${Math.random().toString(36).slice(2, 6)}` };
                  onChangeLifepath({ enemies: [...lifepath.enemies, entry] });
                }}
                style={{
                  background: 'var(--red-tint-sm)',
                  border: '1px solid var(--red-neon)',
                  color: 'var(--accent-label)',
                  fontSize: '10px',
                  fontWeight: 700,
                  padding: '3px 8px',
                  cursor: 'pointer',
                }}
              >
                🎲 + ROLL ENEMY
              </button>
              <button
                type="button"
                onClick={() => {
                  const customEnemy: EnemyEntry = {
                    id: `en_${Date.now()}`,
                    who: 'Rival Operative',
                    whatCausedIt: '',
                    whatCanTheyThrow: '',
                    whatsGonnaHappen: '',
                  };
                  onChangeLifepath({ enemies: [...lifepath.enemies, customEnemy] });
                }}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255,255,255,0.25)',
                  color: '#fff',
                  fontSize: '10px',
                  padding: '3px 8px',
                  cursor: 'pointer',
                }}
              >
                + CUSTOM
              </button>
            </div>
          </div>

          {lifepath.enemies.map((enemy, idx) => (
            <div
              key={enemy.id || idx}
              style={{ background: '#07080e', border: '1px solid var(--red-tint-md)', padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                <input
                  type="text"
                  value={enemy.who}
                  placeholder="Who..."
                  onChange={(e) =>
                    onChangeLifepath({
                      enemies: lifepath.enemies.map((it, i) => (i === idx ? { ...it, who: e.target.value } : it)),
                    })
                  }
                  style={{ flex: 1, background: 'transparent', border: 'none', borderBottom: '1px solid rgba(255,255,255,0.12)', color: '#fff', fontWeight: 700, fontSize: '12px' }}
                />
                <button
                  type="button"
                  onClick={() => onChangeLifepath({ enemies: lifepath.enemies.filter((_, i) => i !== idx) })}
                  style={{ background: 'none', border: 'none', color: 'var(--accent-label)', cursor: 'pointer', fontWeight: 800 }}
                >
                  ✕
                </button>
              </div>
              <input
                type="text"
                value={enemy.whatCausedIt}
                placeholder="What caused it..."
                onChange={(e) =>
                  onChangeLifepath({
                    enemies: lifepath.enemies.map((it, i) => (i === idx ? { ...it, whatCausedIt: e.target.value } : it)),
                  })
                }
                style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.72)', fontSize: '11px' }}
              />
              <input
                type="text"
                value={enemy.whatsGonnaHappen}
                placeholder="What happens next..."
                onChange={(e) =>
                  onChangeLifepath({
                    enemies: lifepath.enemies.map((it, i) => (i === idx ? { ...it, whatsGonnaHappen: e.target.value } : it)),
                  })
                }
                style={{ background: 'transparent', border: 'none', color: '#ffb700', fontSize: '11px' }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Group 5: Reputation, Aliases & Role-Specific Hook */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid var(--red-tint-strong)',
          padding: '14px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px', fontWeight: 700 }}>
              Known Aliases
            </label>
            <input
              type="text"
              value={lifepath.aliases}
              onChange={(e) => onChangeLifepath({ aliases: e.target.value })}
              placeholder="Fake SINs, crew nicknames..."
              style={{ width: '100%', background: '#07070c', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '6px 8px', fontSize: '12.5px', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px', fontWeight: 700 }}>
              Reputation (0–10)
            </label>
            <input
              type="number"
              min={0}
              max={10}
              value={lifepath.reputation}
              onChange={(e) => onChangeLifepath({ reputation: Math.max(0, Math.min(10, parseInt(e.target.value, 10) || 0)) })}
              style={{ width: '100%', background: '#07070c', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '6px 8px', fontSize: '12.5px', boxSizing: 'border-box' }}
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px', fontWeight: 700 }}>
              Improvement Points (IP)
            </label>
            {isProgressionLocked ? (
              <div style={{ width: '100%', background: '#07070c', border: '1px solid rgba(255,255,255,0.2)', color: '#00f0ff', padding: '7px 8px', fontSize: '12px', boxSizing: 'border-box' }}>
                Managed in Character Progression
              </div>
            ) : !isIpEditable ? (
              <div style={{ width: '100%', background: '#07070c', border: '1px solid rgba(255,255,255,0.2)', color: '#a7a7b8', padding: '7px 8px', fontSize: '12px', boxSizing: 'border-box' }}>
                New Player Characters start with 0 IP; the GM can award IP later.
              </div>
            ) : (
              <input
                type="number"
                min={0}
                value={lifepath.improvementPoints}
                onChange={(e) => onChangeLifepath({ improvementPoints: Math.max(0, parseInt(e.target.value, 10) || 0) })}
                style={{ width: '100%', background: '#07070c', border: '1px solid rgba(255,255,255,0.2)', color: '#00f0ff', padding: '6px 8px', fontSize: '12.5px', fontWeight: 700, boxSizing: 'border-box' }}
              />
            )}
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px', fontWeight: 700 }}>
              Reputation Events
            </label>
            <input
              type="text"
              value={lifepath.reputationEvents}
              onChange={(e) => onChangeLifepath({ reputationEvents: e.target.value })}
              placeholder="Word on the street..."
              style={{ width: '100%', background: '#07070c', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', padding: '6px 8px', fontSize: '12.5px', boxSizing: 'border-box' }}
            />
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '11px', color: 'var(--red-bright)', marginBottom: '3px', fontWeight: 700 }}>
            Role-Specific Lifepath ({roleName || 'Operative'})
          </label>
          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.58)', marginBottom: '5px' }}>
            Prompt: {rolePromptHint}
          </div>
          <textarea
            rows={2}
            value={lifepath.roleSpecificLifepath}
            onChange={(e) => onChangeLifepath({ roleSpecificLifepath: e.target.value })}
            placeholder="Write your role-specific backstory hook..."
            style={{ width: '100%', background: '#07070c', border: '1px solid var(--red-tint-border)', color: '#fff', fontFamily: 'var(--font-body)', fontSize: '14px', padding: '7px 9px', boxSizing: 'border-box' }}
          />
        </div>
      </div>

      {/* Section Nav Footer */}
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onClick={onBack}
          onMouseEnter={onHover}
          style={{
            background: 'transparent',
            border: '1px solid rgba(255,255,255,0.28)',
            color: '#d0d0e0',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            fontWeight: 700,
            padding: '10px 16px',
            cursor: 'pointer',
          }}
        >
          &larr; SKILLS
        </button>

        <button
          type="button"
          onClick={onContinue}
          onMouseEnter={onHover}
          style={{
            background: 'var(--red-neon)',
            border: '1px solid var(--accent-highlight)',
            color: '#ffffff',
            fontFamily: 'var(--font-display)',
            fontSize: '13px',
            fontWeight: 800,
            letterSpacing: '1px',
            padding: '10px 20px',
            cursor: 'pointer',
          }}
        >
          PROCEED TO REVIEW &amp; SAVE &rarr;
        </button>
      </div>
    </div>
  );
};
