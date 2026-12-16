import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { OrderDetailDrawer } from '../../components/OrderDetailDrawer';
import { CountUp } from '../../components/CountUp';
import { formatDateTime, formatIDR } from '../../utils/format';

export const AdminDashboard: React.FC = () => {
  const { db, getOrderDetails } = useDb();
  const navigate = useNavigate();
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);

  const orders = useMemo(() => getOrderDetails(), [getOrderDetails]);
  const pendingCount = orders.filter((o) => o.order_status === 'pending_payment').length;
  const activeProd = db.products.filter((p) => p.product_status === 'active').length;
  const issueDeliveries = orders.filter(
    (o) => o.delivery_status === 'processing' || o.delivery_status === 'failed'
  );
  const openTickets = db.support_tickets.filter((t) =>
    ['open', 'escalated'].includes(t.ticket_status)
  );

  return (
    <BackOfficeLayout title="Dashboard Admin">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Total Pesanan</p>
            <p className="text-2xl font-extrabold text-white mt-1.5 tabular-nums">
              <CountUp value={orders.length} />
            </p>
          </div>
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Menunggu Bayar</p>
            <p className="text-2xl font-extrabold text-amber-400 mt-1.5 tabular-nums">
              <CountUp value={pendingCount} />
            </p>
          </div>
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Produk Aktif</p>
            <p className="text-2xl font-extrabold text-[#FF6B00] mt-1.5 tabular-nums">
              <CountUp value={activeProd} />{' '}
              <span className="text-sm text-zinc-500 font-medium">/ {db.products.length}</span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Kendala Kirim &amp; Tiket</p>
            <p className="text-2xl font-extrabold text-rose-400 mt-1.5 tabular-nums">
              <CountUp value={issueDeliveries.length + openTickets.length} />
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Delivery Issues / Monitoring */}
          <div className="lg:col-span-8 rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Antrean & Kendala Pengiriman</h2>
              <button
                onClick={() => navigate('/admin/orders')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
              >
                Semua Pesanan
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-white/6">
              {issueDeliveries.slice(0, 8).map((o) => (
                <button
                  key={o.id_order}
                  onClick={() => setSelectedOrderId(o.id_order)}
                  className="w-full px-5 py-3 flex items-center justify-between gap-3 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    {o.delivery_status === 'processing' && (
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-400" />
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-semibold text-white">{o.order_code}</p>
                      <p className="text-[11px] text-zinc-400 truncate">
                        {o.customer_name} · {o.product_name_snapshot}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-semibold text-zinc-200 tabular-nums hidden sm:inline">
                      {formatIDR(o.total_amount)}
                    </span>
                    <StatusBadge status={o.delivery_status} context="delivery" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Escalated Tickets */}
          <div className="lg:col-span-4 rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Tiket Eskalasi</h2>
              <button
                onClick={() => navigate('/admin/support')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
              >
                Kelola
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-white/6">
              {openTickets.slice(0, 6).map((t) => (
                <div key={t.id_ticket} className="px-5 py-3 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2 text-[11px] font-mono text-zinc-500">
                      {t.ticket_status === 'escalated' && (
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75" />
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-400" />
                        </span>
                      )}
                      #{t.id_ticket}
                    </span>
                    <StatusBadge status={t.ticket_status} context="ticket" />
                  </div>
                  <p className="text-xs font-medium text-white line-clamp-1">{t.subject}</p>
                  <p className="text-[11px] text-zinc-500">{formatDateTime(t.created_at)}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <OrderDetailDrawer orderId={selectedOrderId} onClose={() => setSelectedOrderId(null)} />
    </BackOfficeLayout>
  );
};
