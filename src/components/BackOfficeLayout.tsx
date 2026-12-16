import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ShoppingBag,
  Gamepad2,
  TicketPercent,
  Users,
  UserPlus,
  MessageSquare,
  Database,
  CreditCard,
  RotateCcw,
  FileSpreadsheet,
  BarChart3,
  ShieldCheck,
  User as UserIcon,
  Zap,
  Menu,
  X,
  Calendar,
  Tag,
  HelpCircle,
} from 'lucide-react';
import { DEMO_PERSONAS, useDb } from '../store/dbStore';
import { DatePreset, UserRole } from '../types/db';
import { getInitials, ROLE_LABELS } from '../utils/format';
import { AmbientBackground } from './AmbientBackground';
import { RoleSwitcher } from './RoleSwitcherDock';

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  end?: boolean;
}

interface NavGroup {
  heading?: string;
  items: NavItem[];
}

const ROLE_NAV: Record<Exclude<UserRole, 'customer'>, NavGroup[]> = {
  admin: [
    {
      items: [
        { to: '/admin/orders', label: 'Pesanan', icon: <ShoppingBag className="w-4 h-4" /> },
        { to: '/admin/catalog', label: 'Katalog', icon: <Gamepad2 className="w-4 h-4" /> },
        { to: '/admin/promos', label: 'Promo & Voucher', icon: <TicketPercent className="w-4 h-4" /> },
        { to: '/admin/users', label: 'Pengguna', icon: <Users className="w-4 h-4" /> },
        { to: '/admin/support', label: 'Tiket Bantuan', icon: <MessageSquare className="w-4 h-4" /> },
        { to: '/admin/system', label: 'Media & Audit', icon: <Database className="w-4 h-4" /> },
        { to: '/profile', label: 'Profil Saya', icon: <UserIcon className="w-4 h-4" /> },
      ],
    },
  ],
  finance: [
    {
      heading: 'Keuangan',
      items: [
        { to: '/finance', label: 'Ringkasan', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
        { to: '/finance/payments', label: 'Pembayaran', icon: <CreditCard className="w-4 h-4" /> },
        { to: '/finance/refunds', label: 'Refund', icon: <RotateCcw className="w-4 h-4" /> },
        { to: '/finance/reports', label: 'Laporan CSV', icon: <FileSpreadsheet className="w-4 h-4" /> },
      ],
    },
    {
      heading: 'Manajemen',
      items: [
        { to: '/management', label: 'Eksekutif', icon: <BarChart3 className="w-4 h-4" />, end: true },
        { to: '/management/analytics', label: 'Analitik SQL', icon: <Users className="w-4 h-4" /> },
        { to: '/management/reports', label: 'Buat Laporan', icon: <FileSpreadsheet className="w-4 h-4" /> },
        { to: '/management/integrity', label: 'Integritas & Skema', icon: <ShieldCheck className="w-4 h-4" /> },
      ],
    },
    {
      heading: 'Akun',
      items: [{ to: '/profile', label: 'Profil Saya', icon: <UserIcon className="w-4 h-4" /> }],
    },
  ],
  management: [
    {
      heading: 'Manajemen',
      items: [
        { to: '/management', label: 'Eksekutif', icon: <BarChart3 className="w-4 h-4" />, end: true },
        { to: '/management/analytics', label: 'Analitik SQL', icon: <Users className="w-4 h-4" /> },
        { to: '/management/reports', label: 'Buat Laporan', icon: <FileSpreadsheet className="w-4 h-4" /> },
        { to: '/management/integrity', label: 'Integritas & Skema', icon: <ShieldCheck className="w-4 h-4" /> },
        { to: '/management/users', label: 'Akun & Role', icon: <UserPlus className="w-4 h-4" /> },
      ],
    },
    {
      heading: 'Keuangan',
      items: [
        { to: '/finance', label: 'Ringkasan Finance', icon: <LayoutDashboard className="w-4 h-4" />, end: true },
        { to: '/finance/payments', label: 'Pembayaran', icon: <CreditCard className="w-4 h-4" /> },
        { to: '/finance/refunds', label: 'Kelola Refund', icon: <RotateCcw className="w-4 h-4" /> },
        { to: '/finance/reports', label: 'Laporan CSV', icon: <FileSpreadsheet className="w-4 h-4" /> },
      ],
    },
    {
      heading: 'Operasional',
      items: [
        { to: '/admin/orders', label: 'Pesanan', icon: <ShoppingBag className="w-4 h-4" /> },
        { to: '/admin/catalog', label: 'Katalog', icon: <Gamepad2 className="w-4 h-4" /> },
        { to: '/admin/promos', label: 'Promo & Voucher', icon: <TicketPercent className="w-4 h-4" /> },
        { to: '/admin/support', label: 'Tiket Bantuan', icon: <MessageSquare className="w-4 h-4" /> },
        { to: '/admin/system', label: 'Media & Audit', icon: <Database className="w-4 h-4" /> },
      ],
    },
    {
      heading: 'Pelanggan',
      items: [
        { to: '/', label: 'Katalog Top-Up', icon: <Zap className="w-4 h-4" />, end: true },
        { to: '/promos', label: 'Promo & Acara', icon: <Tag className="w-4 h-4" /> },
        { to: '/orders', label: 'Pesanan Saya', icon: <ShoppingBag className="w-4 h-4" /> },
        { to: '/support', label: 'Bantuan Pelanggan', icon: <HelpCircle className="w-4 h-4" /> },
      ],
    },
    {
      heading: 'Akun',
      items: [{ to: '/profile', label: 'Profil Saya', icon: <UserIcon className="w-4 h-4" /> }],
    },
  ],
};

const DATE_PRESETS: { value: DatePreset; label: string }[] = [
  { value: 'all', label: 'Agt–Okt 2026' },
  { value: '2026-08', label: 'Agustus 2026' },
  { value: '2026-09', label: 'September 2026' },
  { value: '2026-10', label: 'Oktober 2026' },
];

export const BackOfficeLayout: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => {
  const { currentUser, datePreset, setDatePreset, resetDemoData } = useDb();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = currentUser.role === 'admin';
  const navGroups =
    currentUser.role === 'customer' ? [] : ROLE_NAV[currentUser.role];

  const sidebarContent = (
    <div
      className={`flex flex-col h-full border-r border-[#242937] w-56 ${
        isAdmin ? 'bg-[#0F1117]' : 'bg-[#11131A]'
      }`}
    >
      <div className={`${isAdmin ? 'h-14' : 'h-16'} px-5 flex items-center justify-between border-b border-white/8`}>
        <button
          onClick={() => {
            setSidebarOpen(false);
            navigate(DEMO_PERSONAS[currentUser.role].route);
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="w-7 h-7 rounded-lg bg-[#FF6B00] flex items-center justify-center">
            <Zap className="w-3.5 h-3.5 text-white fill-white" />
          </div>
          <span className="font-extrabold text-base text-white">UniPin</span>
        </button>
        <span
          className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
            isAdmin ? 'bg-white/8 text-zinc-300' : 'bg-[#FF6B00]/15 text-[#FF6B00]'
          }`}
        >
          {isAdmin ? 'Operator' : ROLE_LABELS[currentUser.role]}
        </span>
      </div>

      <nav className="flex-1 p-3 space-y-3 overflow-y-auto pb-4">
        {navGroups.map((group, gIdx) => (
          <div key={group.heading ?? `grp-${gIdx}`} className="space-y-1">
            {group.heading && (
              <p className="px-3 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-zinc-500">
                {group.heading}
              </p>
            )}
            {group.items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[#FF6B00]/14 text-[#FF6B00]'
                      : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                {item.icon}
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0B0D12] flex relative">
      {!isAdmin && <AmbientBackground />}
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0 sticky top-0 h-screen z-20 print:hidden">{sidebarContent}</aside>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex bg-black/70 print:hidden">
          {sidebarContent}
          <div className="flex-1" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col relative z-10">
        <header
          className={`sticky top-0 z-30 ${
            isAdmin ? 'h-14' : 'h-16'
          } bg-[#101218] border-b border-[#242937] px-4 sm:px-6 flex items-center justify-between gap-4 print:hidden`}
        >
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen((s) => !s)}
              className="lg:hidden p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/6"
              aria-label="Menu"
            >
              {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <h1 className="text-base sm:text-lg font-bold text-white truncate">{title}</h1>
          </div>

          <div className="flex items-center gap-2.5">
            {!isAdmin && (
              <div className="hidden sm:flex items-center gap-1.5 bg-[#121218] border border-white/8 rounded-xl px-2.5 h-9">
                <Calendar className="w-3.5 h-3.5 text-zinc-400" />
                <select
                  value={datePreset}
                  onChange={(e) => setDatePreset(e.target.value as DatePreset)}
                  className="bg-transparent text-xs text-zinc-200 focus:outline-none cursor-pointer"
                >
                  {DATE_PRESETS.map((p) => (
                    <option key={p.value} value={p.value} className="bg-[#121218]">
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <RoleSwitcher />

            <button
              type="button"
              onClick={() => {
                resetDemoData();
                navigate('/');
              }}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#121218] hover:bg-[#191922] border border-white/8 text-xs text-zinc-400 hover:text-white transition-colors cursor-pointer"
              title="Reset Data Demo"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>

            <button
              onClick={() => navigate('/profile')}
              className="h-9 pl-2 pr-3 rounded-xl bg-[#121218] hover:bg-[#191922] border border-white/8 flex items-center gap-2 cursor-pointer"
            >
              <div className="w-6 h-6 rounded-lg bg-[#FF6B00]/20 text-[#FF6B00] text-[11px] font-bold flex items-center justify-center">
                {getInitials(currentUser.full_name)}
              </div>
              <span className="text-xs font-medium text-zinc-200 hidden sm:inline">
                {currentUser.full_name}
              </span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1360px] w-full mx-auto animate-page-enter">{children}</main>
      </div>
    </div>
  );
};
