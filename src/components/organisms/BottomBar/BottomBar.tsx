import React from 'react';

export const BottomBar: React.FC = () => {
  return (
    <footer
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingTop: '12px',
        marginTop: '14px',
        borderTop: '1px solid var(--red-border)',
        fontFamily: 'var(--font-mono)',
        fontSize: '14px',
        letterSpacing: '2px',
        color: 'var(--red-bright)'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span>CYBERPUNK RED</span>
        <span>//</span>
        <span>TTRPG COMPANION</span>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
        <svg style={{ height: '18px', fill: 'var(--red-neon)' }} viewBox="0 0 150 20">
          <rect x="0" y="0" width="3" height="20"/>
          <rect x="5" y="0" width="2" height="20"/>
          <rect x="10" y="0" width="5" height="20"/>
          <rect x="18" y="0" width="2" height="20"/>
          <rect x="23" y="0" width="4" height="20"/>
          <rect x="30" y="0" width="1" height="20"/>
          <rect x="34" y="0" width="3" height="20"/>
          <rect x="40" y="0" width="6" height="20"/>
          <rect x="49" y="0" width="2" height="20"/>
          <rect x="54" y="0" width="4" height="20"/>
          <rect x="61" y="0" width="1" height="20"/>
          <rect x="65" y="0" width="5" height="20"/>
          <rect x="73" y="0" width="2" height="20"/>
          <rect x="78" y="0" width="4" height="20"/>
          <rect x="85" y="0" width="3" height="20"/>
          <rect x="91" y="0" width="6" height="20"/>
          <rect x="100" y="0" width="2" height="20"/>
          <rect x="105" y="0" width="4" height="20"/>
          <rect x="112" y="0" width="2" height="20"/>
          <rect x="117" y="0" width="5" height="20"/>
          <rect x="125" y="0" width="1" height="20"/>
          <rect x="129" y="0" width="3" height="20"/>
          <rect x="135" y="0" width="6" height="20"/>
          <rect x="144" y="0" width="2" height="20"/>
        </svg>
        <span style={{ fontWeight: 700, color: '#ffffff' }}>! NIGHT CITY</span>
      </div>
    </footer>
  );
};
