import React from 'react';
import { IconType } from '../../types/cyberpunk';

interface CyberIconProps {
  name: IconType | 'chevron';
  className?: string;
  size?: number;
  color?: string;
}

export const CyberIcon: React.FC<CyberIconProps> = ({ 
  name, 
  className = '', 
  size = 18, 
  color = 'currentColor' 
}) => {
  const style = { width: size, height: size, fill: color };

  switch (name) {
    case 'info':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/>
        </svg>
      );
    case 'factions':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
        </svg>
      );
    case 'character':
    case 'user':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
        </svg>
      );
    case 'gm_roster':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm4.5 10h-9v-1c0-1.67 3-2.5 4.5-2.5s4.5.83 4.5 2.5v1z"/>
        </svg>
      );
    case 'inventory':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M21 16.5c0 .38-.21.71-.53.88l-7.9 4.44c-.16.12-.36.18-.57.18s-.41-.06-.57-.18l-7.9-4.44A.991.991 0 0 1 3 16.5v-9c0-.38.21-.71.53-.88l7.9-4.44c.16-.12.36-.18.57-.18s.41.06.57.18l7.9 4.44c.32.17.53.5.53.88v9zM12 4.15L5.7 7.68 12 11.23l6.3-3.55L12 4.15z"/>
        </svg>
      );
    case 'weapon':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M21 8h-4.18l-.94-2.82C15.7 4.5 15.05 4 14.33 4H5.67C4.75 4 4 4.75 4 5.67V10H2v2h2v4.33C4 17.25 4.75 18 5.67 18h2.66c.92 0 1.67-.75 1.67-1.67V14h3.18l3.64 5.46c.33.49.88.79 1.47.79.99 0 1.8-.81 1.8-1.8V10h1.57c.79 0 1.43-.64 1.43-1.43V8.57C22.43 8.26 22.17 8 21.86 8H21zM7 16H6v-4h1v4zm9-4h-4v-2h4v2z"/>
        </svg>
      );
    case 'map':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M20.5 3l-.16.03L15 5.1 9 3 3.36 4.9c-.21.07-.36.25-.36.48V20.5c0 .28.22.5.5.5l.16-.03L9 18.9l6 2.1 5.64-1.9c.21-.07.36-.25.36-.48V3.5c0-.28-.22-.5-.5-.5zM15 19l-6-2.11V5l6 2.11V19z"/>
        </svg>
      );
    case 'marketplace':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M19 6h-2c0-2.76-2.24-5-5-5S7 3.24 7 6H5c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-7-3c1.66 0 3 1.34 3 3H9c0-1.66 1.34-3 3-3zm7 17H5V8h14v12zm-7-8c-1.66 0-3-1.34-3-3H7c0 2.76 2.24 5 5 5s5-2.24 5-5h-2c0 1.66-1.34 3-3 3z"/>
        </svg>
      );
    case 'rules':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M14 2H6c-1.1 0-1.99.9-1.99 2L4 20c0 1.1.89 2 1.99 2H18c1.1 0 2-.9 2-2V8l-6-6zm2 16H8v-2h8v2zm0-4H8v-2h8v2zm-3-5V3.5L18.5 9H13z"/>
        </svg>
      );
    case 'lifepaths':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
        </svg>
      );
    case 'classes':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"/>
        </svg>
      );
    case 'combat':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M6.92 5h-1.4l-.86 3.47L2 9.5v2l2.66 1.03L5.52 16h1.4l.75-2.99L10 14.5v-2l-2.33-1.49L6.92 5zm10.16 0l-.75 4.01L14 10.5v2l2.33 1.49-.75 3.01h1.4l.86-3.47L20.5 12.5v-2l-2.66-1.03L17.08 5h-1.4z"/>
        </svg>
      );
    case 'lore':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M18 2H6c-1.1 0-2 .9-2 2v16c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zM6 4h5v8l-2.5-1.5L6 12V4z"/>
        </svg>
      );
    case 'news':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
        </svg>
      );
    case 'lightning':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M7 2v11h3v9l7-12h-4l4-8z"/>
        </svg>
      );
    case 'diamond':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <polygon points="12 2, 22 12, 12 22, 2 12"/>
        </svg>
      );
    case 'crosshair':
      return (
        <svg style={style} className={className} viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="35" stroke="currentColor" fill="none" strokeWidth="2"/>
          <line x1="50" y1="5" x2="50" y2="30" stroke="currentColor" strokeWidth="2"/>
          <line x1="50" y1="70" x2="50" y2="95" stroke="currentColor" strokeWidth="2"/>
          <line x1="5" y1="50" x2="30" y2="50" stroke="currentColor" strokeWidth="2"/>
          <line x1="70" y1="50" x2="95" y2="50" stroke="currentColor" strokeWidth="2"/>
          <rect x="44" y="44" width="12" height="12" fill="var(--red-bright)"/>
        </svg>
      );
    case 'cybernetics':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} style={style}>
          <rect x="26" y="26" width="48" height="48" fill="none" stroke="var(--red-bright)" strokeWidth="5"/>
          <rect x="38" y="38" width="24" height="24" fill="var(--cyan)" fillOpacity="0.22" stroke="var(--cyan)" strokeWidth="3.5"/>
          <path d="M50,26 V10 M38,26 V14 M62,26 V14 M50,74 V90 M38,74 V86 M62,74 V86 M26,50 H10 M26,38 H14 M26,62 H14 M74,50 H90 M74,38 H86 M74,62 H86" stroke="var(--red-bright)" strokeWidth="4"/>
          <circle cx="50" cy="50" r="5" fill="var(--cyan)"/>
        </svg>
      );
    case 'downtime':
      return (
        <svg style={style} className={className} viewBox="0 0 24 24">
          <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/>
        </svg>
      );
    case 'chevron':
      return <span style={{ fontFamily: 'var(--font-mono)', fontSize: size }}>&gt;</span>;
    default:
      return null;
  }
};
