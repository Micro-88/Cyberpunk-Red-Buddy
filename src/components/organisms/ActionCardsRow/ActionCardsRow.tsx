import React from 'react';
import { FeatureActionCard } from '../FeatureActionCard/FeatureActionCard';
import { FeatureCardData } from '../../../types/cyberpunk';

interface ActionCardsRowProps {
  cards: FeatureCardData[];
  onAction: (card: FeatureCardData) => void;
  onHover?: () => void;
}

export const ActionCardsRow: React.FC<ActionCardsRowProps> = ({
  cards,
  onAction,
  onHover
}) => {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px' }}>
      {cards.map(card => (
        <FeatureActionCard
          key={card.id}
          card={card}
          onAction={() => onAction(card)}
          onHover={onHover}
        />
      ))}
    </div>
  );
};
