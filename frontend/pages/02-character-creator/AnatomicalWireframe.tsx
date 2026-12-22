import React from 'react';

interface AnatomicalWireframeProps {
  onSelectPart?: (partName: string) => void;
  onHover?: () => void;
}

export const AnatomicalWireframe: React.FC<AnatomicalWireframeProps> = ({
  onSelectPart,
  onHover
}) => {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        width: '100%',
        minHeight: '260px',
        padding: '10px 0'
      }}
    >
      <svg
        viewBox="0 0 240 320"
        style={{
          width: '100%',
          maxWidth: '220px',
          height: 'auto',
          filter: 'drop-shadow(0 0 8px var(--red-tint-border))'
        }}
      >
        {/* Hologram Grid Circles in Background */}
        <circle cx="120" cy="160" r="110" fill="none" stroke="var(--red-tint-sm)" strokeWidth="1" strokeDasharray="4 4" />
        <circle cx="120" cy="160" r="80" fill="none" stroke="var(--red-tint-md)" strokeWidth="1" />
        <line x1="120" y1="20" x2="120" y2="300" stroke="var(--red-tint-md)" strokeWidth="1" strokeDasharray="2 3" />
        <line x1="20" y1="160" x2="220" y2="160" stroke="var(--red-tint-md)" strokeWidth="1" strokeDasharray="2 3" />

        {/* Head & Skull */}
        <path
          d="M106,35 C106,20 134,20 134,35 C134,44 130,50 120,53 C110,50 106,44 106,35 Z"
          fill="none"
          stroke="var(--red-neon)"
          strokeWidth="2"
        />
        {/* Eye sockets */}
        <ellipse cx="114" cy="33" rx="3.5" ry="4" fill="var(--red-neon)" />
        <ellipse cx="126" cy="33" rx="3.5" ry="4" fill="var(--red-neon)" />
        {/* Jaw */}
        <path d="M112,48 L114,56 L126,56 L128,48" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />

        {/* Neck vertebrae */}
        <line x1="120" y1="56" x2="120" y2="70" stroke="var(--red-neon)" strokeWidth="3" />

        {/* Clavicles & Shoulders */}
        <path d="M78,75 L120,70 L162,75" fill="none" stroke="var(--red-neon)" strokeWidth="2.5" />

        {/* Spine */}
        <line x1="120" y1="70" x2="120" y2="165" stroke="var(--red-bright)" strokeWidth="3.5" strokeDasharray="4 2" />

        {/* Ribcage */}
        <path d="M96,82 C104,78 136,78 144,82 C146,90 140,94 120,94 C100,94 94,90 96,82 Z" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />
        <path d="M92,94 C102,90 138,90 148,94 C150,104 142,108 120,108 C98,108 90,104 92,94 Z" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />
        <path d="M90,108 C100,104 140,104 150,108 C152,118 144,122 120,122 C96,122 88,118 90,108 Z" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />
        <path d="M94,122 C102,118 138,118 146,122 C148,132 140,136 120,136 C100,136 92,132 94,122 Z" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />

        {/* Pelvis */}
        <path
          d="M96,160 C90,175 105,190 120,190 C135,190 150,175 144,160 C136,166 104,166 96,160 Z"
          fill="none"
          stroke="var(--red-neon)"
          strokeWidth="2.2"
        />

        {/* Left Cyberarm (Viewer's Right) */}
        <path d="M162,75 L178,115 L186,155 L190,175" fill="none" stroke="var(--red-neon)" strokeWidth="2.2" />
        <circle cx="178" cy="115" r="4" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />
        <circle cx="186" cy="155" r="3.5" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />
        {/* Left hand */}
        <line x1="190" y1="175" x2="194" y2="185" stroke="var(--red-neon)" strokeWidth="1.5" />
        <line x1="190" y1="175" x2="190" y2="187" stroke="var(--red-neon)" strokeWidth="1.5" />
        <line x1="190" y1="175" x2="186" y2="185" stroke="var(--red-neon)" strokeWidth="1.5" />

        {/* Right Cyberarm (Viewer's Left) */}
        <path d="M78,75 L62,115 L54,155 L50,175" fill="none" stroke="var(--red-neon)" strokeWidth="2.2" />
        <circle cx="62" cy="115" r="4" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />
        <circle cx="54" cy="155" r="3.5" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />
        {/* Right hand */}
        <line x1="50" y1="175" x2="46" y2="185" stroke="var(--red-neon)" strokeWidth="1.5" />
        <line x1="50" y1="175" x2="50" y2="187" stroke="var(--red-neon)" strokeWidth="1.5" />
        <line x1="50" y1="175" x2="54" y2="185" stroke="var(--red-neon)" strokeWidth="1.5" />

        {/* Left Cyberleg (Viewer's Right) */}
        <path d="M136,188 L142,240 L140,290 L148,300" fill="none" stroke="var(--red-neon)" strokeWidth="2.5" />
        <circle cx="142" cy="240" r="4.5" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />
        <circle cx="140" cy="290" r="4" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />

        {/* Right Cyberleg (Viewer's Left) */}
        <path d="M104,188 L98,240 L100,290 L92,300" fill="none" stroke="var(--red-neon)" strokeWidth="2.5" />
        <circle cx="98" cy="240" r="4.5" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />
        <circle cx="100" cy="290" r="4" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />

        {/* Interactive Target Callout Markers */}
        {/* Eyes Callout */}
        <line x1="120" y1="33" x2="40" y2="33" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3 2" />
        <circle cx="40" cy="33" r="3" fill="var(--red-neon)" />

        <line x1="120" y1="33" x2="200" y2="33" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3 2" />
        <circle cx="200" cy="33" r="3" fill="var(--red-neon)" />

        {/* Audio Suite Callout */}
        <line x1="120" y1="20" x2="120" y2="5" stroke="var(--red-neon)" strokeWidth="1" />
        <circle cx="120" cy="5" r="3" fill="var(--red-neon)" />

        {/* Neural Link Callout */}
        <line x1="120" y1="130" x2="120" y2="160" stroke="var(--red-neon)" strokeWidth="1" />

        {/* Arms Callout */}
        <line x1="62" y1="115" x2="25" y2="115" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3 2" />
        <circle cx="25" cy="115" r="3" fill="var(--red-neon)" />

        <line x1="178" y1="115" x2="215" y2="115" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3 2" />
        <circle cx="215" cy="115" r="3" fill="var(--red-neon)" />

        {/* Legs Callout */}
        <line x1="98" y1="240" x2="25" y2="240" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3 2" />
        <circle cx="25" cy="240" r="3" fill="var(--red-neon)" />

        <line x1="142" y1="240" x2="215" y2="240" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3 2" />
        <circle cx="215" cy="240" r="3" fill="var(--red-neon)" />
      </svg>
      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: '10px',
          letterSpacing: '1.5px',
          color: 'var(--red-bright)',
          marginTop: '6px',
          opacity: 0.8
        }}
      >
        BIOMETRIC TELEMETRY // CYBERSYSTEMS
      </span>
    </div>
  );
};
