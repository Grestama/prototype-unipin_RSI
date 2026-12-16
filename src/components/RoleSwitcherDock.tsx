import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Shield, Wallet, BarChart3, ChevronDown, Check } from 'lucide-react';
import { DEMO_PERSONAS, useDb } from '../store/dbStore';
import { UserRole } from '../types/db';

const ROLES: { role: UserRole; label: string; icon: React.ReactNode }[] = [
  { role: 'customer', label: 'Pelanggan', icon: <Zap className="w-3.5 h-3.5" /> },
  { role: 'admin', label: 'Admin', icon: <Shield className="w-3.5 h-3.5" /> },
  { role: 'finance', label: 'Finance', icon: <Wallet className="w-3.5 h-3.5" /> },
  { role: 'management', label: 'Manajemen', icon: <BarChart3 className="w-3.5 h-3.5" /> },
];

export const RoleSwitcher: React.FC = () => {
  const { currentUser, switchRole } = useDb();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const currentRoleItem = ROLES.find((r) => r.role === currentUser.role) ?? ROLES[0];

  const handleSelect = (role: UserRole) => {
    const route = switchRole(role);
    setOpen(false);
    navigate(route);
  };

  return (
    <div ref={wrapRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label="Ganti Role Demo"
        className="h-9 px-2.5 sm:px-3 rounded-xl bg-[#121218] hover:bg-[#191922] border border-white/10 text-xs font-semibold text-zinc-200 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
      >
        <span className="text-[#FF6B00]">{currentRoleItem.icon}</span>
        <span>{DEMO_PERSONAS[currentUser.role].label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-48 rounded-xl bg-[#191D2A] border border-white/12 shadow-2xl p-1.5 z-50 animate-modal-pop">
          <p className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
            Pilih Role Demo
          </p>
          <div className="space-y-0.5">
            {ROLES.map((r) => {
              const active = currentUser.role === r.role;
              return (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => handleSelect(r.role)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#FF6B00]/18 text-[#FF6B00] font-semibold'
                      : 'text-zinc-200 hover:bg-white/6'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    {r.icon}
                    {r.label}
                  </span>
                  {active && <Check className="w-3.5 h-3.5" />}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
