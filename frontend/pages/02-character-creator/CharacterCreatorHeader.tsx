import React, { useState } from 'react';
import { ProgressBar } from './ProgressBar';

interface CharacterCreatorHeaderProps {
  characterName: string;
  onNameChange: (name: string) => void;
  onSaveDraft: () => void;
  onReset?: () => void;
  progress: number;
  onHover?: () => void;
  isSaved?: boolean;
}

export const CharacterCreatorHeader: React.FC<CharacterCreatorHeaderProps> = ({
  characterName,
  onNameChange,
  onSaveDraft,
  onReset,
  progress,
  onHover,
  isSaved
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
            textShadow: '0 0 10px rgba(255, 0, 60, 0.65)'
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
          EDGERUNNER DATABASE // NEW CHARACTER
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

        {/* Save Draft Button */}
        <button
          type="button"
          onClick={onSaveDraft}
          onMouseEnter={onHover}
          style={{
            background: isSaved ? '#00cc55' : 'var(--red-neon)',
            border: '1px solid ' + (isSaved ? '#00ff66' : '#ff3366'),
            color: '#ffffff',
            padding: '8px 18px',
            fontFamily: 'var(--font-display)',
            fontSize: '13.5px',
            fontWeight: 700,
            letterSpacing: '1px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            cursor: 'pointer',
            clipPath: 'polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))',
            boxShadow: '0 0 10px rgba(255, 0, 60, 0.4)',
            transition: 'all 0.2s ease'
          }}
        >
          <span>💾</span>
          <span>{isSaved ? 'DRAFT SAVED!' : 'SAVE DRAFT'}</span>
        </button>

        {/* Reset Character Button */}
        {onReset && (
          <button
            type="button"
            onClick={onReset}
            onMouseEnter={onHover}
            title="Reset Character Creator to blank sheet"
            style={{
              background: 'rgba(255, 0, 60, 0.12)',
              border: '1px solid rgba(255, 0, 60, 0.45)',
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
            background: 'rgba(255, 0, 60, 0.15)',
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
