import React, { useEffect, useState } from 'react';
import {
  CampaignMapGigParticipantRecord,
  CampaignMapPoiRecord,
} from '../../types/map';

interface MapGigCompletionModalProps {
  isOpen: boolean;
  poi: CampaignMapPoiRecord | null;
  participants: CampaignMapGigParticipantRecord[];
  isSubmitting: boolean;
  onClose: () => void;
  onConfirmComplete: (ipAwards: Array<{ characterId: string; amountIp: number }>) => Promise<void>;
}

export const MapGigCompletionModal: React.FC<MapGigCompletionModalProps> = ({
  isOpen,
  poi,
  participants,
  isSubmitting,
  onClose,
  onConfirmComplete,
}) => {
  const [ipValues, setIpValues] = useState<Record<string, string>>({});
  const [bulkIp, setBulkIp] = useState('50');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLocalError(null);
    const initial: Record<string, string> = {};
    for (const p of participants) {
      initial[p.characterId] = '0';
    }
    setIpValues(initial);
  }, [isOpen, participants]);

  if (!isOpen || !poi) return null;

  const rewardEb = Math.max(0, Number(poi.additionalData?.rewardEb ?? 0));
  const missionTitle = poi.additionalData?.missionTitle || poi.name;

  const handleApplyAll = () => {
    const parsed = Number(bulkIp);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    const clean = String(Math.floor(parsed));
    const next: Record<string, string> = {};
    for (const p of participants) {
      next[p.characterId] = clean;
    }
    setIpValues(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const awards: Array<{ characterId: string; amountIp: number }> = [];
    for (const p of participants) {
      const raw = (ipValues[p.characterId] ?? '0').trim();
      const num = raw === '' ? 0 : Number(raw);
      if (!Number.isFinite(num) || num < 0 || !Number.isInteger(num)) {
        setLocalError(`Enter a whole non-negative IP amount for ${p.handle || p.characterName}.`);
        return;
      }
      awards.push({ characterId: p.characterId, amountIp: num });
    }
    await onConfirmComplete(awards);
  };

  return (
    <div
      className="cyber-modal-backdrop"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 3100,
        background: 'rgba(4, 4, 9, 0.88)',
        backdropFilter: 'blur(5px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px',
      }}
      onClick={isSubmitting ? undefined : onClose}
    >
      <form
        className="cyber-modal-dialog"
        onSubmit={(e) => void handleSubmit(e)}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '580px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#0a0a10',
          border: '1.5px solid #00ff88',
          padding: '20px',
          display: 'grid',
          gap: '14px',
          boxShadow: '0 0 28px rgba(0, 255, 136, 0.25)',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '10.5px', color: '#00ff88', letterSpacing: '1px' }}>
              COMPLETE GIG &amp; DISTRIBUTE REWARDS
            </div>
            <h3 style={{ margin: '2px 0 0', color: '#ffffff', fontFamily: 'var(--font-display)', fontSize: '18px' }}>
              {missionTitle}
            </h3>
          </div>
          {!isSubmitting && (
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#ffffff',
                padding: '4px 10px',
                cursor: 'pointer',
              }}
            >
              ✕
            </button>
          )}
        </div>

        <div
          style={{
            padding: '10px 12px',
            background: 'rgba(255, 183, 0, 0.08)',
            border: '1px solid rgba(255, 183, 0, 0.4)',
            color: '#ffd166',
            fontSize: '12px',
          }}
        >
          AUTOMATIC EB PAYOUT:{' '}
          <strong>
            {rewardEb > 0 ? `+${rewardEb.toLocaleString()} eb per participant` : '0 eb'}
          </strong>{' '}
          will be added automatically to each joined character&apos;s wallet upon confirmation.
        </div>

        {localError && (
          <div role="alert" style={{ padding: '8px 10px', border: '1px solid var(--accent-highlight)', color: '#ff8297', fontSize: '12px' }}>
            {localError}
          </div>
        )}

        {participants.length === 0 ? (
          <div style={{ padding: '16px', border: '1px dashed rgba(255,255,255,0.2)', color: '#a5a5b5', fontSize: '12px', textAlign: 'center' }}>
            No players joined this Gig. Confirming will mark the Gig as Completed with no EB/IP payout.
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11.5px', color: '#00f0ff' }}>
                PARTICIPANTS ({participants.length}) // ASSIGN IMPROVEMENT POINTS
              </span>
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={bulkIp}
                  onChange={(e) => setBulkIp(e.target.value)}
                  style={{
                    width: '74px',
                    background: '#050509',
                    border: '1px solid rgba(0, 240, 255, 0.45)',
                    color: '#ffffff',
                    padding: '5px 8px',
                    fontSize: '12px',
                    fontFamily: 'var(--font-mono)',
                  }}
                  aria-label="Bulk IP amount"
                />
                <button
                  type="button"
                  onClick={handleApplyAll}
                  style={{
                    background: 'rgba(0, 240, 255, 0.14)',
                    border: '1px solid #00f0ff',
                    color: '#00f0ff',
                    padding: '5px 10px',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    fontFamily: 'var(--font-mono)',
                  }}
                >
                  APPLY TO ALL
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gap: '8px' }}>
              {participants.map((p) => {
                const initialLetter = (p.handle || p.characterName || p.playerName || '?')
                  .trim()
                  .charAt(0)
                  .toUpperCase();
                return (
                  <div
                    key={p.characterId}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr auto',
                      gap: '12px',
                      alignItems: 'center',
                      padding: '10px 12px',
                      background: 'rgba(255, 255, 255, 0.035)',
                      border: '1px solid rgba(255, 255, 255, 0.14)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                      {p.portraitUrl ? (
                        <img
                          src={p.portraitUrl}
                          alt={p.handle || p.characterName}
                          style={{
                            width: '38px',
                            height: '38px',
                            objectFit: 'cover',
                            borderRadius: '4px',
                            border: '1px solid #00f0ff',
                            flexShrink: 0,
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '4px',
                            border: '1px solid #00f0ff',
                            background: 'rgba(0, 240, 255, 0.12)',
                            color: '#00f0ff',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: '15px',
                            flexShrink: 0,
                          }}
                        >
                          {initialLetter}
                        </div>
                      )}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ color: '#ffffff', fontWeight: 700, fontSize: '13px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.playerName}
                        </div>
                        <div style={{ color: '#00f0ff', fontSize: '11.5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {p.handle || p.characterName}
                        </div>
                      </div>
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        paddingLeft: '12px',
                        borderLeft: '1px solid rgba(255, 255, 255, 0.18)',
                      }}
                    >
                      <label style={{ fontSize: '11px', color: '#ffd166', whiteSpace: 'nowrap' }}>
                        IP REWARD
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1}
                        value={ipValues[p.characterId] ?? '0'}
                        onChange={(e) =>
                          setIpValues((prev) => ({
                            ...prev,
                            [p.characterId]: e.target.value,
                          }))
                        }
                        aria-label={`IP reward for ${p.playerName} (${p.handle || p.characterName})`}
                        style={{
                          width: '86px',
                          background: '#050509',
                          border: '1px solid rgba(0, 255, 136, 0.5)',
                          color: '#ffffff',
                          padding: '6px 9px',
                          fontSize: '13px',
                          fontWeight: 700,
                          fontFamily: 'var(--font-mono)',
                          textAlign: 'right',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.12)' }}>
          {!isSubmitting && (
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.28)',
                color: '#ffffff',
                padding: '8px 16px',
                fontFamily: 'var(--font-mono)',
                cursor: 'pointer',
              }}
            >
              CANCEL
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            style={{
              background: '#00ff88',
              border: '1px solid #00ff88',
              color: '#040608',
              padding: '8px 18px',
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              cursor: isSubmitting ? 'wait' : 'pointer',
            }}
          >
            {isSubmitting ? 'COMPLETING GIG...' : 'CONFIRM COMPLETE & PAY OUT'}
          </button>
        </div>
      </form>
    </div>
  );
};
