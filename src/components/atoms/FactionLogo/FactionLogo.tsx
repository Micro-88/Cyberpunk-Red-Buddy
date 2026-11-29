import React from 'react';

interface FactionLogoProps {
  id: string;
  size?: number;
  color?: string;
  className?: string;
}

export const FactionLogo: React.FC<FactionLogoProps> = ({
  id,
  size = 48,
  color,
  className
}) => {
  const normId = id.toLowerCase();
  const fill = color || 'currentColor';

  switch (normId) {
    case 'arasaka':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Arasaka Iconic 3-Circle / Crest */}
          <circle cx="50" cy="50" r="45" fill="none" stroke={color || '#ff003c'} strokeWidth="3" />
          <path d="M 50 18 Q 65 35 50 50 Q 35 35 50 18 Z" fill={fill} />
          <path d="M 78 68 Q 62 60 50 50 Q 64 40 78 68 Z" fill={fill} />
          <path d="M 22 68 Q 36 40 50 50 Q 38 60 22 68 Z" fill={fill} />
          <circle cx="50" cy="50" r="7" fill={color || '#ff003c'} />
        </svg>
      );

    case 'militech':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Militech Winged Military Star */}
          <polygon points="50,10 62,38 92,38 68,56 78,85 50,68 22,85 32,56 8,38 38,38" fill={fill} />
          <polygon points="50,22 58,42 80,42 62,55 70,76 50,62 30,76 38,55 20,42 42,42" fill="#08080c" />
          <circle cx="50" cy="50" r="8" fill={fill} />
        </svg>
      );

    case 'kang-tao':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Kang Tao Circular Dragon / Circuit Hexagon */}
          <polygon points="50,8 88,28 88,72 50,92 12,72 12,28" fill="none" stroke={color || '#ffb700'} strokeWidth="3" />
          <circle cx="50" cy="50" r="24" fill="none" stroke={color || '#ffb700'} strokeWidth="2" strokeDasharray="6,4" />
          <path d="M 38 40 L 62 40 L 50 62 Z" fill={fill} />
          <line x1="50" y1="12" x2="50" y2="35" stroke={color || '#ffb700'} strokeWidth="2" />
          <line x1="50" y1="65" x2="50" y2="88" stroke={color || '#ffb700'} strokeWidth="2" />
        </svg>
      );

    case 'trauma-team':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Trauma Team Combat Medical Shield */}
          <path d="M 50 8 L 88 24 L 88 56 Q 50 94 50 94 Q 12 56 12 24 Z" fill="none" stroke={color || '#00e5ff'} strokeWidth="3" />
          {/* Cross */}
          <path d="M 44 28 H 56 V 44 H 72 V 56 H 56 V 72 H 44 V 56 H 28 V 44 H 44 Z" fill={fill} />
        </svg>
      );

    case 'biotechnica':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Biotechnica DNA Wheat / Bio Leaf */}
          <circle cx="50" cy="50" r="44" fill="none" stroke={color || '#00ff66'} strokeWidth="2.5" />
          <path d="M 50 20 Q 30 50 50 80 Q 70 50 50 20 Z" fill={fill} opacity="0.4" />
          <path d="M 35 32 Q 50 50 65 32" fill="none" stroke={color || '#00ff66'} strokeWidth="3" />
          <path d="M 35 50 Q 50 68 65 50" fill="none" stroke={color || '#00ff66'} strokeWidth="3" />
          <path d="M 35 68 Q 50 86 65 68" fill="none" stroke={color || '#00ff66'} strokeWidth="3" />
          <circle cx="50" cy="50" r="5" fill={fill} />
        </svg>
      );

    case 'petrochem':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Petrochem Fuel Droplet in Gear */}
          <path d="M 50 15 C 50 15 25 50 25 65 C 25 78 36 88 50 88 C 64 88 75 78 75 65 C 75 50 50 15 50 15 Z" fill={fill} />
          <circle cx="50" cy="65" r="10" fill="#08080c" />
        </svg>
      );

    case 'night-corp':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Night Corp All-Seeing Grid Tower */}
          <polygon points="50,12 85,78 15,78" fill="none" stroke={color || '#9933ff'} strokeWidth="3" />
          <circle cx="50" cy="52" r="14" fill={fill} />
          <circle cx="50" cy="52" r="6" fill="#08080c" />
          <line x1="25" y1="62" x2="75" y2="62" stroke={color || '#9933ff'} strokeWidth="2" />
        </svg>
      );

    case 'zetatech':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Zetatech Hexagon Neural Core */}
          <polygon points="50,15 80,32 80,68 50,85 20,68 20,32" fill="none" stroke={color || '#00ddbb'} strokeWidth="3" />
          <circle cx="50" cy="50" r="12" fill={fill} />
          <line x1="50" y1="15" x2="50" y2="38" stroke={color || '#00ddbb'} strokeWidth="2.5" />
          <line x1="80" y1="68" x2="60" y2="56" stroke={color || '#00ddbb'} strokeWidth="2.5" />
          <line x1="20" y1="68" x2="40" y2="56" stroke={color || '#00ddbb'} strokeWidth="2.5" />
        </svg>
      );

    case 'kendachi':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Kendachi Crossed Monobladed Katanas */}
          <line x1="20" y1="20" x2="80" y2="80" stroke={color || '#e60000'} strokeWidth="4" strokeLinecap="round" />
          <line x1="80" y1="20" x2="20" y2="80" stroke={color || '#e60000'} strokeWidth="4" strokeLinecap="round" />
          <circle cx="50" cy="50" r="10" fill={fill} />
        </svg>
      );

    case 'kiroshi-optics':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Kiroshi Cybernetic Optical Eye */}
          <path d="M 15 50 Q 50 18 85 50 Q 50 82 15 50 Z" fill="none" stroke={color || '#00ffff'} strokeWidth="3" />
          <circle cx="50" cy="50" r="18" fill="none" stroke={color || '#00ffff'} strokeWidth="2" strokeDasharray="4,2" />
          <circle cx="50" cy="50" r="9" fill={fill} />
          <line x1="50" y1="26" x2="50" y2="74" stroke={color || '#00ffff'} strokeWidth="1.5" />
          <line x1="26" y1="50" x2="74" y2="50" stroke={color || '#00ffff'} strokeWidth="1.5" />
        </svg>
      );

    case 'sovoil':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* SovOil Industrial Red Star */}
          <polygon points="50,15 61,38 85,38 66,54 73,78 50,64 27,78 34,54 15,38 39,38" fill={fill} />
          <circle cx="50" cy="50" r="6" fill="#ffffff" />
        </svg>
      );

    case 'orbital-air':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Orbital Air Rocket / Shuttle Ring */}
          <ellipse cx="50" cy="50" rx="42" ry="18" fill="none" stroke={color || '#3366ff'} strokeWidth="2.5" transform="rotate(-30 50 50)" />
          <polygon points="50,12 60,45 50,40 40,45" fill={fill} />
          <rect x="47" y="40" width="6" height="24" fill={fill} />
          <polygon points="50,64 56,76 44,76" fill="#ff7700" />
        </svg>
      );

    case 'maelstrom':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Maelstrom 5-Optic Cyber Skull */}
          <path d="M 25 35 Q 25 15 50 15 Q 75 15 75 35 L 75 60 L 65 85 L 35 85 L 25 60 Z" fill="#121218" stroke={color || '#ff003c'} strokeWidth="2.5" />
          {/* 5 Crimson Red Optics */}
          <circle cx="36" cy="36" r="6" fill={fill} filter="drop-shadow(0 0 3px #ff003c)" />
          <circle cx="64" cy="36" r="6" fill={fill} filter="drop-shadow(0 0 3px #ff003c)" />
          <circle cx="50" cy="46" r="5" fill={fill} filter="drop-shadow(0 0 3px #ff003c)" />
          <circle cx="38" cy="58" r="4" fill={fill} filter="drop-shadow(0 0 3px #ff003c)" />
          <circle cx="62" cy="58" r="4" fill={fill} filter="drop-shadow(0 0 3px #ff003c)" />
          {/* Cyber Teeth Grid */}
          <line x1="40" y1="74" x2="60" y2="74" stroke="#ff003c" strokeWidth="2" />
          <line x1="45" y1="70" x2="45" y2="78" stroke="#ff003c" strokeWidth="1.5" />
          <line x1="50" y1="70" x2="50" y2="78" stroke="#ff003c" strokeWidth="1.5" />
          <line x1="55" y1="70" x2="55" y2="78" stroke="#ff003c" strokeWidth="1.5" />
        </svg>
      );

    case 'valentinos':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Valentinos Ornate Gold Cross & Rose */}
          <circle cx="50" cy="50" r="44" fill="none" stroke={color || '#ffb700'} strokeWidth="2.5" strokeDasharray="4,3" />
          <path d="M 46 16 H 54 V 38 H 76 V 46 H 54 V 84 H 46 V 46 H 24 V 38 H 46 Z" fill={fill} />
          <circle cx="50" cy="42" r="6" fill="#ff003c" />
        </svg>
      );

    case 'sixth-street':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* 6th Street Patriotic Star Crest */}
          <polygon points="50,12 85,28 85,65 50,90 15,65 15,28" fill="none" stroke={color || '#3388ff'} strokeWidth="3" />
          <text x="50" y="58" fill={fill} fontSize="28" fontWeight="900" fontFamily="monospace" textAnchor="middle">6th</text>
        </svg>
      );

    case 'tyger-claws':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Tyger Claws 3-Slash Kanji Claws */}
          <path d="M 28 20 C 35 45 42 75 30 85" fill="none" stroke={color || '#00f0ff'} strokeWidth="5" strokeLinecap="round" />
          <path d="M 50 12 C 55 45 55 75 48 88" fill="none" stroke={color || '#00f0ff'} strokeWidth="5" strokeLinecap="round" />
          <path d="M 72 20 C 65 45 58 75 70 85" fill="none" stroke={color || '#00f0ff'} strokeWidth="5" strokeLinecap="round" />
        </svg>
      );

    case 'voodoo-boys':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Voodoo Boys Digital Net Skull */}
          <polygon points="50,15 78,35 70,75 50,88 30,75 22,35" fill="none" stroke={color || '#9900ff'} strokeWidth="3" />
          <circle cx="40" cy="42" r="7" fill={fill} />
          <circle cx="60" cy="42" r="7" fill={fill} />
          <line x1="50" y1="52" x2="50" y2="72" stroke={color || '#9900ff'} strokeWidth="3" />
          <line x1="42" y1="62" x2="58" y2="62" stroke={color || '#9900ff'} strokeWidth="3" />
        </svg>
      );

    case 'the-mox':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* The Mox Bat / Lip Crest */}
          <circle cx="50" cy="50" r="42" fill="none" stroke={color || '#ff00aa'} strokeWidth="3" />
          <path d="M 26 50 Q 50 28 74 50 Q 50 72 26 50 Z" fill={fill} />
          <line x1="30" y1="30" x2="70" y2="70" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'animals':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Animals Heavy Fanged Beast */}
          <polygon points="50,14 82,34 74,78 50,92 26,78 18,34" fill="#181414" stroke={color || '#ff3300'} strokeWidth="3" />
          <polygon points="34,42 42,42 38,58" fill={fill} />
          <polygon points="58,42 66,42 62,58" fill={fill} />
          <polygon points="36,68 44,68 40,54" fill="#ffffff" />
          <polygon points="56,68 64,68 60,54" fill="#ffffff" />
        </svg>
      );

    case 'scavengers':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Scavengers Hook & Meat Saw */}
          <circle cx="50" cy="50" r="42" fill="none" stroke={color || '#aa0000'} strokeWidth="3" />
          <path d="M 50 22 C 35 22 28 35 34 52 C 40 68 56 74 56 82" fill="none" stroke={fill} strokeWidth="5" strokeLinecap="round" />
          <line x1="28" y1="72" x2="72" y2="28" stroke={color || '#aa0000'} strokeWidth="3.5" />
        </svg>
      );

    case 'barghest':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Barghest Dogtown Wolf Canine Skull */}
          <polygon points="50,10 88,28 78,82 50,95 22,82 12,28" fill="#0d1410" stroke={color || '#00cc66'} strokeWidth="3" />
          <polygon points="36,44 46,40 40,56" fill={fill} />
          <polygon points="64,44 54,40 60,56" fill={fill} />
          <polygon points="50,58 56,70 44,70" fill={fill} />
        </svg>
      );

    case 'aldecaldos':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Aldecaldos Nomad Wheel / Eagle Sun */}
          <circle cx="50" cy="50" r="42" fill="none" stroke={color || '#ff8800'} strokeWidth="3" />
          <circle cx="50" cy="50" r="16" fill="none" stroke={color || '#ff8800'} strokeWidth="2" />
          <line x1="50" y1="8" x2="50" y2="92" stroke={color || '#ff8800'} strokeWidth="2.5" />
          <line x1="8" y1="50" x2="92" y2="50" stroke={color || '#ff8800'} strokeWidth="2.5" />
          <circle cx="50" cy="50" r="8" fill={fill} />
        </svg>
      );

    case 'wraiths':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* Wraiths Spiked Death Head */}
          <circle cx="50" cy="50" r="42" fill="none" stroke={color || '#aa2200'} strokeWidth="3" strokeDasharray="3,3" />
          <polygon points="50,20 68,48 58,78 42,78 32,48" fill={fill} />
          <circle cx="44" cy="46" r="4" fill="#000" />
          <circle cx="56" cy="46" r="4" fill="#000" />
        </svg>
      );

    case 'nc-police-maxtac':
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          {/* NCPD 7-Point Star Shield */}
          <polygon points="50,10 60,28 80,24 74,44 92,54 74,68 80,88 60,84 50,100 40,84 20,88 26,68 8,54 26,44 20,24 40,28" fill="none" stroke={color || '#0066ff'} strokeWidth="2.5" />
          <circle cx="50" cy="54" r="18" fill={fill} />
          <text x="50" y="59" fill="#ffffff" fontSize="13" fontWeight="900" fontFamily="monospace" textAnchor="middle">MAX</text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 100 100" width={size} height={size} className={className}>
          <polygon points="50,15 85,35 85,75 50,95 15,75 15,35" fill="none" stroke={fill} strokeWidth="3" />
          <circle cx="50" cy="55" r="14" fill={fill} />
        </svg>
      );
  }
};
