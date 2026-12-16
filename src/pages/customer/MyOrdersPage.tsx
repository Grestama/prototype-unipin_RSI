import React, { useState, useMemo } from 'react';
import { Search } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { TopNav } from '../../components/TopNav';
import { StatusBadge } from '../../components/StatusBadge';
import { OrderDetailDrawer } from '../../components/OrderDetailDrawer';
import { AmbientBackground } from '../../components/AmbientBackground';
import { FloatingChatWidget } from '../../components/FloatingChatWidget';
import { formatDateTime, formatIDR } from '../../utils/format';
import { useDebounce } from '../../hooks/useDebounce';

export const MyOrdersPage: React.FC = () => {
  const { currentUser, getOrderDetails } = useDb();
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 180);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const myOrders = useMemo(() => {
    return getOrderDetails('all').filter((o) => o.id_customer === currentUser.id_user);
  }, [getOrderDetails, currentUser.id_user]);

  const filtered = useMemo(() => {
    return myOrders.filter((o) => {
      if (statusFilter !== 'all' && o.order_status !== statusFilter) return false;
      if (debouncedSearch.trim()) {
        const q = debouncedSearch.toLowerCase();
        return (
          o.order_code.toLowerCase().includes(q) ||
          o.game_name.toLowerCase().includes(q) ||
          o.product_name_snapshot.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [myOrders, statusFilter, debouncedSearch]);

  const pills = [
    { key: 'all', label: `Semua (${myOrders.length})` },
    { key: 'completed', label: 'Selesai' },
    { key: 'pending_payment', label: 'Menunggu Bayar' },
    { key: 'processing', label: 'Diproses' },
    { key: 'failed', label: 'Gagal' },
  ];

  return (
    <div className="min-h-screen bg-[#141824] flex flex-col relative">
      <AmbientBackground />
      <TopNav />
      <main className="relative z-10 flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 space-y-5 animate-page-enter">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-white">Pesanan Saya</h1>
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode order / game..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#121218] border border-white/8 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF6B00]"
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {pills.map((p) => (
            <button
              key={p.key}
              onClick={() => setStatusFilter(p.key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === p.key
                  ? 'bg-[#FF6B00] text-white font-semibold'
                  : 'bg-[#121218] text-zinc-400 hover:text-white border border-white/6'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="p-10 text-center text-xs text-zinc-500">Belum ada pesanan yang sesuai.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Order</th>
                    <th className="py-3 px-4">Produk</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Bayar</th>
                    <th className="py-3 px-4">Kirim</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs">
                  {filtered.map((o) => (
                    <tr
                      key={o.id_order}
                      onClick={() => setSelectedOrderId(o.id_order)}
                      className="hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <p className="font-mono font-semibold text-white">{o.order_code}</p>
                        <p className="text-[11px] text-zinc-500 mt-0.5">{formatDateTime(o.order_created_at)}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-zinc-100">{o.product_name_snapshot}</p>
                        <p className="text-[11px] text-zinc-500">{o.game_name}</p>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-white tabular-nums">
                        {formatIDR(o.total_amount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={o.order_status} context="order" />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={o.latest_payment_status} context="payment" />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={o.delivery_status} context="delivery" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <OrderDetailDrawer orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} />
      <FloatingChatWidget />
    </div>
  );
};
