import React, { useState, useMemo, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  ArrowRight,
  ShieldCheck,
  Zap,
  Gamepad2,
  Monitor,
  Ticket,
  Smartphone,
  Percent,
  ChevronDown,
  Wifi,
  Flame,
} from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { TopNav } from '../../components/TopNav';
import { GameArtwork, GAME_META } from '../../components/GameArtwork';
import { AmbientBackground } from '../../components/AmbientBackground';
import { Reveal } from '../../components/Reveal';
import { FloatingChatWidget } from '../../components/FloatingChatWidget';
import { formatIDR, PAYMENT_METHOD_LABELS } from '../../utils/format';
import { Game } from '../../types/db';

const FLASH_SALE_DEALS = [
  { idGame: 1, item: '257 Diamonds', normal: 65000, flash: 55250, disc: '-15%' },
  { idGame: 3, item: '355 Diamonds', normal: 50000, flash: 42500, disc: '-15%' },
  { idGame: 8, item: '1125 Valorant Points', normal: 120000, flash: 102000, disc: '-15%' },
  { idGame: 29, item: 'Combo Sakti 28GB', normal: 78000, flash: 66300, disc: '-15%' },
];

export const HomePage: React.FC = () => {
  const { db, pushToast } = useDb();
  const navigate = useNavigate();
  const [slideIdx, setSlideIdx] = useState(0);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [expandMobile, setExpandMobile] = useState(false);
  const [flashSecs, setFlashSecs] = useState(3 * 3600 + 42 * 60 + 18);

  useEffect(() => {
    const t = setInterval(() => {
      setFlashSecs((s) => (s > 0 ? s - 1 : 3 * 3600 + 42 * 60 + 18));
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const hh = String(Math.floor(flashSecs / 3600)).padStart(2, '0');
  const mm = String(Math.floor((flashSecs % 3600) / 60)).padStart(2, '0');
  const ss = String(flashSecs % 60).padStart(2, '0');

  const activeItems = useMemo(
    () => db.games.filter((g) => g.game_status === 'active'),
    [db.games]
  );

  const minPriceByGame = useMemo(() => {
    const map = new Map<number, number>();
    for (const p of db.products) {
      if (p.product_status !== 'active') continue;
      const cur = map.get(p.id_game);
      if (cur === undefined || p.price < cur) map.set(p.id_game, p.price);
    }
    return map;
  }, [db.products]);

  const paidOrdersByGame = useMemo(() => {
    const prodToGame = new Map(db.products.map((p) => [p.id_product, p.id_game]));
    const paidOrderIds = new Set(
      db.payments.filter((p) => p.payment_status === 'success').map((p) => p.id_order)
    );
    const counts = new Map<number, number>();
    for (const o of db.orders) {
      if (!paidOrderIds.has(o.id_order)) continue;
      const gid = prodToGame.get(o.id_product);
      if (gid) counts.set(gid, (counts.get(gid) ?? 0) + 1);
    }
    return counts;
  }, [db.orders, db.payments, db.products]);

  const getGroup = (g: Game): 'mobile' | 'pc' | 'kuota' | 'voucher' | 'ppob' => {
    const meta = GAME_META[g.id_game];
    if (meta) return meta.sectionGroup;
    if (g.category === 'Kuota') return 'kuota';
    if (
      g.category === 'Pulsa' ||
      g.category === 'Listrik' ||
      g.category === 'E-Wallet' ||
      g.category === 'Tagihan'
    )
      return 'ppob';
    if (g.category === 'Voucher' || g.category === 'Platform') return 'voucher';
    if (g.category === 'FPS' || g.category === 'RPG') return 'pc';
    return 'mobile';
  };

  const sortByPopularity = (list: Game[]) =>
    [...list].sort(
      (a, b) => (paidOrdersByGame.get(b.id_game) ?? 0) - (paidOrdersByGame.get(a.id_game) ?? 0)
    );

  const mobileGames = useMemo(
    () => sortByPopularity(activeItems.filter((g) => getGroup(g) === 'mobile')),
    [activeItems, paidOrdersByGame]
  );
  const pcGames = useMemo(
    () => sortByPopularity(activeItems.filter((g) => getGroup(g) === 'pc')),
    [activeItems, paidOrdersByGame]
  );
  const kuotaItems = useMemo(
    () => activeItems.filter((g) => getGroup(g) === 'kuota'),
    [activeItems]
  );
  const voucherItems = useMemo(
    () => activeItems.filter((g) => getGroup(g) === 'voucher'),
    [activeItems]
  );
  const ppobItems = useMemo(
    () => activeItems.filter((g) => getGroup(g) === 'ppob'),
    [activeItems]
  );

  const activeVouchers = useMemo(
    () => db.vouchers.filter((v) => v.voucher_status === 'active'),
    [db.vouchers]
  );

  const slides = useMemo(() => {
    const promo =
      db.promotions.find((p) => p.promotion_status === 'active') ??
      db.promotions[db.promotions.length - 1];
    return [
      {
        tag: 'EVENT PROMO',
        title: promo?.promotion_name ?? 'Halloween & Payday Deal',
        highlight: 'Diskon 15% hingga Rp 30.000 untuk semua top-up game.',
        code: activeVouchers[0]?.voucher_code ?? 'SPOOKY15',
        targetGameId: 1,
        previewIds: [1, 3, 9, 19],
      },
      {
        tag: 'PROSES 1–3 DETIK',
        title: 'Top-Up Resmi Tanpa Login Akun',
        highlight: 'Cukup masukkan User ID. Potongan langsung Rp 5.000.',
        code: activeVouchers[1]?.voucher_code ?? 'WELCOME5K',
        targetGameId: 8,
        previewIds: [8, 6, 7, 26],
      },
      {
        tag: 'KUOTA & PPOB',
        title: 'Paket Data, Pulsa, Listrik & E-Wallet',
        highlight: 'Harga distributor resmi. Diskon Rp 20.000 min. Rp 180K.',
        code: activeVouchers[2]?.voucher_code ?? 'VIPTOPUP20K',
        targetGameId: 29,
        previewIds: [29, 13, 35, 17],
      },
    ];
  }, [db.promotions, activeVouchers]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((i) => (i + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[slideIdx];

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    pushToast(`Kode ${code} disalin`);
    setTimeout(() => setCopiedCode(null), 1800);
  };

  const activeProviders = db.payment_providers.filter((p) => p.provider_status === 'active');

  const renderTileCard = (item: Game) => {
    const meta = GAME_META[item.id_game];
    const minPrice = minPriceByGame.get(item.id_game) ?? 0;
    const publisher = meta?.publisher ?? item.category;
    const badge = meta?.badge;

    return (
      <button
        key={item.id_game}
        onClick={() => navigate(`/topup/${item.id_game}`)}
        className="group text-left flex flex-col rounded-xl overflow-hidden bg-[#181C26] border border-[#2A3040] hover:border-[#FF6B00] transition-all duration-200 hover:-translate-y-1 cursor-pointer focus:outline-none shadow-md shadow-black/30"
      >
        <div className="relative aspect-square w-full overflow-hidden bg-[#11131A]">
          <GameArtwork idGame={item.id_game} gameName={item.game_name} className="w-full h-full" />

          {badge && (
            <span
              className={`absolute top-2 right-2 z-10 px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider shadow ${
                badge === 'Promo' ? 'bg-rose-600 text-white' : 'bg-[#FF6B00] text-white'
              }`}
            >
              {badge}
            </span>
          )}
        </div>

        <div className="p-2.5 space-y-0.5 border-t border-[#262B38] w-full">
          <h3 className="text-xs font-bold text-white group-hover:text-[#FF6B00] transition-colors truncate">
            {item.game_name}
          </h3>
          <p className="text-[10px] text-zinc-400 truncate">{publisher}</p>
          <p className="text-[11px] font-extrabold text-[#FFB800] tabular-nums pt-0.5">
            {formatIDR(minPrice)}
          </p>
        </div>
      </button>
    );
  };

  const renderSection = (
    id: string,
    title: string,
    items: Game[],
    options?: { expandable?: boolean; expanded?: boolean; onToggle?: () => void }
  ) => {
    const shown = options?.expandable && !options?.expanded ? items.slice(0, 6) : items;

    return (
      <section
        id={id}
        className="scroll-mt-24 rounded-2xl bg-[#14171F] border border-[#262B38] p-4 sm:p-5 space-y-4 shadow-xl shadow-black/30"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-1.5 h-5 rounded-sm bg-[#FF6B00]" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate(`/catalog/${id}`)}
            className="px-3.5 py-1 rounded-lg bg-[#1B1F2A] hover:bg-[#FF6B00] border border-[#2F3547] hover:border-[#FF6B00] text-[11px] font-bold text-zinc-200 hover:text-white transition-colors cursor-pointer"
          >
            Lainnya ›
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
          {shown.map(renderTileCard)}
        </div>

        {options?.expandable && items.length > 6 && (
          <div className="pt-1 flex justify-center">
            <button
              type="button"
              onClick={options.onToggle}
              className="inline-flex items-center gap-1.5 px-5 py-1.5 rounded-lg bg-[#1B1F2A] hover:bg-[#FF6B00] border border-[#2F3547] hover:border-[#FF6B00] text-[11px] font-bold text-zinc-200 hover:text-white transition-colors cursor-pointer"
            >
              {options.expanded ? 'Tampilkan Lebih Sedikit' : 'Lebih Banyak'}
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  options.expanded ? 'rotate-180' : ''
                }`}
              />
            </button>
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="min-h-screen bg-[#0B0D12] flex flex-col relative">
      <AmbientBackground />
      <TopNav />

      <main className="relative z-10 flex-1 max-w-[1100px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6 animate-page-enter">
        {/* Full-Bleed Editorial Promo Banner Carousel */}
        <section className="relative rounded-2xl overflow-hidden border border-[#2A3040] bg-[#14171F] shadow-2xl shadow-black/40">
          {/* Background Mosaic of Official Artwork + Directional Dark Scrim */}
          <div className="absolute inset-0 grid grid-cols-4 opacity-45 pointer-events-none" aria-hidden="true">
            {currentSlide.previewIds.map((gid) => {
              const g = db.games.find((x) => x.id_game === gid);
              return g ? (
                <div key={gid} className="relative h-full overflow-hidden">
                  <GameArtwork idGame={g.id_game} gameName={g.game_name} className="w-full h-full" />
                </div>
              ) : null;
            })}
          </div>
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(95deg, #0B0D12 0%, rgba(11, 13, 18, 0.92) 48%, rgba(11, 13, 18, 0.55) 100%)',
            }}
          />

          <div
            key={slideIdx}
            className="relative z-10 px-6 sm:px-9 py-7 sm:py-9 flex flex-col md:flex-row items-start md:items-center justify-between gap-6"
          >
            <div className="space-y-2.5 max-w-lg animate-page-enter">
              <span className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-black bg-[#FFB800] px-2.5 py-0.5 rounded">
                <Zap className="w-3 h-3 fill-black" />
                {currentSlide.tag}
              </span>
              <h1 className="text-xl sm:text-3xl font-extrabold text-white tracking-tight leading-tight">
                {currentSlide.title}
              </h1>
              <p className="text-xs sm:text-sm text-zinc-300 font-medium">{currentSlide.highlight}</p>

              <div className="pt-1.5 flex flex-wrap items-center gap-2.5">
                <button
                  onClick={() => navigate(`/topup/${currentSlide.targetGameId}`)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-extrabold shadow-lg shadow-[#FF6B00]/25 transition-colors cursor-pointer"
                >
                  Top-Up Sekarang
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => handleCopy(currentSlide.code)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#1B1F2A] hover:bg-[#232836] border border-[#32394D] text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  {copiedCode === currentSlide.code ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#FFB800]" />
                  )}
                  {currentSlide.code}
                </button>
              </div>
            </div>

            <div className="hidden md:grid grid-cols-2 gap-2.5 shrink-0">
              {currentSlide.previewIds.map((gid) => {
                const g = db.games.find((x) => x.id_game === gid);
                if (!g) return null;
                return (
                  <button
                    key={g.id_game}
                    onClick={() => navigate(`/topup/${g.id_game}`)}
                    className="w-20 h-20 rounded-xl overflow-hidden border border-[#2F3547] hover:border-[#FF6B00] transition-colors shadow-lg cursor-pointer group"
                    title={g.game_name}
                  >
                    <GameArtwork
                      idGame={g.id_game}
                      gameName={g.game_name}
                      compact
                      className="w-full h-full"
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 h-[3px] w-full bg-[#222633]">
            <div key={slideIdx} className="h-full bg-[#FF6B00] animate-carousel-bar" />
          </div>

          <div className="absolute bottom-3.5 right-4 z-20 flex items-center gap-1.5">
            <div className="flex items-center gap-1 mr-1.5">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setSlideIdx(idx)}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === slideIdx ? 'w-5 bg-[#FF6B00]' : 'w-1.5 bg-white/30'
                  }`}
                  aria-label={`Slide ${idx + 1}`}
                />
              ))}
            </div>
            <button
              onClick={() => setSlideIdx((i) => (i - 1 + slides.length) % slides.length)}
              className="p-1.5 rounded-lg bg-[#14171F] border border-[#2F3547] text-zinc-300 hover:text-white cursor-pointer"
              aria-label="Sebelumnya"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setSlideIdx((i) => (i + 1) % slides.length)}
              className="p-1.5 rounded-lg bg-[#14171F] border border-[#2F3547] text-zinc-300 hover:text-white cursor-pointer"
              aria-label="Berikutnya"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </section>

        {/* Live Flash Sale Strip (Lapakgaming / Ourastore Pattern) */}
        <section className="rounded-2xl bg-[#14171F] border border-[#262B38] p-4 sm:p-5 space-y-3.5 shadow-xl shadow-black/30">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-extrabold uppercase tracking-wider">
                <Flame className="w-3.5 h-3.5 fill-white" />
                Flash Sale
              </span>
              <span className="text-xs font-semibold text-zinc-400">Berakhir dalam</span>
              <div className="flex items-center gap-1 text-xs font-extrabold tabular-nums">
                <span className="px-2 py-0.5 rounded bg-[#1B1F2A] border border-[#2F3547] text-[#FFB800]">
                  {hh}
                </span>
                <span className="text-zinc-500">:</span>
                <span className="px-2 py-0.5 rounded bg-[#1B1F2A] border border-[#2F3547] text-[#FFB800]">
                  {mm}
                </span>
                <span className="text-zinc-500">:</span>
                <span className="px-2 py-0.5 rounded bg-[#1B1F2A] border border-[#2F3547] text-[#FFB800]">
                  {ss}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate('/promos')}
              className="text-xs font-bold text-[#FF6B00] hover:underline cursor-pointer"
            >
              Semua Promo ›
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {FLASH_SALE_DEALS.map((deal) => {
              const g = db.games.find((x) => x.id_game === deal.idGame);
              if (!g) return null;
              return (
                <button
                  key={deal.idGame}
                  type="button"
                  onClick={() => navigate(`/topup/${deal.idGame}`)}
                  className="group flex items-center gap-3 p-2.5 rounded-xl bg-[#1B1F2A] hover:bg-[#222736] border border-[#2C3242] hover:border-[#FF6B00] text-left transition-colors cursor-pointer"
                >
                  <GameArtwork
                    idGame={g.id_game}
                    gameName={g.game_name}
                    compact
                    className="w-14 h-14 rounded-lg border border-[#2F3547] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className="text-xs font-bold text-white group-hover:text-[#FF6B00] truncate">
                        {g.game_name}
                      </p>
                      <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-rose-600 text-white shrink-0">
                        {deal.disc}
                      </span>
                    </div>
                    <p className="text-[11px] text-zinc-400 truncate">{deal.item}</p>
                    <div className="flex items-center gap-2 mt-0.5 tabular-nums">
                      <span className="text-xs font-extrabold text-[#FFB800]">
                        {formatIDR(deal.flash)}
                      </span>
                      <span className="text-[10px] text-zinc-500 line-through">
                        {formatIDR(deal.normal)}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Disciplined Solid Category Jump Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {[
            { label: 'Game Seluler', target: 'mobile', icon: <Gamepad2 className="w-4 h-4 text-[#FF6B00]" /> },
            { label: 'Game PC', target: 'pc', icon: <Monitor className="w-4 h-4 text-[#FFB800]" /> },
            { label: 'Kuota Data', target: 'kuota', icon: <Wifi className="w-4 h-4 text-emerald-400" /> },
            { label: 'Voucher Game', target: 'voucher', icon: <Ticket className="w-4 h-4 text-[#FF6B00]" /> },
            { label: 'Pulsa & PPOB', target: 'ppob', icon: <Smartphone className="w-4 h-4 text-[#FFB800]" /> },
          ].map((item) => (
            <button
              key={item.label}
              onClick={() =>
                document.getElementById(item.target)?.scrollIntoView({ behavior: 'smooth' })
              }
              className="group rounded-xl bg-[#14171F] hover:bg-[#1B1F2A] border border-[#262B38] hover:border-[#FF6B00] px-3 py-2.5 flex items-center gap-2.5 transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-[#1B1F2A] border border-[#2C3242] flex items-center justify-center shrink-0">
                {item.icon}
              </div>
              <span className="text-xs font-bold text-zinc-200 group-hover:text-white truncate">
                {item.label}
              </span>
            </button>
          ))}
          <button
            onClick={() => navigate('/promos')}
            className="group rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] border border-[#FF8533] px-3 py-2.5 flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Percent className="w-4 h-4 text-white shrink-0" />
            <span className="text-xs font-extrabold text-white truncate">Promo &amp; Voucher</span>
          </button>
        </section>

        {/* 5 Grouped Sections */}
        {renderSection('mobile', 'Game Seluler', mobileGames, {
          expandable: true,
          expanded: expandMobile,
          onToggle: () => setExpandMobile((v) => !v),
        })}

        <Reveal delay={40}>{renderSection('pc', 'Game PC', pcGames)}</Reveal>
        <Reveal delay={60}>{renderSection('kuota', 'Kuota & Paket Data', kuotaItems)}</Reveal>
        <Reveal delay={80}>{renderSection('voucher', 'Voucher Game & Hiburan', voucherItems)}</Reveal>
        <Reveal delay={100}>{renderSection('ppob', 'Pulsa, Listrik & E-Wallet', ppobItems)}</Reveal>
      </main>

      {/* Grounded Real-World Storefront Footer */}
      <footer className="relative z-10 bg-[#101218] border-t border-[#242937] mt-6">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-8 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#FF6B00] flex items-center justify-center">
                  <Zap className="w-4 h-4 text-white fill-white" />
                </div>
                <span className="text-lg font-extrabold text-white">
                  Uni<span className="text-[#FF6B00]">Pin</span>
                </span>
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Platform top-up game resmi, kuota data, voucher hiburan, dan layanan PPOB instan 24/7.
              </p>
            </div>

            <div className="md:col-span-3 space-y-2">
              <p className="text-xs font-extrabold uppercase tracking-wider text-zinc-300">Katalog</p>
              <div className="grid grid-cols-2 gap-1.5 text-xs text-zinc-400">
                <Link to="/catalog/mobile" className="hover:text-[#FF6B00]">Game Seluler</Link>
                <Link to="/catalog/pc" className="hover:text-[#FF6B00]">Game PC</Link>
                <Link to="/catalog/kuota" className="hover:text-[#FF6B00]">Kuota Data</Link>
                <Link to="/catalog/voucher" className="hover:text-[#FF6B00]">Voucher Game</Link>
                <Link to="/catalog/ppob" className="hover:text-[#FF6B00]">Pulsa &amp; PPOB</Link>
                <Link to="/promos" className="hover:text-[#FF6B00]">Promo Aktif</Link>
              </div>
            </div>

            <div className="md:col-span-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-zinc-300">
                <ShieldCheck className="w-4 h-4 text-[#FF6B00]" />
                Kanal Pembayaran Resmi (Simulasi)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {activeProviders.map((prov) => (
                  <span
                    key={prov.id_payment_provider}
                    className="px-2.5 py-1 rounded-md bg-[#181B24] border border-[#2A3040] text-[11px] font-semibold text-zinc-300"
                  >
                    {prov.provider_name
                      .replace('SimPay ', '')
                      .replace('SimWallet ', '')
                      .replace('SimBank ', '')
                      .replace('SimCard ', '')
                      .replace('SimRetail ', '') || PAYMENT_METHOD_LABELS[prov.provider_type]}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#222633] flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-500">
            <span>UniPin Top-Up Platform · Demo Akademik Basis Data &amp; RSI</span>
            <span>Proses Otomatis 24 Jam · Transaksi Simulasi Terverifikasi</span>
          </div>
        </div>
      </footer>

      <FloatingChatWidget />
    </div>
  );
};
