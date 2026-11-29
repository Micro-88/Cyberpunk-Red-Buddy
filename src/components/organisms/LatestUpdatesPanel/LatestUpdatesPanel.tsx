import React from 'react';
import { CyberIcon } from '../../atoms/CyberIcon/CyberIcon';
import { UpdateItem } from '../../molecules/UpdateItem/UpdateItem';
import { UpdateItemData } from '../../../types/cyberpunk';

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
    <div
      style={{
        border: '1.5px solid var(--red-border)',
        background: 'rgba(10, 10, 16, 0.94)',
        padding: '16px 20px',
        position: 'relative',
        boxShadow: '0 0 20px rgba(255, 0, 60, 0.15)',
        clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          marginBottom: '16px',
          paddingBottom: '10px',
          borderBottom: '1px solid rgba(255, 0, 60, 0.3)'
        }}
      >
        <div
          style={{
            width: '24px',
            height: '24px',
            borderRadius: '50%',
            background: 'var(--red-neon)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 0 10px var(--red-neon)'
          }}
        >
          <CyberIcon name="news" size={14} color="#ffffff" />
        </div>
        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '20px',
            fontWeight: 800,
            letterSpacing: '1.8px',
            color: '#ffffff',
            textTransform: 'uppercase',
            margin: 0
          }}
        >
          LATEST UPDATES
        </h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {items.map((item, index) => (
          <UpdateItem
            key={item.id}
            date={item.date}
            title={item.title}
            summary={item.summary}
            isLast={index === items.length - 1}
            onClick={() => onSelect(item, index)}
            onHover={onHover}
          />
        ))}
      </div>
    </div>
  );
};
