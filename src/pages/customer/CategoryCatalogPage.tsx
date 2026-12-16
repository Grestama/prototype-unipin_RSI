import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { TopNav } from '../../components/TopNav';
import { GameArtwork, GAME_META } from '../../components/GameArtwork';
import { AmbientBackground } from '../../components/AmbientBackground';
import { FloatingChatWidget } from '../../components/FloatingChatWidget';
import { useDebounce } from '../../hooks/useDebounce';
import { formatIDR } from '../../utils/format';
import { Game } from '../../types/db';

export type CatalogGroup = 'all' | 'mobile' | 'pc' | 'kuota' | 'voucher' | 'ppob';

const VALID_GROUPS: CatalogGroup[] = ['all', 'mobile', 'pc', 'kuota', 'voucher', 'ppob'];

const GROUP_TABS: { key: CatalogGroup; label: string; dotColor: string }[] = [
  { key: 'all', label: 'Semua', dotColor: 'bg-white' },
  { key: 'mobile', label: 'Game Seluler', dotColor: 'bg-[#FF6B00]' },
  { key: 'pc', label: 'Game PC', dotColor: 'bg-[#FFB800]' },
  { key: 'kuota', label: 'Kuota & Paket Data', dotColor: 'bg-emerald-400' },
  { key: 'voucher', label: 'Voucher Game', dotColor: 'bg-sky-400' },
  { key: 'ppob', label: 'Pulsa & PPOB', dotColor: 'bg-amber-400' },
];

const GROUP_TITLES: Record<CatalogGroup, string> = {
  all: 'Semua Layanan & Game',
  mobile: 'Game Seluler',
  pc: 'Game PC',
  kuota: 'Kuota & Paket Data',
  voucher: 'Voucher Game & Hiburan',
  ppob: 'Pulsa, Listrik & E-Wallet',
};

function resolveGroup(g: Game): Exclude<CatalogGroup, 'all'> {
  const meta = GAME_META[g.id_game];
  if (meta) return meta.sectionGroup;
  if (g.category === 'Kuota') return 'kuota';
  if (
    g.category === 'Pulsa' ||
    g.category === 'Listrik' ||
    g.category === 'E-Wallet' ||
    g.category === 'Tagihan'
  ) {
    return 'ppob';
  }
  if (g.category === 'Voucher' || g.category === 'Platform') return 'voucher';
  if (g.category === 'FPS' || g.category === 'RPG') return 'pc';
  return 'mobile';
}

