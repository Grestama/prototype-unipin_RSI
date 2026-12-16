import React from 'react';

const ARENA_EMBERS = [
  { left: '8%', bottom: '8%', size: 3, color: '#FF6B00', delay: '0s', dur: '7s' },
  { left: '21%', bottom: '4%', size: 2.5, color: '#FFB800', delay: '1.8s', dur: '9s' },
  { left: '34%', bottom: '10%', size: 3, color: '#FF6B00', delay: '3.1s', dur: '8s' },
  { left: '49%', bottom: '6%', size: 2.5, color: '#FFB800', delay: '0.9s', dur: '10s' },
  { left: '63%', bottom: '12%', size: 3, color: '#FF6B00', delay: '2.4s', dur: '7.5s' },
  { left: '76%', bottom: '5%', size: 2.5, color: '#FFB800', delay: '4.2s', dur: '8.8s' },
  { left: '88%', bottom: '9%', size: 3, color: '#FF6B00', delay: '1.3s', dur: '9.2s' },
  { left: '94%', bottom: '14%', size: 2.5, color: '#FFB800', delay: '3.7s', dur: '8.2s' },
];

export const AmbientBackground: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0 print:hidden bg-[#0B0D12]"
    >
      {/* Warm top directional arena wash */}
      <div
        className="absolute top-0 left-0 right-0 h-[360px]"
        style={{
          background:
            'radial-gradient(ellipse 80% 60% at 50% 0%, rgba(255, 107, 0, 0.14) 0%, rgba(255, 184, 0, 0.04) 45%, transparent 100%)',
        }}
      />

      {/* Crisp esports diagonal tactical pattern */}
      <div
        className="absolute inset-0 opacity-[0.045]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, rgba(255, 255, 255, 0.65) 0px, rgba(255, 255, 255, 0.65) 1px, transparent 1px, transparent 22px)',
          maskImage:
            'radial-gradient(ellipse 90% 80% at 50% 20%, #000 35%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 90% 80% at 50% 20%, #000 35%, transparent 100%)',
        }}
      />

      {/* Slow tactical spotlight sweep */}
      <div
        className="absolute inset-y-0 left-0 w-72 animate-arena-sweep"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(255, 107, 0, 0.045) 50%, transparent 100%)',
        }}
      />

      {/* Subtle golden/orange arena embers along the bottom */}
      {ARENA_EMBERS.map((pt, i) => (
        <span
          key={i}
          className="absolute rounded-full animate-game-particle"
          style={{
            left: pt.left,
            bottom: pt.bottom,
            width: `${pt.size}px`,
            height: `${pt.size}px`,
            backgroundColor: pt.color,
            boxShadow: `0 0 8px ${pt.color}`,
            animationDelay: pt.delay,
            animationDuration: pt.dur,
          }}
        />
      ))}
    </div>
  );
};
