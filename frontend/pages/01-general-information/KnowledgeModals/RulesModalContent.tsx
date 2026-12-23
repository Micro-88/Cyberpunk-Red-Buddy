import React, { useState } from 'react';
import { DIFFICULTY_VALUES_TABLE, CORE_STATS_GUIDE, CHARACTER_CREATION_METHODS } from './rulesKnowledgeData';

export const RulesModalContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'core' | 'creation' | 'luck_ip'>('core');

  // Interactive dice simulator
  const [simStat, setSimStat] = useState<number>(6);
  const [simSkill, setSimSkill] = useState<number>(6);
  const [simLuck, setSimLuck] = useState<number>(0);
  const [simDv, setSimDv] = useState<number>(15);
  const [rollResult, setRollResult] = useState<{
    d10: number;
    extraRoll?: number;
    isCritSuccess: boolean;
    isCritFumble: boolean;
    total: number;
    success: boolean;
  } | null>(null);

  const handleRollTest = () => {
    const d10 = Math.floor(Math.random() * 10) + 1;
    let extraRoll: number | undefined;
    let isCritSuccess = false;
    let isCritFumble = false;
    let total = simStat + simSkill + simLuck;

    if (d10 === 10) {
      isCritSuccess = true;
      extraRoll = Math.floor(Math.random() * 10) + 1;
      total += 10 + extraRoll;
    } else if (d10 === 1) {
      isCritFumble = true;
      extraRoll = Math.floor(Math.random() * 10) + 1;
      total += 1 - extraRoll;
    } else {
      total += d10;
    }

    setRollResult({
      d10,
      extraRoll,
      isCritSuccess,
      isCritFumble,
      total,
      success: total >= simDv
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', fontFamily: 'var(--font-body)', color: '#ffffff' }}>
      {/* Sub-Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid var(--red-tint-border)',
          paddingBottom: '10px'
        }}
      >
        {[
          { id: 'core' as const, label: 'CORE MECHANIC & DVs', icon: '🎲' },
          { id: 'creation' as const, label: 'CHARACTER CREATION GUIDE', icon: '👤' },
          { id: 'luck_ip' as const, label: 'LUCK & PROGRESSION (IP)', icon: '⚡' }
        ].map(t => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              style={{
                background: isActive ? 'var(--red-neon)' : 'var(--red-tint-sm)',
                border: '1.5px solid ' + (isActive ? 'var(--accent-highlight)' : 'var(--red-tint-border)'),
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '15px',
                fontWeight: 800,
                padding: '10px 18px',
                cursor: 'pointer',
                clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)',
                boxShadow: isActive ? '0 0 12px var(--red-tint-border-strong)' : 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CORE MECHANIC & DVs */}
      {activeTab === 'core' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Universal Rule Banner */}
          <div
            style={{
              background: 'linear-gradient(90deg, var(--red-tint-md) 0%, rgba(10, 10, 18, 0.95) 100%)',
              borderLeft: '4px solid var(--red-neon)',
              borderRight: '1px solid var(--red-tint-strong)',
              padding: '14px 18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px'
            }}
          >
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#00f0ff', letterSpacing: '1.5px' }}>
              THE FOUNDATIONAL LAW OF CYBERPUNK RED
            </span>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 900, color: '#ffffff', letterSpacing: '1px' }}>
              STAT + SKILL + 1D10 vs DIFFICULTY VALUE (DV)
            </div>
            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '16px', color: 'rgba(255, 255, 255, 0.9)', lineHeight: '1.6' }}>
              Whenever your character attempts an action that carries danger, consequence, or opposition, roll a single 10-sided die (1D10) and add the relevant <strong>STAT</strong> and <strong>SKILL</strong> level. If your total <strong>meets or exceeds</strong> the Difficulty Value (DV), you succeed! If the total is less, you fail.
            </p>
          </div>

          {/* Exploding Crits & Fumbles */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '14px' }}>
            <div style={{ background: 'rgba(0, 240, 255, 0.08)', border: '1.5px solid rgba(0, 240, 255, 0.4)', padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span style={{ color: '#00f0ff', fontSize: '18px' }}>💥</span>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#00f0ff' }}>
                  CRITICAL SUCCESS (NATURAL 10)
                </strong>
              </div>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '15.5px', color: 'rgba(255, 255, 255, 0.9)', margin: 0, lineHeight: '1.55' }}>
                If you roll a <strong>natural 10</strong> on your 1D10, your roll "explodes"! Immediately roll another 1D10 and <strong>add it</strong> to your total. If you roll another 10, keep exploding!
              </p>
            </div>

            <div style={{ background: 'var(--red-tint-sm)', border: '1.5px solid var(--red-tint-border)', padding: '14px 16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span style={{ color: 'var(--red-neon)', fontSize: '18px' }}>💀</span>
                <strong style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: 'var(--red-neon)' }}>
                  CRITICAL FAILURE (NATURAL 1)
                </strong>
              </div>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '15.5px', color: 'rgba(255, 255, 255, 0.9)', margin: 0, lineHeight: '1.55' }}>
                If you roll a <strong>natural 1</strong> on your 1D10, a fumble occurs! Immediately roll another 1D10 and <strong>subtract it</strong> from your total. The cyberware jams, the grip slips, or luck betrays you.
              </p>
            </div>
          </div>

          {/* Interactive Dice Roll Simulator */}
          <div style={{ background: 'rgba(5, 5, 10, 0.85)', border: '1px solid var(--red-border)', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: 'var(--red-bright)', letterSpacing: '1px' }}>
              TEST RUNNER // INTERACTIVE RESOLUTION SIMULATOR
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr)) auto', gap: '12px', alignItems: 'flex-end' }}>
              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'rgba(255,255,255,0.8)', marginBottom: '4px' }}>STAT (2-8)</label>
                <input type="number" min={2} max={10} value={simStat} onChange={(e) => setSimStat(parseInt(e.target.value) || 0)} style={{ width: '100%', background: '#09090d', border: '1px solid var(--red-tint-border)', color: '#fff', padding: '8px', fontFamily: 'var(--font-mono)', fontSize: '15px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'rgba(255,255,255,0.8)', marginBottom: '4px' }}>SKILL (0-10)</label>
                <input type="number" min={0} max={10} value={simSkill} onChange={(e) => setSimSkill(parseInt(e.target.value) || 0)} style={{ width: '100%', background: '#09090d', border: '1px solid var(--red-tint-border)', color: '#fff', padding: '8px', fontFamily: 'var(--font-mono)', fontSize: '15px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'rgba(255,255,255,0.8)', marginBottom: '4px' }}>LUCK SPENT</label>
                <input type="number" min={0} max={10} value={simLuck} onChange={(e) => setSimLuck(parseInt(e.target.value) || 0)} style={{ width: '100%', background: '#09090d', border: '1px solid var(--red-tint-border)', color: '#fff', padding: '8px', fontFamily: 'var(--font-mono)', fontSize: '15px' }} />
              </div>
              <div>
                <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'rgba(255,255,255,0.8)', marginBottom: '4px' }}>DIFFICULTY (DV)</label>
                <select value={simDv} onChange={(e) => setSimDv(parseInt(e.target.value))} style={{ width: '100%', background: '#09090d', border: '1px solid var(--red-tint-border)', color: '#fff', padding: '8px', fontFamily: 'var(--font-mono)', fontSize: '14px' }}>
                  <option value={9}>DV 9 (Simple)</option>
                  <option value={13}>DV 13 (Everyday)</option>
                  <option value={15}>DV 15 (Difficult)</option>
                  <option value={17}>DV 17 (Professional)</option>
                  <option value={21}>DV 21 (Heroic)</option>
                  <option value={24}>DV 24 (Incredible)</option>
                </select>
              </div>
              <button
                type="button"
                onClick={handleRollTest}
                style={{
                  background: 'var(--red-neon)',
                  border: '1px solid var(--accent-highlight)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-display)',
                  fontSize: '13px',
                  fontWeight: 800,
                  padding: '7px 18px',
                  cursor: 'pointer',
                  height: '34px'
                }}
              >
                ROLL 1D10
              </button>
            </div>

            {rollResult && (
              <div style={{ background: rollResult.success ? 'rgba(0, 204, 85, 0.15)' : 'var(--red-tint-md)', border: `1px solid ${rollResult.success ? '#00ff66' : 'var(--red-neon)'}`, padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px' }}>
                  Roll: [<strong>{rollResult.d10}</strong>] {rollResult.isCritSuccess && <span style={{ color: '#00f0ff' }}>CRIT +{rollResult.extraRoll}!</span>} {rollResult.isCritFumble && <span style={{ color: 'var(--red-neon)' }}>FUMBLE -{rollResult.extraRoll}!</span>} + Stat ({simStat}) + Skill ({simSkill}) {simLuck > 0 && `+ Luck (${simLuck})`} = <strong style={{ fontSize: '16px', color: '#fff' }}>{rollResult.total}</strong> vs DV {simDv}
                </div>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '16px', fontWeight: 900, color: rollResult.success ? '#00ff66' : 'var(--accent-highlight)' }}>
                  {rollResult.success ? '✓ SUCCESS!' : '✕ FAILED!'}
                </div>
              </div>
            )}
          </div>

          {/* Difficulty Values Reference Table */}
          <div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: 'var(--red-bright)', letterSpacing: '1px', display: 'block', marginBottom: '8px' }}>
              OFFICIAL DIFFICULTY VALUES (DV) CHART
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '8px' }}>
              {DIFFICULTY_VALUES_TABLE.map(item => (
                <div key={item.dv} style={{ background: 'rgba(12, 12, 18, 0.9)', border: '1px solid var(--red-tint-md)', padding: '8px 12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', color: 'var(--red-neon)' }}>DV {item.dv}</strong>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff', fontWeight: 700 }}>{item.label.toUpperCase()}</span>
                  </div>
                  <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '12px', color: 'rgba(255,255,255,0.75)' }}>{item.description}</p>
                  <span style={{ display: 'block', marginTop: '4px', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'rgba(255,255,255,0.45)' }}>Ex: {item.example}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: CHARACTER CREATION GUIDE */}
      {activeTab === 'creation' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Methods */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            {CHARACTER_CREATION_METHODS.map(m => (
              <div key={m.name} style={{ background: 'rgba(15, 15, 24, 0.9)', border: '1px solid var(--red-tint-strong)', padding: '12px' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: '#00f0ff', letterSpacing: '1px' }}>{m.type}</span>
                <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#fff', margin: '4px 0 6px 0' }}>{m.name}</h4>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'rgba(255,255,255,0.8)', margin: 0, lineHeight: '1.4' }}>{m.summary}</p>
                <div style={{ marginTop: '8px', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'var(--red-bright)' }}>✓ {m.pros}</div>
              </div>
            ))}
          </div>

          {/* 6 Step Walkthrough */}
          <div style={{ background: 'rgba(10, 10, 16, 0.95)', border: '1px solid var(--red-border)', padding: '16px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: 'var(--red-neon)', letterSpacing: '1.5px', margin: '0 0 12px 0' }}>
              STEP-BY-STEP COMPLETE CREATION WALKTHROUGH
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: '1.5' }}>
              <div>
                <strong style={{ color: 'var(--red-bright)' }}>1. CHOOSE YOUR ROLE:</strong> Select one of the 10 iconic roles (Solo, Netrunner, Tech, Medtech, Rockerboy, Fixer, Media, Lawman, Exec, Nomad). Each grants a unique Role Ability starting at Rank 4.
              </div>
              <div>
                <strong style={{ color: 'var(--red-bright)' }}>2. ALLOCATE 62 STAT POINTS:</strong> Distribute 62 points across INT, REF, DEX, TECH, COOL, WILL, LUCK, MOVE, BODY, EMP. Minimum is 2, maximum starting stat is 8.
              </div>
              <div>
                <strong style={{ color: 'var(--red-bright)' }}>3. CALCULATE DERIVED STATS:</strong>
                <ul style={{ margin: '4px 0 0 0', paddingLeft: '20px', fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#00f0ff' }}>
                  <li>Hit Points (HP) = 10 + 5 × ⌈(BODY + WILL) / 2⌉</li>
                  <li>Seriously Wounded = ⌈HP / 2⌉ (When reduced to this or less, take -2 to all actions)</li>
                  <li>Death Save = BODY (Target number to roll under on 1D10 when at 0 HP)</li>
                  <li>Humanity = EMP × 10 (Maximum humanity capacity before cyberpsychosis)</li>
                </ul>
              </div>
              <div>
                <strong style={{ color: 'var(--red-bright)' }}>4. ALLOCATE 86 SKILL POINTS:</strong> Allocate 86 skill points. Mandatory core skills (Athletics, Brawling, Concentration, Conversation, Education, Evasion, First Aid, Human Perception, Language, Local Expert, Perception, Persuasion, Stealth) must be at least level 2. Maximum starting level is 6.
              </div>
              <div>
                <strong style={{ color: 'var(--red-bright)' }}>5. ROLL LIFEPATH:</strong> Determine cultural origins, personality traits, clothing style, motivations, childhood crisis, and personal enemies using the 1D10 lifepath generator.
              </div>
              <div>
                <strong style={{ color: 'var(--red-bright)' }}>6. STARTING EURODOLLARS (2,550 eb):</strong> Purchase weapons, ammunition, armor (Standard Light Armor Jacket SP 11 costs 100 eb), Agent smartphone, and starter cyberware.
              </div>
            </div>
          </div>

          {/* 10 Core Stats Reference */}
          <div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: 'var(--red-bright)', letterSpacing: '1px', display: 'block', marginBottom: '8px' }}>
              THE 10 STATS & THEIR COMBAT USE
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '8px' }}>
              {CORE_STATS_GUIDE.map(s => (
                <div key={s.stat} style={{ background: 'rgba(10, 10, 16, 0.9)', border: '1px solid var(--red-tint-md)', padding: '8px 10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#ffffff' }}>{s.stat} ({s.fullName})</strong>
                  </div>
                  <p style={{ margin: '3px 0', fontFamily: 'var(--font-body)', fontSize: '11.5px', color: 'rgba(255,255,255,0.75)' }}>{s.description}</p>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-bright)' }}>Keys: {s.usedFor}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LUCK & IMPROVEMENT POINTS */}
      {activeTab === 'luck_ip' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Luck Mechanic */}
          <div style={{ background: 'rgba(255, 183, 0, 0.08)', border: '1.5px solid #ffb700', padding: '14px 18px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{ color: '#ffb700', fontSize: '18px' }}>🍀</span>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#ffb700', margin: 0 }}>
                HOW THE LUCK STAT WORKS
              </h3>
            </div>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: 'rgba(255,255,255,0.85)', lineHeight: '1.6', margin: 0 }}>
              Your LUCK stat represents fate smiling on an edgerunner. You can spend points from your LUCK pool on a <strong>1-for-1 basis</strong> to add directly to any d10 roll. However, you <strong>must declare the spend BEFORE rolling</strong>! You cannot spend Luck on Initiative rolls or Death Saves. Your entire Luck pool refills to its maximum at the beginning of each new game session.
            </p>
          </div>

          {/* Improvement Points (IP) */}
          <div style={{ background: 'rgba(10, 10, 18, 0.95)', border: '1px solid var(--red-border)', padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
              <span style={{ color: 'var(--red-neon)', fontSize: '16px' }}>⚡</span>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: '#ffffff', margin: 0 }}>
                IMPROVEMENT POINTS (IP) & CHARACTER ADVANCEMENT
              </h3>
            </div>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(255,255,255,0.85)', lineHeight: '1.5', margin: '0 0 12px 0' }}>
              At the end of every mission, the Game Master awards <strong>Improvement Points (IP)</strong> (typically 50-80 IP for standard gigs, 100+ for major storylines). You can spend IP to increase Skills and your Role Ability.
            </p>

            {/* IP Cost Formula */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              <div style={{ background: 'rgba(5, 5, 8, 0.8)', padding: '10px', border: '1px solid var(--red-tint-strong)' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)' }}>STANDARD SKILL (x1)</span>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: 800, color: '#fff', margin: '4px 0' }}>
                  Next Level × 20 IP
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(255,255,255,0.5)' }}>Level 5 to 6 = 120 IP</span>
              </div>
              <div style={{ background: 'rgba(5, 5, 8, 0.8)', padding: '10px', border: '1px solid var(--red-tint-strong)' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)' }}>DIFFICULT SKILL (x2)</span>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: 800, color: '#ffb700', margin: '4px 0' }}>
                  Next Level × 40 IP
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(255,255,255,0.5)' }}>Autofire, Martial Arts, etc.</span>
              </div>
              <div style={{ background: 'rgba(5, 5, 8, 0.8)', padding: '10px', border: '1px solid var(--red-tint-strong)' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-bright)' }}>ROLE ABILITY</span>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', fontWeight: 800, color: '#00f0ff', margin: '4px 0' }}>
                  Next Rank × 60 IP
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'rgba(255,255,255,0.5)' }}>Rank 4 to 5 = 300 IP</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