export const CategoryCatalogPage: React.FC = () => {
  const { group } = useParams<{ group: string }>();
  const navigate = useNavigate();
  const { db } = useDb();

  const activeGroup: CatalogGroup = VALID_GROUPS.includes(group as CatalogGroup)
    ? (group as CatalogGroup)
    : 'all';

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 160);
  const [sortBy, setSortBy] = useState<'popular' | 'price_asc' | 'name_asc'>('popular');

  const activeGames = useMemo(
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

  const countsByGroup = useMemo(() => {
    const counts: Record<CatalogGroup, number> = {
      all: activeGames.length,
      mobile: 0,
      pc: 0,
      kuota: 0,
      voucher: 0,
      ppob: 0,
    };
    for (const g of activeGames) {
      counts[resolveGroup(g)] += 1;
    }
    return counts;
  }, [activeGames]);

  const items = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const filtered = activeGames.filter((g) => {
      if (activeGroup !== 'all' && resolveGroup(g) !== activeGroup) return false;
      if (q) {
        const pub = GAME_META[g.id_game]?.publisher.toLowerCase() ?? '';
        return (
          g.game_name.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q) ||
          pub.includes(q)
        );
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price_asc') {
        return (minPriceByGame.get(a.id_game) ?? 0) - (minPriceByGame.get(b.id_game) ?? 0);
      }
      if (sortBy === 'name_asc') {
        return a.game_name.localeCompare(b.game_name);
      }
      return (paidOrdersByGame.get(b.id_game) ?? 0) - (paidOrdersByGame.get(a.id_game) ?? 0);
    });
  }, [activeGames, activeGroup, debouncedSearch, sortBy, minPriceByGame, paidOrdersByGame]);

  return (
    <div className="min-h-screen bg-[#0B0D12] flex flex-col relative">
      <AmbientBackground />
      <TopNav />

      <main className="relative z-10 flex-1 max-w-[1100px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5 animate-page-enter">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#14171F] hover:bg-[#FF6B00] border border-[#2A3040] hover:border-[#FF6B00] text-xs font-bold text-zinc-200 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-extrabold text-white tracking-tight">
                {GROUP_TITLES[activeGroup]}
              </h1>
              <p className="text-[11px] text-zinc-400">{items.length} layanan tersedia</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari di kategori..."
                className="h-9 pl-8 pr-3 rounded-lg bg-[#14171F] border border-[#2A3040] text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF6B00]"
              />
            </div>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'popular' | 'price_asc' | 'name_asc')}
              className="h-9 px-3 rounded-lg bg-[#14171F] border border-[#2A3040] text-xs font-semibold text-zinc-200 focus:outline-none focus:border-[#FF6B00] cursor-pointer"
              aria-label="Urutkan katalog"
            >
              <option value="popular">Populer</option>
              <option value="price_asc">Harga Terendah</option>
              <option value="name_asc">Nama A–Z</option>
            </select>
          </div>
        </div>

        {/* Solid Tactical Category Tabs */}
        <div className="flex flex-wrap gap-2">
          {GROUP_TABS.map((t) => {
            const active = activeGroup === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => navigate(`/catalog/${t.key}`)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FF6B00] border-[#FF8533] text-white shadow-lg shadow-[#FF6B00]/20'
                    : 'bg-[#14171F] border-[#262B38] text-zinc-300 hover:bg-[#1B1F2A] hover:border-[#FF6B00] hover:text-white'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-white' : t.dotColor}`}
                  aria-hidden="true"
                />
                <span>{t.label}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded ${
                    active ? 'bg-black/25 text-white' : 'bg-[#1B1F2A] text-zinc-400'
                  }`}
                >
                  {countsByGroup[t.key]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Category Product Grid */}
        <section className="rounded-2xl bg-[#14171F] border border-[#262B38] p-4 sm:p-5 shadow-xl shadow-black/30">
          {items.length === 0 ? (
            <p className="text-xs text-zinc-400 text-center py-10">
              Tidak ada produk yang cocok dengan pencarian Anda.
            </p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3.5">
              {items.map((item) => {
                const meta = GAME_META[item.id_game];
                const minPrice = minPriceByGame.get(item.id_game) ?? 0;
                const publisher = meta?.publisher ?? item.category;
                const badge = meta?.badge;
                return (
                  <button
                    key={item.id_game}
                    type="button"
                    onClick={() => navigate(`/topup/${item.id_game}`)}
                    className="group text-left flex flex-col rounded-xl overflow-hidden bg-[#181C26] border border-[#2A3040] hover:border-[#FF6B00] transition-all duration-200 hover:-translate-y-1 cursor-pointer focus:outline-none shadow-md shadow-black/30"
                  >
                    <div className="relative aspect-square w-full overflow-hidden bg-[#11131A]">
                      <GameArtwork
                        idGame={item.id_game}
                        gameName={item.game_name}
                        className="w-full h-full"
                      />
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
                      <h2 className="text-xs font-bold text-white group-hover:text-[#FF6B00] transition-colors truncate">
                        {item.game_name}
                      </h2>
                      <p className="text-[10px] text-zinc-400 truncate">{publisher}</p>
                      <p className="text-[11px] font-extrabold text-[#FFB800] tabular-nums pt-0.5">
                        {formatIDR(minPrice)}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <FloatingChatWidget />
    </div>
  );
};
