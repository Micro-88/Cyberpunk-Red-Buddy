import React, { useState, useEffect } from 'react';
import { CyberModal } from '../../ui-elements/modals/CyberModal';
import { JoinCampaignResult } from '../../types/campaign';

interface JoinCampaignModalProps {
  isOpen: boolean;
  onClose: () => void;
  onJoinCampaign: (joinCode: string) => Promise<JoinCampaignResult>;
  onHover?: () => void;
  onClickSfx?: () => void;
}

export const JoinCampaignModal: React.FC<JoinCampaignModalProps> = ({
  isOpen,
  onClose,
  onJoinCampaign,
  onHover,
  onClickSfx,
}) => {
  const [joinCode, setJoinCode] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAlreadyMember, setIsAlreadyMember] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setJoinCode('');
      setErrorMessage(null);
      setIsAlreadyMember(false);
      setIsSubmitting(false);
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    onClickSfx?.();
    setErrorMessage(null);
    setIsAlreadyMember(false);

    const trimmed = joinCode.trim();
    if (!trimmed) {
      setErrorMessage('Please enter a campaign invitation code.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onJoinCampaign(trimmed);
      if (result.success) {
        onClose();
      } else {
        setIsAlreadyMember(Boolean(result.alreadyMember));
        setErrorMessage(result.error || 'Could not join campaign.');
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to join campaign.');
    } finally {
      setIsSubmitting(false);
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
      title="JOIN EXISTING CAMPAIGN"
      onClose={handleClose}
      onHover={onHover}
      maxWidth="min(94vw, 540px)"
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
        <p
          style={{
            fontFamily: 'var(--font-body)',
            fontSize: '16px',
            color: '#c8c8dc',
            margin: 0,
          }}
        >
          Enter the invitation code provided by your Game Master to enlist as a <strong style={{ color: '#00f0ff' }}>PLAYER</strong>.
        </p>

        {errorMessage && (
          <div
            style={{
              background: isAlreadyMember ? 'rgba(255, 183, 0, 0.14)' : 'rgba(255, 0, 60, 0.15)',
              border: `1.5px solid ${isAlreadyMember ? '#ffb700' : '#ff003c'}`,
              padding: '12px 16px',
              color: isAlreadyMember ? '#ffd166' : '#ff6685',
              fontFamily: 'var(--font-mono)',
              fontSize: '14.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            <span>{isAlreadyMember ? 'ℹ' : '⚠'}</span>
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
            CAMPAIGN INVITATION CODE <span style={{ color: '#ff003c' }}>*</span>
          </label>
          <input
            type="text"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="Paste invitation code..."
            disabled={isSubmitting}
            autoFocus
            style={{
              width: '100%',
              boxSizing: 'border-box',
              background: '#040407',
              border: '1.5px solid rgba(0, 240, 255, 0.5)',
              color: '#00f0ff',
              fontFamily: 'var(--font-mono)',
              fontSize: '18px',
              fontWeight: 700,
              letterSpacing: '2px',
              padding: '13px 16px',
              outline: 'none',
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
                : 'linear-gradient(135deg, rgba(0, 240, 255, 0.25) 0%, rgba(0, 130, 170, 0.45) 100%)',
              border: '1.5px solid #00f0ff',
              color: '#ffffff',
              fontFamily: 'var(--font-display)',
              fontSize: '14px',
              fontWeight: 800,
              padding: '12px 24px',
              cursor: isSubmitting ? 'not-allowed' : 'pointer',
              letterSpacing: '1.8px',
              boxShadow: isSubmitting ? 'none' : '0 0 16px rgba(0, 240, 255, 0.3)',
            }}
          >
            {isSubmitting ? 'VERIFYING CODE...' : 'JOIN GAME'}
          </button>
        </div>
      </form>
    </CyberModal>
  );
};
