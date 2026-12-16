import React, { useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { formatIDR } from '../../utils/format';
import { Game, GamePartner, Product } from '../../types/db';
import { useDebounce } from '../../hooks/useDebounce';

export const AdminCatalog: React.FC = () => {
  const {
    db,
    upsertProduct,
    toggleProductStatus,
    deleteProduct,
    upsertGame,
    toggleGameStatus,
    deleteGame,
    upsertPartner,
    togglePartnerStatus,
    deletePartner,
    pushToast,
  } = useDb();

  const [tab, setTab] = useState<'products' | 'games' | 'partners'>('products');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 160);
  const [flashKey, setFlashKey] = useState<string | null>(null);

  const triggerFlash = (key: string) => {
    setFlashKey(key);
    setTimeout(() => setFlashKey((cur) => (cur === key ? null : cur)), 900);
  };

  const [prodModal, setProdModal] = useState<Partial<Product> | null>(null);
  const [gameModal, setGameModal] = useState<Partial<Game> | null>(null);
  const [partnerModal, setPartnerModal] = useState<Partial<GamePartner> | null>(null);

  const gameMap = useMemo(() => new Map(db.games.map((g) => [g.id_game, g])), [db.games]);
  const partnerMap = useMemo(
    () => new Map(db.game_partners.map((p) => [p.id_partner, p])),
    [db.game_partners]
  );

  const q = debouncedSearch.trim().toLowerCase();

  const filteredProducts = useMemo(
    () =>
      db.products.filter(
        (p) =>
          !q ||
          p.product_name.toLowerCase().includes(q) ||
          (gameMap.get(p.id_game)?.game_name.toLowerCase().includes(q) ?? false)
      ),
    [db.products, gameMap, q]
  );

  const filteredGames = useMemo(
    () =>
      db.games.filter(
        (g) =>
          !q ||
          g.game_name.toLowerCase().includes(q) ||
          g.category.toLowerCase().includes(q)
      ),
    [db.games, q]
  );

  const filteredPartners = useMemo(
    () =>
      db.game_partners.filter(
        (pt) =>
          !q ||
          pt.partner_name.toLowerCase().includes(q) ||
          pt.contact_api.toLowerCase().includes(q)
      ),
    [db.game_partners, q]
  );

  const saveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodModal?.product_name || !prodModal.id_game || !prodModal.price || !prodModal.nominal_amount)
      return;
    upsertProduct({
      id_product: prodModal.id_product,
      id_game: Number(prodModal.id_game),
      product_name: prodModal.product_name,
      nominal_amount: Number(prodModal.nominal_amount),
      nominal_unit: prodModal.nominal_unit ?? 'Diamonds',
      price: Number(prodModal.price),
      description: prodModal.description ?? null,
      requires_user_id: prodModal.requires_user_id ?? true,
      requires_server_id: prodModal.requires_server_id ?? false,
      product_status: prodModal.product_status ?? 'active',
    });
    setProdModal(null);
  };

  const saveGame = (e: React.FormEvent) => {
    e.preventDefault();
    if (!gameModal?.game_name || !gameModal.id_partner || !gameModal.category) return;
    upsertGame({
      id_game: gameModal.id_game,
      id_partner: Number(gameModal.id_partner),
      game_name: gameModal.game_name,
      category: gameModal.category,
      game_status: gameModal.game_status ?? 'active',
    });
    setGameModal(null);
  };

  const savePartner = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerModal?.partner_name || !partnerModal.contact_api) return;
    upsertPartner({
      id_partner: partnerModal.id_partner,
      partner_name: partnerModal.partner_name,
      contact_api: partnerModal.contact_api,
      partner_status: partnerModal.partner_status ?? 'active',
    });
    setPartnerModal(null);
  };

  return (
    <BackOfficeLayout title="Katalog">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex gap-1.5">
              {(
                [
                  ['products', `Produk (${db.products.length})`],
                  ['games', `Game (${db.games.length})`],
                  ['partners', `Mitra (${db.game_partners.length})`],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                    tab === k
                      ? 'bg-[#FF6B00] text-white font-semibold'
                      : 'bg-[#121218] text-zinc-400 hover:text-white border border-white/6'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari item..."
                className="h-9 pl-8 pr-3 rounded-xl bg-[#121218] border border-white/8 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF6B00]"
              />
            </div>
          </div>

          <button
            onClick={() => {
              if (tab === 'products') {
                setProdModal({
                  id_game: db.games[0]?.id_game ?? 1,
                  nominal_unit: 'Diamonds',
                  requires_user_id: true,
                  requires_server_id: false,
                  product_status: 'active',
                });
              } else if (tab === 'games') {
                setGameModal({
                  id_partner: db.game_partners[0]?.id_partner ?? 1,
                  category: 'MOBA',
                  game_status: 'active',
                });
              } else {
                setPartnerModal({ partner_status: 'active' });
              }
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Tambah
          </button>
        </div>

        {/* Products */}
        {tab === 'products' && (
          <div className="rounded-xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                    <th className="py-2.5 px-3.5">Produk</th>
                    <th className="py-2.5 px-3.5">Game</th>
                    <th className="py-2.5 px-3.5">Nominal</th>
                    <th className="py-2.5 px-3.5">Harga</th>
                    <th className="py-2.5 px-3.5">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs">
                  {filteredProducts.map((p) => {
                    const isActive = p.product_status === 'active';
                    return (
                      <tr
                        key={p.id_product}
                        className={`hover:bg-white/[0.02] ${
                          flashKey === `p-${p.id_product}` ? 'animate-row-flash' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3.5 font-semibold text-white">{p.product_name}</td>
                        <td className="py-2.5 px-3.5 text-zinc-400">
                          {gameMap.get(p.id_game)?.game_name}
                        </td>
                        <td className="py-2.5 px-3.5 text-zinc-300 tabular-nums">
                          {p.nominal_amount.toLocaleString('id-ID')} {p.nominal_unit}
                        </td>
                        <td className="py-2.5 px-3.5 font-semibold text-white tabular-nums">
                          {formatIDR(p.price)}
                        </td>
                        <td className="py-2.5 px-3.5">
                          <StatusBadge status={p.product_status} />
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setProdModal(p)}
                              className="p-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-zinc-300 cursor-pointer"
                              title="Edit Produk"
                              aria-label="Edit Produk"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isActive}
                              onClick={() => {
                                toggleProductStatus(p.id_product);
                                triggerFlash(`p-${p.id_product}`);
                              }}
                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                                isActive ? 'bg-emerald-500' : 'bg-zinc-700'
                              }`}
                              title="Aktif/Nonaktif"
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                                  isActive ? 'translate-x-4.5' : 'translate-x-1'
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = deleteProduct(p.id_product);
                                if (!res.ok) pushToast(res.error ?? 'Gagal menghapus', 'error');
                              }}
                              className="p-1.5 rounded-lg bg-white/6 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 cursor-pointer"
                              title="Hapus Produk"
                              aria-label="Hapus Produk"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Games */}
        {tab === 'games' && (
          <div className="rounded-xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                    <th className="py-2.5 px-3.5">Game</th>
                    <th className="py-2.5 px-3.5">Kategori</th>
                    <th className="py-2.5 px-3.5">Mitra</th>
                    <th className="py-2.5 px-3.5">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs">
                  {filteredGames.map((g) => {
                    const isActive = g.game_status === 'active';
                    return (
                      <tr
                        key={g.id_game}
                        className={`hover:bg-white/[0.02] ${
                          flashKey === `g-${g.id_game}` ? 'animate-row-flash' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3.5 font-semibold text-white">{g.game_name}</td>
                        <td className="py-2.5 px-3.5 text-zinc-300">{g.category}</td>
                        <td className="py-2.5 px-3.5 text-zinc-400">
                          {partnerMap.get(g.id_partner)?.partner_name}
                        </td>
                        <td className="py-2.5 px-3.5">
                          <StatusBadge status={g.game_status} />
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setGameModal(g)}
                              className="p-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-zinc-300 cursor-pointer"
                              title="Edit Game"
                              aria-label="Edit Game"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isActive}
                              onClick={() => {
                                toggleGameStatus(g.id_game);
                                triggerFlash(`g-${g.id_game}`);
                              }}
                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                                isActive ? 'bg-emerald-500' : 'bg-zinc-700'
                              }`}
                              title="Aktif/Nonaktif"
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                                  isActive ? 'translate-x-4.5' : 'translate-x-1'
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = deleteGame(g.id_game);
                                if (!res.ok) pushToast(res.error ?? 'Gagal menghapus', 'error');
                              }}
                              className="p-1.5 rounded-lg bg-white/6 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 cursor-pointer"
                              title="Hapus Game"
                              aria-label="Hapus Game"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Partners */}
        {tab === 'partners' && (
          <div className="rounded-xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                    <th className="py-2.5 px-3.5">Mitra</th>
                    <th className="py-2.5 px-3.5">Endpoint Simulasi</th>
                    <th className="py-2.5 px-3.5">Status</th>
                    <th className="py-2.5 px-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs">
                  {filteredPartners.map((pt) => {
                    const isActive = pt.partner_status === 'active';
                    return (
                      <tr
                        key={pt.id_partner}
                        className={`hover:bg-white/[0.02] ${
                          flashKey === `pt-${pt.id_partner}` ? 'animate-row-flash' : ''
                        }`}
                      >
                        <td className="py-2.5 px-3.5 font-semibold text-white">
                          {pt.partner_name}
                        </td>
                        <td className="py-2.5 px-3.5 font-mono text-zinc-400">{pt.contact_api}</td>
                        <td className="py-2.5 px-3.5">
                          <StatusBadge status={pt.partner_status} />
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPartnerModal(pt)}
                              className="p-1.5 rounded-lg bg-white/6 hover:bg-white/12 text-zinc-300 cursor-pointer"
                              title="Edit Mitra"
                              aria-label="Edit Mitra"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isActive}
                              onClick={() => {
                                togglePartnerStatus(pt.id_partner);
                                triggerFlash(`pt-${pt.id_partner}`);
                              }}
                              className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                                isActive ? 'bg-emerald-500' : 'bg-zinc-700'
                              }`}
                              title="Aktif/Nonaktif"
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform duration-200 ${
                                  isActive ? 'translate-x-4.5' : 'translate-x-1'
                                }`}
                              />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = deletePartner(pt.id_partner);
                                if (!res.ok) pushToast(res.error ?? 'Gagal menghapus', 'error');
                              }}
                              className="p-1.5 rounded-lg bg-white/6 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 cursor-pointer"
                              title="Hapus Mitra"
                              aria-label="Hapus Mitra"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Product Modal */}
      {prodModal && (
        <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={saveProduct}
            className="w-full max-w-md rounded-2xl bg-[#121218] border border-white/10 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">
              {prodModal.id_product ? 'Edit Produk' : 'Tambah Produk'}
            </h3>
            <select
              value={prodModal.id_game}
              onChange={(e) => setProdModal({ ...prodModal, id_game: Number(e.target.value) })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            >
              {db.games.map((g) => (
                <option key={g.id_game} value={g.id_game}>
                  {g.game_name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Nama Produk"
              value={prodModal.product_name ?? ''}
              onChange={(e) => setProdModal({ ...prodModal, product_name: e.target.value })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                type="number"
                min={1}
                placeholder="Nominal"
                value={prodModal.nominal_amount ?? ''}
                onChange={(e) =>
                  setProdModal({ ...prodModal, nominal_amount: Number(e.target.value) })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              />
              <input
                required
                placeholder="Satuan (Diamonds)"
                value={prodModal.nominal_unit ?? ''}
                onChange={(e) => setProdModal({ ...prodModal, nominal_unit: e.target.value })}
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                type="number"
                min={1000}
                placeholder="Harga (IDR)"
                value={prodModal.price ?? ''}
                onChange={(e) => setProdModal({ ...prodModal, price: Number(e.target.value) })}
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              />
              <select
                value={prodModal.product_status ?? 'active'}
                onChange={(e) =>
                  setProdModal({
                    ...prodModal,
                    product_status: e.target.value as Product['product_status'],
                  })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </div>
            <div className="flex gap-4 text-xs text-zinc-300">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={prodModal.requires_user_id ?? true}
                  onChange={(e) =>
                    setProdModal({ ...prodModal, requires_user_id: e.target.checked })
                  }
                />
                Wajib User ID
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={Boolean(prodModal.requires_server_id)}
                  onChange={(e) =>
                    setProdModal({ ...prodModal, requires_server_id: e.target.checked })
                  }
                />
                Wajib Server ID
              </label>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setProdModal(null)}
                className="px-4 py-2 rounded-xl bg-[#191922] text-zinc-300 text-xs cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Game Modal */}
      {gameModal && (
        <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={saveGame}
            className="w-full max-w-md rounded-2xl bg-[#121218] border border-white/10 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">
              {gameModal.id_game ? 'Edit Game' : 'Tambah Game'}
            </h3>
            <input
              required
              placeholder="Nama Game"
              value={gameModal.game_name ?? ''}
              onChange={(e) => setGameModal({ ...gameModal, game_name: e.target.value })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            />
            <input
              required
              placeholder="Kategori (MOBA, RPG, FPS)"
              value={gameModal.category ?? ''}
              onChange={(e) => setGameModal({ ...gameModal, category: e.target.value })}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={gameModal.id_partner}
                onChange={(e) => setGameModal({ ...gameModal, id_partner: Number(e.target.value) })}
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              >
                {db.game_partners.map((p) => (
                  <option key={p.id_partner} value={p.id_partner}>
                    {p.partner_name}
                  </option>
                ))}
              </select>
              <select
                value={gameModal.game_status ?? 'active'}
                onChange={(e) =>
                  setGameModal({
                    ...gameModal,
                    game_status: e.target.value as Game['game_status'],
                  })
                }
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              >
                <option value="active">Aktif</option>
                <option value="inactive">Nonaktif</option>
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setGameModal(null)}
                className="px-4 py-2 rounded-xl bg-[#191922] text-zinc-300 text-xs cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Partner Modal */}
      {partnerModal && (
        <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={savePartner}
            className="w-full max-w-md rounded-2xl bg-[#121218] border border-white/10 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">
              {partnerModal.id_partner ? 'Edit Mitra' : 'Tambah Mitra'}
            </h3>
            <input
              required
              placeholder="Nama Mitra"
              value={partnerModal.partner_name ?? ''}
              onChange={(e) =>
                setPartnerModal({ ...partnerModal, partner_name: e.target.value })
              }
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            />
            <input
              required
              placeholder="Endpoint Simulasi (.test)"
              value={partnerModal.contact_api ?? ''}
              onChange={(e) =>
                setPartnerModal({ ...partnerModal, contact_api: e.target.value })
              }
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white font-mono"
            />
            <select
              value={partnerModal.partner_status ?? 'active'}
              onChange={(e) =>
                setPartnerModal({
                  ...partnerModal,
                  partner_status: e.target.value as GamePartner['partner_status'],
                })
              }
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
            >
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={() => setPartnerModal(null)}
                className="px-4 py-2 rounded-xl bg-[#191922] text-zinc-300 text-xs cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}
    </BackOfficeLayout>
  );
};
