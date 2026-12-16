import React, { useState, useRef, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  ChevronDown,
  User as UserIcon,
  RotateCcw,
  Menu,
  X,
  Zap,
  Shield,
  Wallet,
  BarChart3,
  Receipt,
} from 'lucide-react';
import { DEMO_PERSONAS, useDb } from '../store/dbStore';
import { UserRole } from '../types/db';
import { getInitials, ROLE_LABELS } from '../utils/format';
import { ScrollProgress } from './ScrollProgress';
import { GameArtwork } from './GameArtwork';
import { QuickOrderModal } from './QuickOrderModal';
import { OrderDetailDrawer } from './OrderDetailDrawer';
import { useDebounce } from '../hooks/useDebounce';
import { RoleSwitcher } from './RoleSwitcherDock';

export const TopNav: React.FC = () => {
  const { db, currentUser, switchRole, resetDemoData } = useDb();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [drawerOrderId, setDrawerOrderId] = useState<number | null>(null);
  const debouncedSearch = useDebounce(search, 160);

  const searchRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) setSearchOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const searchResults = debouncedSearch.trim()
    ? db.games
        .filter(
          (g) =>
            g.game_status === 'active' &&
            (g.game_name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
              g.category.toLowerCase().includes(debouncedSearch.toLowerCase()))
        )
        .slice(0, 6)
    : [];

  const handleRoleSwitch = (role: UserRole) => {
    const targetRoute = switchRole(role);
    setMenuOpen(false);
    navigate(targetRoute);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `h-16 inline-flex items-center text-[13px] font-semibold transition-colors whitespace-nowrap border-b-2 ${
      isActive
        ? 'text-[#FF6B00] border-[#FF6B00]'
        : 'text-zinc-300 hover:text-white border-transparent'
    }`;

  return (
    <>
      <ScrollProgress />
      <header
        className={`sticky top-0 z-50 border-b border-[#242937] transition-colors duration-200 ${
          scrolled ? 'bg-[#101218] shadow-xl shadow-black/50' : 'bg-[#101218]'
        }`}
      >
        {/* Main Navbar */}
        <div className="max-w-[1160px] mx-auto h-16 px-4 sm:px-6 flex items-center justify-between gap-4">
          {/* Brand + Links */}
          <div className="flex items-center gap-7">
            <Link to="/" className="flex items-center gap-2 shrink-0">
              <div className="w-7 h-7 rounded-lg bg-[#FF6B00] flex items-center justify-center shadow-md shadow-[#FF6B00]/25">
                <Zap className="w-4 h-4 text-white fill-white" />
              </div>
              <span className="text-xl font-extrabold tracking-tight">
                <span className="text-white">Uni</span>
                <span className="text-[#FF6B00]">Pin</span>
              </span>
            </Link>

            <nav className="hidden md:flex items-center gap-5">
              <NavLink to="/" end className={navLinkClass}>
                Game
              </NavLink>
              <NavLink to="/promos" className={navLinkClass}>
                Promo &amp; Acara
              </NavLink>
              <button
                type="button"
                onClick={() => setTrackerOpen(true)}
                className="text-[13px] font-medium text-zinc-300 hover:text-white transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1"
              >
                <Receipt className="w-3.5 h-3.5 text-[#FF6B00]" />
                Cek Transaksi
              </button>
              <NavLink to="/orders" className={navLinkClass}>
                Pesanan
              </NavLink>
              <NavLink to="/support" className={navLinkClass}>
                Bantuan
              </NavLink>
            </nav>
          </div>

          {/* Search + Panel Link + Role Switcher + Account */}
          <div className="flex items-center gap-2 flex-1 justify-end max-w-xl">
            <div ref={searchRef} className="relative flex-1 max-w-[210px] hidden sm:block">
              <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onFocus={() => setSearchOpen(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSearchOpen(true);
                }}
                placeholder="Cari di UniPin..."
                className="w-full h-9 pl-8 pr-3 rounded-lg bg-[#181B24] border border-[#2C3242] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF6B00] transition-colors"
              />
              {searchOpen && search.trim() && (
                <div className="absolute left-0 right-0 mt-2 rounded-xl bg-[#14171F] border border-[#2F3547] shadow-2xl overflow-hidden z-50 animate-modal-pop">
                  {searchResults.length === 0 ? (
                    <p className="p-3 text-xs text-zinc-400">Produk tidak ditemukan</p>
                  ) : (
                    searchResults.map((g) => (
                      <button
                        key={g.id_game}
                        onClick={() => {
                          setSearchOpen(false);
                          setSearch('');
                          navigate(`/topup/${g.id_game}`);
                        }}
                        className="w-full px-3 py-2 flex items-center justify-between gap-2.5 text-left hover:bg-white/6 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <GameArtwork
                            idGame={g.id_game}
                            gameName={g.game_name}
                            compact
                            className="w-8 h-8 rounded-lg shrink-0 border border-white/10"
                          />
                          <span className="text-xs font-medium text-white truncate">{g.game_name}</span>
                        </div>
                        <span className="text-[10px] font-medium px-2 py-0.5 rounded bg-white/6 text-zinc-400 shrink-0">
                          {g.category}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Quick Return to Back-Office Panel when Management/Staff visits Storefront */}
            {currentUser.role !== 'customer' && (
              <Link
                to={DEMO_PERSONAS[currentUser.role].route}
                className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-[#181B24] hover:bg-[#222633] border border-[#2C3242] hover:border-[#FF6B00] text-xs font-bold text-[#FF6B00] whitespace-nowrap shrink-0 transition-colors"
              >
                Panel {DEMO_PERSONAS[currentUser.role].label}
              </Link>
            )}

            {/* Inline Role Switcher */}
            <RoleSwitcher />

            {/* Orange Account & Demo Role Switcher Button */}
            <div ref={menuRef} className="relative">
              <button
                onClick={() => setMenuOpen((o) => !o)}
                className="h-9 pl-2 pr-3 rounded-lg bg-[#FF6B00] hover:bg-[#FF8224] text-white flex items-center gap-2 shadow-md shadow-[#FF6B00]/20 transition-colors cursor-pointer"
              >
                <div className="w-5 h-5 rounded-md bg-white/20 text-white text-[10px] font-bold flex items-center justify-center">
                  {getInitials(currentUser.full_name)}
                </div>
                <span className="text-xs font-bold hidden sm:inline max-w-[100px] truncate">
                  {currentUser.full_name.split(' ')[0]}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-white/90" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-[#1C2232] border border-white/12 shadow-2xl p-2 z-50 animate-modal-pop">
                  <div className="px-3 py-2 border-b border-white/8 mb-1.5">
                    <p className="text-xs font-semibold text-white truncate">{currentUser.full_name}</p>
                    <p className="text-[11px] text-zinc-400">{ROLE_LABELS[currentUser.role]}</p>
                  </div>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      navigate('/profile');
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs text-zinc-200 hover:bg-white/6 transition-colors cursor-pointer"
                  >
                    <UserIcon className="w-3.5 h-3.5 text-zinc-400" />
                    Profil Saya
                  </button>

                  <div className="mt-2 pt-2 border-t border-white/8">
                    <p className="px-3 pb-1.5 text-[10px] font-mono uppercase tracking-wider text-zinc-500">
                      Demo Role Switcher
                    </p>
                    {(['customer', 'admin', 'finance', 'management'] as UserRole[]).map((role) => {
                      const active = currentUser.role === role;
                      return (
                        <button
                          key={role}
                          onClick={() => handleRoleSwitch(role)}
                          className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#FF6B00]/18 text-[#FF6B00] font-semibold'
                              : 'text-zinc-300 hover:bg-white/6'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            {role === 'customer' && <Zap className="w-3.5 h-3.5" />}
                            {role === 'admin' && <Shield className="w-3.5 h-3.5" />}
                            {role === 'finance' && <Wallet className="w-3.5 h-3.5" />}
                            {role === 'management' && <BarChart3 className="w-3.5 h-3.5" />}
                            {DEMO_PERSONAS[role].label}
                          </span>
                          {active && <span className="w-1.5 h-1.5 rounded-full bg-[#FF6B00]" />}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-2 pt-2 border-t border-white/8">
                    <button
                      onClick={() => {
                        resetDemoData();
                        setMenuOpen(false);
                        navigate('/');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-zinc-400 hover:text-white hover:bg-white/6 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reset Data Demo
                    </button>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="md:hidden p-2 rounded-lg text-zinc-300 hover:text-white hover:bg-white/6"
              aria-label="Menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="md:hidden bg-[#1C2232] border-b border-white/8 px-4 py-3 space-y-1">
            <NavLink to="/" end onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm text-zinc-200 hover:bg-white/6">
              Game
            </NavLink>
            <NavLink to="/promos" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm text-zinc-200 hover:bg-white/6">
              Promo &amp; Acara
            </NavLink>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setTrackerOpen(true);
              }}
              className="w-full text-left px-3 py-2 rounded-lg text-sm text-zinc-200 hover:bg-white/6"
            >
              Cek Transaksi
            </button>
            <NavLink to="/orders" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm text-zinc-200 hover:bg-white/6">
              Pesanan
            </NavLink>
            <NavLink to="/support" onClick={() => setMobileOpen(false)} className="block px-3 py-2 rounded-lg text-sm text-zinc-200 hover:bg-white/6">
              Bantuan
            </NavLink>
          </div>
        )}
      </header>

      <QuickOrderModal
        open={trackerOpen}
        onClose={() => setTrackerOpen(false)}
        onSelectOrder={(id) => setDrawerOrderId(id)}
      />
      <OrderDetailDrawer orderId={drawerOrderId} onClose={() => setDrawerOrderId(null)} />
    </>
  );
};
