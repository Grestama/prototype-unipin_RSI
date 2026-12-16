import React, { useState } from 'react';

export interface GameMeta {
  image: string;
  publisher: string;
  badge?: 'Promo' | 'Hot';
  sectionGroup: 'mobile' | 'pc' | 'kuota' | 'voucher' | 'ppob';
  fit?: 'cover' | 'contain';
  bgClass?: string;
}

export const GAME_META: Record<number, GameMeta> = {
  1: { image: '/game-logos/mobile-legends.jpg', publisher: 'Moonton', badge: 'Hot', sectionGroup: 'mobile' },
  2: { image: '/game-logos/magic-chess.jpg', publisher: 'Moonton', sectionGroup: 'mobile' },
  3: { image: '/game-logos/free-fire.jpg', publisher: 'Garena', badge: 'Promo', sectionGroup: 'mobile' },
  4: { image: '/game-logos/call-of-duty-mobile.jpg', publisher: 'Garena', sectionGroup: 'mobile' },
  5: { image: '/game-logos/arena-of-valor.jpg', publisher: 'Garena', sectionGroup: 'mobile' },
  6: { image: '/game-logos/genshin-impact.jpg', publisher: 'HoYoverse', sectionGroup: 'pc' },
  7: { image: '/game-logos/honkai-star-rail.jpg', publisher: 'HoYoverse', sectionGroup: 'pc' },
  8: {
    image: '/game-logos/valorant.png',
    publisher: 'Riot Games',
    badge: 'Hot',
    sectionGroup: 'pc',
    fit: 'contain',
    bgClass: 'bg-[#121622]',
  },
  9: { image: '/game-logos/pubg-mobile.jpg', publisher: 'Krafton', badge: 'Promo', sectionGroup: 'mobile' },
  10: { image: '/game-logos/clash-of-clans.jpg', publisher: 'Supercell', sectionGroup: 'mobile' },
  11: { image: '/game-logos/steam-wallet.jpg', publisher: 'Valve', badge: 'Promo', sectionGroup: 'voucher' },
  12: { image: '/game-logos/roblox.jpg', publisher: 'Roblox Corp', sectionGroup: 'voucher' },
  13: { image: '/game-logos/pln-listrik.jpg', publisher: 'PLN Prabayar', badge: 'Promo', sectionGroup: 'ppob' },
  14: { image: '/game-logos/telkomsel.jpg', publisher: 'Telkomsel', sectionGroup: 'ppob' },
  15: { image: '/game-logos/indosat-im3.jpg', publisher: 'Indosat', sectionGroup: 'ppob' },
  16: { image: '/game-logos/xl-axiata.jpg', publisher: 'XL Axiata', sectionGroup: 'ppob' },
  17: {
    image: '/game-logos/google-play.svg',
    publisher: 'Google',
    badge: 'Hot',
    sectionGroup: 'voucher',
    fit: 'contain',
    bgClass: 'bg-white',
  },
  18: { image: '/game-logos/netflix-spotify.jpg', publisher: 'Streaming', sectionGroup: 'voucher' },
  19: { image: '/game-logos/honor-of-kings.jpg', publisher: 'TiMi / Level Infinite', badge: 'Hot', sectionGroup: 'mobile' },
  20: { image: '/game-logos/clash-royale.jpg', publisher: 'Supercell', sectionGroup: 'mobile' },
  21: { image: '/game-logos/brawl-stars.jpg', publisher: 'Supercell', sectionGroup: 'mobile' },
  22: { image: '/game-logos/efootball.jpg', publisher: 'KONAMI', badge: 'Promo', sectionGroup: 'mobile' },
  23: { image: '/game-logos/blood-strike.jpg', publisher: 'NetEase', sectionGroup: 'mobile' },
  24: { image: '/game-logos/point-blank.jpg', publisher: 'Zepetto', badge: 'Hot', sectionGroup: 'pc' },
  25: { image: '/game-logos/league-of-legends.jpg', publisher: 'Riot Games', sectionGroup: 'pc' },
  26: { image: '/game-logos/zenless-zone-zero.jpg', publisher: 'HoYoverse', badge: 'Promo', sectionGroup: 'pc' },
  27: { image: '/game-logos/playstation-store.jpg', publisher: 'Sony Interactive', badge: 'Hot', sectionGroup: 'voucher' },
  28: { image: '/game-logos/discord-nitro.jpg', publisher: 'Discord & Vidio', sectionGroup: 'voucher' },
  29: { image: '/game-logos/telkomsel.jpg', publisher: 'Telkomsel Data', badge: 'Promo', sectionGroup: 'kuota' },
  30: { image: '/game-logos/indosat-im3.jpg', publisher: 'Indosat Data', sectionGroup: 'kuota' },
  31: { image: '/game-logos/xl-axiata.jpg', publisher: 'XL & Axis Data', sectionGroup: 'kuota' },
  32: { image: '/game-logos/tri-3.jpg', publisher: 'Tri Indonesia', badge: 'Hot', sectionGroup: 'kuota' },
  33: { image: '/game-logos/smartfren.jpg', publisher: 'Smartfren Data', sectionGroup: 'kuota' },
  34: { image: '/game-logos/byu.jpg', publisher: 'by.U Digital', badge: 'Promo', sectionGroup: 'kuota' },
  35: { image: '/game-logos/gopay-dana.jpg', publisher: 'E-Wallet Instan', badge: 'Hot', sectionGroup: 'ppob' },
  36: { image: '/game-logos/bpjs-pdam.jpg', publisher: 'BPJS & PDAM', sectionGroup: 'ppob' },
};

interface GameArtworkProps {
  idGame: number;
  gameName: string;
  category?: string;
  compact?: boolean;
  className?: string;
}

export const GameArtwork: React.FC<GameArtworkProps> = ({
  idGame,
  gameName,
  compact = false,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const meta = GAME_META[idGame];

  if (meta && !imgError) {
    const isContain = meta.fit === 'contain';
    const paddingClass = isContain ? (compact ? 'p-1.5' : 'p-5') : '';
    const bg = meta.bgClass ?? 'bg-[#141824]';

    return (
      <div className={`relative overflow-hidden ${bg} ${paddingClass} select-none flex items-center justify-center ${className}`}>
        <img
          src={meta.image}
          alt={gameName}
          onError={() => setImgError(true)}
          className={`w-full h-full ${
            isContain ? 'object-contain' : 'object-cover'
          } transition-transform duration-500 group-hover:scale-105`}
        />
      </div>
    );
  }

  // Fallback minimalist gradient tile for newly added custom games via Admin
  const initials = gameName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#FF6B00]/30 via-[#1C2232] to-[#141824] flex items-center justify-center select-none ${className}`}
    >
      <span className="text-2xl font-extrabold tracking-tight text-white/90">{initials}</span>
    </div>
  );
};
