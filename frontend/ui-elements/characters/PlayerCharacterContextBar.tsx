import React from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';

interface PlayerCharacterContextBarProps {
  onNavigate?: (routeId: string) => void;
  onActivated?: () => void;
}

export const PlayerCharacterContextBar: React.FC<PlayerCharacterContextBarProps> = ({
  onNavigate,
  onActivated,
}) => {
  const {
    activeRole,
    playerCharacters,
    activeCharacter,
    requestedSubmenuCharacterId,
    setRequestedSubmenuCharacterId,
    setActiveCharacterById,
    isUpdatingActiveCharacter,
  } = useCampaign();

  if (activeRole !== 'player') return null;

  const requestedChar = requestedSubmenuCharacterId
    ? playerCharacters.find((c) => c.id === requestedSubmenuCharacterId) || null
    : null;

  const handleActivate = async (charId: string) => {
    const res = await setActiveCharacterById(charId);
    if (res.success) {
      if (requestedSubmenuCharacterId === charId) {
        setRequestedSubmenuCharacterId(null);
      }
      onActivated?.();
    }
  };

  // Case 1: User has characters, but no active character selected yet -> 1-click prompt
  if (playerCharacters.length > 0 && !activeCharacter) {
    return (
      <div
        style={{
          background: 'rgba(255, 183, 0, 0.1)',
          border: '1.5px solid #ffb700',
          padding: '12px 16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <span style={{ color: '#ffb700', fontSize: '12.5px', fontWeight: 800 }}>
            ⚠ NO ACTIVE CHARACTER SELECTED — PICK AN OPERATIVE TO ACTIVATE:
          </span>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('player-characters')}
              style={{
                background: 'transparent',
                border: '1px solid rgba(0, 240, 255, 0.45)',
                color: '#00f0ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                padding: '4px 9px',
                cursor: 'pointer',
              }}
            >
              VIEW ROSTER
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {playerCharacters.map((char) => (
            <button
              key={char.id}
              type="button"
              disabled={isUpdatingActiveCharacter}
              onClick={() => handleActivate(char.id)}
              style={{
                background:
                  requestedChar?.id === char.id
                    ? 'rgba(0, 255, 136, 0.2)'
                    : 'rgba(12, 12, 20, 0.92)',
                border: `1.5px solid ${
                  requestedChar?.id === char.id ? '#00ff88' : 'rgba(255, 183, 0, 0.55)'
                }`,
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                fontWeight: 700,
                padding: '7px 12px',
                cursor: isUpdatingActiveCharacter ? 'not-allowed' : 'pointer',
              }}
            >
              ● SET ACTIVE: {char.characterName.toUpperCase()}
              {char.characterData?.profile?.role
                ? ` (${char.characterData.profile.role})`
                : ''}
            </button>
          ))}
        </div>
      </div>
    );
  }

  // Case 2: Active character exists, but player clicked into this page from another character's submenu
  if (requestedChar && activeCharacter && requestedChar.id !== activeCharacter.id) {
    return (
      <div
        style={{
          background: 'rgba(0, 240, 255, 0.08)',
          border: '1.5px solid rgba(0, 240, 255, 0.6)',
          padding: '10px 14px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '10px',
          fontFamily: 'var(--font-mono)',
          fontSize: '12px',
        }}
      >
        <div style={{ color: '#d8f9ff' }}>
          <strong style={{ color: '#00f0ff' }}>SUBMENU TARGET NOTICE:</strong> You clicked from{' '}
          <strong style={{ color: '#ffffff' }}>{requestedChar.characterName}</strong>&apos;s submenu, while{' '}
          <strong style={{ color: '#00ff88' }}>{activeCharacter.characterName}</strong> is currently{' '}
          <strong>Active</strong>. Management pages always edit your Active Character.
        </div>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            disabled={isUpdatingActiveCharacter}
            onClick={() => handleActivate(requestedChar.id)}
            style={{
              background: 'rgba(0, 255, 136, 0.16)',
              border: '1px solid #00ff88',
              color: '#00ff88',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              fontWeight: 800,
              padding: '5px 11px',
              cursor: isUpdatingActiveCharacter ? 'not-allowed' : 'pointer',
            }}
          >
            {isUpdatingActiveCharacter
              ? 'SWITCHING...'
              : `SWITCH ACTIVE TO ${requestedChar.characterName.toUpperCase()}`}
          </button>
          <button
            type="button"
            onClick={() => setRequestedSubmenuCharacterId(null)}
            style={{
              background: 'transparent',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              color: '#b8b8cb',
              fontFamily: 'var(--font-mono)',
              fontSize: '11.5px',
              padding: '5px 9px',
              cursor: 'pointer',
            }}
          >
            KEEP {activeCharacter.characterName.toUpperCase()}
          </button>
        </div>
      </div>
    );
  }

  return null;
};
