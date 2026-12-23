import React, { useRef } from 'react';
import { CharacterProfile } from '../../../types/character';
import { CYBERPUNK_ROLES } from '../characterRulesData';
import { CreationMethod } from '../characterCreatorUtils';

interface IdentityRoleSectionProps {
  profile: CharacterProfile;
  creationMethod: CreationMethod;
  isEditingExisting: boolean;
  isProgressionLocked?: boolean;
  isRoleAbilityRankLocked?: boolean;
  isUncappedNpc?: boolean;
  startingCash?: number;
  onChangeProfile: (updated: Partial<CharacterProfile>) => void;
  onChangeStartingCash?: (cash: number) => void;
  onSyncRoleBuild?: (roleName: string) => void;
  onContinue: () => void;
  onHover?: () => void;
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#07070c',
  border: '1px solid var(--red-tint-border)',
  color: '#ffffff',
  fontFamily: 'var(--font-mono)',
  fontSize: '14px',
  padding: '8px 10px',
  borderRadius: '2px',
  outline: 'none',
  boxSizing: 'border-box',
};

export const IdentityRoleSection: React.FC<IdentityRoleSectionProps> = ({
  profile,
  creationMethod,
  isEditingExisting,
  isProgressionLocked = false,
  isRoleAbilityRankLocked = false,
  isUncappedNpc = false,
  startingCash,
  onChangeProfile,
  onChangeStartingCash,
  onSyncRoleBuild,
  onContinue,
  onHover,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const selectedRoleInfo = CYBERPUNK_ROLES.find(
    (r) => r.name.toLowerCase() === profile.role.toLowerCase()
  );
  const roleRankLocked = isProgressionLocked || isRoleAbilityRankLocked;

  const handlePortraitUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        onChangeProfile({ portraitUrl: ev.target.result });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectRole = (roleName: string) => {
    const matched = CYBERPUNK_ROLES.find((r) => r.name === roleName);
    if (!matched) return;
    onChangeProfile({
      role: matched.name,
      roleAbility: matched.ability,
      roleAbilityRank: profile.roleAbilityRank > 0 ? profile.roleAbilityRank : 4,
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', fontFamily: 'var(--font-mono)' }}>
      {/* Section Heading */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid var(--red-border)',
          padding: '14px 16px',
        }}
      >
        <div style={{ fontSize: '10px', color: 'var(--cyan)', letterSpacing: '1.3px', fontWeight: 700 }}>
          SECTION 01 // DOSSIER &amp; CLASSIFICATION
        </div>
        <h2
          style={{
            margin: '3px 0 4px',
            fontFamily: 'var(--font-display)',
            fontSize: '19px',
            color: '#ffffff',
            letterSpacing: '1.2px',
          }}
        >
          IDENTITY &amp; ROLE
        </h2>
        <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '14.5px', color: 'rgba(255,255,255,0.72)' }}>
          Establish your operative&apos;s name, street handle, portrait, and primary Cyberpunk RED Role.
        </p>
      </div>

      {/* Identity Block */}
      <div
        className="cyber-creator-identity-split"
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid var(--red-tint-border)',
          padding: '16px',
        }}
      >
        {/* Portrait Column */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
          <div
            style={{
              width: '130px',
              height: '152px',
              border: '1.5px solid var(--red-border)',
              background: '#050509',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              overflow: 'hidden',
            }}
          >
            {profile.portraitUrl ? (
              <img
                src={profile.portraitUrl}
                alt={profile.name || 'Operative Portrait'}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              <svg viewBox="0 0 80 100" style={{ width: '70px', height: '90px' }}>
                <path
                  d="M40 18 C30 18 24 25 24 35 C24 45 30 52 40 52 C50 52 56 45 56 35 C56 25 50 18 40 18 Z"
                  fill="var(--red-tint-border-strong)"
                />
                <path
                  d="M16 88 C16 66 26 58 40 58 C54 58 64 66 64 88 Z"
                  fill="var(--red-tint-border-strong)"
                />
              </svg>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePortraitUpload}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onMouseEnter={onHover}
            style={{
              width: '100%',
              background: 'var(--red-tint-sm)',
              border: '1px solid var(--red-border)',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              fontWeight: 700,
              padding: '6px 8px',
              cursor: 'pointer',
            }}
          >
            📷 {profile.portraitUrl ? 'REPLACE IMAGE' : 'UPLOAD PORTRAIT'}
          </button>
          {profile.portraitUrl && (
            <button
              type="button"
              onClick={() => onChangeProfile({ portraitUrl: '' })}
              style={{
                width: '100%',
                background: 'transparent',
                border: '1px solid rgba(255,255,255,0.2)',
                color: 'rgba(255,255,255,0.65)',
                fontFamily: 'var(--font-mono)',
                fontSize: '10.5px',
                padding: '4px 6px',
                cursor: 'pointer',
              }}
            >
              CLEAR PORTRAIT
            </button>
          )}
        </div>

        {/* Text Fields Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <div>
              <label
                htmlFor="creator-char-name"
                style={{ display: 'block', fontSize: '12px', color: 'var(--red-bright)', marginBottom: '4px', fontWeight: 700 }}
              >
                CHARACTER NAME *
              </label>
              <input
                id="creator-char-name"
                type="text"
                placeholder="e.g. Valerie Kurosawa"
                value={profile.name}
                onChange={(e) => onChangeProfile({ name: e.target.value })}
                style={{
                  ...inputStyle,
                  borderColor: profile.name.trim() ? 'rgba(0, 255, 136, 0.45)' : 'var(--red-neon)',
                }}
              />
            </div>

            <div>
              <label
                htmlFor="creator-char-handle"
                style={{ display: 'block', fontSize: '12px', color: 'var(--red-bright)', marginBottom: '4px', fontWeight: 700 }}
              >
                HANDLE / STREET NAME
              </label>
              <input
                id="creator-char-handle"
                type="text"
                placeholder="e.g. V"
                value={profile.handle}
                onChange={(e) => onChangeProfile({ handle: e.target.value })}
                style={inputStyle}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="creator-char-notes"
              style={{ display: 'block', fontSize: '12px', color: 'var(--red-bright)', marginBottom: '4px', fontWeight: 700 }}
            >
              CHARACTER DESCRIPTION / NOTES (OPTIONAL)
            </label>
            <textarea
              id="creator-char-notes"
              rows={3}
              placeholder="Visual signature, demeanor, reputation on the street, or GM notes..."
              value={profile.notes}
              onChange={(e) => onChangeProfile({ notes: e.target.value })}
              style={{
                ...inputStyle,
                resize: 'vertical',
                fontFamily: 'var(--font-body)',
                fontSize: '14.5px',
              }}
            />
          </div>
        </div>
      </div>

      {/* Role Cards Selection */}
      <div
        style={{
          background: 'rgba(10, 11, 18, 0.94)',
          border: '1px solid var(--red-tint-border)',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <h3 style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: '15.5px', color: '#ffffff', letterSpacing: '1px' }}>
              ROLE SELECTION *
            </h3>
            <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.62)' }}>
              Each Cyberpunk RED Role grants a unique Role Ability and tactical specialization.
            </span>
          </div>

          {!isEditingExisting && (creationMethod === 'streetrat' || creationMethod === 'edgerunner') && selectedRoleInfo && onSyncRoleBuild && (
            <button
              type="button"
              onClick={() => onSyncRoleBuild(selectedRoleInfo.name)}
              onMouseEnter={onHover}
              style={{
                background: 'rgba(0, 240, 255, 0.12)',
                border: '1px solid #00f0ff',
                color: '#00f0ff',
                fontFamily: 'var(--font-mono)',
                fontSize: '11px',
                fontWeight: 700,
                padding: '6px 10px',
                cursor: 'pointer',
              }}
            >
              {creationMethod === 'streetrat'
                ? `🎲 APPLY ${selectedRoleInfo.name.toUpperCase()} STREETRAT PACKAGE`
                : `⚡ ROLL ${selectedRoleInfo.name.toUpperCase()} EDGERUNNER PACKAGE`}
            </button>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
            gap: '8px',
          }}
        >
          {CYBERPUNK_ROLES.map((role) => {
            const isSelected = profile.role.toLowerCase() === role.name.toLowerCase();
            return (
              <button
                key={role.id}
                type="button"
                disabled={roleRankLocked}
                onClick={() => handleSelectRole(role.name)}
                onMouseEnter={onHover}
                style={{
                  textAlign: 'left',
                  padding: '10px',
                  cursor: roleRankLocked ? 'not-allowed' : 'pointer',
                  opacity: isProgressionLocked ? 0.7 : 1,
                  background: isSelected
                    ? 'linear-gradient(135deg, var(--red-tint-md), rgba(14, 15, 24, 0.96))'
                    : 'rgba(7, 8, 13, 0.9)',
                  border: `1.5px solid ${isSelected ? 'var(--red-neon)' : 'rgba(255, 255, 255, 0.14)'}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '5px',
                  transition: 'all 0.14s ease',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontSize: '14px', fontWeight: 800, color: '#ffffff' }}>
                    {role.name.toUpperCase()}
                  </span>
                  <span
                    style={{
                      fontSize: '9.5px',
                      fontWeight: 700,
                      color: isSelected ? '#00f0ff' : 'var(--red-bright)',
                      border: `1px solid ${isSelected ? '#00f0ff' : 'var(--red-tint-border)'}`,
                      padding: '1px 6px',
                    }}
                  >
                    {role.ability}
                  </span>
                </div>
                <p style={{ margin: 0, fontFamily: 'var(--font-body)', fontSize: '12.5px', color: 'rgba(255,255,255,0.7)', lineHeight: 1.35 }}>
                  {role.description}
                </p>
              </button>
            );
          })}
        </div>

        {/* Role Ability Configuration */}
        <div
          style={{
            marginTop: '4px',
            background: '#06070c',
            border: '1px solid rgba(0, 240, 255, 0.35)',
            padding: '12px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <div style={{ flex: '1 1 320px' }}>
            <div style={{ fontSize: '10px', color: '#00f0ff', fontWeight: 800, letterSpacing: '1px' }}>
              ROLE ABILITY CONFIGURATION
            </div>
            <div style={{ fontSize: '15px', fontWeight: 800, color: '#ffffff', marginTop: '2px' }}>
              {selectedRoleInfo?.ability || profile.roleAbility || 'Select a Role above'}
            </div>
            <div style={{ fontFamily: 'var(--font-body)', fontSize: '13.5px', color: 'rgba(255,255,255,0.72)', marginTop: '2px' }}>
              {selectedRoleInfo
                ? selectedRoleInfo.abilityDescription
                : 'Choose one of the 10 Cyberpunk RED roles to inspect its special Role Ability.'}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11.5px', color: 'var(--red-bright)', fontWeight: 700 }}>
              ABILITY RANK:
            </span>
            <button
              type="button"
              disabled={roleRankLocked}
              onClick={() =>
                onChangeProfile({ roleAbilityRank: Math.max(0, (profile.roleAbilityRank || 0) - 1) })
              }
              style={{
                width: '28px',
                height: '28px',
                background: 'var(--red-tint-sm)',
                border: '1px solid var(--red-border)',
                color: '#ffffff',
                cursor: roleRankLocked ? 'not-allowed' : 'pointer',
                fontWeight: 800,
              }}
            >
              -
            </button>
            <input
              type="number"
              min={0}
              max={isUncappedNpc ? undefined : 10}
              value={isRoleAbilityRankLocked && !isProgressionLocked ? 4 : profile.roleAbilityRank}
              readOnly={roleRankLocked}
              onChange={(e) => {
                const parsed = parseInt(e.target.value, 10) || 0;
                onChangeProfile({
                  roleAbilityRank: isUncappedNpc
                    ? Math.max(0, parsed)
                    : Math.max(0, Math.min(10, parsed)),
                });
              }}
              style={{
                width: isUncappedNpc ? '64px' : '54px',
                background: '#0b0c14',
                border: '1px solid #00f0ff',
                color: '#ffffff',
                fontFamily: 'var(--font-mono)',
                fontSize: '15px',
                fontWeight: 800,
                textAlign: 'center',
                padding: '4px',
                opacity: roleRankLocked ? 0.75 : 1,
              }}
            />
            <button
              type="button"
              disabled={roleRankLocked}
              onClick={() =>
                onChangeProfile({
                  roleAbilityRank: isUncappedNpc
                    ? (profile.roleAbilityRank || 0) + 1
                    : Math.min(10, (profile.roleAbilityRank || 0) + 1),
                })
              }
              style={{
                width: '28px',
                height: '28px',
                background: 'var(--red-tint-sm)',
                border: '1px solid var(--red-border)',
                color: '#ffffff',
                cursor: roleRankLocked ? 'not-allowed' : 'pointer',
                fontWeight: 800,
              }}
            >
              +
            </button>
            <span style={{ fontSize: '10.5px', color: isUncappedNpc ? '#00f0ff' : 'rgba(255,255,255,0.5)' }}>
              {isUncappedNpc ? '(NPC / Boss Uncapped)' : '(Std Start: 4)'}
            </span>
          </div>

          {isUncappedNpc && onChangeStartingCash && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '11.5px', color: '#ffb700', fontWeight: 700 }}>
                NPC / BOSS EUROBUCKS (EB):
              </span>
              <input
                type="number"
                min={0}
                value={startingCash ?? 0}
                onChange={(e) => {
                  const parsed = parseInt(e.target.value, 10);
                  onChangeStartingCash(isNaN(parsed) ? 0 : Math.max(0, parsed));
                }}
                style={{
                  width: '110px',
                  background: '#0b0c14',
                  border: '1px solid #ffb700',
                  color: '#ffb700',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '14px',
                  fontWeight: 800,
                  textAlign: 'center',
                  padding: '4px 6px',
                }}
              />
            </div>
          )}
        </div>
      </div>

      {/* Section Footer Nav */}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button
          type="button"
          onClick={onContinue}
          onMouseEnter={onHover}
          style={{
            background: 'var(--red-neon)',
            border: '1px solid var(--accent-highlight)',
            color: '#ffffff',
            fontFamily: 'var(--font-display)',
            fontSize: '13px',
            fontWeight: 800,
            letterSpacing: '1px',
            padding: '10px 20px',
            cursor: 'pointer',
          }}
        >
          CONTINUE TO CORE STATISTICS &rarr;
        </button>
      </div>
    </div>
  );
};
