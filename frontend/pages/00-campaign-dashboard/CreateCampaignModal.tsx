import React, { useState, useEffect } from 'react';
import { CyberModal } from '../../ui-elements/modals/CyberModal';
import { CampaignEdition, CampaignSummary, CreateCampaignResult } from '../../types/campaign';
import { CAMPAIGN_EDITION_CONFIG } from '../../utils/campaignEdition';

interface CreateCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateCampaign: (
    name: string,
    description: string,
    edition?: CampaignEdition
  ) => Promise<CreateCampaignResult>;
  onHover?: () => void;
  onClickSfx?: () => void;
}

export const CreateCampaignModal: React.FC<CreateCampaignModalProps> = ({
  isOpen,
  onClose,
  onCreateCampaign,
  onHover,
  onClickSfx,
}) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedEdition, setSelectedEdition] = useState<CampaignEdition>('cyberpunk_red_2040s');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdCampaign, setCreatedCampaign] = useState<CampaignSummary | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Reset modal internal state whenever opened/closed
  useEffect(() => {
    if (!isOpen) {
      setName('');
      setDescription('');
      setSelectedEdition('cyberpunk_red_2040s');
      setErrorMessage(null);
      setIsSubmitting(false);
      setCreatedCampaign(null);
      setCopiedCode(false);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    onClickSfx?.();
    setErrorMessage(null);

    if (!name.trim()) {
      setErrorMessage('Campaign / Game Name is required.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onCreateCampaign(name, description, selectedEdition);
      if (result.error) {
        setErrorMessage(result.error);
      } else if (result.campaign) {
        setCreatedCampaign(result.campaign);
      } else {
        setErrorMessage('Unexpected response while creating campaign.');
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create campaign.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCode = async () => {
    if (!createdCampaign?.joinCode) return;
    onClickSfx?.();
    try {
      await navigator.clipboard.writeText(createdCampaign.joinCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    onClickSfx?.();
    onClose();
  };

  return (
    <CyberModal
      isOpen={isOpen}
      title={createdCampaign ? 'CAMPAIGN INITIALIZED' : 'CREATE NEW CAMPAIGN'}
      onClose={handleClose}
      onHover={onHover}
      maxWidth="min(94vw, 580px)"
    >
      {createdCampaign ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div
            style={{
              background: 'rgba(0, 240, 255, 0.08)',
              border: '1.5px solid #00f0ff',
              padding: '14px 18px',
              fontFamily: 'var(--font-mono)',
              fontSize: '15px',
              color: '#00f0ff',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <span>✓</span>
            <span>Campaign deployed to Night City Net. You have been assigned as Game Master.</span>
          </div>

          <div
            style={{
              background: 'rgba(12, 12, 20, 0.95)',
              border: '1px solid rgba(255, 0, 60, 0.45)',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div>
              <span
                style={{
                  display: 'block',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  color: '#8f8fa8',
                  letterSpacing: '1px',
                  marginBottom: '4px',
                }}
              >
                CAMPAIGN NAME
              </span>
              <div
                style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '22px',
                  fontWeight: 800,
                  color: '#ffffff',
                  letterSpacing: '1px',
                }}
              >
                {createdCampaign.name}
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <span
                  style={{
                    display: 'block',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '12px',
                    color: '#8f8fa8',
                    letterSpacing: '1px',
                    marginBottom: '6px',
                  }}
                >
                  ASSIGNED ROLE
                </span>
                <span
                  style={{
                    display: 'inline-block',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '13px',
                    fontWeight: 800,
                    letterSpacing: '1.5px',
                    padding: '4px 12px',
                    background: 'rgba(255, 0, 60, 0.2)',
                    border: '1px solid var(--red-neon)',
                    color: '#ff4d6d',
                  }}
                >
                  ★ GAME MASTER
                </span>
              </div>
            </div>

            <div>
              <span
                style={{
                  display: 'block',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '12px',
                  color: '#8f8fa8',
                  letterSpacing: '1px',
                  marginBottom: '8px',
                }}
              >
                CAMPAIGN INVITATION CODE
              </span>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '12px',
                  background: '#040407',
                  border: '1.5px solid #00f0ff',
                  padding: '12px 16px',
                  boxShadow: '0 0 16px rgba(0, 240, 255, 0.2)',
                  flexWrap: 'wrap',
                }}
              >
                <code
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '22px',
                    fontWeight: 800,
                    letterSpacing: '3px',
                    color: '#00f0ff',
                    userSelect: 'text',
                  }}
                >
                  {createdCampaign.joinCode || 'UNAVAILABLE'}
                </code>

                {createdCampaign.joinCode && (
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    onMouseEnter={onHover}
                    style={{
                      background: copiedCode ? '#00f0ff' : 'rgba(0, 240, 255, 0.14)',
                      border: '1.5px solid #00f0ff',
                      color: copiedCode ? '#050508' : '#00f0ff',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '13px',
                      fontWeight: 800,
                      padding: '8px 14px',
                      cursor: 'pointer',
                      letterSpacing: '1px',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    {copiedCode ? 'COPIED ✓' : 'COPY INVITATION CODE'}
                  </button>
                )}
              </div>
              <p
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '13px',
                  color: '#9b9bb5',
                  margin: '8px 0 0 0',
                }}
              >
                Share this code with your players so they can join via the Join Game gateway.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            onMouseEnter={onHover}
            style={{
              width: '100%',
              background: 'linear-gradient(135deg, var(--red-neon) 0%, #990022 100%)',
              border: '1.5px solid #ff3366',
              color: '#ffffff',
              fontFamily: 'var(--font-display)',
              fontSize: '15px',
              fontWeight: 800,
              letterSpacing: '2px',
              padding: '14px 20px',
              cursor: 'pointer',
              textTransform: 'uppercase',
              boxShadow: '0 0 18px rgba(255, 0, 60, 0.45)',
            }}
          >
            CONTINUE TO DASHBOARD &rarr;
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {errorMessage && (
            <div
              style={{
                background: 'rgba(255, 0, 60, 0.15)',
                border: '1.5px solid #ff003c',
                padding: '12px 16px',
                color: '#ff6685',
                fontFamily: 'var(--font-mono)',
                fontSize: '14.5px',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <span>⚠</span>
              <span>{errorMessage}</span>
            </div>
          )}

          <div>
            <label
              style={{
                display: 'block',
                fontFamily: 'var(--font-mono)',
                fontSize: '14px',
                color: 'var(--red-bright)',
                marginBottom: '8px',
                fontWeight: 700,
                letterSpacing: '1px',
              }}
            >
              CAMPAIGN / GAME NAME <span style={{ color: '#ff003c' }}>*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Chrome & Ash: Watson Lockdown"
              disabled={isSubmitting}
              maxLength={80}
              autoFocus
              style={{
                width: '100%',
                boxSizing: 'border-box',
                background: '#040407',
                border: '1.5px solid rgba(255, 0, 60, 0.5)',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '16px',
                padding: '12px 14px',
                outline: 'none',
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontFamily: 'var(--font-mono)',
                fontSize: '14px',
                color: 'var(--red-bright)',
                marginBottom: '8px',
                fontWeight: 700,
                letterSpacing: '1px',
              }}
            >
              CAMPAIGN EDITION <span style={{ color: '#ff003c' }}>*</span>
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
              {(['cyberpunk_red_2040s', 'cyberpunk_edgerunners_2070s'] as CampaignEdition[]).map(
                (edId) => {
                  const cfg = CAMPAIGN_EDITION_CONFIG[edId];
                  const isSelected = selectedEdition === edId;
                  const accent = cfg.accentColor;
                  return (
                    <button
                      key={edId}
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => {
                        onClickSfx?.();
                        setSelectedEdition(edId);
                      }}
                      onMouseEnter={onHover}
                      style={{
                        textAlign: 'left',
                        background: isSelected
                          ? edId === 'cyberpunk_edgerunners_2070s'
                            ? 'rgba(252, 238, 9, 0.12)'
                            : 'rgba(255, 0, 60, 0.14)'
                          : 'rgba(6, 6, 12, 0.9)',
                        border: `1.5px solid ${isSelected ? accent : 'rgba(255,255,255,0.18)'}`,
                        padding: '12px',
                        cursor: isSubmitting ? 'not-allowed' : 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                        boxShadow: isSelected ? `0 0 14px ${accent}33` : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                        <span
                          style={{
                            fontFamily: 'var(--font-display)',
                            fontSize: '13.5px',
                            fontWeight: 900,
                            color: isSelected ? accent : '#ffffff',
                          }}
                        >
                          {cfg.title}
                        </span>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '10px',
                            fontWeight: 800,
                            color: isSelected ? '#05050a' : '#b8b8cb',
                            background: isSelected ? accent : 'rgba(255,255,255,0.08)',
                            padding: '2px 6px',
                          }}
                        >
                          {isSelected ? 'SELECTED' : cfg.eraTag}
                        </span>
                      </div>
                      <div style={{ fontFamily: 'var(--font-body)', fontSize: '12.5px', color: '#cfd0e2', lineHeight: 1.35 }}>
                        {cfg.description}
                      </div>
                      <ul style={{ margin: '2px 0 0 0', paddingLeft: '15px', fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: '#a8a8be', display: 'grid', gap: '2px' }}>
                        {cfg.features.slice(0, 4).map((feat) => (
                          <li key={feat}>{feat}</li>
                        ))}
                      </ul>
                    </button>
                  );
                }
              )}
            </div>
          </div>

          <div>
            <label
              style={{
                display: 'block',
                fontFamily: 'var(--font-mono)',
                fontSize: '14px',
                color: 'var(--red-bright)',
                marginBottom: '8px',
                fontWeight: 700,
                letterSpacing: '1px',
              }}
            >
              DESCRIPTION <span style={{ color: '#8f8fa8', fontSize: '12px' }}>(OPTIONAL)</span>
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefing notes, session schedule, or Night City district setting..."
              disabled={isSubmitting}
              rows={4}
              maxLength={500}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                background: '#040407',
                border: '1.5px solid rgba(255, 0, 60, 0.5)',
                color: '#ffffff',
                fontFamily: 'var(--font-body)',
                fontSize: '16px',
                padding: '12px 14px',
                outline: 'none',
                resize: 'vertical',
              }}
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px',
              marginTop: '6px',
              flexWrap: 'wrap',
            }}
          >
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              onMouseEnter={onHover}
              style={{
                background: 'transparent',
                border: '1.5px solid rgba(255, 255, 255, 0.25)',
                color: '#c8c8dc',
                fontFamily: 'var(--font-display)',
                fontSize: '14px',
                fontWeight: 700,
                padding: '12px 20px',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                letterSpacing: '1.5px',
              }}
            >
              CANCEL
            </button>

            <button
              type="submit"
              disabled={isSubmitting}
              onMouseEnter={onHover}
              style={{
                background: isSubmitting
                  ? 'rgba(100, 100, 100, 0.3)'
                  : 'linear-gradient(135deg, var(--red-neon) 0%, #990022 100%)',
                border: '1.5px solid #ff3366',
                color: '#ffffff',
                fontFamily: 'var(--font-display)',
                fontSize: '14px',
                fontWeight: 800,
                padding: '12px 24px',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                letterSpacing: '1.8px',
                boxShadow: isSubmitting ? 'none' : '0 0 18px rgba(255, 0, 60, 0.45)',
              }}
            >
              {isSubmitting ? 'CREATING CAMPAIGN...' : 'CREATE GAME'}
            </button>
          </div>
        </form>
      )}
    </CyberModal>
  );
};
