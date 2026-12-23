import React, { useState } from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';
import { useCyberAudio } from '../../audio/useCyberAudio';
import { CyberCorner } from '../../ui-elements/cyber-decorations/CyberCorner';
import { CyberSidebar } from '../../ui-elements/navigation/CyberSidebar';
import { UserCrewBadge } from '../../ui-elements/navigation/UserCrewBadge';
import { UserProfileMenu } from '../../ui-elements/navigation/UserProfileMenu';
import { CampaignCrewModal } from '../../ui-elements/navigation/CampaignCrewModal';
import { CharacterSheetViewer } from '../../ui-elements/characters/CharacterSheetViewer';
import { LockedFeaturePreview } from '../../ui-elements/characters/LockedFeaturePreview';

interface CharacterSheetPageProps {
  onNavigate: (routeId: string) => void;
}

export const CharacterSheetPage: React.FC<CharacterSheetPageProps> = ({
  onNavigate,
}) => {
  const {
    activeCampaign,
    displayName,
    playerCharacters,
    viewedCharacterId,
    activeCharacter,
    setActiveCharacterById,
    isUpdatingActiveCharacter,
    setEditingCharacter,
  } = useCampaign();
  const { playClickSfx, playHoverSfx, playModalSfx } = useCyberAudio();
  const [isCrewModalOpen, setIsCrewModalOpen] = useState(false);

  const viewedChar =
    (viewedCharacterId
      ? playerCharacters.find((c) => c.id === viewedCharacterId)
      : null) ||
    activeCharacter ||
    playerCharacters[0] ||
    null;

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

        <header
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '14px',
            borderBottom: '1.5px solid var(--red-border)',
            paddingBottom: '12px',
            marginBottom: '16px',
          }}
        >
          <div>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: '26px',
                fontWeight: 900,
                color: '#00f0ff',
                letterSpacing: '2px',
                textTransform: 'uppercase',
                margin: 0,
              }}
            >
              CHARACTER SHEET
            </h1>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '12px',
                color: 'var(--red-bright)',
                letterSpacing: '1.3px',
                display: 'block',
                marginTop: '2px',
              }}
            >
              CAMPAIGN: {activeCampaign?.name.toUpperCase() || 'NONE'} // {viewedChar ? viewedChar.characterName.toUpperCase() : 'NO CHARACTER'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <UserCrewBadge
              onClick={() => {
                playModalSfx();
                setIsCrewModalOpen(true);
              }}
              onHover={playHoverSfx}
            />
            <UserProfileMenu onHover={playHoverSfx} onClickSfx={playClickSfx} />
          </div>
        </header>

        <main className="cyber-page-layout">
          <CyberSidebar
            activeId="character-sheet"
            onNavigate={onNavigate}
            onHover={playHoverSfx}
          />

          <section style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: 0 }}>
            {!viewedChar ? (
              <LockedFeaturePreview
                feature="character-sheet"
                onNavigate={onNavigate}
                onHover={playHoverSfx}
                onClickSfx={playClickSfx}
              />
            ) : (
              <CharacterSheetViewer
                record={viewedChar}
                ownerLabel={displayName}
                onBack={() => onNavigate('character-overview')}
                backLabel="← BACK TO CHARACTER OVERVIEW"
                onEdit={(record) => {
                  playClickSfx();
                  setEditingCharacter(record);
                  onNavigate('character-creator');
                }}
                editLabel="✎ EDIT CHARACTER"
                isActiveCharacter={activeCharacter?.id === viewedChar.id}
                onSetActive={async (record) => {
                  playModalSfx();
                  await setActiveCharacterById(record.id);
                }}
                onClearActive={async () => {
                  playClickSfx();
                  await setActiveCharacterById(null);
                }}
                isSettingActive={isUpdatingActiveCharacter}
                onHover={playHoverSfx}
                onClickSfx={playClickSfx}
              />
            )}
          </section>
        </main>
      </div>

      <CampaignCrewModal
        isOpen={isCrewModalOpen}
        onClose={() => setIsCrewModalOpen(false)}
        onHover={playHoverSfx}
      />
    </div>
  );
};
