import React from 'react';
import {
  CreationMethod,
  CreatorSectionId,
  CreatorValidationReport,
} from './characterCreatorUtils';

export interface CreatorNavStep {
  id: CreatorSectionId;
  number: string;
  label: string;
  shortLabel: string;
  subtitle: string;
}

export const CREATOR_NAV_STEPS: CreatorNavStep[] = [
  {
    id: 'identity_role',
    number: '01',
    label: 'Identity & Role',
    shortLabel: 'Identity',
    subtitle: 'Name, Handle, Portrait, Role & Rank',
  },
  {
    id: 'core_stats',
    number: '02',
    label: 'Core Statistics',
    shortLabel: 'Stats',
    subtitle: '10 Core Attributes & Derived Vitals',
  },
  {
    id: 'skills',
    number: '03',
    label: 'Skills',
    shortLabel: 'Skills',
    subtitle: '86 Skill Points & Specialties',
  },
  {
    id: 'lifepath',
    number: '04',
    label: 'Lifepath',
    shortLabel: 'Lifepath',
    subtitle: 'Origins, Values, Contacts & Story',
  },
  {
    id: 'review_save',
    number: '05',
    label: 'Review & Save',
    shortLabel: 'Review',
    subtitle: 'Validation & Final Confirmation',
  },
];

interface CreatorNavigationPanelProps {
  activeSection: CreatorSectionId;
  onSelectSection: (section: CreatorSectionId) => void;
  validation: CreatorValidationReport;
  creationMethod: CreationMethod;
  isEditingExisting: boolean;
  isSaving: boolean;
  onSwitchMethodScreen?: () => void;
  onResetCharacter: () => void;
  onHover?: () => void;
}

export const CreatorNavigationPanel: React.FC<CreatorNavigationPanelProps> = ({
  activeSection,
  onSelectSection,
  validation,
  creationMethod,
  isEditingExisting,
  isSaving,
  onSwitchMethodScreen,
  onResetCharacter,
  onHover,
}) => {
  const statusStyles = {
    complete: { badge: '✓', color: '#00ff88', border: 'rgba(0, 255, 136, 0.35)' },
    attention: { badge: '!', color: '#ffb700', border: 'rgba(255, 183, 0, 0.4)' },
    incomplete: { badge: '○', color: 'rgba(255, 255, 255, 0.45)', border: 'rgba(255, 255, 255, 0.14)' },
  };

  return (
    <aside className="creator-nav-col">
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.95)',
          border: '1px solid var(--red-border)',
          padding: '12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          fontFamily: 'var(--font-mono)',
        }}
      >
        <div style={{ borderBottom: '1px solid rgba(255, 0, 60, 0.25)', paddingBottom: '8px' }}>
          <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.2px', fontWeight: 700 }}>
            CREATION SECTIONS
          </div>
          <div style={{ fontSize: '12px', color: '#ffffff', fontWeight: 700, marginTop: '2px' }}>
            MODE:{' '}
            <span style={{ color: '#ffb700' }}>
              {isEditingExisting ? 'EDIT SHEET' : creationMethod.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Section Buttons (Non-sequential free navigation) */}
        <nav className="creator-nav-list" aria-label="Character Creator Sections">
          {CREATOR_NAV_STEPS.map((step) => {
            const isActive = activeSection === step.id;
            const status = validation.sectionStatus[step.id];
            const styleMeta = statusStyles[status];
            const issueCount = validation.sectionIssues[step.id].length;

            return (
              <button
                key={step.id}
                type="button"
                onClick={() => onSelectSection(step.id)}
                onMouseEnter={onHover}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  padding: '9px 10px',
                  cursor: 'pointer',
                  background: isActive
                    ? 'linear-gradient(135deg, rgba(255, 0, 60, 0.24), rgba(14, 15, 24, 0.96))'
                    : 'rgba(255, 255, 255, 0.02)',
                  border: `1px solid ${isActive ? 'var(--red-neon)' : styleMeta.border}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '8px',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        color: isActive ? '#ffffff' : 'var(--red-bright)',
                      }}
                    >
                      {step.number}
                    </span>
                    <span
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: '12.5px',
                        fontWeight: 800,
                        color: '#ffffff',
                        letterSpacing: '0.6px',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {step.label}
                    </span>
                  </div>
                  <div
                    className="creator-nav-sub"
                    style={{
                      fontSize: '10px',
                      color: 'rgba(255, 255, 255, 0.56)',
                      marginTop: '2px',
                    }}
                  >
                    {issueCount > 0 ? `${issueCount} item(s) need attention` : step.subtitle}
                  </div>
                </div>

                <span
                  title={status === 'complete' ? 'Complete' : status === 'attention' ? 'Needs attention' : 'Not started'}
                  style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '2px',
                    border: `1px solid ${styleMeta.color}`,
                    color: styleMeta.color,
                    fontSize: '11px',
                    fontWeight: 900,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {styleMeta.badge}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Utility Controls */}
        <div
          style={{
            borderTop: '1px solid rgba(255, 255, 255, 0.1)',
            paddingTop: '10px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          {!isEditingExisting && onSwitchMethodScreen && (
            <button
              type="button"
              disabled={isSaving}
              onClick={onSwitchMethodScreen}
              onMouseEnter={onHover}
              style={{
                width: '100%',
                background: 'rgba(0, 240, 255, 0.08)',
                border: '1px solid rgba(0, 240, 255, 0.4)',
                color: '#00f0ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                fontWeight: 700,
                padding: '6px 8px',
                cursor: 'pointer',
              }}
            >
              ⇄ CHANGE CREATION METHOD
            </button>
          )}
          <button
            type="button"
            disabled={isSaving}
            onClick={onResetCharacter}
            onMouseEnter={onHover}
            style={{
              width: '100%',
              background: 'rgba(255, 0, 60, 0.08)',
              border: '1px solid rgba(255, 0, 60, 0.35)',
              color: '#ff6685',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 700,
              padding: '6px 8px',
              cursor: 'pointer',
            }}
          >
            ↺ RESET CHARACTER
          </button>
        </div>
      </div>
    </aside>
  );
};
