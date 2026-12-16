import React, { useState, useMemo } from 'react';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Plus,
  Check,
  X,
  Trash2,
  Eye,
  Ban,
} from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { OrderDetailDrawer } from '../../components/OrderDetailDrawer';
import { formatDateTime, formatIDR } from '../../utils/format';
import { useDebounce } from '../../hooks/useDebounce';

const PAGE_SIZE = 15;

export const AdminOrders: React.FC = () => {
  const {
    db,
    getOrderDetails,
    adminCreateOrder,
    adminUpdateOrderStatus,
    deleteOrder,
    completeDeliveryCallback,
    pushToast,
  } = useDb();

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 180);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  // Manual Order Create Modal
  const customers = useMemo(() => db.users.filter((u) => u.role === 'customer'), [db.users]);
  const activeProducts = useMemo(
    () => db.products.filter((p) => p.product_status === 'active'),
    [db.products]
  );
  const gameMap = useMemo(() => new Map(db.games.map((g) => [g.id_game, g])), [db.games]);

  const [createOpen, setCreateOpen] = useState(false);
  const [customerId, setCustomerId] = useState<number>(customers[0]?.id_user ?? 1);
  const [productId, setProductId] = useState<number>(activeProducts[0]?.id_product ?? 1);
  const [gameUserId, setGameUserId] = useState('');
  const [gameServerId, setGameServerId] = useState('');
  const [quantity, setQuantity] = useState(1);

  const selectedProduct = activeProducts.find((p) => p.id_product === productId) ?? activeProducts[0];

  const orders = useMemo(() => getOrderDetails('all'), [getOrderDetails]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      if (statusFilter !== 'all' && o.order_status !== statusFilter) return false;
      if (debouncedSearch.trim()) {
        const q = debouncedSearch.toLowerCase();
        return (
          o.order_code.toLowerCase().includes(q) ||
          o.customer_name.toLowerCase().includes(q) ||
          o.game_name.toLowerCase().includes(q) ||
          o.product_name_snapshot.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, statusFilter, debouncedSearch]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const res = adminCreateOrder({
      customerId,
      productId: selectedProduct.id_product,
      gameUserId,
      gameServerId: selectedProduct.requires_server_id ? gameServerId : null,
      quantity,
    });
    if (!res.ok) {
      pushToast(res.error ?? 'Gagal membuat order', 'error');
      return;
    }
    setGameUserId('');
    setGameServerId('');
    setQuantity(1);
    setCreateOpen(false);
    setPage(1);
  };

  return (
    <BackOfficeLayout title="Pesanan">
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2 justify-between items-center">
          <div className="flex flex-wrap gap-2 flex-1">
            <div className="relative flex-1 min-w-[200px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Cari kode order, pelanggan, game..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#121218] border border-white/8 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF6B00]"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 px-3 rounded-xl bg-[#121218] border border-white/8 text-xs text-zinc-200 focus:outline-none cursor-pointer"
            >
              <option value="all">Semua ({orders.length})</option>
              <option value="completed">Selesai</option>
              <option value="processing">Diproses</option>
              <option value="pending_payment">Menunggu Bayar</option>
              <option value="refunded">Direfund</option>
              <option value="failed">Gagal</option>
              <option value="expired">Kedaluwarsa</option>
              <option value="cancelled">Dibatalkan</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              setCustomerId(customers[0]?.id_user ?? 1);
              setProductId(activeProducts[0]?.id_product ?? 1);
              setCreateOpen(true);
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Order Manual
          </button>
        </div>

        <div className="rounded-xl bg-[#121218] border border-white/8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/8 text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
                  <th className="py-2.5 px-3.5">Order</th>
                  <th className="py-2.5 px-3.5">Pelanggan</th>
                  <th className="py-2.5 px-3.5">Produk</th>
                  <th className="py-2.5 px-3.5">Total</th>
                  <th className="py-2.5 px-3.5">Status</th>
                  <th className="py-2.5 px-3.5">Bayar</th>
                  <th className="py-2.5 px-3.5">Kirim</th>
                  <th className="py-2.5 px-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-xs">
                {rows.map((o) => {
                  const canCancel =
                    o.successful_payment_id === null && o.order_status === 'pending_payment';
                  const isProcessing = o.delivery_status === 'processing';
                  return (
                    <tr
                      key={o.id_order}
                      onClick={() => setSelectedOrderId(o.id_order)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-3.5">
                        <p className="font-mono font-semibold text-white">{o.order_code}</p>
                        <p className="text-[11px] text-zinc-500">
                          {formatDateTime(o.order_created_at)}
                        </p>
                      </td>
                      <td className="py-2.5 px-3.5 text-zinc-200">{o.customer_name}</td>
                      <td className="py-2.5 px-3.5">
                        <p className="text-zinc-100">{o.product_name_snapshot}</p>
                        <p className="text-[11px] text-zinc-500">{o.game_name}</p>
                      </td>
                      <td className="py-2.5 px-3.5 font-semibold text-white tabular-nums">
                        {formatIDR(o.total_amount)}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <StatusBadge status={o.order_status} context="order" />
                      </td>
                      <td className="py-2.5 px-3.5">
                        <StatusBadge status={o.latest_payment_status} context="payment" />
                      </td>
                      <td className="py-2.5 px-3.5">
                        <StatusBadge status={o.delivery_status} context="delivery" />
                      </td>
                      <td
                        className="py-2.5 px-3.5 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setSelectedOrderId(o.id_order)}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/12 text-zinc-300 cursor-pointer"
                            title="Detail Order"
                            aria-label="Detail Order"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {isProcessing && (
                            <>
                              <button
                                type="button"
                                onClick={() => completeDeliveryCallback(o.id_order, 'success')}
                                className="p-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 cursor-pointer"
                                title="Konfirmasi Pengiriman Sukses"
                                aria-label="Konfirmasi Pengiriman Sukses"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => completeDeliveryCallback(o.id_order, 'failed')}
                                className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-400 cursor-pointer"
                                title="Tandai Pengiriman Gagal"
                                aria-label="Tandai Pengiriman Gagal"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}

                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = adminUpdateOrderStatus(o.id_order, 'cancelled');
                                if (!res.ok) pushToast(res.error ?? 'Gagal', 'error');
                              }}
                              className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-400 cursor-pointer"
                              title="Batalkan Order"
                              aria-label="Batalkan Order"
                            >
                              <Ban className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              const res = deleteOrder(o.id_order);
                              if (!res.ok) pushToast(res.error ?? 'Gagal menghapus order', 'error');
                            }}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 cursor-pointer"
                            title="Hapus Order"
                            aria-label="Hapus Order"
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

          <div className="px-4 py-2.5 border-t border-white/8 flex items-center justify-between text-xs text-zinc-400">
            <span className="tabular-nums">
              Halaman {safePage} / {totalPages} · {filtered.length} data
            </span>
            <div className="flex gap-1.5">
              <button
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg bg-[#191922] disabled:opacity-40 text-zinc-200 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="p-1.5 rounded-lg bg-[#191922] disabled:opacity-40 text-zinc-200 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Manual Order Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateOrder}
            className="w-full max-w-md rounded-2xl bg-[#121218] border border-white/10 p-5 space-y-3"
          >
            <h3 className="text-sm font-bold text-white">Tambah Order Manual</h3>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Pelanggan</label>
              <select
                value={customerId}
                onChange={(e) => setCustomerId(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              >
                {customers.map((c) => (
                  <option key={c.id_user} value={c.id_user}>
                    {c.full_name} ({c.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Produk</label>
              <select
                value={productId}
                onChange={(e) => setProductId(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              >
                {activeProducts.map((p) => (
                  <option key={p.id_product} value={p.id_product}>
                    {gameMap.get(p.id_game)?.game_name} — {p.product_name} ({formatIDR(p.price)})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">User ID / Tujuan</label>
                <input
                  required={selectedProduct?.requires_user_id}
                  placeholder="Contoh: 12345678"
                  value={gameUserId}
                  onChange={(e) => setGameUserId(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Server ID {selectedProduct?.requires_server_id ? '(Wajib)' : '(Opsional)'}
                </label>
                <input
                  required={selectedProduct?.requires_server_id}
                  placeholder="Contoh: 2024"
                  value={gameServerId}
                  onChange={(e) => setGameServerId(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-zinc-400 mb-1">Jumlah</label>
              <input
                required
                type="number"
                min={1}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
                className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 py-2 rounded-xl bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
              >
                Buat Order
              </button>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#191922] text-zinc-300 text-xs cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        </div>
      )}

      <OrderDetailDrawer orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} />
    </BackOfficeLayout>
  );
};
