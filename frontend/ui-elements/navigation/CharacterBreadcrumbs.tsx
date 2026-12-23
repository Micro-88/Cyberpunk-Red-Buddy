import React from 'react';
import { useCampaign } from '../../../backend/campaigns/CampaignContext';

interface CharacterBreadcrumbsProps {
  currentPage: string;
  onNavigate: (routeId: string) => void;
}

const PAGE_LABELS: Record<string, string> = {
  'character-creator': 'Character Creator',
  'character-overview': 'Character Overview',
  'character-sheet': 'Character Sheet',
  'character-progression': 'Character Progression',
  inventory: 'Inventory',
  'weapon-stash': 'Weapon Stash',
  cybernetics: 'Cybernetics',
  marketplace: '24 Hour Market',
  'vehicles-lifestyle': 'Vehicles & Lifestyle',
  trading: 'Crew Trading',
  downtime: 'Downtime',
  'gm-roster': 'Crew Roster',
  'player-characters': 'Player Characters',
};

const CHARACTER_ROUTES = new Set(Object.keys(PAGE_LABELS));
const VIEWED_CHARACTER_ROUTES = new Set([
  'character-overview',
  'character-sheet',
  'character-progression',
]);

export const CharacterBreadcrumbs: React.FC<CharacterBreadcrumbsProps> = ({
  currentPage,
  onNavigate,
}) => {
  const {
    activeCampaign,
    activeRole,
    activeCharacter,
    playerCharacters,
    viewedCharacterId,
    setViewedCharacterId,
    setGmRosterInitialTab,
  } = useCampaign();

  if (!activeCampaign) return null;

  const viewedCharacter =
    activeRole === 'player' &&
    VIEWED_CHARACTER_ROUTES.has(currentPage) &&
    viewedCharacterId
      ? playerCharacters.find((character) => character.id === viewedCharacterId) || activeCharacter
      : activeCharacter;
  const isCharacterRoute = CHARACTER_ROUTES.has(currentPage);
  const characterRoute = activeRole === 'gm' ? 'gm-roster' : 'character-overview';

  const openCharacter = () => {
    if (!viewedCharacter) return;
    if (activeRole === 'player') {
      setViewedCharacterId(viewedCharacter.id);
    } else {
      setGmRosterInitialTab(
        viewedCharacter.characterType === 'npc' ? 'npcs' : 'player_characters'
      );
    }
    onNavigate(characterRoute);
  };

  return (
    <nav className="character-breadcrumbs" aria-label="Breadcrumb">
      <button type="button" onClick={() => onNavigate('home')}>
        {activeCampaign.name}
      </button>
      {isCharacterRoute && viewedCharacter && (
        <>
          <span aria-hidden="true">/</span>
          <button type="button" onClick={openCharacter}>
            {viewedCharacter.characterName}
          </button>
        </>
      )}
      <span aria-hidden="true">/</span>
      <span aria-current="page">{PAGE_LABELS[currentPage] || 'Campaign'}</span>
    </nav>
  );
};
