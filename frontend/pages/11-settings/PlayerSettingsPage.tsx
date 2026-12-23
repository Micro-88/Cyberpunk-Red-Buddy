import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { updateCampaignSettingsRpc } from '../../../backend/campaigns/campaignService';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { CampaignEdition } from '../../types/campaign';
import { CAMPAIGN_EDITION_CONFIG } from '../../utils/campaignEdition';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberModal } from '../../ui-elements/modals/CyberModal';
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
    activeEdition,
    displayName,
    playerCharacters,
    activeCharacter,
    refreshCampaigns,
    switchCampaignEdition,
    exitCampaign,
    resetOnboardingProgress,
    restartCampaignTour,
  } = useCampaign();
  const { sfxEnabled, toggleAudio, playClickSfx, playHoverSfx } = useCyberAudio();
  const [notice, setNotice] = useState<string | null>(null);
  const [gmError, setGmError] = useState<string | null>(null);
  const [gmNameInput, setGmNameInput] = useState<string>(activeCampaign?.name || '');
  const [gmDescInput, setGmDescInput] = useState<string>(activeCampaign?.description || '');
  const [isSavingGmSettings, setIsSavingGmSettings] = useState<boolean>(false);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);
  const [pendingEditionSwitch, setPendingEditionSwitch] = useState<CampaignEdition | null>(null);
  const [isSwitchingEdition, setIsSwitchingEdition] = useState<boolean>(false);

  const handleConfirmEditionSwitch = async () => {
    if (!pendingEditionSwitch || isSwitchingEdition || activeRole !== 'gm') return;
    playClickSfx();
    setGmError(null);
    setNotice(null);
    setIsSwitchingEdition(true);
    const res = await switchCampaignEdition(pendingEditionSwitch);
    setIsSwitchingEdition(false);
    if (!res.success) {
      setGmError(res.error || 'Failed to switch campaign edition.');
      setPendingEditionSwitch(null);
      return;
    }
    const targetMeta = CAMPAIGN_EDITION_CONFIG[pendingEditionSwitch];
    setPendingEditionSwitch(null);
    setNotice(`Campaign edition updated to ${targetMeta.title}. All characters, inventories, custom maps, and campaign progress were preserved.`);
  };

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
    <div className="cyber-mobile-page-shell" style={{ width: '100%', minHeight: '100vh', margin: 0, padding: '12px 18px', boxSizing: 'border-box', position: 'relative' }}>
      <div
        className="cyber-mobile-page-frame"
        style={{
          border: '1.5px solid var(--red-border)',
          position: 'relative',
          background: 'rgba(8, 8, 12, 0.96)',
          boxShadow: '0 0 25px var(--red-tint-md), inset 0 0 35px var(--red-tint-xs)',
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

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: '14px' }}>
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
                    background: 'var(--red-tint-md)',
                    border: '1px solid var(--red-neon)',
                    color: 'var(--accent-label)',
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
              <div style={{ background: 'rgba(10, 10, 18, 0.94)', border: '1px solid var(--red-tint-border)', padding: '18px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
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

                  <button
                    type="button"
                    onClick={() => {
                      playClickSfx();
                      onNavigate('home');
                      void restartCampaignTour();
                      setNotice('Interactive campaign tour restarted for this campaign.');
                    }}
                    style={{
                      background: 'rgba(180, 120, 255, 0.14)',
                      border: '1px solid #b478ff',
                      color: '#e5ccff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11.5px',
                      fontWeight: 800,
                      padding: '7px 12px',
                      cursor: 'pointer',
                    }}
                  >
                    ▶ RESTART CAMPAIGN TOUR
                  </button>
                </div>
              </div>
            </div>

            {/* GM Campaign Settings Card */}
            {activeRole === 'gm' && activeCampaign && (
              <div
                style={{
                  background: 'rgba(10, 10, 18, 0.94)',
                  border: '1.5px solid var(--red-tint-border)',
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
                      background: 'var(--red-tint-sm)',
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
                        border: '1px solid var(--red-tint-border)',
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
                      border: '1px solid var(--red-tint-border)',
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
                      border: '1px solid var(--accent-highlight)',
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

                {/* Campaign Edition & Add Edgerunners Mission Kit */}
                <div
                  style={{
                    marginTop: '8px',
                    paddingTop: '14px',
                    borderTop: '1px solid rgba(255, 255, 255, 0.14)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '16px', color: CAMPAIGN_EDITION_CONFIG[activeEdition].accentColor, margin: 0 }}>
                      CAMPAIGN EDITION // {CAMPAIGN_EDITION_CONFIG[activeEdition].title.toUpperCase()}
                    </h3>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '10.5px',
                        fontWeight: 800,
                        padding: '3px 8px',
                        background: activeEdition === 'cyberpunk_edgerunners_2070s' ? 'rgba(252, 238, 9, 0.16)' : 'var(--red-tint-md)',
                        border: `1px solid ${CAMPAIGN_EDITION_CONFIG[activeEdition].accentColor}`,
                        color: CAMPAIGN_EDITION_CONFIG[activeEdition].accentColor,
                      }}
                    >
                      {CAMPAIGN_EDITION_CONFIG[activeEdition].eraTag}
                    </span>
                  </div>

                  <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14px', color: '#cfd0e4', lineHeight: 1.45 }}>
                    {CAMPAIGN_EDITION_CONFIG[activeEdition].description}
                  </p>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
                    {CAMPAIGN_EDITION_CONFIG[activeEdition].features.map((feat) => (
                      <div
                        key={feat}
                        style={{
                          background: 'rgba(5, 5, 10, 0.85)',
                          border: '1px solid rgba(255,255,255,0.12)',
                          padding: '7px 10px',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '11px',
                          color: '#d8d8ec',
                        }}
                      >
                        ▸ {feat}
                      </div>
                    ))}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginTop: '4px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: '#9c9cb4' }}>
                      Switching editions preserves all PCs, NPCs, inventories, EB, factions, and custom maps.
                    </span>
                    {activeEdition === 'cyberpunk_red_2040s' ? (
                      <button
                        type="button"
                        onClick={() => {
                          playClickSfx();
                          setPendingEditionSwitch('cyberpunk_edgerunners_2070s');
                        }}
                        style={{
                          background: 'rgba(252, 238, 9, 0.16)',
                          border: '1.5px solid #fcee09',
                          color: '#fcee09',
                          fontFamily: 'var(--font-display)',
                          fontSize: '12.5px',
                          fontWeight: 900,
                          padding: '10px 16px',
                          cursor: 'pointer',
                          letterSpacing: '1px',
                        }}
                      >
                        ⚡ ADD EDGERUNNERS MISSION KIT
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          playClickSfx();
                          setPendingEditionSwitch('cyberpunk_red_2040s');
                        }}
                        style={{
                          background: 'var(--red-tint-md)',
                          border: '1.5px solid var(--accent-highlight)',
                          color: 'var(--accent-label)',
                          fontFamily: 'var(--font-display)',
                          fontSize: '12.5px',
                          fontWeight: 900,
                          padding: '10px 16px',
                          cursor: 'pointer',
                          letterSpacing: '1px',
                        }}
                      >
                        ↺ SWITCH BACK TO CYBERPUNK RED (2040s)
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        </main>
      </div>

      <CyberModal
        isOpen={Boolean(pendingEditionSwitch)}
        title={
          pendingEditionSwitch === 'cyberpunk_edgerunners_2070s'
            ? 'Enable Edgerunners Mission Kit?'
            : 'Switch Back to Cyberpunk RED (2040s)?'
        }
        onClose={() => {
          if (!isSwitchingEdition) setPendingEditionSwitch(null);
        }}
        onHover={playHoverSfx}
        maxWidth="min(94vw, 520px)"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '15.5px', color: '#e6e6f4', lineHeight: 1.55 }}>
            {pendingEditionSwitch === 'cyberpunk_edgerunners_2070s'
              ? "This will change your campaign's rules reference, marketplace, default interactive map, and visual theme to the Cyberpunk Edgerunners (2070s) edition."
              : "This will restore the original Netrunner Role Ability guide, 24 Hour Market rules, Night City 2045 default map, and Cyberpunk RED visual theme."}
          </p>
          <div
            style={{
              background: 'rgba(0, 255, 136, 0.08)',
              border: '1px solid rgba(0, 255, 136, 0.45)',
              padding: '10px 12px',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              color: '#00ff88',
            }}
          >
            Your existing characters, inventories, EB balances, campaign members, NPCs, factions, custom maps, and campaign progress will be preserved.
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              disabled={isSwitchingEdition}
              onClick={() => setPendingEditionSwitch(null)}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#d0d0e4',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                fontWeight: 700,
                padding: '9px 14px',
                cursor: isSwitchingEdition ? 'not-allowed' : 'pointer',
              }}
            >
              CANCEL
            </button>
            <button
              type="button"
              disabled={isSwitchingEdition}
              onClick={() => void handleConfirmEditionSwitch()}
              style={{
                background:
                  pendingEditionSwitch === 'cyberpunk_edgerunners_2070s'
                    ? '#fcee09'
                    : 'var(--red-neon)',
                border: `1.5px solid ${
                  pendingEditionSwitch === 'cyberpunk_edgerunners_2070s' ? '#fff36b' : 'var(--accent-highlight)'
                }`,
                color:
                  pendingEditionSwitch === 'cyberpunk_edgerunners_2070s' ? '#070a0e' : '#ffffff',
                fontFamily: 'var(--font-display)',
                fontSize: '12.5px',
                fontWeight: 900,
                padding: '9px 16px',
                cursor: isSwitchingEdition ? 'wait' : 'pointer',
              }}
            >
              {isSwitchingEdition
                ? 'SWITCHING...'
                : pendingEditionSwitch === 'cyberpunk_edgerunners_2070s'
                ? 'ENABLE EDGERUNNERS MISSION KIT'
                : 'RESTORE CYBERPUNK RED (2040s)'}
            </button>
          </div>
        </div>
      </CyberModal>
    </div>
  );
};
