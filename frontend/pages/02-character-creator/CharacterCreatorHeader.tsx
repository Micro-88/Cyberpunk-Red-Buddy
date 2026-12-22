import React, { useState } from 'react';
import { ProgressBar } from './ProgressBar';

interface CharacterCreatorHeaderProps {
  characterName: string;
  onNameChange: (name: string) => void;
  onSaveDraft: () => void;
  onReset?: () => void;
  onCancelEdit?: () => void;
  progress: number;
  onHover?: () => void;
  isSaved?: boolean;
  isSaving?: boolean;
  saveLabel?: string;
  savedLabel?: string;
  subtitle?: string;
}

export const CharacterCreatorHeader: React.FC<CharacterCreatorHeaderProps> = ({
  characterName,
  onNameChange,
  onSaveDraft,
  onReset,
  onCancelEdit,
  progress,
  onHover,
  isSaved,
  isSaving = false,
  saveLabel = 'SAVE CHARACTER',
  savedLabel = 'SAVED!',
  subtitle = 'EDGERUNNER DATABASE // NEW CHARACTER'
}) => {
  const [isEditing, setIsEditing] = useState(false);

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        borderBottom: '1px solid var(--red-border)',
        paddingBottom: '12px',
        marginBottom: '16px',
        position: 'relative'
      }}
    >
      {/* Title & Subtitle */}
      <div>
        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: '28px',
            fontWeight: 900,
            color: 'var(--red-neon)',
            letterSpacing: '2px',
            textTransform: 'uppercase',
            margin: 0,
            textShadow: '0 0 10px var(--red-tint-border-strong)'
          }}
        >
          CHARACTER CREATOR
        </h1>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '12.5px',
            color: 'var(--red-bright)',
            letterSpacing: '1.5px',
            display: 'block',
            marginTop: '2px'
          }}
        >
          {subtitle}
        </span>
      </div>

      {/* Middle Controls: Character Name & Save Draft */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
        {/* Name input */}
        <div
          style={{
            background: '#09090d',
            border: '1px solid var(--red-border)',
            padding: '7px 12px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 0 100%)'
          }}
        >
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'rgba(255, 255, 255, 0.6)' }}>
            Character Name
          </span>
          <input
            type="text"
            value={characterName}
            onChange={(e) => onNameChange(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '15px',
              fontWeight: 700,
              outline: 'none',
              minWidth: '150px'
            }}
          />
          <span style={{ color: 'var(--red-neon)', fontSize: '13px', opacity: 0.85 }}>✎</span>
        </div>

        {/* Save Character / NPC Button */}
        <button
          type="button"
          onClick={onSaveDraft}
          disabled={isSaving}
          onMouseEnter={onHover}
          style={{
            background: isSaving
              ? 'rgba(100, 100, 115, 0.45)'
              : isSaved
              ? '#00cc55'
              : 'var(--red-neon)',
            border: '1px solid ' + (isSaved ? '#00ff66' : 'var(--accent-highlight)'),
            color: '#ffffff',
            padding: '8px 18px',
            fontFamily: 'var(--font-display)',
            fontSize: '13.5px',
            fontWeight: 700,
            letterSpacing: '1px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            cursor: isSaving ? 'not-allowed' : 'pointer',
            clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))',
            boxShadow: isSaving ? 'none' : '0 0 10px var(--red-tint-border)',
            transition: 'all 0.2s ease'
          }}
        >
          <span>{isSaving ? '⟳' : '💾'}</span>
          <span>{isSaving ? 'SAVING...' : isSaved ? savedLabel : saveLabel}</span>
        </button>

        {onCancelEdit && (
          <button
            type="button"
            onClick={onCancelEdit}
            disabled={isSaving}
            onMouseEnter={onHover}
            style={{
              background: 'rgba(255, 183, 0, 0.14)',
              border: '1px solid #ffb700',
              color: '#ffd166',
              padding: '8px 14px',
              fontFamily: 'var(--font-display)',
              fontSize: '13.5px',
              fontWeight: 700,
              letterSpacing: '1px',
              cursor: isSaving ? 'not-allowed' : 'pointer',
              clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))',
            }}
          >
            CANCEL EDIT
          </button>
        )}

        {/* Reset Character Button */}
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            onMouseEnter={onHover}
            title="Reset Character Creator to blank sheet"
            style={{
              background: 'var(--red-tint-sm)',
              border: '1px solid var(--red-tint-border)',
              color: 'var(--red-bright)',
              padding: '8px 14px',
              fontFamily: 'var(--font-display)',
              fontSize: '13.5px',
              fontWeight: 700,
              letterSpacing: '1px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              cursor: 'pointer',
              clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))',
              transition: 'all 0.2s ease'
            }}
          >
            <span>🔄</span>
            <span>RESET</span>
          </button>
        )}

        {/* Creation Progress */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10.5px', color: 'rgba(255, 255, 255, 0.6)', letterSpacing: '1px' }}>
            CREATION PROGRESS
          </span>
          <ProgressBar progress={progress} />
        </div>
      </div>

      {/* Right Icon / Night City */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <div
          style={{
            width: '28px',
            height: '28px',
            borderRadius: '50%',
            background: 'var(--red-tint-md)',
            border: '1px solid var(--red-neon)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'var(--red-neon)',
            fontSize: '15px'
          }}
        >
          ☠
        </div>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontFamily: 'var(--font-display)', fontSize: '12px', fontWeight: 800, color: '#ffffff', letterSpacing: '1px' }}>
            NIGHT CITY
          </span>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'var(--red-neon)' }}>
            2077 // 2045
          </span>
        </div>
      </div>
    </header>
  );
};
