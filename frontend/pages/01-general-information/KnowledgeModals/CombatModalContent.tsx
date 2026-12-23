import React, { useState } from 'react';
import { FRIDAY_NIGHT_RANGE_DVS, CRITICAL_INJURIES_TABLE, ARMOR_TIERS_TABLE } from './combatKnowledgeData';

export const CombatModalContent: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'initiative' | 'ranged_melee' | 'armor_damage' | 'criticals'>('initiative');

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px', fontFamily: 'var(--font-body)', color: '#ffffff' }}>
      {/* Sub-Tabs */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          borderBottom: '1px solid var(--red-tint-border)',
          paddingBottom: '10px',
          overflowX: 'auto'
        }}
      >
        {[
          { id: 'initiative' as const, label: 'INITIATIVE & ACTIONS', icon: '⏱' },
          { id: 'ranged_melee' as const, label: 'RANGED & MELEE COMBAT', icon: '🎯' },
          { id: 'armor_damage' as const, label: 'ARMOR & ABLATION', icon: '🛡️' },
          { id: 'criticals' as const, label: 'CRITICALS & DEATH SAVES', icon: '💀' }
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
                gap: '8px',
                whiteSpace: 'nowrap'
              }}
            >
              <span>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: INITIATIVE & ACTIONS */}
      {activeTab === 'initiative' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Initiative Formula */}
          <div style={{ background: 'var(--red-tint-sm)', borderLeft: '4px solid var(--red-neon)', padding: '14px 18px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#00f0ff', letterSpacing: '1px' }}>
              FRIDAY NIGHT FIREFIGHT // COMBAT TURN ORDER
            </span>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 900, color: '#ffffff', margin: '4px 0' }}>
              INITIATIVE = REF + 1D10
            </div>
            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '16px', color: 'rgba(255,255,255,0.9)', lineHeight: '1.6' }}>
              At the start of combat, every participant rolls <strong>REF + 1D10</strong>. Turns occur in descending order from highest to lowest. Ties are resolved by the higher natural REF stat. <strong>LUCK points cannot be spent on Initiative rolls.</strong>
            </p>
          </div>

          {/* Action Economy */}
          <div style={{ background: 'rgba(10, 10, 16, 0.9)', border: '1px solid var(--red-border)', padding: '18px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: 'var(--red-bright)', letterSpacing: '1px', margin: '0 0 10px 0' }}>
              THE TURN ACTION ECONOMY (3-SECOND ROUNDS)
            </h3>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '15.5px', color: 'rgba(255,255,255,0.9)', margin: '0 0 14px 0' }}>
              On your turn, an edgerunner may take <strong>1 Move Action</strong> and <strong>1 Action</strong> in any order.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
              <div style={{ background: 'rgba(5, 5, 8, 0.8)', padding: '12px 14px', border: '1px solid var(--red-tint-md)' }}>
                <strong style={{ color: '#00f0ff', fontFamily: 'var(--font-mono)', fontSize: '15px' }}>1 MOVE ACTION</strong>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: 'rgba(255,255,255,0.85)', margin: '6px 0 0 0', lineHeight: '1.5' }}>
                  Move up to your <strong>MOVE stat in meters/yards</strong> (or 2m squares). Can be split before and after your main Action (e.g. step out from cover, shoot, and step back).
                </p>
              </div>
              <div style={{ background: 'rgba(5, 5, 8, 0.8)', padding: '12px 14px', border: '1px solid var(--red-tint-md)' }}>
                <strong style={{ color: 'var(--red-neon)', fontFamily: 'var(--font-mono)', fontSize: '15px' }}>1 MAIN ACTION</strong>
                <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: 'rgba(255,255,255,0.85)', margin: '6px 0 0 0', lineHeight: '1.5' }}>
                  Attack (Ranged or Melee), Aimed Shot, Autofire, Suppressive Fire, Reload, Run (dash for extra MOVE), First Aid, Netrunner Action, or use Cyberware.
                </p>
              </div>
            </div>
          </div>

          {/* Aimed Shots & Cover */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '14px' }}>
            <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid var(--red-tint-strong)', padding: '14px 16px' }}>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: '#ffb700' }}>
                🎯 AIMED SHOTS (-8 PENALTY)
              </strong>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '14.5px', color: 'rgba(255,255,255,0.9)', margin: '6px 0', lineHeight: '1.5' }}>
                You take a -8 penalty on your attack roll to target a specific vulnerable location:
              </p>
              <ul style={{ margin: 0, paddingLeft: '18px', fontFamily: 'var(--font-mono)', fontSize: '13.5px', color: 'rgba(255,255,255,0.85)', lineHeight: '1.6' }}>
                <li><strong>Head (-8):</strong> Damage that penetrates head armor is <strong>DOUBLED</strong>!</li>
                <li><strong>Leg (-8):</strong> Target suffers a Broken Leg Critical Injury (-2 MOVE).</li>
                <li><strong>Handheld Item (-8):</strong> Target drops or weapon is destroyed.</li>
              </ul>
            </div>

            <div style={{ background: 'rgba(12, 12, 20, 0.9)', border: '1px solid var(--red-tint-strong)', padding: '12px' }}>
              <strong style={{ fontFamily: 'var(--font-display)', fontSize: '13.5px', color: '#00f0ff' }}>
                🛡️ HARD COVER & COVER HP
              </strong>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'rgba(255,255,255,0.85)', margin: '6px 0', lineHeight: '1.4' }}>
                If an enemy is completely behind cover, you cannot target them unless you destroy the cover first:
              </p>
              <ul style={{ margin: 0, paddingLeft: '18px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255,255,255,0.75)' }}>
                <li>Thin Drywall: 5 HP</li>
                <li>Wood Door / Desk: 10 HP</li>
                <li>Concrete Barrier: 25 HP</li>
                <li>Armored Blast Shield: 50 HP</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RANGED & MELEE COMBAT */}
      {activeTab === 'ranged_melee' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Bullet Dodging Rule Banner */}
          <div style={{ background: 'rgba(0, 240, 255, 0.08)', border: '1px solid #00f0ff', padding: '12px 14px' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#00f0ff', fontWeight: 800 }}>
              ⚡ SPECIAL RULE: BULLET EVASION (REF 8+ ONLY)
            </span>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(255,255,255,0.85)', margin: '4px 0 0 0', lineHeight: '1.5' }}>
              Ordinary humans cannot dodge bullets. However, characters with <strong>REF 8 or higher</strong> (due to natural reflexes, Kerenzikov, or Sandevistan) may choose to roll <strong>DEX + Evasion + 1D10</strong> against the attacker’s ranged attack roll instead of relying on the static Range DV!
            </p>
          </div>

          {/* Range DV Table */}
          <div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: 'var(--red-bright)', letterSpacing: '1px', display: 'block', marginBottom: '8px' }}>
              OFFICIAL RANGE DV TABLE (DISTANCE IN METERS / YARDS)
            </span>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontFamily: 'var(--font-mono)', fontSize: '12px', textAlign: 'center', background: '#0a0a10' }}>
                <thead>
                  <tr style={{ background: 'var(--red-tint-md)', color: 'var(--red-bright)', borderBottom: '1px solid var(--red-border)' }}>
                    <th style={{ padding: '8px', textAlign: 'left' }}>WEAPON TYPE</th>
                    <th style={{ padding: '8px' }}>0-6m</th>
                    <th style={{ padding: '8px' }}>7-12m</th>
                    <th style={{ padding: '8px' }}>13-25m</th>
                    <th style={{ padding: '8px' }}>26-50m</th>
                    <th style={{ padding: '8px' }}>51-100m</th>
                    <th style={{ padding: '8px' }}>DMG</th>
                    <th style={{ padding: '8px' }}>ROF</th>
                  </tr>
                </thead>
                <tbody>
                  {FRIDAY_NIGHT_RANGE_DVS.map((r, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid var(--red-tint-md)', background: i % 2 === 0 ? 'rgba(255,255,255,0.02)' : 'transparent' }}>
                      <td style={{ padding: '8px', textAlign: 'left', fontWeight: 700, color: '#fff' }}>{r.weaponType}</td>
                      <td style={{ padding: '8px', color: r.range0_6 === '-' ? '#555' : 'var(--red-neon)' }}>{r.range0_6}</td>
                      <td style={{ padding: '8px', color: r.range7_12 === '-' ? '#555' : 'var(--red-neon)' }}>{r.range7_12}</td>
                      <td style={{ padding: '8px', color: r.range13_25 === '-' ? '#555' : 'var(--red-neon)' }}>{r.range13_25}</td>
                      <td style={{ padding: '8px', color: r.range26_50 === '-' ? '#555' : 'var(--red-neon)' }}>{r.range26_50}</td>
                      <td style={{ padding: '8px', color: r.range51_100 === '-' ? '#555' : 'var(--red-neon)' }}>{r.range51_100}</td>
                      <td style={{ padding: '8px', color: '#ffb700', fontWeight: 800 }}>{r.damage}</td>
                      <td style={{ padding: '8px', color: '#00f0ff' }}>{r.rof}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Melee Combat Rule */}
          <div style={{ background: 'rgba(255, 183, 0, 0.08)', border: '1px solid #ffb700', padding: '12px 16px' }}>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: '#ffb700', fontWeight: 800 }}>
              🗡️ MELEE COMBAT: IGNORES HALF OF ARMOR SP!
            </span>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(255,255,255,0.85)', margin: '4px 0 0 0', lineHeight: '1.5' }}>
              Melee attacks are always an <strong>Opposed Check</strong>: Attacker rolls <strong>DEX + Melee Weapon + 1D10</strong> vs Defender's <strong>DEX + Evasion + 1D10</strong>. Defender wins ties! If you hit, <strong>melee weapons ignore HALF of the target’s armor Stopping Power (SP)</strong> (rounded up). This makes katanas, knives, and mantis blades lethal against armored corporate soldiers.
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: ARMOR & DAMAGE RESOLUTION */}
      {activeTab === 'armor_damage' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Step by Step Damage Resolution */}
          <div style={{ background: 'rgba(10, 10, 16, 0.95)', border: '1px solid var(--red-border)', padding: '14px 18px' }}>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: 'var(--red-neon)', letterSpacing: '1px', margin: '0 0 10px 0' }}>
              HOW DAMAGE &amp; ARMOR ABLATION WORK
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontFamily: 'var(--font-body)', fontSize: '13px', lineHeight: '1.5' }}>
              <div>
                <strong style={{ color: '#00f0ff' }}>1. ROLL WEAPON DAMAGE:</strong> Roll the weapon’s damage dice (e.g. 5D6 for an assault rifle, 3D6 for a heavy pistol).
              </div>
              <div>
                <strong style={{ color: '#00f0ff' }}>2. COMPARE TO STOPPING POWER (SP):</strong> Look at the target’s armor SP in that hit location (Standard body armor = SP 11).
              </div>
              <div style={{ background: 'var(--red-tint-sm)', padding: '8px 12px', borderLeft: '3px solid var(--red-neon)' }}>
                <strong>IF DAMAGE ≤ SP:</strong> Armor deflects the bullet completely! 0 damage penetrates, and SP remains unaffected.
              </div>
              <div style={{ background: 'rgba(0, 240, 255, 0.08)', padding: '8px 12px', borderLeft: '3px solid #00f0ff' }}>
                <strong>IF DAMAGE &gt; SP:</strong> Armor is punctured! Two things happen immediately:
                <ul style={{ margin: '4px 0 0 0', paddingLeft: '18px', fontFamily: 'var(--font-mono)', fontSize: '12px' }}>
                  <li><strong>Armor Ablates:</strong> The armor's SP is reduced by 1 for the rest of combat.</li>
                  <li><strong>HP Lost:</strong> Remaining damage goes straight to HP: <em>Damage - SP = HP Lost</em>.</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Armor Tiers Table */}
          <div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: 'var(--red-bright)', letterSpacing: '1px', display: 'block', marginBottom: '8px' }}>
              COMMON ARMOR STOPPING POWER (SP) TIERS
            </span>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '8px' }}>
              {ARMOR_TIERS_TABLE.map(a => (
                <div key={a.type} style={{ background: 'rgba(12, 12, 18, 0.9)', border: '1px solid var(--red-tint-md)', padding: '10px 12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontFamily: 'var(--font-body)', fontSize: '13px', color: '#fff' }}>{a.type}</strong>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 800, color: 'var(--red-neon)' }}>SP {a.sp}</span>
                  </div>
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: a.penalty === 'None' || a.penalty.includes('Standard') ? '#00ff66' : '#ffb700', marginTop: '4px' }}>
                    Penalty: {a.penalty}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: CRITICALS & DEATH SAVES */}
      {activeTab === 'criticals' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Two 6s Rule */}
          <div style={{ background: 'linear-gradient(90deg, var(--red-tint-md) 0%, rgba(10, 10, 18, 0.95) 100%)', borderLeft: '4px solid var(--red-neon)', padding: '12px 16px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00f0ff', letterSpacing: '1px' }}>
              THE CRITICAL INJURY RULE
            </span>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '18px', fontWeight: 900, color: '#ffffff', margin: '4px 0' }}>
              TWO OR MORE 6s ON DAMAGE DICE = CRITICAL INJURY!
            </div>
            <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '13px', color: 'rgba(255,255,255,0.85)', lineHeight: '1.5' }}>
              Whenever two or more dice show a <strong>6</strong> on any damage roll, a Critical Injury is inflicted! The target immediately suffers <strong>+5 bonus damage directly to HP</strong> (ignoring all armor), and you roll 2D6 on the Critical Injury Table below.
            </p>
          </div>

          {/* Wounded States & Death Save */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
            <div style={{ background: 'rgba(10, 10, 16, 0.9)', border: '1px solid rgba(0, 204, 85, 0.3)', padding: '10px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#00ff66', fontWeight: 700 }}>LIGHTLY WOUNDED</span>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'rgba(255,255,255,0.75)', margin: '4px 0 0 0' }}>
                Below max HP but above half HP. No action penalties. Keep firing.
              </p>
            </div>
            <div style={{ background: 'rgba(10, 10, 16, 0.9)', border: '1px solid rgba(255, 183, 0, 0.4)', padding: '10px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#ffb700', fontWeight: 700 }}>SERIOUSLY WOUNDED (≤ 50% HP)</span>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'rgba(255,255,255,0.75)', margin: '4px 0 0 0' }}>
                Suffer a <strong>-2 penalty to all Actions and MOVE</strong> until treated.
              </p>
            </div>
            <div style={{ background: 'rgba(10, 10, 16, 0.9)', border: '1px solid var(--red-tint-border-strong)', padding: '10px' }}>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-neon)', fontWeight: 700 }}>MORTALLY WOUNDED (0 HP)</span>
              <p style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'rgba(255,255,255,0.75)', margin: '4px 0 0 0' }}>
                Take <strong>-4 penalty</strong>. Must roll <strong>1D10 under BODY</strong> every turn or flatline! (+1 penalty per turn).
              </p>
            </div>
          </div>

          {/* Critical Injuries Table */}
          <div>
            <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', color: 'var(--red-bright)', letterSpacing: '1px', display: 'block', marginBottom: '8px' }}>
              CRITICAL INJURIES TABLE (ROLL 2D6)
            </span>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', maxHeight: '300px', overflowY: 'auto' }}>
              {CRITICAL_INJURIES_TABLE.map(ci => (
                <div key={ci.roll} style={{ background: 'rgba(10, 10, 16, 0.85)', border: '1px solid var(--red-tint-md)', padding: '8px 12px', display: 'grid', gridTemplateColumns: '40px 1.4fr 2fr 1.2fr', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', fontWeight: 800, color: 'var(--red-neon)' }}>[{ci.roll}]</span>
                  <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: '#ffffff' }}>{ci.injury}</strong>
                  <span style={{ fontFamily: 'var(--font-body)', fontSize: '12px', color: 'rgba(255,255,255,0.8)' }}>{ci.effect}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff' }}>{ci.treatment}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
