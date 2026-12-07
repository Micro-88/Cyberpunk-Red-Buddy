import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { updateCampaignSettingsRpc } from '../../../backend/campaigns/campaignService';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { PageTopHeader } from '../../ui-elements/navigation/PageTopHeader';

interface PlayerSettingsPageProps {
  onNavigate: (routeId: string) => void;
}

export const PlayerSettingsPage: React.FC<PlayerSettingsPageProps> = ({
  onNavigate,
}) => {
  const { user, signOut } = useAuth();
  const {
    activeCampaign,
    activeRole,
    displayName,
    playerCharacters,
    activeCharacter,
    refreshCampaigns,
    exitCampaign,
    resetOnboardingProgress,
  } = useCampaign();
  const { sfxEnabled, toggleAudio, playClickSfx, playHoverSfx } = useCyberAudio();
  const [notice, setNotice] = useState<string | null>(null);
  const [gmError, setGmError] = useState<string | null>(null);
  const [gmNameInput, setGmNameInput] = useState<string>(activeCampaign?.name || '');
  const [gmDescInput, setGmDescInput] = useState<string>(activeCampaign?.description || '');
  const [isSavingGmSettings, setIsSavingGmSettings] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  useEffect(() => {
    setGmNameInput(activeCampaign?.name || '');
    setGmDescInput(activeCampaign?.description || '');
  }, [activeCampaign?.id, activeCampaign?.name, activeCampaign?.description]);

  const handleSaveCampaignSettings = async (regenerateJoinCode: boolean) => {
    if (!activeCampaign || activeRole !== 'gm') return;
    playClickSfx();
    setGmError(null);
    setNotice(null);
    setIsSavingGmSettings(true);
    const res = await updateCampaignSettingsRpc({
      campaignId: activeCampaign.id,
      name: gmNameInput.trim() || activeCampaign.name,
      description: gmDescInput.trim(),
      regenerateJoinCode,
    });
    setIsSavingGmSettings(false);
    if (!res.success) {
      setGmError(res.error || 'Failed to update campaign settings.');
      return;
    }
    await refreshCampaigns();
    setNotice(
      regenerateJoinCode
        ? `Campaign join code regenerated: ${res.joinCode || 'updated'}.`
        : 'Campaign details saved.'
    );
  };

  return (
    <div style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.96)',
          boxShadow: '0 0 25px rgba(255, 0, 60, 0.15), inset 0 0 35px rgba(255, 0, 60, 0.04)',
          padding: '16px 22px 20px 22px',
        }}
      >
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        <PageTopHeader
          title="SETTINGS"
          subtitle={`OPERATIVE SYSTEM PREFERENCES // ${activeCampaign?.name.toUpperCase() || 'NO CAMPAIGN'}`}
          characterName={displayName.toUpperCase()}
          readOnlyName
          progress={100}
          onHover={playHoverSfx}
        />

        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="settings"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
            {notice && (
              <div
                style={{
                  background: 'rgba(0, 255, 136, 0.12)',
                  border: '1px solid #00ff88',
                  color: '#00ff88',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  padding: '10px 14px',
                }}
              >
                ✓ {notice}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
              {/* Profile Card */}
              <div style={{ background: 'rgba(10, 10, 18, 0.94)', border: '1px solid rgba(0, 240, 255, 0.35)', padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: '#00f0ff', margin: 0 }}>
                  OPERATIVE PROFILE
                </h2>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: '#d0d0e4', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div>Handle: <strong style={{ color: '#ffffff' }}>{displayName}</strong></div>
                  <div>Role in Campaign: <strong style={{ color: '#00ff88' }}>{(activeRole || 'player').toUpperCase()}</strong></div>
                  <div>Campaign Characters: <strong style={{ color: '#00f0ff' }}>{playerCharacters.length}</strong></div>
                  <div>Active Character: <strong style={{ color: '#ffb700' }}>{activeCharacter?.characterName || 'None Selected'}</strong></div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playClickSfx();
                    void signOut();
                  }}
                  style={{
                    alignSelf: 'flex-start',
                    marginTop: '6px',
                    background: 'rgba(255, 0, 60, 0.15)',
                    border: '1px solid var(--red-neon)',
                    color: '#ff6685',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 800,
                    padding: '8px 14px',
                    cursor: 'pointer',
                  }}
                >
                  LOGOUT OF SESSION
                </button>
              </div>

              {/* Campaign Controls */}
              <div style={{ background: 'rgba(10, 10, 18, 0.94)', border: '1px solid rgba(255, 0, 60, 0.35)', padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: 'var(--red-bright)', margin: 0 }}>
                  CAMPAIGN SESSION
                </h2>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: '#d0d0e4', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div>Active Campaign: <strong style={{ color: '#ffffff' }}>{activeCampaign?.name || 'None'}</strong></div>
                  <div>Join Code: <strong style={{ color: '#00f0ff' }}>{activeCampaign?.joinCode || '—'}</strong></div>
                  <div>Account Type: <strong>{user?.isGuest ? 'Guest Session' : 'Authenticated Operative'}</strong></div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playClickSfx();
                    exitCampaign();
                  }}
                  style={{
                    alignSelf: 'flex-start',
                    marginTop: '6px',
                    background: 'rgba(255, 183, 0, 0.14)',
                    border: '1px solid #ffb700',
                    color: '#ffd27d',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    fontWeight: 800,
                    padding: '8px 14px',
                    cursor: 'pointer',
                  }}
                >
                  ⇄ SWITCH OR LEAVE CAMPAIGN
                </button>
              </div>

              {/* Audio & Interface Preferences */}
              <div style={{ background: 'rgba(10, 10, 18, 0.94)', border: '1px solid rgba(255, 183, 0, 0.35)', padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: '#ffb700', margin: 0 }}>
                  AUDIO &amp; ONBOARDING
                </h2>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: '#d0d0e4' }}>
                  <span>Terminal Sound Effects (SFX)</span>
                  <button
                    type="button"
                    onClick={() => {
                      toggleAudio();
                      setNotice(`Terminal SFX ${!sfxEnabled ? 'enabled' : 'muted'}.`);
                    }}
                    style={{
                      background: sfxEnabled ? 'rgba(0, 255, 136, 0.16)' : 'rgba(255, 255, 255, 0.06)',
                      border: `1px solid ${sfxEnabled ? '#00ff88' : 'rgba(255,255,255,0.25)'}`,
                      color: sfxEnabled ? '#00ff88' : '#b8b8cb',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      fontWeight: 800,
                      padding: '6px 12px',
                      cursor: 'pointer',
                    }}
                  >
                    {sfxEnabled ? 'SFX: ON' : 'SFX: MUTED'}
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      onNavigate('getting-started');
                    }}
                    style={{
                      background: 'rgba(0, 240, 255, 0.12)',
                      border: '1px solid #00f0ff',
                      color: '#00f0ff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      padding: '7px 12px',
                      cursor: 'pointer',
                    }}
                  >
                    🧭 VIEW GETTING STARTED GUIDE
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      resetOnboardingProgress();
                      setNotice('Getting Started checklist steps reset for this campaign.');
                    }}
                    style={{
                      background: 'transparent',
                      border: '1px solid rgba(255, 255, 255, 0.25)',
                      color: '#b8b8cb',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      padding: '7px 12px',
                      cursor: 'pointer',
                    }}
                  >
                    ↻ RESET CHECKLIST
                  </button>
                </div>
              </div>
            </div>

            {/* GM Campaign Settings Card */}
            {activeRole === 'gm' && activeCampaign && (
              <div
                style={{
                  background: 'rgba(10, 10, 18, 0.94)',
                  border: '1.5px solid rgba(255, 0, 60, 0.45)',
                  padding: '18px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '18px', color: 'var(--red-bright)', margin: 0 }}>
                    GM CAMPAIGN SETTINGS
                  </h2>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#00f0ff', letterSpacing: '1px' }}>
                    GM AUTHORIZED ONLY
                  </span>
                </div>

                {gmError && (
                  <div
                    style={{
                      background: 'rgba(255, 0, 60, 0.14)',
                      border: '1px solid var(--red-neon)',
                      color: '#ff90a8',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      padding: '8px 12px',
                    }}
                  >
                    {gmError}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#a8a8be' }}>
                    CAMPAIGN NAME
                    <input
                      type="text"
                      value={gmNameInput}
                      onChange={(e) => setGmNameInput(e.target.value)}
                      maxLength={80}
                      style={{
                        background: 'rgba(5, 5, 10, 0.95)',
                        border: '1px solid rgba(255, 0, 60, 0.35)',
                        color: '#ffffff',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '13px',
                        padding: '8px 10px',
                      }}
                    />
                  </label>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#a8a8be' }}>
                    <span>CAMPAIGN INVITE CODE</span>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          background: 'rgba(5, 5, 10, 0.95)',
                          border: '1px solid rgba(0, 240, 255, 0.45)',
                          color: '#00f0ff',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '14px',
                          fontWeight: 900,
                          padding: '7px 12px',
                          letterSpacing: '1.5px',
                        }}
                      >
                        {activeCampaign.joinCode || '—'}
                      </span>
                      {activeCampaign.joinCode && (
                        <button
                          type="button"
                          onClick={() => {
                            playClickSfx();
                            if (navigator.clipboard?.writeText) {
                              void navigator.clipboard.writeText(activeCampaign.joinCode || '');
                            }
                            setCopiedCode(true);
                            setTimeout(() => setCopiedCode(false), 1800);
                          }}
                          style={{
                            background: 'rgba(0, 240, 255, 0.14)',
                            border: '1px solid #00f0ff',
                            color: '#00f0ff',
                            fontFamily: 'var(--font-mono)',
                            fontSize: '11px',
                            fontWeight: 800,
                            padding: '8px 10px',
                            cursor: 'pointer',
                          }}
                        >
                          {copiedCode ? '✓ COPIED' : 'COPY'}
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isSavingGmSettings}
                        onClick={() => void handleSaveCampaignSettings(true)}
                        style={{
                          background: 'rgba(255, 183, 0, 0.14)',
                          border: '1px solid #ffb700',
                          color: '#ffd27d',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11px',
                          fontWeight: 800,
                          padding: '8px 10px',
                          cursor: isSavingGmSettings ? 'wait' : 'pointer',
                        }}
                      >
                        ↻ REGENERATE CODE
                      </button>
                    </div>
                  </div>
                </div>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#a8a8be' }}>
                  CAMPAIGN DESCRIPTION / BRIEFING
                  <textarea
                    rows={3}
                    value={gmDescInput}
                    onChange={(e) => setGmDescInput(e.target.value)}
                    maxLength={600}
                    placeholder="Set campaign premise, house rules, or current arc briefing..."
                    style={{
                      background: 'rgba(5, 5, 10, 0.95)',
                      border: '1px solid rgba(255, 0, 60, 0.35)',
                      color: '#ffffff',
                      fontFamily: 'var(--font-body)',
                      fontSize: '14px',
                      padding: '8px 10px',
                      resize: 'vertical',
                    }}
                  />
                </label>

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    disabled={isSavingGmSettings || !gmNameInput.trim()}
                    onClick={() => void handleSaveCampaignSettings(false)}
                    style={{
                      background: 'var(--red-neon)',
                      border: '1px solid #ff4d79',
                      color: '#ffffff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '12px',
                      fontWeight: 800,
                      padding: '9px 16px',
                      cursor: isSavingGmSettings ? 'wait' : 'pointer',
                    }}
                  >
                    {isSavingGmSettings ? 'SAVING...' : 'SAVE CAMPAIGN SETTINGS'}
                  </button>
                </div>
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
};
