import React, { useEffect, useState, useCallback } from 'react';
import { CyberModal } from '../modals/CyberModal';
import { CyberIcon } from '../cyber-decorations/CyberIcon';
import { useAuth } from '../../../backend/auth/AuthContext';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { fetchCampaignCrewWithActiveCharacters } from '../../../backend/campaigns/campaignCharacterService';
import { CampaignMemberRecord } from '../../types/campaign';

interface CampaignCrewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onHover?: () => void;
}

export const CampaignCrewModal: React.FC<CampaignCrewModalProps> = ({
  isOpen,
  onClose,
  onHover,
}) => {
  const { user } = useAuth();
  const { activeCampaign, activeRole, activeCharacter } = useCampaign();
  const [members, setMembers] = useState<CampaignMemberRecord[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadMembers = useCallback(async () => {
    if (!activeCampaign) {
      setMembers([]);
      setErrorMessage('No active campaign selected.');
      return;
    }

    setIsLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetchCampaignCrewWithActiveCharacters(activeCampaign.id);
      if (res.error) {
        setErrorMessage(res.error);
        setMembers([]);
      } else {
        setMembers(res.members);
      }
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load campaign crew.');
      setMembers([]);
    } finally {
      setIsLoading(false);
    }
  }, [activeCampaign?.id]);

  useEffect(() => {
    if (isOpen) {
      loadMembers();
    }
  }, [isOpen, loadMembers, activeCharacter?.id]);

  // Reset member list whenever activeCampaign changes
  useEffect(() => {
    setMembers([]);
    setErrorMessage(null);
  }, [activeCampaign?.id]);

  return (
    <CyberModal
      isOpen={isOpen}
      title={activeCampaign ? `YOUR CREW // ${activeCampaign.name}` : 'YOUR CREW'}
      onClose={onClose}
      onHover={onHover}
      maxWidth="min(94vw, 800px)"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
            borderBottom: '1px solid var(--red-tint-md)',
            paddingBottom: '10px',
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            color: '#a8a8c2',
          }}
        >
          <span>CAMPAIGN ROSTER ({members.length} {members.length === 1 ? 'MEMBER' : 'MEMBERS'})</span>
          <button
            type="button"
            onClick={loadMembers}
            disabled={isLoading}
            onMouseEnter={onHover}
            style={{
              background: 'transparent',
              border: '1px solid var(--red-tint-border)',
              color: '#e0e0f0',
              fontFamily: 'var(--font-mono)',
              fontSize: '12px',
              padding: '4px 10px',
              cursor: isLoading ? 'not-allowed' : 'pointer',
            }}
          >
            {isLoading ? 'SYNCING...' : '↻ REFRESH'}
          </button>
        </div>

        {errorMessage && (
          <div
            style={{
              background: 'var(--red-tint-sm)',
              border: '1px solid var(--red-neon)',
              padding: '12px 14px',
              color: 'var(--accent-label)',
              fontFamily: 'var(--font-mono)',
              fontSize: '14px',
            }}
          >
            ⚠ {errorMessage}
          </div>
        )}

        {isLoading ? (
          <div
            style={{
              padding: '32px',
              textAlign: 'center',
              fontFamily: 'var(--font-mono)',
              color: '#00f0ff',
              fontSize: '14px',
            }}
          >
            ⚡ RETRIEVING CAMPAIGN MEMBERS...
          </div>
        ) : members.length === 0 ? (
          <div
            style={{
              padding: '28px',
              textAlign: 'center',
              background: 'rgba(12, 12, 20, 0.85)',
              border: '1px dashed var(--red-tint-border)',
              fontFamily: 'var(--font-mono)',
              color: '#9b9bb5',
              fontSize: '14px',
            }}
          >
            No members found for this campaign.
          </div>
        ) : (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 310px), 1fr))',
              gap: '12px',
            }}
          >
            {members.map((member) => {
              const isGm = member.role === 'gm';
              // Players display their active PC summary when available; GM ALWAYS keeps account profile
              const ownActiveSummary =
                !isGm &&
                user?.id === member.userId &&
                activeRole === 'player' &&
                activeCharacter?.characterType === 'pc'
                  ? {
                      characterId: activeCharacter.id,
                      characterName: activeCharacter.characterName,
                      role: activeCharacter.characterData.profile.role || 'Active Operative',
                      handle: activeCharacter.characterData.profile.handle || '',
                      portraitUrl: activeCharacter.characterData.profile.portraitUrl || '',
                      currentHp: activeCharacter.characterData.stats.currentHp ?? null,
                      maxHp: activeCharacter.characterData.stats.maxHp ?? null,
                    }
                  : null;

              const memberActiveSummary =
                !isGm && member.activeCrewCharacter
                  ? member.activeCrewCharacter
                  : !isGm && member.activeCharacter
                  ? {
                      characterId: member.activeCharacter.id,
                      characterName: member.activeCharacter.characterName,
                      role: member.activeCharacter.characterData.profile.role || 'Active Operative',
                      handle: member.activeCharacter.characterData.profile.handle || '',
                      portraitUrl: member.activeCharacter.characterData.profile.portraitUrl || '',
                      currentHp: member.activeCharacter.characterData.stats.currentHp ?? null,
                      maxHp: member.activeCharacter.characterData.stats.maxHp ?? null,
                    }
                  : ownActiveSummary;

              const joinedDate = member.joinedAt
                ? new Date(member.joinedAt).toLocaleDateString('en-US', {
                    month: 'short',
                    day: '2-digit',
                    year: 'numeric',
                  })
                : null;

              return (
                <div
                  key={`${member.campaignId}-${member.userId}`}
                  style={{
                    background: 'rgba(12, 12, 20, 0.94)',
                    border: `1px solid ${
                      isGm
                        ? 'var(--red-tint-border-strong)'
                        : memberActiveSummary
                        ? 'rgba(0, 255, 136, 0.5)'
                        : 'rgba(0, 240, 255, 0.35)'
                    }`,
                    padding: '12px 14px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '12px',
                  }}
                >
                  {/* Avatar / Character Portrait */}
                  <div
                    style={{
                      width: '52px',
                      height: '52px',
                      borderRadius: memberActiveSummary ? '4px' : '50%',
                      border: `2px solid ${isGm ? 'var(--red-neon)' : memberActiveSummary ? '#00ff88' : '#00f0ff'}`,
                      background: '#050509',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      flexShrink: 0,
                    }}
                  >
                    {memberActiveSummary ? (
                      memberActiveSummary.portraitUrl ? (
                        <img
                          src={memberActiveSummary.portraitUrl}
                          alt={memberActiveSummary.characterName}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        <svg viewBox="0 0 80 100" style={{ width: '34px', height: '42px' }}>
                          <path
                            d="M40 18 C30 18 24 25 24 35 C24 45 30 52 40 52 C50 52 56 45 56 35 C56 25 50 18 40 18 Z"
                            fill="rgba(0, 240, 255, 0.8)"
                          />
                          <path
                            d="M16 88 C16 66 26 58 40 58 C54 58 64 66 64 88 Z"
                            fill="rgba(0, 240, 255, 0.8)"
                          />
                        </svg>
                      )
                    ) : member.avatarUrl ? (
                      <img
                        src={member.avatarUrl}
                        alt={member.username}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <CyberIcon name="user" size={24} color={isGm ? 'var(--red-bright)' : '#00f0ff'} />
                    )}
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <span
                        style={{
                          fontFamily: 'var(--font-display)',
                          fontSize: '15px',
                          fontWeight: 800,
                          color: '#ffffff',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {memberActiveSummary
                          ? memberActiveSummary.characterName
                          : member.displayName || member.username}
                      </span>

                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '10.5px',
                          fontWeight: 800,
                          padding: '2px 7px',
                          background: isGm ? 'var(--red-tint-md)' : 'rgba(0, 240, 255, 0.14)',
                          border: `1px solid ${isGm ? 'var(--red-neon)' : '#00f0ff'}`,
                          color: isGm ? 'var(--accent-highlight)' : '#00f0ff',
                          flexShrink: 0,
                        }}
                      >
                        {isGm ? 'GAME MASTER' : 'PLAYER'}
                      </span>
                    </div>

                    {memberActiveSummary ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', marginTop: '3px' }}>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: '#00ff88', fontWeight: 700 }}>
                          {memberActiveSummary.role || 'Active Operative'}
                          {memberActiveSummary.handle ? ` // "${memberActiveSummary.handle}"` : ''}
                          {memberActiveSummary.currentHp !== null && memberActiveSummary.maxHp !== null
                            ? ` • HP ${memberActiveSummary.currentHp}/${memberActiveSummary.maxHp}`
                            : ''}
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', color: '#9b9bb5' }}>
                          Player: <strong style={{ color: '#00f0ff' }}>{member.username}</strong>
                          {joinedDate ? ` • Joined ${joinedDate}` : ''}
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '12px',
                          color: '#9b9bb5',
                          marginTop: '3px',
                        }}
                      >
                        @{member.username}
                        {joinedDate ? ` • Joined ${joinedDate}` : ''}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </CyberModal>
  );
};
