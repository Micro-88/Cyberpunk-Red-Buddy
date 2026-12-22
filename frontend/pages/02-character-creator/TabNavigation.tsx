import React from 'react';

export type TabKey = 'overview' | 'stats_skills' | 'lifepath' | 'gear_combat' | 'cyberware';

interface TabItem {
  id: TabKey;
  label: string;
}

const TABS: TabItem[] = [
  { id: 'overview', label: 'OVERVIEW' },
  { id: 'stats_skills', label: 'STATS & SKILLS' },
  { id: 'lifepath', label: 'LIFEPATH' },
  { id: 'gear_combat', label: 'GEAR & COMBAT' },
  { id: 'cyberware', label: 'CYBERWARE' }
];

interface TabNavigationProps {
  activeTab: TabKey;
  onTabChange: (tab: TabKey) => void;
  onHover?: () => void;
}

export const TabNavigation: React.FC<TabNavigationProps> = ({
  activeTab,
  onTabChange,
  onHover
}) => {
  return (
    <nav
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        marginBottom: '16px',
        borderBottom: '1.5px solid var(--red-border)',
        paddingBottom: '2px',
        overflowX: 'auto'
      }}
    >
      {TABS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onTabChange(tab.id)}
            onMouseEnter={onHover}
            style={{
              padding: '11px 24px',
              fontFamily: 'var(--font-display)',
              fontSize: '14.5px',
              fontWeight: 700,
              letterSpacing: '1.5px',
              cursor: 'pointer',
              textTransform: 'uppercase',
              color: isActive ? '#ffffff' : 'var(--red-bright)',
              background: isActive
                ? 'var(--red-neon)'
                : 'linear-gradient(180deg, var(--red-tint-sm) 0%, rgba(10, 10, 15, 0.95) 100%)',
              border: '1px solid ' + (isActive ? 'var(--accent-highlight)' : 'var(--red-tint-border)'),
              borderBottom: 'none',
              clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 0 100%)',
              boxShadow: isActive ? '0 0 16px var(--red-tint-border-strong)' : 'none',
              transition: 'all 0.2s cubic-bezier(0.2, 0.8, 0.2, 1)',
              outline: 'none',
              whiteSpace: 'nowrap'
            }}
          >
            {tab.label}
          </button>
        );
      })}
    </nav>
  );
};
