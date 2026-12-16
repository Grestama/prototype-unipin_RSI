import React from 'react';

interface ItemIconProps {
  nominalUnit: string;
  idGame: number;
  category?: string;
  tier?: 0 | 1 | 2;
  className?: string;
}

export const ItemIcon: React.FC<ItemIconProps> = ({
  nominalUnit,
  idGame,
  category = '',
  tier = 0,
  className = 'w-11 h-11',
}) => {
  const unit = nominalUnit.toLowerCase();
  const cat = category.toLowerCase();

  // 1. Diamonds (MLBB, Free Fire, Magic Chess)
  if (unit.includes('diamond')) {
    const primary = idGame === 3 ? '#38BDF8' : idGame === 2 ? '#C084FC' : '#22D3EE';
    const highlight = '#F0F9FF';
    return (
      <svg viewBox="0 0 64 64" className={`${className} drop-shadow-[0_4px_10px_rgba(34,211,238,0.28)]`} aria-hidden="true">
        <defs>
          <radialGradient id={`dm-bg-${idGame}-${tier}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={primary} stopOpacity="0.34" />
            <stop offset="100%" stopColor={primary} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="32" cy="32" r="29" fill={`url(#dm-bg-${idGame}-${tier})`} />
        {tier >= 1 && (
          <g transform="translate(-11, 6) scale(0.56)" opacity="0.9">
            <polygon points="32,8 52,24 32,54 12,24" fill={primary} />
            <polygon points="32,8 42,24 22,24" fill={highlight} opacity="0.78" />
          </g>
        )}
        {tier >= 2 && (
          <g transform="translate(36, 7) scale(0.56)" opacity="0.9">
            <polygon points="32,8 52,24 32,54 12,24" fill={primary} />
            <polygon points="32,8 42,24 22,24" fill={highlight} opacity="0.78" />
          </g>
        )}
        <g transform={tier === 0 ? 'translate(0,0)' : 'translate(0, -1) scale(1.03)'}>
          <polygon points="20,14 44,14 54,26 32,54 10,26" fill={primary} />
          <polygon points="20,14 44,14 40,26 24,26" fill={highlight} opacity="0.9" />
          <polygon points="10,26 24,26 32,54" fill="#0284C7" opacity="0.58" />
          <polygon points="54,26 40,26 32,54" fill="#0369A1" opacity="0.48" />
          <polygon points="24,26 40,26 32,54" fill={highlight} opacity="0.42" />
          <circle cx="24" cy="18" r="2" fill="#FFFFFF" opacity="0.95" />
        </g>
      </svg>
    );
  }

  // 2. PUBG UC / CODM CP / AoV Vouchers / Robux / Tokens / Coins / Gold / PB Cash
  if (
    unit === 'uc' ||
    unit === 'cp' ||
    unit === 'vouchers' ||
    unit === 'robux' ||
    unit === 'tokens' ||
    unit === 'coins' ||
    unit === 'gold' ||
    unit === 'pb cash'
  ) {
    const label =
      unit === 'robux'
        ? 'R$'
        : unit === 'vouchers'
          ? 'V'
          : unit === 'tokens'
            ? 'TK'
            : unit === 'coins'
              ? 'C'
              : unit === 'gold'
                ? 'G'
                : unit === 'pb cash'
                  ? 'PB'
                  : unit.toUpperCase();
    const gold1 = unit === 'robux' ? '#FBBF24' : unit === 'pb cash' ? '#38BDF8' : '#F59E0B';
    const gold2 = '#FEF08A';
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        {tier >= 1 && (
          <circle cx="22" cy="36" r="14" fill="#B45309" stroke={gold1} strokeWidth="2" />
        )}
        {tier >= 2 && (
          <circle cx="42" cy="36" r="14" fill="#B45309" stroke={gold1} strokeWidth="2" />
        )}
        <circle cx="32" cy="30" r="19" fill={gold1} stroke={gold2} strokeWidth="2.5" />
        <circle cx="32" cy="30" r="14" fill="#78350F" fillOpacity="0.45" />
        <text
          x="32"
          y="35"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="13"
          fontWeight="800"
          fontFamily="Poppins, Arial, sans-serif"
        >
          {label}
        </text>
      </svg>
    );
  }

  // 3. Valorant VP / League of Legends RP
  if (unit === 'vp' || unit === 'rp') {
    const accent = unit === 'rp' ? '#38BDF8' : '#FF4655';
    const accentLight = unit === 'rp' ? '#BAE6FD' : '#FDA4AF';
    const fillDark = unit === 'rp' ? '#0C1E2E' : '#2A0E15';
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <polygon points="32,8 54,20 54,44 32,56 10,44 10,20" fill={fillDark} stroke={accent} strokeWidth="2.5" />
        <polygon points="18,22 27,22 32,36 32,45 18,30" fill={accent} />
        <polygon points="46,22 37,22 33,33 38,39 46,30" fill={accentLight} />
        {tier >= 1 && <circle cx="48" cy="16" r="4" fill={accent} />}
        {tier >= 2 && <circle cx="16" cy="16" r="4" fill={accentLight} />}
      </svg>
    );
  }

  // 4. Genshin Genesis Crystals / HSR Oneiric Shards / ZZZ Monochrome / CoC Gems
  if (
    unit.includes('crystal') ||
    unit.includes('shard') ||
    unit === 'monochrome' ||
    unit === 'gems'
  ) {
    const c1 =
      unit === 'gems'
        ? '#10B981'
        : unit.includes('shard')
          ? '#A855F7'
          : unit === 'monochrome'
            ? '#38BDF8'
            : '#60A5FA';
    const c2 =
      unit === 'gems'
        ? '#A7F3D0'
        : unit.includes('shard')
          ? '#F0ABFC'
          : unit === 'monochrome'
            ? '#F0F9FF'
            : '#E0F2FE';
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <polygon points="32,8 48,28 32,56 16,28" fill={c1} />
        <polygon points="32,8 48,28 32,30" fill={c2} opacity="0.75" />
        <polygon points="32,56 16,28 32,30" fill="#0F172A" opacity="0.35" />
        {tier >= 1 && <polygon points="14,18 20,28 14,38 8,28" fill={c2} opacity="0.75" />}
        {tier >= 2 && <polygon points="50,18 56,28 50,38 44,28" fill={c2} opacity="0.75" />}
      </svg>
    );
  }

  // 5. Game Passes (Welkin Moon / HSR Express / CoC Gold Pass)
  if (unit === 'pass') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="10" y="16" width="44" height="32" rx="8" fill="#1E1B4B" stroke="#FBBF24" strokeWidth="2.5" />
        <circle cx="32" cy="32" r="9" fill="#FBBF24" />
        <circle cx="35" cy="30" r="7" fill="#1E1B4B" />
        <circle cx="44" cy="24" r="2.5" fill="#FDE68A" />
      </svg>
    );
  }

  // 6. Token Listrik PLN
  if (unit === 'token' || cat === 'listrik') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="12" y="12" width="40" height="40" rx="12" fill="#0E2A36" stroke="#22D3EE" strokeWidth="2" />
        <polygon points="35,16 21,34 31,34 27,48 43,29 33,29" fill="#FACC15" />
        {tier >= 2 && <circle cx="46" cy="18" r="3" fill="#22D3EE" />}
      </svg>
    );
  }

  // 7. Pulsa Operator
  if (unit === 'pulsa' || cat === 'pulsa') {
    const color = idGame === 14 ? '#EF4444' : idGame === 15 ? '#FACC15' : '#3B82F6';
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M18 12 H38 L48 22 V50 A4 4 0 0 1 44 54 H18 A4 4 0 0 1 14 50 V16 A4 4 0 0 1 18 12 Z" fill="#191922" stroke={color} strokeWidth="2.5" />
        <rect x="22" y="28" width="18" height="16" rx="3" fill={color} fillOpacity="0.25" stroke={color} strokeWidth="1.5" />
        <path d="M26 36 H36 M31 32 V40" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  // 8. Kuota / Paket Data (GB)
  if (unit === 'gb' || cat === 'kuota') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="10" y="10" width="44" height="44" rx="12" fill="#111C2D" stroke="#38BDF8" strokeWidth="2" />
        <path d="M19 30 A18 18 0 0 1 45 30" fill="none" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" />
        <path d="M24 36 A11 11 0 0 1 40 36" fill="none" stroke="#7DD3FC" strokeWidth="3" strokeLinecap="round" />
        <circle cx="32" cy="43" r="3.5" fill="#FF6B00" />
        {tier >= 2 && <circle cx="46" cy="18" r="3" fill="#34D399" />}
      </svg>
    );
  }

  // 9. E-Wallet Top-Up
  if (unit === 'saldo' || cat === 'e-wallet') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <rect x="10" y="16" width="44" height="32" rx="8" fill="#0F2924" stroke="#34D399" strokeWidth="2.2" />
        <path d="M10 25 H54" stroke="#34D399" strokeOpacity="0.4" strokeWidth="2" />
        <rect x="36" y="29" width="18" height="10" rx="4" fill="#10B981" />
        <circle cx="42" cy="34" r="2" fill="#FFFFFF" />
      </svg>
    );
  }

  // 10. Tagihan BPJS & PDAM
  if (unit === 'tagihan' || cat === 'tagihan') {
    return (
      <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
        <path d="M18 12 H46 V52 L40 48 L34 52 L28 48 L22 52 L18 49 Z" fill="#1A2233" stroke="#60A5FA" strokeWidth="2" />
        <path d="M25 24 H39 M25 32 H39 M25 40 H33" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  }

  // 11. Vouchers / Steam / Google Play / PlayStation / Streaming
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect x="8" y="16" width="48" height="32" rx="8" fill="#182433" stroke="#38BDF8" strokeWidth="2" />
      <polygon points="27,24 41,32 27,40" fill="#34D399" />
      <line x1="16" y1="16" x2="16" y2="48" stroke="#38BDF8" strokeOpacity="0.35" strokeDasharray="3 3" strokeWidth="2" />
    </svg>
  );
};
