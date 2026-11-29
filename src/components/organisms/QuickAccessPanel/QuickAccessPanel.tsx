import React from 'react';
import { CyberIcon } from '../../atoms/CyberIcon/CyberIcon';
import { QuickAccessCard } from '../../molecules/QuickAccessCard/QuickAccessCard';
import { QuickAccessItemData } from '../../../types/cyberpunk';

interface QuickAccessPanelProps {
  items: QuickAccessItemData[];
  onSelect: (item: QuickAccessItemData) => void;
  onHover?: () => void;
}

export const QuickAccessPanel: React.FC<QuickAccessPanelProps> = ({
  items,
  onSelect,
  onHover
}) => {
  const topRow = items.slice(0, 3);
  const bottomRow = items.slice(3, 5);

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
          <CyberIcon name="lightning" size={14} color="#ffffff" />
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
          QUICK ACCESS
        </h2>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', flex: 1 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
          {topRow.map(item => (
            <QuickAccessCard
              key={item.id}
              title={item.title}
              description={item.description}
              icon={item.icon}
              onClick={() => onSelect(item)}
              onHover={onHover}
            />
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '14px' }}>
          {bottomRow.map(item => (
            <QuickAccessCard
              key={item.id}
              title={item.title}
              description={item.description}
              icon={item.icon}
              onClick={() => onSelect(item)}
              onHover={onHover}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
