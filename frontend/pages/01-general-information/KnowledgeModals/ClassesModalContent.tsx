import React, { useState } from 'react';
import { useCampaign } from '../../../../backend/campaigns/CampaignContext';
import { getRolesKnowledgeForEdition, RoleDetailedInfo } from './rolesKnowledgeData';

interface ClassesModalContentProps {
  onSelectRoleInCreator?: (roleId: string) => void;
}

export const ClassesModalContent: React.FC<ClassesModalContentProps> = ({ onSelectRoleInCreator }) => {
  const { activeEdition } = useCampaign();
  const [selectedRoleId, setSelectedRoleId] = useState<string>('solo');
  const rolesList = getRolesKnowledgeForEdition(activeEdition);

  const currentRole: RoleDetailedInfo =
    rolesList.find((r) => r.id === selectedRoleId) || rolesList[1];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', fontFamily: 'var(--font-body)' }}>
      {/* Role Navigation Pills */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          overflowX: 'auto',
          paddingBottom: '12px',
          borderBottom: '1px solid var(--red-tint-strong)',
          scrollbarWidth: 'thin'
        }}
      >
        {rolesList.map((role) => {
          const isSelected = role.id === selectedRoleId;
          return (
            <button
              key={role.id}
              type="button"
              onClick={() => setSelectedRoleId(role.id)}
              style={{
                background: isSelected ? 'var(--red-neon)' : 'var(--red-tint-sm)',
                border: '1.5px solid ' + (isSelected ? '#ffffff' : 'var(--red-tint-border)'),
                color: isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.85)',
                fontFamily: 'var(--font-mono)',
                fontSize: '15px',
                fontWeight: 800,
                padding: '10px 18px',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                transition: 'all 0.18s ease',
                clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)',
                boxShadow: isSelected ? '0 0 14px var(--red-tint-border-strong)' : 'none'
              }}
            >
              {role.name.toUpperCase()}
            </button>
          );
        })}
      </div>

      {/* Role Header Banner */}
      <div
        style={{
          background: 'rgba(15, 15, 26, 0.95)',
          borderLeft: `5px solid ${currentRole.badgeColor}`,
          borderRight: '1px solid var(--red-tint-strong)',
          borderTop: '1px solid var(--red-tint-strong)',
          borderBottom: '1px solid var(--red-tint-strong)',
          padding: '20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: currentRole.badgeColor, letterSpacing: '2px', textTransform: 'uppercase', fontWeight: 'bold' }}>
              {activeEdition === 'cyberpunk_edgerunners_2070s' && currentRole.id === 'netrunner'
                ? 'EDGERUNNERS MISSION KIT (2070s) // ARCHIVE DOSSIER'
                : 'OFFICIAL CYBERPUNK RED ROLE // ARCHIVE DOSSIER'}
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', color: '#ffffff', margin: '4px 0 0 0', letterSpacing: '2.5px', fontWeight: 900 }}>
              {currentRole.name.toUpperCase()}
            </h2>
          </div>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '12.5px',
              padding: '5px 12px',
              background: 'var(--red-tint-md)',
              border: `1.5px solid ${currentRole.badgeColor}`,
              color: '#ffffff',
              fontWeight: 800,
              letterSpacing: '1px'
            }}
          >
            {currentRole.tagline}
          </span>
        </div>

        <p style={{ fontStyle: 'italic', color: 'rgba(255, 255, 255, 0.85)', fontSize: '14.5px', margin: '8px 0 0 0', borderTop: '1px dashed rgba(255, 255, 255, 0.15)', paddingTop: '8px', lineHeight: '1.5' }}>
          {currentRole.quote}
        </p>
      </div>

      {/* General Description */}
      <div style={{ background: 'rgba(10, 10, 18, 0.85)', border: '1px solid var(--red-tint-md)', padding: '18px' }}>
        <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '17px', color: 'var(--red-bright)', letterSpacing: '1.2px', margin: '0 0 10px 0', fontWeight: 800 }}>
          OVERVIEW & PHILOSOPHY
        </h4>
        <p style={{ margin: 0, fontSize: '16.5px', lineHeight: '1.65', color: '#f0f0fa' }}>
          {currentRole.generalDescription}
        </p>
      </div>

      {/* Role Ability Box */}
      <div
        style={{
          background: 'rgba(8, 8, 14, 0.95)',
          border: '1.5px solid var(--red-border)',
          padding: '20px',
          boxShadow: 'inset 0 0 20px var(--red-tint-sm)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: '#00f0ff', letterSpacing: '1.5px', fontWeight: 'bold' }}>
            SPECIAL ROLE ABILITY
          </span>
          <span style={{ color: 'rgba(255,255,255,0.4)' }}>//</span>
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', color: '#ffffff', margin: 0, letterSpacing: '1.5px', fontWeight: 800 }}>
            {currentRole.roleAbilityName.toUpperCase()}
          </h3>
        </div>

        <p style={{ fontSize: '16px', color: 'rgba(255, 255, 255, 0.9)', margin: '0 0 16px 0', lineHeight: '1.6' }}>
          {currentRole.roleAbilityDescription}
        </p>

        {/* Mechanics Sub-items */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '12px' }}>
          {currentRole.roleAbilityMechanics.map((mech, idx) => (
            <div
              key={idx}
              style={{
                background: 'var(--red-tint-xs)',
                border: '1px solid var(--red-tint-strong)',
                padding: '12px 14px',
                borderRadius: '2px'
              }}
            >
              <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '15px', color: '#00f0ff', display: 'block', marginBottom: '6px' }}>
                {mech.title}
              </strong>
              <p style={{ margin: 0, fontSize: '14.5px', color: '#d0d0e2', lineHeight: '1.55' }}>
                {mech.details}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Key Skills & Role Lifepath Two-Column Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '18px' }}>
        {/* Core Starting Skills */}
        <div style={{ background: 'rgba(10, 10, 18, 0.85)', border: '1px solid var(--red-tint-md)', padding: '18px' }}>
          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: 'var(--red-bright)', letterSpacing: '1.2px', margin: '0 0 12px 0', fontWeight: 800 }}>
            CORE STARTING SKILLS
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {currentRole.keySkills.map((skill, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'baseline',
                  paddingBottom: '6px',
                  borderBottom: '1px dashed rgba(255, 255, 255, 0.12)'
                }}
              >
                <div>
                  <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '14px', color: '#ffffff' }}>
                    {skill.name}
                  </strong>
                  <span style={{ fontSize: '12.5px', color: '#a0a0b5', display: 'block', marginTop: '2px' }}>
                    {skill.description}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11.5px',
                    padding: '3px 8px',
                    background: 'rgba(0, 240, 255, 0.12)',
                    border: '1px solid rgba(0, 240, 255, 0.35)',
                    color: '#00f0ff',
                    fontWeight: 'bold'
                  }}
                >
                  {skill.stat}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Role-Based Lifepath Questions */}
        <div style={{ background: 'rgba(10, 10, 18, 0.85)', border: '1px solid var(--red-tint-md)', padding: '18px' }}>
          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '15px', color: 'var(--red-bright)', letterSpacing: '1.2px', margin: '0 0 12px 0', fontWeight: 800 }}>
            ROLE-BASED LIFEPATH QUESTIONS
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {currentRole.roleLifepathQuestions.map((q, idx) => (
              <div key={idx}>
                <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '13.5px', color: '#00f0ff', display: 'block', marginBottom: '6px' }}>
                  {q.question}
                </strong>
                <ul style={{ margin: 0, paddingLeft: '20px', fontSize: '13px', color: '#d0d0e0', lineHeight: '1.6' }}>
                  {q.options.map((opt, oIdx) => (
                    <li key={oIdx} style={{ marginBottom: '4px' }}>{opt}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Direct CTA to Character Creator */}
      <div
        style={{
          borderTop: '1px solid var(--red-tint-border)',
          paddingTop: '16px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}
      >
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12.5px', color: '#bbbbcc' }}>
          Ready to build this operative? Jump straight to character generation with official stat points.
        </span>
        <button
          type="button"
          onClick={() => {
            window.location.hash = '#character-creator';
            onSelectRoleInCreator?.(currentRole.id);
          }}
          style={{
            background: 'var(--red-neon)',
            border: '1.5px solid var(--accent-highlight)',
            color: '#ffffff',
            fontFamily: 'var(--font-display)',
            fontSize: '13px',
            fontWeight: 800,
            letterSpacing: '1.5px',
            padding: '10px 20px',
            cursor: 'pointer',
            clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 0 100%)',
            boxShadow: '0 0 18px var(--red-tint-border-strong)'
          }}
        >
          BUILD {currentRole.name.toUpperCase()} IN CREATOR &#8599;
        </button>
      </div>
    </div>
  );
};
