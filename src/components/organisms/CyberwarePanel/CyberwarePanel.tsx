import React from 'react';
import { CyberwareData, FoundationalCyberware, CyberwareOptionSlot } from '../../../types/character';
import { AnatomicalWireframe } from '../../molecules/AnatomicalWireframe/AnatomicalWireframe';

interface CyberwarePanelProps {
  cyberware: CyberwareData;
  onChangeFoundational: (slotKey: keyof CyberwareData, updated: Partial<FoundationalCyberware>) => void;
  onHover?: () => void;
}

export const CyberwarePanel: React.FC<CyberwarePanelProps> = ({
  cyberware,
  onChangeFoundational,
  onHover
}) => {
  // Calculate total Humanity Loss from installed cyberware
  const calculateTotalHL = () => {
    let hl = 0;
    const foundationalKeys: (keyof CyberwareData)[] = [
      'rightCybereye', 'leftCybereye', 'cyberaudioSuite',
      'rightCyberarm', 'leftCyberarm', 'neuralLink',
      'rightCyberleg', 'leftCyberleg'
    ];

    foundationalKeys.forEach(k => {
      const f = cyberware[k] as FoundationalCyberware;
      if (f && f.installed) {
        f.slots?.forEach(s => {
          if (s.installed) hl += s.humanityLoss;
        });
      }
    });

    cyberware.internalCyberware?.forEach(s => { if (s.installed) hl += s.humanityLoss; });
    cyberware.externalCyberware?.forEach(s => { if (s.installed) hl += s.humanityLoss; });
    cyberware.borgware?.forEach(s => { if (s.installed) hl += s.humanityLoss; });
    return hl;
  };

  const totalHL = calculateTotalHL();

  return (
    <div
      style={{
        border: '1px solid var(--red-border)',
        background: 'rgba(10, 10, 15, 0.92)',
        padding: '14px 16px',
        position: 'relative',
        boxShadow: '0 0 15px rgba(255, 0, 60, 0.1)',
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
          borderBottom: '1px solid rgba(255, 0, 60, 0.25)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: 'var(--red-neon)', fontSize: '13px' }}>🦾</span>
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
            CYBERWARE ARCHITECTURE
          </h2>
        </div>

        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '11px',
            color: 'var(--red-bright)',
            background: 'rgba(255, 0, 60, 0.12)',
            padding: '3px 8px',
            border: '1px solid var(--red-border)',
            borderRadius: '2px'
          }}
        >
          TOTAL HUMANITY LOSS: <strong style={{ color: 'var(--red-neon)' }}>{totalHL} HL</strong>
        </span>
      </div>

      {/* 3-Column Diagram Layout: Left Slots, Center Anatomical Skeleton, Right Slots */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 220px 1fr', gap: '14px', alignItems: 'center' }}>
        {/* Left Column (Right-Side Anatomy: Right Eye, Right Arm, Right Leg, Neural Link) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Right Cybereye */}
          <div style={{ background: '#07070b', border: '1px solid rgba(255,0,60,0.3)', padding: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={cyberware.rightCybereye.installed}
                  onChange={(e) => onChangeFoundational('rightCybereye', { installed: e.target.checked })}
                />
                <strong style={{ color: 'var(--red-bright)', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                  Right Cybereye
                </strong>
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {cyberware.rightCybereye.slots.map(s => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)' }}>
                  <span>{s.name}</span>
                  {s.installed && <span style={{ color: 'var(--red-neon)' }}>-{s.humanityLoss} HL</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Right Cyberarm */}
          <div style={{ background: '#07070b', border: '1px solid rgba(255,0,60,0.3)', padding: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={cyberware.rightCyberarm.installed}
                  onChange={(e) => onChangeFoundational('rightCyberarm', { installed: e.target.checked })}
                />
                <strong style={{ color: 'var(--red-bright)', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                  Right Cyberarm
                </strong>
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {cyberware.rightCyberarm.slots.map(s => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)' }}>
                  <span>{s.name}</span>
                  {s.installed && <span style={{ color: 'var(--red-neon)' }}>-{s.humanityLoss} HL</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Right Cyberleg */}
          <div style={{ background: '#07070b', border: '1px solid rgba(255,0,60,0.3)', padding: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={cyberware.rightCyberleg.installed}
                  onChange={(e) => onChangeFoundational('rightCyberleg', { installed: e.target.checked })}
                />
                <strong style={{ color: 'var(--red-bright)', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                  Right Cyberleg
                </strong>
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {cyberware.rightCyberleg.slots.map(s => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)' }}>
                  <span>{s.name}</span>
                  {s.installed && <span style={{ color: 'var(--red-neon)' }}>-{s.humanityLoss} HL</span>}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Center Biometric Skeleton */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <AnatomicalWireframe onHover={onHover} />
        </div>

        {/* Right Column (Left-Side Anatomy: Left Eye, Left Arm, Left Leg, Audio Suite) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {/* Cyberaudio Suite */}
          <div style={{ background: '#07070b', border: '1px solid rgba(255,0,60,0.3)', padding: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={cyberware.cyberaudioSuite.installed}
                  onChange={(e) => onChangeFoundational('cyberaudioSuite', { installed: e.target.checked })}
                />
                <strong style={{ color: 'var(--red-bright)', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                  Cyberaudio Suite
                </strong>
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {cyberware.cyberaudioSuite.slots.map(s => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)' }}>
                  <span>{s.name}</span>
                  {s.installed && <span style={{ color: 'var(--red-neon)' }}>-{s.humanityLoss} HL</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Left Cybereye */}
          <div style={{ background: '#07070b', border: '1px solid rgba(255,0,60,0.3)', padding: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={cyberware.leftCybereye.installed}
                  onChange={(e) => onChangeFoundational('leftCybereye', { installed: e.target.checked })}
                />
                <strong style={{ color: 'var(--red-bright)', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                  Left Cybereye
                </strong>
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {cyberware.leftCybereye.slots.map(s => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)' }}>
                  <span>{s.name}</span>
                  {s.installed && <span style={{ color: 'var(--red-neon)' }}>-{s.humanityLoss} HL</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Left Cyberarm */}
          <div style={{ background: '#07070b', border: '1px solid rgba(255,0,60,0.3)', padding: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={cyberware.leftCyberarm.installed}
                  onChange={(e) => onChangeFoundational('leftCyberarm', { installed: e.target.checked })}
                />
                <strong style={{ color: 'var(--red-bright)', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                  Left Cyberarm
                </strong>
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {cyberware.leftCyberarm.slots.map(s => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)' }}>
                  <span>{s.name}</span>
                  {s.installed && <span style={{ color: 'var(--red-neon)' }}>-{s.humanityLoss} HL</span>}
                </div>
              ))}
            </div>
          </div>

          {/* Neural Link Hub */}
          <div style={{ background: '#07070b', border: '1px solid rgba(255,0,60,0.3)', padding: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '4px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={cyberware.neuralLink.installed}
                  onChange={(e) => onChangeFoundational('neuralLink', { installed: e.target.checked })}
                />
                <strong style={{ color: 'var(--red-bright)', fontSize: '11px', fontFamily: 'var(--font-mono)' }}>
                  Neural Link
                </strong>
              </label>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
              {cyberware.neuralLink.slots.map(s => (
                <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: 'rgba(255,255,255,0.7)', fontFamily: 'var(--font-mono)' }}>
                  <span>{s.name}</span>
                  {s.installed && <span style={{ color: 'var(--red-neon)' }}>-{s.humanityLoss} HL</span>}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
