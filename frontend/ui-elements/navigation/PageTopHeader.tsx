import React, { useState, useEffect } from 'react';
import { ProgressBar } from '../ProgressBar';

interface PageTopHeaderProps {
  title: string;
  subtitle: string;
  characterName?: string;
  onCharacterNameChange?: (name: string) => void;
  readOnlyName?: boolean;
  actionRight?: React.ReactNode;
  progress?: number;
  onHover?: () => void;
}

export const PageTopHeader: React.FC<PageTopHeaderProps> = ({
  title,
  subtitle,
  characterName = '',
  onCharacterNameChange,
  readOnlyName = false,
  actionRight,
  progress = 83,
  onHover
}) => {
  const [name, setName] = useState(characterName);

  useEffect(() => {
    setName(characterName);
  }, [characterName]);

  const handleNameChange = (val: string) => {
    if (readOnlyName) return;
    setName(val);
    onCharacterNameChange?.(val);
  };

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '14px',
        borderBottom: '1.5px solid var(--red-border)',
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
          {title}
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

      {/* Middle & Right Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
        {/* Character Name Box */}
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
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11px', color: 'rgba(255, 255, 255, 0.5)' }}>
            Character Name
          </span>
          <input
            type="text"
            placeholder={readOnlyName ? 'No Active Character' : 'Enter name...'}
            value={name}
            readOnly={readOnlyName}
            onChange={(e) => handleNameChange(e.target.value)}
            style={{
              background: 'transparent',
              border: 'none',
              color: '#ffffff',
              fontFamily: 'var(--font-mono)',
              fontSize: '14.5px',
              fontWeight: 700,
              outline: 'none',
              minWidth: '110px'
            }}
          />
          <span style={{ color: 'var(--red-neon)', fontSize: '13px', opacity: 0.85 }}>✎</span>
        </div>

        {/* Action Button or Credits (e.g. SAVE CHANGES or CREDITS) */}
        {actionRight}

        {/* Creation Progress */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '9.5px', color: 'rgba(255, 255, 255, 0.55)', letterSpacing: '1px' }}>
              CREATION PROGRESS
            </span>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '10px', color: 'var(--red-neon)', fontWeight: 700 }}>
              {progress}%
            </span>
          </div>
          <ProgressBar progress={progress} />
        </div>

        {/* Operative / Night City Badge */}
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
              2077
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
