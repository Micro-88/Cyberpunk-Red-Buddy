import React, { useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { getAssetUrl } from '../../utils/assets';
import { HazardStripes } from '../../ui-elements/cyber-decorations/HazardStripes';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberModal } from '../../ui-elements/modals/CyberModal';
import { LatestUpdatesPanel } from '../01-general-information/LatestUpdates/LatestUpdatesPanel';
import { updatesItems } from '../01-general-information/LatestUpdates/updatesData';
import { UpdateItemData } from '../../types/cyberpunk';

interface LandingPageProps {
  onAuthenticated: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onAuthenticated }) => {
  const { signIn, signUp, bypassAsGuest, isConfigured } = useAuth();
  const { playClickSfx, playHoverSfx } = useCyberAudio();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedUpdate, setSelectedUpdate] = useState<UpdateItemData | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);
    playClickSfx();

    if (!username.trim()) {
      setErrorMessage('Operative handle is required.');
      return;
    }
    if (!password) {
      setErrorMessage('Security passcode is required.');
      return;
    }

    if (mode === 'signup') {
      if (password !== confirmPassword) {
        setErrorMessage('Security passcodes do not match.');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Passcode must be at least 6 characters long.');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(username, password);
        if (res.error) {
          setErrorMessage(res.error);
        } else {
          onAuthenticated();
        }
      } else {
        const res = await signUp(username, password);
        if (res.error) {
          setErrorMessage(res.error);
        } else {
          if (res.message) setInfoMessage(res.message);
          onAuthenticated();
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication uplink failed.';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGuestBypass = () => {
    playClickSfx();
    bypassAsGuest('GUEST_OPERATIVE');
    onAuthenticated();
  };

  return (
    <div
      style={{
        minHeight: '100dvh',
        width: '100%',
        backgroundColor: '#07070a',
        backgroundImage: `
          radial-gradient(ellipse at 50% 0%, rgba(255, 0, 60, 0.12) 0%, transparent 70%),
          radial-gradient(ellipse at 80% 80%, rgba(0, 240, 255, 0.05) 0%, transparent 60%),
          linear-gradient(rgba(255, 0, 60, 0.03) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255, 0, 60, 0.03) 1px, transparent 1px)
        `,
        backgroundSize: '100% 100%, 100% 100%, 40px 40px, 40px 40px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '0 10px 24px 10px',
        position: 'relative',
        boxSizing: 'border-box',
        overflowY: 'auto'
      }}
    >
      {/* Top Telemetry / Status Bar */}
      <div
        className="cyber-landing-topbar"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          background: 'rgba(10, 10, 15, 0.95)',
          borderBottom: '1px solid rgba(255, 0, 60, 0.4)',
          fontFamily: 'var(--font-mono)',
          fontSize: '13px',
          color: '#a0a0b8',
          zIndex: 10
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px 12px' }}>
          <span style={{ color: 'var(--red-bright)', fontWeight: 800 }}>
            NETWATCH // GATEWAY-405
          </span>
          <span style={{ color: 'rgba(255,255,255,0.4)' }}>|</span>
          <span>PROTOCOL: CPR-AUTH-V1</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              color: isConfigured ? '#00f0ff' : '#ffaa00'
            }}
          >
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '50%',
                background: isConfigured ? '#00f0ff' : '#ffaa00',
                boxShadow: isConfigured ? '0 0 8px #00f0ff' : '0 0 8px #ffaa00'
              }}
            />
            {isConfigured ? 'SUPABASE CLOUD ACTIVE' : 'LOCAL SIMULATION MODE'}
          </span>
        </div>
      </div>

      {/* Responsive Desktop Side-by-Side / Mobile Stacked Container */}
      <div className="landing-auth-grid">
        {/* Main Terminal Frame (Login / Register) */}
        <div
          style={{
            width: '100%',
            background: 'rgba(12, 12, 18, 0.94)',
            border: '1.5px solid var(--red-border)',
            boxShadow: '0 0 35px rgba(255, 0, 60, 0.25), inset 0 0 25px rgba(0, 0, 0, 0.9)',
            position: 'relative',
            clipPath: 'polygon(0 0, calc(100% - 18px) 0, 100% 18px, 100% 100%, 18px 100%, 0 calc(100% - 18px))',
            padding: '2px',
            boxSizing: 'border-box',
          }}
        >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Hazard header accent */}
        <HazardStripes count={8} />

        <div className="cyber-mobile-page-frame" style={{ padding: '26px 22px 24px 22px' }}>
          {/* Logo & Terminal Brand */}
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <img
              src={getAssetUrl('/images/logo.png')}
              alt="CYBERPUNK RED"
              style={{
                height: '64px',
                objectFit: 'contain',
                filter: 'drop-shadow(0 0 12px rgba(255, 0, 60, 0.75))',
                marginBottom: '12px'
              }}
            />
            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '22px',
                letterSpacing: '3px',
                color: '#ffffff',
                margin: '0 0 6px 0',
                textTransform: 'uppercase'
              }}
            >
              EDGERUNNER NETWORK GATEWAY
            </h2>
            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '14.5px',
                color: '#b0b0c6',
                margin: 0,
                letterSpacing: '1px'
              }}
            >
              RESTRICTED CITIZEN & CAMPAIGN DATA VAULT // NIGHT CITY 2045
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '10px',
              marginBottom: '24px',
              borderBottom: '1.5px solid rgba(255, 0, 60, 0.35)',
              paddingBottom: '12px'
            }}
          >
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMessage(null);
                setInfoMessage(null);
                playHoverSfx();
              }}
              style={{
                background: mode === 'signin' ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.08)',
                border: '1.5px solid ' + (mode === 'signin' ? '#ff3366' : 'rgba(216, 17, 36, 0.4)'),
                color: '#ffffff',
                fontFamily: 'var(--font-display)',
                fontSize: '15px',
                fontWeight: 800,
                padding: '12px',
                cursor: 'pointer',
                letterSpacing: '1.5px',
                transition: 'all 0.2s ease',
                boxShadow: mode === 'signin' ? '0 0 14px rgba(255, 0, 60, 0.5)' : 'none'
              }}
            >
              01 // ACCESS TERMINAL
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMessage(null);
                setInfoMessage(null);
                playHoverSfx();
              }}
              style={{
                background: mode === 'signup' ? 'var(--red-neon)' : 'rgba(255, 0, 60, 0.08)',
                border: '1.5px solid ' + (mode === 'signup' ? '#ff3366' : 'rgba(216, 17, 36, 0.4)'),
                color: '#ffffff',
                fontFamily: 'var(--font-display)',
                fontSize: '15px',
                fontWeight: 800,
                padding: '12px',
                cursor: 'pointer',
                letterSpacing: '1.5px',
                transition: 'all 0.2s ease',
                boxShadow: mode === 'signup' ? '0 0 14px rgba(255, 0, 60, 0.5)' : 'none'
              }}
            >
              02 // REGISTER AGENT
            </button>
          </div>

          {/* Alert / Notification Feedback */}
          {errorMessage && (
            <div
              style={{
                background: 'rgba(255, 0, 60, 0.15)',
                border: '1.5px solid #ff003c',
                padding: '12px 16px',
                marginBottom: '20px',
                color: '#ff6685',
                fontFamily: 'var(--font-mono)',
                fontSize: '15px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                boxShadow: '0 0 12px rgba(255, 0, 60, 0.3)'
              }}
            >
              <span style={{ fontSize: '18px' }}>⚠</span>
              <span>{errorMessage}</span>
            </div>
          )}

          {infoMessage && (
            <div
              style={{
                background: 'rgba(0, 240, 255, 0.12)',
                border: '1.5px solid #00f0ff',
                padding: '12px 16px',
                marginBottom: '20px',
                color: '#00f0ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '15px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                boxShadow: '0 0 12px rgba(0, 240, 255, 0.25)'
              }}
            >
              <span style={{ fontSize: '18px' }}>ℹ</span>
              <span>{infoMessage}</span>
            </div>
          )}

          {/* Form Fields */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            {/* Username / Handle */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '15px',
                  color: 'var(--red-bright)',
                  marginBottom: '8px',
                  fontWeight: 700,
                  letterSpacing: '1px'
                }}
              >
                OPERATIVE HANDLE / USERNAME
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={mode === 'signin' ? 'Enter your handle (e.g. Vex_Solo)' : 'Choose a unique handle'}
                  disabled={isSubmitting}
                  autoComplete="username"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: '#040407',
                    border: '1.5px solid rgba(255, 0, 60, 0.5)',
                    color: '#ffffff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '16px',
                    padding: '13px 16px',
                    outline: 'none',
                    transition: 'border 0.2s ease, box-shadow 0.2s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#ff003c';
                    e.target.style.boxShadow = '0 0 12px rgba(255, 0, 60, 0.45)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(255, 0, 60, 0.5)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <label
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '15px',
                    color: 'var(--red-bright)',
                    fontWeight: 700,
                    letterSpacing: '1px'
                  }}
                >
                  SECURITY PASSCODE
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#a0a0b8',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13px',
                    cursor: 'pointer',
                    textDecoration: 'underline'
                  }}
                >
                  {showPassword ? 'HIDE' : 'REVEAL'}
                </button>
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                disabled={isSubmitting}
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  background: '#040407',
                  border: '1.5px solid rgba(255, 0, 60, 0.5)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '16px',
                  padding: '13px 16px',
                  outline: 'none',
                  transition: 'border 0.2s ease, box-shadow 0.2s ease'
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#ff003c';
                  e.target.style.boxShadow = '0 0 12px rgba(255, 0, 60, 0.45)';
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = 'rgba(255, 0, 60, 0.5)';
                  e.target.style.boxShadow = 'none';
                }}
              />
            </div>

            {/* Confirm Password (Only in Signup) */}
            {mode === 'signup' && (
              <div>
                <label
                  style={{
                    display: 'block',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '15px',
                    color: 'var(--red-bright)',
                    marginBottom: '8px',
                    fontWeight: 700,
                    letterSpacing: '1px'
                  }}
                >
                  CONFIRM PASSCODE
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat passcode"
                  disabled={isSubmitting}
                  autoComplete="new-password"
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    background: '#040407',
                    border: '1.5px solid rgba(255, 0, 60, 0.5)',
                    color: '#ffffff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '16px',
                    padding: '13px 16px',
                    outline: 'none',
                    transition: 'border 0.2s ease, box-shadow 0.2s ease'
                  }}
                  onFocus={(e) => {
                    e.target.style.borderColor = '#ff003c';
                    e.target.style.boxShadow = '0 0 12px rgba(255, 0, 60, 0.45)';
                  }}
                  onBlur={(e) => {
                    e.target.style.borderColor = 'rgba(255, 0, 60, 0.5)';
                    e.target.style.boxShadow = 'none';
                  }}
                />
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting}
              onMouseEnter={playHoverSfx}
              style={{
                marginTop: '12px',
                background: isSubmitting
                  ? 'rgba(100, 100, 100, 0.3)'
                  : 'linear-gradient(135deg, var(--red-neon) 0%, #990022 100%)',
                border: '1.5px solid #ff3366',
                color: '#ffffff',
                fontFamily: 'var(--font-display)',
                fontSize: '16px',
                fontWeight: 800,
                letterSpacing: '2px',
                padding: '15px 22px',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                boxShadow: isSubmitting ? 'none' : '0 0 20px rgba(255, 0, 60, 0.5)',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px',
                textTransform: 'uppercase'
              }}
            >
              {isSubmitting ? (
                <>
                  <span style={{ animation: 'spin 1s linear infinite' }}>⟳</span>
                  ESTABLISHING NEURAL LINK...
                </>
              ) : mode === 'signin' ? (
                'INITIALIZE UPLINK →'
              ) : (
                'REGISTER OPERATIVE →'
              )}
            </button>
          </form>

          {/* Divider */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              margin: '24px 0 18px 0',
              color: '#666678',
              fontFamily: 'var(--font-mono)',
              fontSize: '13px'
            }}
          >
            <div style={{ flex: 1, height: '1px', background: 'rgba(255, 0, 60, 0.25)' }} />
            <span>OR ALTERNATE ACCESS</span>
            <div style={{ flex: 1, height: '1px', background: 'rgba(255, 0, 60, 0.25)' }} />
          </div>

          {/* Bypass as Guest Button */}
          <button
            type="button"
            onClick={handleGuestBypass}
            onMouseEnter={playHoverSfx}
            style={{
              width: '100%',
              background: 'rgba(0, 240, 255, 0.06)',
              border: '1.5px solid rgba(0, 240, 255, 0.45)',
              color: '#00f0ff',
              fontFamily: 'var(--font-mono)',
              fontSize: '15px',
              fontWeight: 700,
              padding: '12px',
              cursor: 'pointer',
              letterSpacing: '1.2px',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            <span>⚡</span>
            <span>BYPASS GATEWAY AS GUEST / DEMO</span>
          </button>

          {/* Supabase Config Hint Footer */}
          {!isConfigured && (
            <div
              style={{
                marginTop: '22px',
                background: 'rgba(0, 0, 0, 0.5)',
                border: '1px dashed rgba(255, 170, 0, 0.4)',
                padding: '12px 14px',
                fontSize: '13.5px',
                fontFamily: 'var(--font-mono)',
                color: '#d4aa70',
                lineHeight: '1.45'
              }}
            >
              <strong style={{ color: '#ffaa00', display: 'block', marginBottom: '4px' }}>
                🔧 GM NOTICE // SUPABASE KEYS PENDING
              </strong>
              Currently running in local simulation mode. Accounts work in-browser. To connect your cloud Supabase database, add your <code style={{ color: '#ffffff', background: 'rgba(255,255,255,0.1)', padding: '1px 4px' }}>VITE_SUPABASE_URL</code> and <code style={{ color: '#ffffff', background: 'rgba(255,255,255,0.1)', padding: '1px 4px' }}>VITE_SUPABASE_ANON_KEY</code> to your <code style={{ color: '#ffffff', background: 'rgba(255,255,255,0.1)', padding: '1px 4px' }}>.env</code> file.
            </div>
          )}
        </div>
      </div>

        {/* Latest Update Logs Panel beside Login on Desktop, below on Mobile */}
        <LatestUpdatesPanel
          items={updatesItems}
          onSelect={(item) => {
            playClickSfx();
            setSelectedUpdate(item);
          }}
          onHover={playHoverSfx}
        />
      </div>

      <CyberModal
        isOpen={Boolean(selectedUpdate)}
        title={selectedUpdate ? `PATCH LOG // ${selectedUpdate.date}` : 'PATCH LOG'}
        onClose={() => setSelectedUpdate(null)}
        onHover={playHoverSfx}
      >
        {selectedUpdate && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--red-bright)' }}>
              DEPLOY DATE: {selectedUpdate.date}
            </div>
            <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: '#ffffff', margin: 0 }}>
              {selectedUpdate.title}
            </h3>
            <p style={{ fontFamily: 'var(--font-body)', fontSize: '15px', lineHeight: 1.6, color: '#d6d6ea', margin: 0, whiteSpace: 'pre-line' }}>
              {selectedUpdate.summary}
            </p>
          </div>
        )}
      </CyberModal>
    </div>
  );
};
