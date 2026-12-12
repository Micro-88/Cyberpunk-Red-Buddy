import React from 'react';
import { CyberIcon } from '../../../ui-elements/cyber-decorations/CyberIcon';
import { UpdateItem } from './UpdateItem';
import { UpdateItemData } from '../../../types/cyberpunk';
import './LatestUpdatesPanel.css';

interface LatestUpdatesPanelProps {
  items: UpdateItemData[];
  onSelect: (item: UpdateItemData, index: number) => void;
  onHover?: () => void;
}

export const LatestUpdatesPanel: React.FC<LatestUpdatesPanelProps> = ({
  items,
  onSelect,
  onHover
}) => {
  return (
    <section className="latest-updates-panel" aria-labelledby="latest-updates-title">
      <header className="latest-updates-panel__header">
        <span className="latest-updates-panel__icon" aria-hidden="true">
          <CyberIcon name="news" size={14} color="#ffffff" />
        </span>
        <h2 className="latest-updates-panel__title" id="latest-updates-title">
          LATEST UPDATES
        </h2>
      </header>

      <div className="latest-updates-panel__list">
        {items.map((item, index) => (
          <UpdateItem
            key={item.id}
            date={item.date}
            title={item.title}
            summary={item.summary}
            onClick={() => onSelect(item, index)}
            onHover={onHover}
          />
        ))}
      </div>
    </section>
  );
};
