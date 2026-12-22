import React from 'react';
import { CyberneticsBodySystem, InstalledCyberneticView } from '../../types/cybernetics';
import { BODY_SYSTEM_DEFINITIONS } from '../../utils/cyberneticsRules';

interface CyberneticsAnatomyFigureProps {
  selectedSystem: CyberneticsBodySystem;
  onSelectSystem: (system: CyberneticsBodySystem) => void;
  installedBySystem: Record<CyberneticsBodySystem, InstalledCyberneticView[]>;
}

const SYSTEM_HOTSPOTS: Record<
  CyberneticsBodySystem,
  { cx: number; cy: number; anchorX: number; anchorY: number; label: string }
> = {
  neuralLink: { cx: 150, cy: 36, anchorX: 52, anchorY: 32, label: 'NEURAL' },
  cyberaudioSuite: { cx: 132, cy: 52, anchorX: 52, anchorY: 66, label: 'AUDIO' },
  rightCybereye: { cx: 141, cy: 56, anchorX: 52, anchorY: 100, label: 'EYE R' },
  leftCybereye: { cx: 159, cy: 56, anchorX: 52, anchorY: 134, label: 'EYE L' },
  rightCyberarm: { cx: 90, cy: 162, anchorX: 52, anchorY: 184, label: 'ARM R' },
  leftCyberarm: { cx: 210, cy: 162, anchorX: 52, anchorY: 224, label: 'ARM L' },
  internalCyberware: { cx: 150, cy: 136, anchorX: 248, anchorY: 72, label: 'INTERNAL' },
  externalCyberware: { cx: 168, cy: 158, anchorX: 248, anchorY: 112, label: 'EXTERNAL' },
  fashionware: { cx: 135, cy: 118, anchorX: 248, anchorY: 152, label: 'FASHION' },
  borgware: { cx: 150, cy: 186, anchorX: 248, anchorY: 194, label: 'BORGWARE' },
  rightCyberleg: { cx: 128, cy: 326, anchorX: 248, anchorY: 298, label: 'LEG R' },
  leftCyberleg: { cx: 172, cy: 326, anchorX: 248, anchorY: 344, label: 'LEG L' },
};

