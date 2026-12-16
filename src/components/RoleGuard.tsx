import React from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, ArrowLeft } from 'lucide-react';
import { DEMO_PERSONAS, useDb } from '../store/dbStore';
import { UserRole } from '../types/db';

interface RoleGuardProps {
  allowed: UserRole[];
  children: React.ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ allowed, children }) => {
  const { currentUser } = useDb();
  const navigate = useNavigate();

  if (!allowed.includes(currentUser.role)) {
    const homeRoute = DEMO_PERSONAS[currentUser.role].route;
    return (
      <div className="min-h-screen bg-[#0A0A0D] flex items-center justify-center p-6">
        <div className="max-w-sm w-full rounded-2xl bg-[#121218] border border-white/8 p-7 text-center">
          <div className="w-11 h-11 rounded-full bg-rose-500/12 border border-rose-500/20 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
          </div>
          <p className="text-xs font-mono uppercase tracking-wider text-rose-400 mb-1">403 Forbidden</p>
          <h1 className="text-lg font-bold text-white mb-2">Akses Terbatas</h1>
          <p className="text-xs text-zinc-400 mb-6">
            Peran <span className="text-zinc-200 font-medium">{currentUser.role}</span> tidak memiliki izin membuka halaman ini.
          </p>
          <button
            onClick={() => navigate(homeRoute)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
