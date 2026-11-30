import React, { useEffect, useRef } from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// MaintenancePage
// Shown on the public GitHub Pages deployment when VITE_MAINTENANCE_MODE=true.
// pnpm dev never sets this flag, so local development is unaffected.
// ─────────────────────────────────────────────────────────────────────────────

export const MaintenancePage: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Animated scanline / grid rain effect on canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // Falling column characters
    const COLS = Math.floor(window.innerWidth / 20);
    const drops: number[] = Array(COLS).fill(1);
    const CHARS = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ⚡◈▲▶';

    const draw = () => {
      ctx.fillStyle = 'rgba(5, 5, 8, 0.07)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = 'rgba(255, 0, 60, 0.18)';
      ctx.font = '13px "Share Tech Mono", monospace';

      for (let i = 0; i < drops.length; i++) {
        const char = CHARS[Math.floor(Math.random() * CHARS.length)];
        ctx.fillText(char, i * 20, drops[i] * 20);
        if (drops[i] * 20 > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
      animId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div
      style={{
        minHeight: '100vh',
        width: '100%',
        backgroundColor: '#050508',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'hidden',
        fontFamily: "'Share Tech Mono', monospace",
      }}
    >
      {/* Animated matrix rain background */}
      <canvas
        ref={canvasRef}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 0,
          opacity: 0.6,
        }}
      />

      {/* Red radial glow behind content */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 50%, rgba(255,0,60,0.09) 0%, transparent 68%)',
          zIndex: 1,
          pointerEvents: 'none',
        }}
      />

      {/* CRT scanlines overlay */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.18) 2px, rgba(0,0,0,0.18) 4px)',
          zIndex: 2,
          pointerEvents: 'none',
        }}
      />

      {/* ── Main card ── */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: 'min(92vw, 640px)',
          background: 'rgba(10, 10, 15, 0.92)',
          border: '1.5px solid rgba(216, 17, 36, 0.7)',
          boxShadow:
            '0 0 60px rgba(255,0,60,0.2), 0 0 120px rgba(255,0,60,0.08), inset 0 0 40px rgba(0,0,0,0.8)',
          clipPath:
            'polygon(0 0, calc(100% - 24px) 0, 100% 24px, 100% 100%, 24px 100%, 0 calc(100% - 24px))',
          padding: '2px',
        }}
      >
        {/* Hazard stripe top bar */}
        <div
          style={{
            height: '6px',
            background:
              'repeating-linear-gradient(90deg, #ff003c 0px, #ff003c 18px, #1a0008 18px, #1a0008 36px)',
            marginBottom: '0',
          }}
        />

        <div style={{ padding: 'clamp(32px, 6vw, 56px) clamp(24px, 5vw, 48px)' }}>

          {/* Top status bar */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: '36px',
              paddingBottom: '16px',
              borderBottom: '1px solid rgba(255,0,60,0.25)',
              fontFamily: "'Share Tech Mono', monospace",
              fontSize: 'clamp(10px, 1.2vw, 12px)',
              color: 'rgba(255,255,255,0.35)',
              letterSpacing: '1.5px',
            }}
          >
            <span style={{ color: '#ff003c', fontWeight: 700 }}>
              NETWATCH // SYS-GATEWAY-405
            </span>
            <span style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#ffaa00',
                  boxShadow: '0 0 10px #ffaa00',
                  display: 'inline-block',
                  animation: 'maint-pulse 1.6s ease-in-out infinite',
                }}
              />
              STATUS: OFFLINE
            </span>
          </div>

          {/* Logo / Title area */}
          <div style={{ textAlign: 'center', marginBottom: '40px' }}>
            {/* Decorative bracket lines */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '14px',
                justifyContent: 'center',
                marginBottom: '20px',
              }}
            >
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,0,60,0.4)' }} />
              <span
                style={{
                  color: '#ff003c',
                  fontSize: 'clamp(18px, 3vw, 24px)',
                  lineHeight: 1,
                }}
              >
                ◈
              </span>
              <div style={{ flex: 1, height: '1px', background: 'rgba(255,0,60,0.4)' }} />
            </div>

            {/* Primary title */}
            <h1
              style={{
                fontFamily: "'Orbitron', sans-serif",
                fontSize: 'clamp(22px, 5vw, 40px)',
                fontWeight: 900,
                color: '#ffffff',
                margin: '0 0 6px 0',
                letterSpacing: 'clamp(3px, 0.8vw, 8px)',
                textTransform: 'uppercase',
                textShadow: '0 0 30px rgba(255,0,60,0.6), 0 0 60px rgba(255,0,60,0.2)',
              }}
            >
              CYBERPUNK RED
            </h1>
            <h2
              style={{
                fontFamily: "'Orbitron', sans-serif",
                fontSize: 'clamp(14px, 2.5vw, 20px)',
                fontWeight: 700,
                color: '#ff1f44',
                margin: '0 0 4px 0',
                letterSpacing: 'clamp(2px, 0.5vw, 5px)',
                textTransform: 'uppercase',
                textShadow: '0 0 20px rgba(255,0,60,0.5)',
              }}
            >
              BUDDY
            </h2>
          </div>

          {/* Main maintenance message */}
          <div
            style={{
              textAlign: 'center',
              marginBottom: '36px',
              padding: 'clamp(20px, 4vw, 32px)',
              background: 'rgba(255,0,60,0.05)',
              border: '1px solid rgba(255,0,60,0.3)',
              position: 'relative',
            }}
          >
            {/* Corner accents */}
            {['tl','tr','bl','br'].map((pos) => (
              <div
                key={pos}
                style={{
                  position: 'absolute',
                  width: '10px',
                  height: '10px',
                  borderColor: '#ff003c',
                  borderStyle: 'solid',
                  borderWidth: pos === 'tl' ? '2px 0 0 2px'
                    : pos === 'tr' ? '2px 2px 0 0'
                    : pos === 'bl' ? '0 0 2px 2px'
                    : '0 2px 2px 0',
                  top: pos.startsWith('t') ? '6px' : 'auto',
                  bottom: pos.startsWith('b') ? '6px' : 'auto',
                  left: pos.endsWith('l') ? '6px' : 'auto',
                  right: pos.endsWith('r') ? '6px' : 'auto',
                }}
              />
            ))}

            <div
              style={{
                fontFamily: "'Orbitron', sans-serif",
                fontSize: 'clamp(13px, 2.2vw, 18px)',
                fontWeight: 800,
                color: '#ff1f44',
                letterSpacing: '3px',
                textTransform: 'uppercase',
                marginBottom: '16px',
                textShadow: '0 0 15px rgba(255,0,60,0.4)',
              }}
            >
              ⚠ SYSTEM UNDER MAINTENANCE ⚠
            </div>

            <p
              style={{
                fontFamily: "'Rajdhani', sans-serif",
                fontSize: 'clamp(16px, 2vw, 20px)',
                color: '#c8c8d8',
                margin: '0',
                lineHeight: 1.6,
                fontStyle: 'italic',
              }}
            >
              "We're currently upgrading our systems."
            </p>
          </div>

          {/* Footer telemetry */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '12px',
              paddingTop: '20px',
              borderTop: '1px solid rgba(255,0,60,0.2)',
            }}
          >
            {[
              { label: 'NODE', value: 'NIGHT CITY' },
              { label: 'PROTOCOL', value: 'CPR-V2' },
              { label: 'ETA', value: 'UNKNOWN' },
            ].map(({ label, value }) => (
              <div key={label} style={{ textAlign: 'center' }}>
                <div
                  style={{
                    fontFamily: "'Share Tech Mono', monospace",
                    fontSize: 'clamp(9px, 1vw, 11px)',
                    color: 'rgba(255,255,255,0.3)',
                    letterSpacing: '1.5px',
                    marginBottom: '4px',
                  }}
                >
                  {label}
                </div>
                <div
                  style={{
                    fontFamily: "'Share Tech Mono', monospace",
                    fontSize: 'clamp(10px, 1.1vw, 13px)',
                    color: '#ff1f44',
                    letterSpacing: '1px',
                  }}
                >
                  {value}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Hazard stripe bottom bar */}
        <div
          style={{
            height: '6px',
            background:
              'repeating-linear-gradient(90deg, #1a0008 0px, #1a0008 18px, #ff003c 18px, #ff003c 36px)',
          }}
        />
      </div>

      {/* Keyframe animation injected via style tag */}
      <style>{`
        @keyframes maint-pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.3; }
        }
      `}</style>
    </div>
  );
};

export default MaintenancePage;
