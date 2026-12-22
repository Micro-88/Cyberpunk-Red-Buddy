import React from 'react';

interface ItemGraphicProps {
  id: string;
  category?: string;
  className?: string;
  style?: React.CSSProperties;
  width?: string | number;
  height?: string | number;
}

export const ItemGraphic: React.FC<ItemGraphicProps> = ({
  id,
  className,
  style,
  width = '100%',
  height = '100%'
}) => {
  const normId = id.toLowerCase().replace(/[^a-z0-9]/g, '-');

  // Renders dedicated crisp Cyberpunk vector illustrations
  if (normId.includes('arasaka') || normId.includes('malorian') || normId.includes('pistol')) {
    return (
      <svg
        viewBox="0 0 160 90"
        style={{ width, height, ...style }}
        className={className}
      >
        <defs>
          <linearGradient id="pistolGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#2c3038" />
            <stop offset="60%" stopColor="#14171d" />
            <stop offset="100%" stopColor="#08090b" />
          </linearGradient>
          <linearGradient id="slideMetal" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#4a5260" />
            <stop offset="50%" stopColor="#222730" />
            <stop offset="100%" stopColor="#111317" />
          </linearGradient>
        </defs>
        {/* Pistol Slide */}
        <path d="M 20 18 L 138 18 L 140 38 L 130 42 L 32 42 L 20 36 Z" fill="url(#slideMetal)" stroke="var(--red-neon)" strokeWidth="1" />
        {/* Barrel Tip */}
        <rect x="136" y="22" width="14" height="12" fill="#1b1e24" stroke="var(--red-neon)" strokeWidth="0.8" />
        <rect x="146" y="24" width="4" height="8" fill="var(--red-neon)" />
        {/* Slide serrations */}
        <line x1="28" y1="22" x2="28" y2="34" stroke="var(--red-neon)" strokeWidth="1.5" opacity="0.8" />
        <line x1="33" y1="22" x2="33" y2="34" stroke="var(--red-neon)" strokeWidth="1.5" opacity="0.8" />
        <line x1="38" y1="22" x2="38" y2="34" stroke="var(--red-neon)" strokeWidth="1.5" opacity="0.8" />
        <line x1="43" y1="22" x2="43" y2="34" stroke="var(--red-neon)" strokeWidth="1.5" opacity="0.8" />
        {/* Lower Receiver / Frame */}
        <path d="M 32 42 L 126 42 L 120 54 L 84 54 L 76 78 L 48 84 L 42 62 L 56 52 L 32 52 Z" fill="url(#pistolGrad)" stroke="#555a66" strokeWidth="1" />
        {/* Grip Texture */}
        <polygon points="52,62 70,58 64,76 48,80" fill="#0c0d10" stroke="var(--red-neon)" strokeWidth="0.8" />
        <line x1="54" y1="64" x2="66" y2="74" stroke="var(--red-neon)" strokeWidth="0.8" opacity="0.6" />
        <line x1="58" y1="62" x2="68" y2="70" stroke="var(--red-neon)" strokeWidth="0.8" opacity="0.6" />
        <line x1="50" y1="68" x2="60" y2="78" stroke="var(--red-neon)" strokeWidth="0.8" opacity="0.6" />
        {/* Trigger Guard & Trigger */}
        <path d="M 76 54 C 84 54 90 62 84 68 L 74 68" fill="none" stroke="var(--red-neon)" strokeWidth="1.5" />
        <path d="M 78 58 Q 74 62 78 64" fill="none" stroke="#ffffff" strokeWidth="1.5" />
        {/* Tactical Rail & Smart Link Indicator */}
        <line x1="94" y1="52" x2="118" y2="52" stroke="#00f0ff" strokeWidth="2" />
        <circle cx="106" cy="30" r="2" fill="var(--red-neon)" />
        <text x="56" y="32" fill="#ffffff" fontSize="6" fontFamily="monospace" fontWeight="bold" opacity="0.9">ARASAKA 1204</text>
      </svg>
    );
  }

  if (normId.includes('knife')) {
    return (
      <svg viewBox="0 0 160 70" style={{ width, height, ...style }} className={className}>
        <defs>
          <linearGradient id="knifeBlade" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1a1c22" />
            <stop offset="60%" stopColor="#7a8599" />
            <stop offset="100%" stopColor="#ffffff" />
          </linearGradient>
        </defs>
        {/* Blade */}
        <path d="M 44 32 L 140 32 Q 152 35 130 44 L 44 40 Z" fill="url(#knifeBlade)" stroke="var(--red-neon)" strokeWidth="1" />
        {/* Serrated Teeth */}
        <polygon points="50,32 54,28 58,32 62,28 66,32 70,28 74,32" fill="var(--red-neon)" />
        {/* Guard */}
        <rect x="40" y="24" width="5" height="24" fill="var(--red-neon)" rx="1" />
        {/* Grip / Handle */}
        <path d="M 10 32 L 40 30 L 40 42 L 12 40 Z" fill="#111317" stroke="#333" strokeWidth="1" />
        <line x1="16" y1="31" x2="16" y2="40" stroke="var(--red-neon)" strokeWidth="1.5" />
        <line x1="22" y1="31" x2="22" y2="40" stroke="var(--red-neon)" strokeWidth="1.5" />
        <line x1="28" y1="30" x2="28" y2="41" stroke="var(--red-neon)" strokeWidth="1.5" />
        <line x1="34" y1="30" x2="34" y2="41" stroke="var(--red-neon)" strokeWidth="1.5" />
      </svg>
    );
  }

  if (normId.includes('katana') || normId.includes('monosword')) {
    return (
      <svg viewBox="0 0 160 60" style={{ width, height, ...style }} className={className}>
        {/* Curved HF Blade */}
        <path d="M 10 40 Q 80 20 152 14 Q 146 19 80 26 L 10 42 Z" fill="#e8ecf2" stroke="var(--red-neon)" strokeWidth="1.2" />
        {/* Neon Glow Aura */}
        <path d="M 30 34 Q 85 19 148 14" fill="none" stroke="var(--red-neon)" strokeWidth="2" opacity="0.85" filter="drop-shadow(0 0 4px var(--red-neon))" />
        {/* Tsuba / Guard */}
        <ellipse cx="32" cy="35" rx="4" ry="7" fill="var(--red-neon)" />
        {/* Tsuka / Hilt */}
        <path d="M 8 44 L 32 37" stroke="#12141a" strokeWidth="5" strokeLinecap="round" />
        <path d="M 8 44 L 32 37" stroke="#ffffff" strokeWidth="1" strokeDasharray="2,2" />
      </svg>
    );
  }

  if (normId.includes('vest') || normId.includes('armor')) {
    return (
      <svg viewBox="0 0 120 100" style={{ width, height, ...style }} className={className}>
        {/* Ballistic Body Armor */}
        <path d="M 30 18 L 46 18 L 54 30 L 66 30 L 74 18 L 90 18 L 96 45 L 86 85 L 34 85 L 24 45 Z" fill="#13161c" stroke="var(--red-neon)" strokeWidth="1.2" />
        {/* Ceramic Plates */}
        <rect x="42" y="36" width="36" height="22" fill="#1e222a" stroke="var(--red-neon)" strokeWidth="0.8" rx="2" />
        <rect x="40" y="62" width="40" height="18" fill="#1e222a" stroke="#444" strokeWidth="0.8" rx="2" />
        {/* Molle Webbing */}
        <line x1="44" y1="42" x2="76" y2="42" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3,3" />
        <line x1="44" y1="48" x2="76" y2="48" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3,3" />
        <line x1="42" y1="68" x2="78" y2="68" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3,3" />
        {/* Shoulder Straps */}
        <line x1="36" y1="18" x2="36" y2="30" stroke="var(--red-neon)" strokeWidth="3" />
        <line x1="84" y1="18" x2="84" y2="30" stroke="var(--red-neon)" strokeWidth="3" />
      </svg>
    );
  }

  if (normId.includes('glasses')) {
    return (
      <svg viewBox="0 0 120 70" style={{ width, height, ...style }} className={className}>
        {/* Cyber Shades Frame */}
        <path d="M 15 28 L 56 26 L 64 26 L 105 28 L 100 48 L 68 46 L 60 38 L 52 46 L 20 48 Z" fill="#0d0f14" stroke="var(--red-neon)" strokeWidth="1.5" />
        {/* Left Lens with HUD Grid */}
        <polygon points="20,30 54,28 50,44 24,46" fill="#151b26" stroke="#00f0ff" strokeWidth="1" />
        <line x1="26" y1="36" x2="48" y2="36" stroke="#00f0ff" strokeWidth="0.8" opacity="0.8" />
        <circle cx="36" cy="36" r="2" fill="#00f0ff" />
        {/* Right Lens with Sensor */}
        <polygon points="66,28 100,30 96,46 70,44" fill="#151b26" stroke="var(--red-neon)" strokeWidth="1" />
        <circle cx="82" cy="37" r="3" fill="var(--red-neon)" opacity="0.9" />
        {/* Temples */}
        <line x1="15" y1="28" x2="4" y2="34" stroke="#444" strokeWidth="2" />
        <line x1="105" y1="28" x2="116" y2="34" stroke="#444" strokeWidth="2" />
      </svg>
    );
  }

  if (normId.includes('medkit')) {
    return (
      <svg viewBox="0 0 100 80" style={{ width, height, ...style }} className={className}>
        {/* Case Body */}
        <rect x="18" y="24" width="64" height="48" rx="4" fill="#88001b" stroke="var(--red-neon)" strokeWidth="1.5" />
        {/* Handle */}
        <path d="M 38 24 L 38 14 L 62 14 L 62 24" fill="none" stroke="#222" strokeWidth="3.5" strokeLinecap="round" />
        {/* Trauma White Circle & Red Cross */}
        <circle cx="50" cy="48" r="15" fill="#ffffff" />
        <path d="M 47 38 H 53 V 45 H 60 V 51 H 53 V 58 H 47 V 51 H 40 V 45 H 47 Z" fill="var(--red-neon)" />
        {/* Latches */}
        <rect x="26" y="22" width="6" height="5" fill="#e0e0e0" />
        <rect x="68" y="22" width="6" height="5" fill="#e0e0e0" />
      </svg>
    );
  }

  if (normId.includes('stamina') || normId.includes('booster')) {
    return (
      <svg viewBox="0 0 70 100" style={{ width, height, ...style }} className={className}>
        {/* Canister Body */}
        <rect x="22" y="20" width="26" height="60" rx="3" fill="#111822" stroke="#00f0ff" strokeWidth="1.5" />
        {/* Bio Liquid Cylinder */}
        <rect x="26" y="32" width="18" height="36" fill="#00f0ff" opacity="0.75" />
        {/* Level Indicator Lines */}
        <line x1="24" y1="38" x2="28" y2="38" stroke="#ffffff" strokeWidth="1" />
        <line x1="24" y1="46" x2="28" y2="46" stroke="#ffffff" strokeWidth="1" />
        <line x1="24" y1="54" x2="28" y2="54" stroke="#ffffff" strokeWidth="1" />
        <line x1="24" y1="62" x2="28" y2="62" stroke="#ffffff" strokeWidth="1" />
        {/* Top Injector Valve */}
        <rect x="28" y="10" width="14" height="10" fill="#2a3240" stroke="#00f0ff" strokeWidth="1" />
        <rect x="33" y="4" width="4" height="6" fill="var(--red-neon)" />
      </svg>
    );
  }

  if (normId.includes('lockpick')) {
    return (
      <svg viewBox="0 0 100 80" style={{ width, height, ...style }} className={className}>
        <path d="M 20 65 L 60 15 L 75 15 L 75 22 L 64 22 L 30 70 Z" fill="#7a8599" stroke="#ffffff" strokeWidth="0.8" />
        <path d="M 25 70 L 68 25 L 82 25 L 80 32 L 68 32 L 32 75 Z" fill="var(--red-neon)" opacity="0.8" />
        <rect x="15" y="60" width="22" height="14" rx="2" fill="#181a20" stroke="var(--red-neon)" strokeWidth="1" />
      </svg>
    );
  }

  if (normId.includes('jacket') || normId.includes('moto') || normId.includes('clothing')) {
    return (
      <svg viewBox="0 0 110 90" style={{ width, height, ...style }} className={className}>
        {/* Leather Jacket with High Collar */}
        <path d="M 32 18 L 48 24 L 55 35 L 62 24 L 78 18 L 94 40 L 84 80 L 26 80 L 16 40 Z" fill="#161820" stroke="var(--red-neon)" strokeWidth="1.2" />
        {/* Neon Collar */}
        <path d="M 44 14 L 55 26 L 66 14" fill="none" stroke="#00f0ff" strokeWidth="2" />
        {/* Asymmetrical Zipper */}
        <line x1="62" y1="24" x2="48" y2="80" stroke="var(--red-neon)" strokeWidth="1.5" />
        {/* Samurai / Punk Shoulder Patches */}
        <rect x="20" y="34" width="6" height="14" fill="var(--red-neon)" />
        <rect x="84" y="34" width="6" height="14" fill="var(--red-neon)" />
      </svg>
    );
  }

  if (normId.includes('chip') || normId.includes('misc')) {
    return (
      <svg viewBox="0 0 90 90" style={{ width, height, ...style }} className={className}>
        {/* Data Shard / Chip */}
        <polygon points="25,15 65,15 75,25 75,75 25,75" fill="#0f141d" stroke="var(--red-neon)" strokeWidth="1.5" />
        {/* Gold Contacts */}
        <rect x="30" y="20" width="6" height="14" fill="#ffb700" />
        <rect x="40" y="20" width="6" height="14" fill="#ffb700" />
        <rect x="50" y="20" width="6" height="14" fill="#ffb700" />
        <rect x="60" y="20" width="6" height="14" fill="#ffb700" />
        {/* Glowing Circuit Lines */}
        <path d="M 33 40 L 33 55 L 45 62 L 65 62" fill="none" stroke="#00f0ff" strokeWidth="1" />
        <circle cx="65" cy="62" r="2" fill="#00f0ff" />
        <circle cx="45" cy="48" r="4" fill="var(--red-neon)" />
      </svg>
    );
  }

  if (normId.includes('backpack')) {
    return (
      <svg viewBox="0 0 110 110" style={{ width, height, ...style }} className={className}>
        {/* Backpack Outer */}
        <path d="M 30 25 C 30 18 80 18 80 25 L 86 85 C 86 92 24 92 24 85 Z" fill="#141720" stroke="var(--red-neon)" strokeWidth="1.5" />
        {/* Front Compartment */}
        <rect x="34" y="42" width="42" height="40" rx="3" fill="#1e222d" stroke="#4a5260" strokeWidth="1" />
        {/* Webbing & Zippers */}
        <line x1="38" y1="52" x2="72" y2="52" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3,2" />
        <line x1="38" y1="62" x2="72" y2="62" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3,2" />
        <line x1="38" y1="72" x2="72" y2="72" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3,2" />
        {/* Top Carry Handle */}
        <path d="M 44 20 Q 55 12 66 20" fill="none" stroke="var(--red-neon)" strokeWidth="2.5" />
      </svg>
    );
  }

  if (normId.includes('rifle') || normId.includes('smg') || normId.includes('satara') || normId.includes('overwatch') || normId.includes('nekomata')) {
    return (
      <svg viewBox="0 0 180 80" style={{ width, height, ...style }} className={className}>
        {/* Stock */}
        <polygon points="15,35 45,30 45,55 25,60 15,50" fill="#1a1c22" stroke="#555" strokeWidth="1" />
        {/* Receiver & Rail */}
        <rect x="45" y="28" width="65" height="22" fill="#232833" stroke="var(--red-neon)" strokeWidth="1" />
        <line x1="50" y1="26" x2="110" y2="26" stroke="#ffffff" strokeWidth="2" strokeDasharray="3,2" />
        {/* Barrel & Shroud */}
        <rect x="110" y="32" width="55" height="10" fill="#181a20" stroke="var(--red-neon)" strokeWidth="1" />
        <rect x="165" y="30" width="10" height="14" fill="#0c0d10" stroke="var(--red-neon)" strokeWidth="0.8" />
        {/* Magazine */}
        <polygon points="70,50 82,50 76,72 66,70" fill="#0d0f14" stroke="var(--red-neon)" strokeWidth="1" />
        {/* Grip */}
        <polygon points="50,50 62,50 56,68 46,65" fill="#13151b" stroke="#444" strokeWidth="1" />
        {/* Optic / Scope */}
        <rect x="65" y="16" width="35" height="10" fill="#12151b" stroke="#00f0ff" strokeWidth="1" />
        <line x1="60" y1="21" x2="65" y2="21" stroke="#00f0ff" strokeWidth="1" />
        <line x1="100" y1="21" x2="105" y2="21" stroke="#00f0ff" strokeWidth="1" />
      </svg>
    );
  }

  if (normId.includes('vehicle') || normId.includes('kusanagi') || normId.includes('galena') || normId.includes('aeron') || normId.includes('type-66')) {
    return (
      <svg viewBox="0 0 170 75" style={{ width, height, ...style }} className={className}>
        {/* Cyber Vehicle Chassis */}
        <path d="M 15 48 L 30 38 L 65 24 L 115 24 L 145 36 L 160 48 L 155 58 L 15 58 Z" fill="#12151c" stroke="var(--red-neon)" strokeWidth="1.2" />
        {/* Cockpit / Windshield */}
        <polygon points="68,26 110,26 135,37 60,37" fill="#00f0ff" opacity="0.4" stroke="#00f0ff" strokeWidth="0.8" />
        {/* Wheels */}
        <circle cx="42" cy="56" r="14" fill="#08090c" stroke="var(--red-neon)" strokeWidth="1.5" />
        <circle cx="42" cy="56" r="6" fill="#1e222a" />
        <circle cx="132" cy="56" r="14" fill="#08090c" stroke="var(--red-neon)" strokeWidth="1.5" />
        <circle cx="132" cy="56" r="6" fill="#1e222a" />
        {/* Headlights / Taillights */}
        <line x1="158" y1="46" x2="162" y2="52" stroke="#00f0ff" strokeWidth="2.5" />
        <line x1="14" y1="48" x2="16" y2="54" stroke="var(--red-neon)" strokeWidth="2.5" />
      </svg>
    );
  }

  // Fallback Cyberpunk Gear Icon
  return (
    <svg viewBox="0 0 100 100" style={{ width, height, ...style }} className={className}>
      <polygon points="50,15 85,35 85,75 50,95 15,75 15,35" fill="#12151c" stroke="var(--red-neon)" strokeWidth="1.5" />
      <circle cx="50" cy="55" r="16" fill="none" stroke="var(--red-neon)" strokeWidth="1" strokeDasharray="3,3" />
      <text x="50" y="58" fill="#ffffff" fontSize="10" fontFamily="monospace" textAnchor="middle">CYBER</text>
    </svg>
  );
};
