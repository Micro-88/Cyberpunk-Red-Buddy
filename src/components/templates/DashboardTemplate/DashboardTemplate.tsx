import React from 'react';
import { CyberCorner } from '../../atoms/CyberCorner/CyberCorner';
import './DashboardTemplate.css';

export interface DashboardTemplateProps {
  header: React.ReactNode;
  sidebarLeft: React.ReactNode;
  centerContent: React.ReactNode;
  sidebarRight?: React.ReactNode;
  footer: React.ReactNode;
}

export const DashboardTemplate: React.FC<DashboardTemplateProps> = ({
  header,
  sidebarLeft,
  centerContent,
  sidebarRight,
  footer
}) => {
  const isTwoColumn = !sidebarRight;

  return (
    <div className="dashboard-outer-container">
      <div className="dashboard-cyber-frame">
        {/* Corner Accents */}
        <CyberCorner position="tl" />
        <CyberCorner position="tr" />
        <CyberCorner position="bl" />
        <CyberCorner position="br" />

        {/* Header Slot */}
        {header}

        {/* Dashboard Grid (3-column if sidebarRight provided, 2-column if not) */}
        <main className={`dashboard-main-grid ${isTwoColumn ? 'two-column' : ''}`}>
          <aside className="dashboard-sidebar-left">
            {sidebarLeft}
          </aside>

          <section className="dashboard-center-content">
            {centerContent}
          </section>

          {sidebarRight && (
            <aside className="dashboard-sidebar-right">
              {sidebarRight}
            </aside>
          )}
        </main>

        {/* Footer Slot */}
        {footer}
      </div>
    </div>
  );
};
