import React from 'react';

export const PageSkeleton: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#141824] p-6 space-y-6 animate-pulse">
      <div className="max-w-[1160px] mx-auto space-y-6">
        <div className="h-12 rounded-xl bg-white/[0.05] w-full" />
        <div className="h-44 rounded-2xl bg-white/[0.04] w-full" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="h-24 rounded-2xl bg-white/[0.05]" />
          <div className="h-24 rounded-2xl bg-white/[0.05]" />
          <div className="h-24 rounded-2xl bg-white/[0.05]" />
          <div className="h-24 rounded-2xl bg-white/[0.05]" />
        </div>
        <div className="h-64 rounded-2xl bg-white/[0.04] w-full" />
      </div>
    </div>
  );
};