export const CyberneticsAnatomyFigure: React.FC<CyberneticsAnatomyFigureProps> = ({
  selectedSystem,
  onSelectSystem,
  installedBySystem,
}) => {
  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        minHeight: '440px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(ellipse at 50% 45%, var(--red-tint-md) 0%, rgba(0, 240, 255, 0.05) 45%, rgba(6, 7, 12, 0.92) 78%)',
        border: '1px solid var(--red-tint-border)',
        boxShadow: 'inset 0 0 40px var(--red-tint-sm)',
        overflow: 'hidden',
        padding: '10px',
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: '8px',
          left: '10px',
          fontFamily: 'var(--font-mono)',
          fontSize: '9px',
          color: 'rgba(0, 240, 255, 0.72)',
          letterSpacing: '1.2px',
          pointerEvents: 'none',
        }}
      >
        CYBERWARE RIG // CORE RULEBOOK
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: '8px',
          right: '10px',
          fontFamily: 'var(--font-mono)',
          fontSize: '9px',
          color: 'var(--red-tint-border-strong)',
          letterSpacing: '1px',
          pointerEvents: 'none',
        }}
      >
        SELECT MODULE TO INSPECT
      </div>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'linear-gradient(var(--red-tint-xs) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 240, 255, 0.03) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          pointerEvents: 'none',
        }}
      />

      <svg
        viewBox="0 0 300 440"
        style={{
          width: '100%',
          maxWidth: '285px',
          height: 'auto',
          maxHeight: '470px',
          position: 'relative',
          zIndex: 1,
          filter: 'drop-shadow(0 0 10px var(--red-tint-strong))',
        }}
      >
        <defs>
          <linearGradient id="cybBodyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ff1a4b" stopOpacity="0.48" />
            <stop offset="50%" stopColor="var(--red-neon)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#990024" stopOpacity="0.4" />
          </linearGradient>
          <radialGradient id="cybCoreGlow" cx="50%" cy="38%" r="48%">
            <stop offset="0%" stopColor="#00f0ff" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--red-neon)" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse cx="150" cy="420" rx="92" ry="12" fill="none" stroke="var(--red-tint-border)" strokeWidth="1.2" />
        <ellipse cx="150" cy="420" rx="64" ry="7" fill="none" stroke="rgba(0, 240, 255, 0.45)" strokeWidth="1" strokeDasharray="4 4" />
        <circle cx="150" cy="175" r="105" fill="url(#cybCoreGlow)" />

        <g stroke="#ff2a55" strokeWidth="1.6" fill="url(#cybBodyGrad)">
          <path d="M132,34 C132,20 168,20 168,34 C172,46 171,62 163,71 L157,79 L143,79 L137,71 C129,62 128,46 132,34 Z" />
          <path d="M141,79 L159,79 L163,94 L137,94 Z" />
          <path d="M112,96 L188,96 L196,120 L185,175 L178,214 L179,235 L150,248 L121,235 L122,214 L115,175 L104,120 Z" />
          <path d="M110,98 L93,115 L84,162 L75,212 L84,218 L96,170 L108,130 Z" />
          <path d="M74,214 L67,232 L76,238 L85,220 Z" />
          <path d="M190,98 L207,115 L216,162 L225,212 L216,218 L204,170 L192,130 Z" />
          <path d="M226,214 L233,232 L224,238 L215,220 Z" />
          <path d="M123,238 L146,248 L141,322 L134,405 L118,412 L114,404 L120,322 L117,268 Z" />
          <path d="M177,238 L154,248 L159,322 L166,405 L182,412 L186,404 L180,322 L183,268 Z" />
        </g>

        <g stroke="rgba(0, 240, 255, 0.65)" strokeWidth="1" fill="none">
          <line x1="150" y1="76" x2="150" y2="238" strokeDasharray="3 3" />
          <circle cx="150" cy="44" r="10" stroke="rgba(0, 240, 255, 0.55)" />
          <path d="M126,112 H174 M124,126 H176 M127,140 H173 M132,154 H168" strokeOpacity="0.45" />
          <path d="M134,58 H166" stroke="#00f0ff" strokeWidth="1.8" />
          <circle cx="163" cy="128" r="8" stroke="var(--red-neon)" strokeWidth="1.4" />
          <line x1="99" y1="115" x2="80" y2="212" strokeOpacity="0.4" />
          <line x1="201" y1="115" x2="220" y2="212" strokeOpacity="0.4" />
          <line x1="132" y1="255" x2="125" y2="402" strokeOpacity="0.4" />
          <line x1="168" y1="255" x2="175" y2="402" strokeOpacity="0.4" />
        </g>

        {BODY_SYSTEM_DEFINITIONS.map((def) => {
          const spot = SYSTEM_HOTSPOTS[def.id];
          const count = (installedBySystem[def.id] || []).length;
          const isSelected = selectedSystem === def.id;
          const activeColor = isSelected ? '#00f0ff' : count > 0 ? 'var(--red-neon)' : '#6f778d';

          return (
            <g
              key={def.id}
              onClick={() => onSelectSystem(def.id)}
              style={{ cursor: 'pointer' }}
            >
              <polyline
                points={`${spot.cx},${spot.cy} ${(spot.cx + spot.anchorX) / 2},${spot.anchorY} ${spot.anchorX},${spot.anchorY}`}
                fill="none"
                stroke={activeColor}
                strokeWidth={isSelected ? '1.6' : '0.9'}
                strokeOpacity={isSelected ? 0.95 : 0.45}
                strokeDasharray={isSelected ? undefined : '2 2'}
              />
              {isSelected && (
                <circle
                  cx={spot.cx}
                  cy={spot.cy}
                  r="10"
                  fill="rgba(0, 240, 255, 0.16)"
                  stroke="#00f0ff"
                  strokeWidth="1.2"
                />
              )}
              <circle
                cx={spot.cx}
                cy={spot.cy}
                r={isSelected ? 5.2 : 4}
                fill={count > 0 || isSelected ? activeColor : '#12131c'}
                stroke={activeColor}
                strokeWidth="1.5"
              />
              <g transform={`translate(${spot.anchorX}, ${spot.anchorY})`}>
                <rect
                  x={spot.anchorX < 150 ? -46 : 0}
                  y="-9"
                  width="46"
                  height="16"
                  rx="2"
                  fill={isSelected ? 'rgba(0, 240, 255, 0.2)' : 'rgba(10, 11, 18, 0.9)'}
                  stroke={activeColor}
                  strokeWidth={isSelected ? '1.2' : '0.8'}
                />
                <text
                  x={spot.anchorX < 150 ? -23 : 23}
                  y="2"
                  textAnchor="middle"
                  fill={isSelected ? '#00f0ff' : count > 0 ? '#ffffff' : 'rgba(255,255,255,0.62)'}
                  fontFamily="var(--font-mono)"
                  fontSize="6.8"
                  fontWeight={700}
                >
                  {spot.label} {count > 0 ? `[${count}]` : ''}
                </text>
              </g>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
