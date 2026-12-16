import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { ArrowRight } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { CountUp } from '../../components/CountUp';
import { formatCompactIDR, formatIDR } from '../../utils/format';

export const FinanceDashboard: React.FC = () => {
  const { db, getOrderDetails, getMonthlySummary } = useDb();
  const navigate = useNavigate();

  const orders = useMemo(() => getOrderDetails(), [getOrderDetails]);
  const monthly = useMemo(() => getMonthlySummary(), [getMonthlySummary]);

  const grossPaid = orders
    .filter((o) => o.successful_payment_id !== null)
    .reduce((s, o) => s + (o.paid_amount ?? 0), 0);
  const processedRefund = orders.reduce((s, o) => s + o.processed_refund_amount, 0);
  const netRevenue = grossPaid - processedRefund;
  const waitingRefunds = db.refunds.filter((r) =>
    ['requested', 'under_review', 'approved'].includes(r.refund_status)
  );

  return (
    <BackOfficeLayout title="Dashboard Finance">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Gross Paid</p>
            <p className="text-xl font-extrabold text-white mt-1.5 tabular-nums">
              <CountUp value={grossPaid} format={formatIDR} />
            </p>
          </div>
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Refund Diproses</p>
            <p className="text-xl font-extrabold text-rose-400 mt-1.5 tabular-nums">
              <CountUp value={processedRefund} format={formatIDR} />
            </p>
          </div>
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Net Revenue</p>
            <p className="text-xl font-extrabold text-[#FF6B00] mt-1.5 tabular-nums">
              <CountUp value={netRevenue} format={formatIDR} />
            </p>
          </div>
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Antrean Refund</p>
            <p className="text-xl font-extrabold text-amber-400 mt-1.5 tabular-nums">
              <CountUp value={waitingRefunds.length} />
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-[#121218] border border-white/8 p-5">
            <h2 className="text-sm font-bold text-white mb-4">Pendapatan Bulanan</h2>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthly} margin={{ top: 12, right: 8, left: 8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" vertical={false} />
                  <XAxis dataKey="order_month" stroke="#71717A" fontSize={11} />
                  <YAxis width={76} stroke="#71717A" fontSize={11} tickFormatter={(v) => formatCompactIDR(Number(v))} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#191922',
                      borderColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => formatIDR(value)}
                  />
                  <Bar dataKey="gross_paid_revenue" name="Gross Paid" fill="#3F3F46" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="net_revenue" name="Net Revenue" fill="#FF6B00" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
              <h2 className="text-sm font-bold text-white">Perlu Peninjauan</h2>
              <button
                onClick={() => navigate('/finance/refunds')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
              >
                Kelola
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-white/6">
              {waitingRefunds.length === 0 ? (
                <p className="p-6 text-xs text-zinc-500">Semua refund telah selesai.</p>
              ) : (
                waitingRefunds.map((rf) => (
                  <div key={rf.id_refund} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-semibold text-white tabular-nums">
                        #{rf.id_refund} · {formatIDR(rf.refund_amount)}
                      </p>
                      <p className="text-[11px] text-zinc-400 truncate">{rf.reason}</p>
                    </div>
                    <StatusBadge status={rf.refund_status} context="refund" />
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </BackOfficeLayout>
  );
};
