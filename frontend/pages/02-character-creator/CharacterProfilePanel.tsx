import React, { useRef, useState } from 'react';
import { CharacterProfile } from '../../types/character';
import { CYBERPUNK_ROLES } from './characterRulesData';

interface CharacterProfilePanelProps {
  profile: CharacterProfile;
  onChange: (updatedProfile: Partial<CharacterProfile>) => void;
  onQuickBuildStreetrat?: () => void;
  onQuickBuildEdgerunner?: () => void;
  onHover?: () => void;
}

export const CharacterProfilePanel: React.FC<CharacterProfilePanelProps> = ({
  profile,
  onChange,
  onQuickBuildStreetrat,
  onQuickBuildEdgerunner,
  onHover
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [notesHeight, setNotesHeight] = useState<number>(110);

  const handlePortraitUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          onChange({ portraitUrl: event.target.result as string });
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRoleChange = (roleName: string) => {
    const matched = CYBERPUNK_ROLES.find(r => r.name === roleName);
    if (matched) {
      onChange({
        role: matched.name,
        roleAbility: matched.ability
      });
    } else {
      onChange({ role: roleName });
    }
  };

  return (
    <div
      style={{
        border: '1px solid var(--red-border)',
        background: 'rgba(10, 10, 15, 0.92)',
        padding: '14px 16px',
        position: 'relative',
        boxShadow: '0 0 15px rgba(255, 0, 60, 0.1)',
        clipPath: 'polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))'
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '14px',
          paddingBottom: '8px',
          borderBottom: '1px solid rgba(255, 0, 60, 0.25)'
        }}
      >
        <span style={{ color: 'var(--red-neon)', fontSize: '15px' }}>👤</span>
        <h2
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '16px',
            fontWeight: 800,
            letterSpacing: '1.5px',
            color: '#ffffff',
            textTransform: 'uppercase',
            margin: 0
          }}
        >
          CHARACTER PROFILE
        </h2>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr', gap: '16px' }}>
        {/* Portrait Column */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '120px',
              height: '140px',
              border: '1.5px solid var(--red-border)',
              background: '#040406',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
              position: 'relative',
              boxShadow: 'inset 0 0 15px rgba(0, 0, 0, 0.9), 0 0 10px rgba(255, 0, 60, 0.2)'
            }}
          >
            {profile.portraitUrl ? (
              <img
                src={profile.portraitUrl}
                alt="Operative Portrait"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  background: 'radial-gradient(circle at center, rgba(255, 0, 60, 0.25) 0%, #08080c 70%)'
                }}
              >
                {/* Red Cyber Silhouette SVG */}
                <svg viewBox="0 0 80 100" style={{ width: '70px', height: '90px' }}>
                  <path
                    d="M40 18 C30 18 24 25 24 35 C24 45 30 52 40 52 C50 52 56 45 56 35 C56 25 50 18 40 18 Z"
                    fill="rgba(255, 0, 60, 0.85)"
                  />
                  <path
                    d="M16 88 C16 66 26 58 40 58 C54 58 64 66 64 88 Z"
                    fill="rgba(255, 0, 60, 0.85)"
                  />
                  <line x1="10" y1="92" x2="70" y2="92" stroke="var(--red-neon)" strokeWidth="1.5" />
                </svg>
              </div>
            )}
          </div>

          <input
            type="file"
            ref={fileInputRef}
            onChange={handlePortraitUpload}
            accept="image/*"
            style={{ display: 'none' }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onMouseEnter={onHover}
            style={{
              background: 'rgba(255, 0, 60, 0.1)',
              border: '1px solid var(--red-border)',
              color: 'var(--red-bright)',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.5px',
              padding: '5px 8px',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '4px',
              width: '100%',
              justifyContent: 'center'
            }}
          >
            <span>📷</span>
            <span>UPLOAD PORTRAIT</span>
          </button>
        </div>

        {/* Inputs Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            {/* Handle */}
            <div>
              <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '14.5px', color: 'var(--red-bright)', marginBottom: '4px' }}>
                Handle
              </label>
              <input
                type="text"
                placeholder="Enter handle..."
                value={profile.handle}
                onChange={(e) => onChange({ handle: e.target.value })}
                style={{
                  width: '100%',
                  background: '#07070b',
                  border: '1px solid rgba(255, 0, 60, 0.4)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '15px',
                  padding: '7px 10px',
                  borderRadius: '2px',
                  outline: 'none'
                }}
              />
            </div>

            {/* Role Dropdown */}
            <div>
              <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '14.5px', color: 'var(--red-bright)', marginBottom: '4px' }}>
                Role
              </label>
              <select
                value={profile.role}
                onChange={(e) => handleRoleChange(e.target.value)}
                style={{
                  width: '100%',
                  background: '#07070b',
                  border: '1px solid rgba(255, 0, 60, 0.4)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '15px',
                  padding: '7px 10px',
                  borderRadius: '2px',
                  outline: 'none',
                  cursor: 'pointer'
                }}
              >
                <option value="">Select role...</option>
                {CYBERPUNK_ROLES.map((r) => (
                  <option key={r.id} value={r.name}>
                    {r.name}
                  </option>
                ))}
              </select>

              {/* Streetrat & Edgerunner Quick Builder Buttons */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', marginTop: '6px' }}>
                <button
                  type="button"
                  onClick={onQuickBuildStreetrat}
                  onMouseEnter={onHover}
                  title="Streetrat: Official rulebook template. 1d10 Stat Table + preset Role Skill Package (86 pts)"
                  style={{
                    background: 'rgba(255, 0, 60, 0.12)',
                    border: '1px solid var(--red-border)',
                    color: 'var(--red-bright)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.5px',
                    padding: '5px 4px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseOver={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255, 0, 60, 0.28)';
                    (e.currentTarget as HTMLButtonElement).style.color = '#ffffff';
                  }}
                  onMouseOut={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(255, 0, 60, 0.12)';
                    (e.currentTarget as HTMLButtonElement).style.color = 'var(--red-bright)';
                  }}
                >
                  <span>🎲</span>
                  <span>STREETRAT</span>
                </button>

                <button
                  type="button"
                  onClick={onQuickBuildEdgerunner}
                  onMouseEnter={onHover}
                  title="Edgerunner: Fast & Dirty. 1d10 Stat Table + randomized Role Skill Package (86 pts)"
                  style={{
                    background: 'rgba(0, 240, 255, 0.1)',
                    border: '1px solid rgba(0, 240, 255, 0.45)',
                    color: '#00f0ff',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    fontWeight: 700,
                    letterSpacing: '0.5px',
                    padding: '5px 4px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '4px',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseOver={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0, 240, 255, 0.25)';
                    (e.currentTarget as HTMLButtonElement).style.color = '#ffffff';
                  }}
                  onMouseOut={(e) => {
                    (e.currentTarget as HTMLButtonElement).style.background = 'rgba(0, 240, 255, 0.1)';
                    (e.currentTarget as HTMLButtonElement).style.color = '#00f0ff';
                  }}
                >
                  <span>⚡</span>
                  <span>EDGERUNNER</span>
                </button>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 75px', gap: '10px' }}>
            {/* Role Ability */}
            <div>
              <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '14.5px', color: 'var(--red-bright)', marginBottom: '4px' }}>
                Role Ability
              </label>
              <input
                type="text"
                value={profile.roleAbility}
                onChange={(e) => onChange({ roleAbility: e.target.value })}
                placeholder="Select or enter ability..."
                style={{
                  width: '100%',
                  background: '#07070b',
                  border: '1px solid rgba(255, 0, 60, 0.4)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '15px',
                  padding: '7px 10px',
                  borderRadius: '2px',
                  outline: 'none'
                }}
              />
            </div>

            {/* Ability Rank */}
            <div>
              <label style={{ display: 'block', fontFamily: 'var(--font-mono)', fontSize: '14.5px', color: 'var(--red-bright)', marginBottom: '4px' }}>
                Rank
              </label>
              <input
                type="number"
                min={0}
                max={10}
                value={profile.roleAbilityRank}
                onChange={(e) => onChange({ roleAbilityRank: Math.max(0, Math.min(10, parseInt(e.target.value, 10) || 0)) })}
                style={{
                  width: '100%',
                  background: '#07070b',
                  border: '1px solid rgba(255, 0, 60, 0.4)',
                  color: '#ffffff',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '15px',
                  fontWeight: 700,
                  textAlign: 'center',
                  padding: '7px 6px',
                  borderRadius: '2px',
                  outline: 'none'
                }}
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label style={{ fontFamily: 'var(--font-mono)', fontSize: '14.5px', color: 'var(--red-bright)' }}>
                  Notes
                </label>
                <div style={{ display: 'flex', gap: '4px' }}>
                  <button
                    type="button"
                    onClick={() => setNotesHeight(h => Math.min(450, h + 60))}
                    onMouseEnter={onHover}
                    title="Increase notes height"
                    style={{
                      background: 'rgba(255, 0, 60, 0.15)',
                      border: '1px solid rgba(255, 0, 60, 0.4)',
                      color: 'var(--red-bright)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      padding: '1px 6px',
                      cursor: 'pointer',
                      borderRadius: '2px'
                    }}
                  >
                    + TALLER
                  </button>
                  <button
                    type="button"
                    onClick={() => setNotesHeight(h => Math.max(80, h - 60))}
                    onMouseEnter={onHover}
                    title="Decrease notes height"
                    style={{
                      background: 'rgba(255, 0, 60, 0.15)',
                      border: '1px solid rgba(255, 0, 60, 0.4)',
                      color: 'var(--red-bright)',
                      fontFamily: 'var(--font-mono)',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      padding: '1px 6px',
                      cursor: 'pointer',
                      borderRadius: '2px'
                    }}
                  >
                    − SHORTER
                  </button>
                </div>
              </div>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255, 255, 255, 0.6)' }}>
                {profile.notes.length}/1000
              </span>
            </div>
            <textarea
              maxLength={1000}
              placeholder="Add notes about your character (or drag bottom-right corner to expand)..."
              value={profile.notes}
              onChange={(e) => onChange({ notes: e.target.value })}
              style={{
                width: '100%',
                minHeight: '85px',
                height: `${notesHeight}px`,
                background: '#07070b',
                border: '1px solid rgba(255, 0, 60, 0.4)',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '14px',
                padding: '8px 10px',
                borderRadius: '2px',
                outline: 'none',
                resize: 'vertical',
                lineHeight: '1.5'
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
