import React, { useState } from 'react';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { getAssetUrl } from '../../utils/assets';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { HazardStripes } from '../../ui-elements/cyber-decorations/HazardStripes';
import { AudioToggle } from '../../ui-elements/navigation/AudioToggle';
import { UserProfileMenu } from '../../ui-elements/navigation/UserProfileMenu';
import { CampaignCard } from './CampaignCard';
import { CreateCampaignModal } from './CreateCampaignModal';
import { JoinCampaignModal } from './JoinCampaignModal';

export const CampaignDashboardPage: React.FC = () => {
  const { user, signOut } = useAuth();
  const {
    campaigns,
    displayName,
    isLoadingCampaigns,
    campaignsError,
    refreshCampaigns,
    createCampaign,
    joinCampaign,
    enterCampaign,
  } = useCampaign();

  const { sfxEnabled, toggleAudio, playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);

  const handleOpenCreate = () => {
    playModalSfx();
    setIsCreateOpen(true);
  };

  const handleOpenJoin = () => {
    playModalSfx();
    setIsJoinOpen(true);
  };

  const handleLogout = async () => {
    playClickSfx();
    await signOut();
  };

  return (
    <div className="dashboard-outer-container">
      <div className="dashboard-cyber-frame" style={{ gap: '22px' }}>
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* ── Top Header ── */}
        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            borderBottom: '1.5px solid var(--red-border)',
            paddingBottom: '14px',
          }}
        >
          {/* Left: Brand */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
            <img
              src={getAssetUrl('/images/logo.png')}
              alt="CYBERPUNK RED BUDDY"
              style={{
                height: '54px',
                objectFit: 'contain',
                filter: 'drop-shadow(0 0 10px rgba(255, 0, 60, 0.7))',
              }}
            />
            <div>
              <h1
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: 'clamp(18px, 2vw, 24px)',
                  fontWeight: 900,
                  color: '#ffffff',
                  letterSpacing: '2px',
                  margin: 0,
                  textTransform: 'uppercase',
                  textShadow: '0 0 12px rgba(255, 0, 60, 0.5)',
                }}
              >
                CYBERPUNK RED <span style={{ color: 'var(--red-neon)' }}>BUDDY</span>
              </h1>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  color: 'var(--red-bright)',
                  letterSpacing: '1.5px',
                  marginTop: '2px',
                }}
              >
                CAMPAIGN TERMINAL // NIGHT CITY 2045
              </div>
            </div>
          </div>

          {/* Right: Audio + Profile Dropdown & Logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <AudioToggle enabled={sfxEnabled} onToggle={toggleAudio} onHover={playHoverSfx} />
            <UserProfileMenu onHover={playHoverSfx} onClickSfx={playClickSfx} />
          </div>
        </header>

        {/* ── Welcome Banner + Primary Actions ── */}
        <section
          style={{
            background:
              'linear-gradient(105deg, rgba(255, 0, 60, 0.14) 0%, rgba(12, 12, 20, 0.94) 55%, rgba(0, 240, 255, 0.08) 100%)',
            border: '1px solid rgba(255, 0, 60, 0.4)',
            padding: 'clamp(18px, 2.5vw, 28px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '20px',
            position: 'relative',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxWidth: '680px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <HazardStripes count={4} />
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12.5px',
                  color: '#00f0ff',
                  letterSpacing: '1.8px',
                }}
              >
                NEURAL UPLINK VERIFIED
              </span>
            </div>

            <h2
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 'clamp(22px, 2.6vw, 30px)',
                fontWeight: 900,
                color: '#ffffff',
                margin: 0,
                letterSpacing: '1.5px',
                textTransform: 'uppercase',
              }}
            >
              WELCOME BACK, <span style={{ color: 'var(--red-neon)' }}>{displayName}</span>
            </h2>

            <p
              style={{
                fontFamily: 'var(--font-body)',
                fontSize: '17px',
                color: '#c8c8dc',
                margin: 0,
                lineHeight: 1.5,
              }}
            >
              Select an active campaign below to jack into Night City, launch a new table as Game Master, or join a crew using an invitation code.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleOpenCreate}
              onMouseEnter={playHoverSfx}
              disabled={Boolean(user?.isGuest)}
              style={{
                background: user?.isGuest
                  ? 'rgba(80, 80, 95, 0.25)'
                  : 'linear-gradient(135deg, var(--red-neon) 0%, #990022 100%)',
                border: `1.5px solid ${user?.isGuest ? '#555568' : '#ff3366'}`,
                color: user?.isGuest ? '#8f8fa8' : '#ffffff',
                fontFamily: 'var(--font-display)',
                fontSize: '14px',
                fontWeight: 800,
                letterSpacing: '1.8px',
                padding: '13px 22px',
                cursor: user?.isGuest ? 'not-allowed' : 'pointer',
                boxShadow: user?.isGuest ? 'none' : '0 0 20px rgba(255, 0, 60, 0.45)',
                textTransform: 'uppercase',
              }}
            >
              + CREATE GAME
            </button>

            <button
              type="button"
              onClick={handleOpenJoin}
              onMouseEnter={playHoverSfx}
              disabled={Boolean(user?.isGuest)}
              style={{
                background: user?.isGuest ? 'rgba(80, 80, 95, 0.2)' : 'rgba(0, 240, 255, 0.1)',
                border: `1.5px solid ${user?.isGuest ? '#555568' : '#00f0ff'}`,
                color: user?.isGuest ? '#8f8fa8' : '#00f0ff',
                fontFamily: 'var(--font-display)',
                fontSize: '14px',
                fontWeight: 800,
                letterSpacing: '1.8px',
                padding: '13px 22px',
                cursor: user?.isGuest ? 'not-allowed' : 'pointer',
                boxShadow: user?.isGuest ? 'none' : '0 0 14px rgba(0, 240, 255, 0.2)',
                textTransform: 'uppercase',
              }}
            >
              ◈ JOIN GAME
            </button>
          </div>
        </section>

        {/* ── Guest Warning Banner ── */}
        {user?.isGuest && (
          <div
            style={{
              background: 'rgba(255, 183, 0, 0.1)',
              border: '1.5px solid #ffb700',
              padding: '16px 20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '14px',
              fontFamily: 'var(--font-mono)',
              fontSize: '14.5px',
              color: '#ffd166',
            }}
          >
            <span>
              ⚠ Guest sessions cannot create or join cloud campaigns. Sign in or register an operative account to sync campaigns with Supabase.
            </span>
            <button
              type="button"
              onClick={handleLogout}
              style={{
                background: '#ffb700',
                border: 'none',
                color: '#07070b',
                fontFamily: 'var(--font-display)',
                fontSize: '13px',
                fontWeight: 800,
                padding: '9px 16px',
                cursor: 'pointer',
                letterSpacing: '1px',
              }}
            >
              SIGN IN / REGISTER &rarr;
            </button>
          </div>
        )}

        {/* ── Campaigns Grid Section ── */}
        <section style={{ display: 'flex', flexDirection: 'column', gap: '16px', flex: 1 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '12px',
              borderBottom: '1px solid rgba(255, 0, 60, 0.28)',
              paddingBottom: '10px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <h3
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '18px',
                  fontWeight: 800,
                  color: 'var(--red-bright)',
                  letterSpacing: '2px',
                  margin: 0,
                  textTransform: 'uppercase',
                }}
              >
                YOUR CAMPAIGNS
              </h3>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  color: '#00f0ff',
                  background: 'rgba(0, 240, 255, 0.1)',
                  border: '1px solid rgba(0, 240, 255, 0.35)',
                  padding: '2px 9px',
                }}
              >
                {campaigns.length} {campaigns.length === 1 ? 'GAME' : 'GAMES'}
              </span>
            </div>

            {!user?.isGuest && (
              <button
                type="button"
                onClick={() => {
                  playClickSfx();
                  refreshCampaigns();
                }}
                disabled={isLoadingCampaigns}
                onMouseEnter={playHoverSfx}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255, 0, 60, 0.4)',
                  color: '#c8c8dc',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  padding: '6px 12px',
                  cursor: isLoadingCampaigns ? 'not-allowed' : 'pointer',
                  letterSpacing: '1px',
                }}
              >
                {isLoadingCampaigns ? 'SYNCING...' : '↻ REFRESH'}
              </button>
            )}
          </div>

          {/* Error Banner */}
          {campaignsError && (
            <div
              style={{
                background: 'rgba(255, 0, 60, 0.14)',
                border: '1.5px solid #ff003c',
                padding: '16px 20px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '12px',
                fontFamily: 'var(--font-mono)',
                fontSize: '14.5px',
                color: '#ff6685',
              }}
            >
              <span>⚠ ERROR RETRIEVING CAMPAIGNS: {campaignsError}</span>
              <button
                type="button"
                onClick={() => {
                  playClickSfx();
                  refreshCampaigns();
                }}
                style={{
                  background: 'var(--red-neon)',
                  border: 'none',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  fontWeight: 700,
                  padding: '7px 14px',
                  cursor: 'pointer',
                }}
              >
                RETRY
              </button>
            </div>
          )}

          {/* Loading State */}
          {isLoadingCampaigns ? (
            <div
              style={{
                flex: 1,
                minHeight: '260px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '14px',
                background: 'rgba(10, 10, 16, 0.75)',
                border: '1px dashed rgba(255, 0, 60, 0.35)',
                fontFamily: 'var(--font-mono)',
                color: '#00f0ff',
              }}
            >
              <div style={{ fontSize: '28px', animation: 'pulseBar 1.2s ease-in-out infinite' }}>⚡</div>
              <div style={{ fontSize: '15px', letterSpacing: '2px' }}>
                DECRYPTING CAMPAIGN ARCHIVES...
              </div>
            </div>
          ) : campaigns.length === 0 ? (
            /* Empty State */
            <div
              style={{
                flex: 1,
                minHeight: '300px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                textAlign: 'center',
                padding: '36px 24px',
                gap: '18px',
                background:
                  'radial-gradient(circle at 50% 50%, rgba(255, 0, 60, 0.08) 0%, rgba(10, 10, 16, 0.9) 70%)',
                border: '1.5px dashed rgba(255, 0, 60, 0.45)',
              }}
            >
              <div
                style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '50%',
                  border: '2px solid var(--red-neon)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '26px',
                  color: 'var(--red-neon)',
                  boxShadow: '0 0 20px rgba(255, 0, 60, 0.35)',
                }}
              >
                ◈
              </div>

              <h4
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '22px',
                  fontWeight: 800,
                  color: '#ffffff',
                  margin: 0,
                  letterSpacing: '1.5px',
                  textTransform: 'uppercase',
                }}
              >
                NO ACTIVE CAMPAIGNS FOUND
              </h4>

              <p
                style={{
                  fontFamily: 'var(--font-body)',
                  fontSize: '17px',
                  color: '#b8b8cb',
                  maxWidth: '520px',
                  margin: 0,
                  lineHeight: 1.6,
                }}
              >
                You haven&apos;t enlisted in any Night City campaigns yet. Start your own campaign as a <strong style={{ color: '#ff4d6d' }}>Game Master</strong> or join a friend&apos;s table using their <strong style={{ color: '#00f0ff' }}>invitation code</strong>.
              </p>

              {!user?.isGuest && (
                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center', marginTop: '6px' }}>
                  <button
                    type="button"
                    onClick={handleOpenCreate}
                    onMouseEnter={playHoverSfx}
                    style={{
                      background: 'linear-gradient(135deg, var(--red-neon) 0%, #990022 100%)',
                      border: '1.5px solid #ff3366',
                      color: '#ffffff',
                      fontFamily: 'var(--font-display)',
                      fontSize: '14px',
                      fontWeight: 800,
                      letterSpacing: '1.6px',
                      padding: '12px 22px',
                      cursor: 'pointer',
                      boxShadow: '0 0 18px rgba(255, 0, 60, 0.4)',
                    }}
                  >
                    + CREATE YOUR FIRST GAME
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenJoin}
                    onMouseEnter={playHoverSfx}
                    style={{
                      background: 'rgba(0, 240, 255, 0.1)',
                      border: '1.5px solid #00f0ff',
                      color: '#00f0ff',
                      fontFamily: 'var(--font-display)',
                      fontSize: '14px',
                      fontWeight: 800,
                      letterSpacing: '1.6px',
                      padding: '12px 22px',
                      cursor: 'pointer',
                    }}
                  >
                    ◈ JOIN WITH INVITE CODE
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* Responsive Campaign Cards Grid */
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 330px), 1fr))',
                gap: '20px',
              }}
            >
              {campaigns.map((campaign) => (
                <CampaignCard
                  key={campaign.id}
                  campaign={campaign}
                  onEnter={enterCampaign}
                  onHover={playHoverSfx}
                  onClickSfx={playClickSfx}
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Modals */}
      <CreateCampaignModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreateCampaign={createCampaign}
        onHover={playHoverSfx}
        onClickSfx={playClickSfx}
      />

      <JoinCampaignModal
        isOpen={isJoinOpen}
        onClose={() => setIsJoinOpen(false)}
        onJoinCampaign={joinCampaign}
        onHover={playHoverSfx}
        onClickSfx={playClickSfx}
      />
    </div>
  );
};
