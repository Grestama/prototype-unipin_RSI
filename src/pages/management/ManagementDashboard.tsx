import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { FileSpreadsheet, BarChart3, Bot, UserCheck } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { CountUp } from '../../components/CountUp';
import { formatCompactIDR, formatIDR, PAYMENT_METHOD_LABELS } from '../../utils/format';
import {
  queryAn03OrderStatusDist,
  queryAn04GamePopularity,
  queryAn07PaymentProviderPerf,
  queryAn10RefundSummary,
  queryAn12SupportAiVsAdmin,
  queryAn13WeeklyTrend,
} from '../../utils/sqlAnalytics';

const STATUS_COLORS: Record<string, string> = {
  completed: '#34D399',
  paid: '#60A5FA',
  processing: '#FBBF24',
  pending_payment: '#94A3B8',
  failed: '#FB7185',
  expired: '#6B7280',
  cancelled: '#A1A1AA',
  refunded: '#C084FC',
};

const ORDER_STATUS_LABELS: Record<string, string> = {
  completed: 'Selesai',
  paid: 'Terbayar',
  processing: 'Diproses',
  pending_payment: 'Menunggu Bayar',
  failed: 'Gagal',
  expired: 'Kedaluwarsa',
  cancelled: 'Dibatalkan',
  refunded: 'Refund',
};

const REFUND_STATUS_LABELS: Record<string, string> = {
  processed: 'Diproses',
  approved: 'Disetujui',
  under_review: 'Ditinjau',
  requested: 'Diajukan',
  rejected: 'Ditolak',
};

const TICKET_STATUS_LABELS: Record<string, string> = {
  resolved: 'Terselesaikan',
  answered_by_ai: 'Dijawab AI',
  escalated: 'Eskalasi Admin',
  open: 'Terbuka',
  closed: 'Ditutup',
};

export const ManagementDashboard: React.FC = () => {
  const { db, datePreset, getOrderDetails, getMonthlySummary, matchesDatePreset } = useDb();

  const [trendMode, setTrendMode] = useState<'monthly' | 'weekly'>('monthly');
  const [payView, setPayView] = useState<'method' | 'provider'>('method');

  const orders = useMemo(() => getOrderDetails(), [getOrderDetails]);
  const monthly = useMemo(() => {
    const all = getMonthlySummary();
    if (datePreset === 'all' || datePreset === 'recent') return all;
    return all.filter((m) => m.order_month === datePreset);
  }, [getMonthlySummary, datePreset]);

  const weekly = useMemo(() => queryAn13WeeklyTrend(orders), [orders]);
  const statusDist = useMemo(() => queryAn03OrderStatusDist(orders), [orders]);
  const refundSummary = useMemo(
    () => queryAn10RefundSummary(db, matchesDatePreset),
    [db, matchesDatePreset]
  );
  const supportPerf = useMemo(
    () => queryAn12SupportAiVsAdmin(db, matchesDatePreset),
    [db, matchesDatePreset]
  );
  const providerPerf = useMemo(
    () => queryAn07PaymentProviderPerf(db, matchesDatePreset),
    [db, matchesDatePreset]
  );

  const paidOrders = orders.filter((o) => o.successful_payment_id !== null);
  const grossPaid = paidOrders.reduce((s, o) => s + (o.paid_amount ?? 0), 0);
  const processedRefund = orders.reduce((s, o) => s + o.processed_refund_amount, 0);
  const netRevenue = grossPaid - processedRefund;
  const aov = paidOrders.length ? Math.round(grossPaid / paidOrders.length) : 0;

  const deliveries = orders.filter((o) => o.delivery_status !== null);
  const deliverySuccess = deliveries.filter((o) => o.delivery_status === 'success').length;
  const deliveryRateNum = deliveries.length ? (deliverySuccess / deliveries.length) * 100 : 0;

  const allMonthly = useMemo(() => getMonthlySummary(), [getMonthlySummary]);
  const augRow = allMonthly.find((m) => m.order_month === '2026-08');
  const octRow = allMonthly.find((m) => m.order_month === '2026-10');
  const growthPct =
    augRow && octRow && augRow.net_revenue > 0
      ? (((octRow.net_revenue - augRow.net_revenue) / augRow.net_revenue) * 100).toFixed(1)
      : null;

  const sparkPoints = useMemo(() => {
    const vals = allMonthly.slice(0, 6).map((m) => m.net_revenue);
    if (vals.length < 2) return '';
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    const span = max - min || 1;
    return vals
      .map((v, i) => {
        const x = (i / (vals.length - 1)) * 68 + 2;
        const y = 20 - ((v - min) / span) * 16;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [allMonthly]);

  const gaugeRadius = 18;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeOffset = gaugeCirc * (1 - Math.min(100, Math.max(0, deliveryRateNum)) / 100);

  const topGames = useMemo(
    () =>
      queryAn04GamePopularity(orders)
        .slice(0, 6)
        .map((g) => ({
          name: g.game_name.split(':')[0],
          net: g.net_revenue,
          orders: g.paid_orders,
        })),
    [orders]
  );

  const paymentPerf = useMemo(() => {
    const map = new Map<string, { method: string; total: number; success: number }>();
    for (const p of db.payments) {
      if (!matchesDatePreset(p.created_at)) continue;
      const cur = map.get(p.payment_method) ?? {
        method: PAYMENT_METHOD_LABELS[p.payment_method] ?? p.payment_method,
        total: 0,
        success: 0,
      };
      cur.total += 1;
      if (p.payment_status === 'success') cur.success += 1;
      map.set(p.payment_method, cur);
    }
    return Array.from(map.values()).map((r) => ({
      ...r,
      rate: r.total ? Number(((r.success / r.total) * 100).toFixed(1)) : 0,
    }));
  }, [db.payments, matchesDatePreset]);

  const supportTotals = useMemo(
    () =>
      supportPerf.reduce(
        (acc, r) => ({
          tickets: acc.tickets + r.ticket_count,
          ai: acc.ai + r.ai_response_count,
          admin: acc.admin + r.admin_response_count,
        }),
        { tickets: 0, ai: 0, admin: 0 }
      ),
    [supportPerf]
  );

  const totalAiAdmin = supportTotals.ai + supportTotals.admin;
  const aiSharePct = totalAiAdmin ? Math.round((supportTotals.ai / totalAiAdmin) * 100) : 0;

  return (
    <BackOfficeLayout title="Executive Dashboard">
      <div className="space-y-6">
        {/* Quick Executive Actions */}
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Link
            to="/management/analytics"
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#121218] hover:bg-[#191922] border border-white/8 text-xs font-semibold text-zinc-200 transition-colors"
          >
            <BarChart3 className="w-3.5 h-3.5 text-[#FF6B00]" />
            Analitik SQL
          </Link>
          <Link
            to="/management/reports"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-xs font-bold text-white shadow-lg shadow-[#FF6B00]/20 transition-colors"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Buat Laporan
          </Link>
        </div>

        {/* Top KPI Row */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-[#FF6B00]/40 transition-colors p-4 overflow-hidden flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs text-zinc-400 truncate">Net Revenue</p>
              {growthPct && (
                <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 shrink-0">
                  +{growthPct}%
                </span>
              )}
            </div>
            <p className="text-lg xl:text-xl font-extrabold text-[#FF6B00] mt-1.5 tabular-nums truncate">
              <CountUp value={netRevenue} format={formatIDR} />
            </p>
            {sparkPoints && (
              <svg
                viewBox="0 0 72 24"
                className="w-full h-4 mt-1 opacity-85"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <polyline
                  fill="none"
                  stroke="#FF6B00"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={sparkPoints}
                />
              </svg>
            )}
          </div>
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Gross Paid</p>
            <p className="text-xl font-extrabold text-white mt-1.5 tabular-nums">
              <CountUp value={grossPaid} format={formatIDR} />
            </p>
          </div>
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Paid Orders</p>
            <p className="text-xl font-extrabold text-white mt-1.5 tabular-nums">
              <CountUp value={paidOrders.length} />{' '}
              <span className="text-xs text-zinc-500 font-medium">/ {orders.length}</span>
            </p>
          </div>
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
            <p className="text-xs text-zinc-400">Rata-rata Order</p>
            <p className="text-xl font-extrabold text-white mt-1.5 tabular-nums">
              <CountUp value={aov} format={formatIDR} />
            </p>
          </div>
          <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-emerald-500/35 transition-colors p-4 col-span-2 lg:col-span-1 flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-zinc-400">SLA Pengiriman</p>
              <p className="text-xl font-extrabold text-emerald-400 mt-1.5 tabular-nums">
                <CountUp value={deliveryRateNum} format={(n) => `${n.toFixed(1)}%`} />
              </p>
            </div>
            <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0 -rotate-90" aria-hidden="true">
              <circle
                cx="22"
                cy="22"
                r={gaugeRadius}
                fill="none"
                stroke="rgba(255,255,255,0.08)"
                strokeWidth="4"
              />
              <circle
                cx="22"
                cy="22"
                r={gaugeRadius}
                fill="none"
                stroke="#34D399"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={gaugeCirc}
                strokeDashoffset={gaugeOffset}
                className="transition-[stroke-dashoffset] duration-700 ease-out"
              />
            </svg>
          </div>
        </div>

        {/* Charts Row: Trend (AN-01 / AN-13) & Top 6 Games (AN-04) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 rounded-2xl bg-[#121218] border border-white/8 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="text-sm font-bold text-white">Tren Net Revenue</h2>
              <div className="inline-flex items-center p-0.5 rounded-lg bg-[#191922] border border-white/8 text-[11px]">
                <button
                  type="button"
                  onClick={() => setTrendMode('monthly')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    trendMode === 'monthly'
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Bulanan · AN-01
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMode('weekly')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                    trendMode === 'weekly'
                      ? 'bg-[#FF6B00] text-white'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Mingguan · AN-13
                </button>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={trendMode === 'monthly' ? monthly : weekly}
                  margin={{ top: 12, right: 8, left: 8, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="netGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#FF6B00" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#FF6B00" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey={trendMode === 'monthly' ? 'order_month' : 'week_label'}
                    stroke="#71717A"
                    fontSize={11}
                  />
                  <YAxis
                    width={76}
                    stroke="#71717A"
                    fontSize={11}
                    tickFormatter={(v) => formatCompactIDR(Number(v))}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#191922',
                      borderColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    labelFormatter={(label, payload) => {
                      if (trendMode === 'weekly' && payload && payload[0]?.payload) {
                        const row = payload[0].payload as {
                          week_start_date: string;
                          week_end_date: string;
                          paid_orders: number;
                        };
                        return `${label} (${row.week_start_date} s.d. ${row.week_end_date}) • ${row.paid_orders} lunas`;
                      }
                      return String(label);
                    }}
                    formatter={(value: number) => formatIDR(value)}
                  />
                  <Area
                    type="monotone"
                    dataKey="net_revenue"
                    name="Net Revenue"
                    stroke="#FF6B00"
                    strokeWidth={2.5}
                    fill="url(#netGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl bg-[#121218] border border-white/8 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-bold text-white">Top 6 Game (Net Revenue)</h2>
              <span className="text-[10px] font-mono text-zinc-500">AN-04</span>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topGames} layout="vertical" margin={{ left: 10 }}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    stroke="#71717A"
                    fontSize={10}
                    tickFormatter={(v) => formatCompactIDR(Number(v))}
                  />
                  <YAxis type="category" dataKey="name" stroke="#A1A1AA" fontSize={11} width={105} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#191922',
                      borderColor: 'rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(value: number) => formatIDR(value)}
                  />
                  <Bar dataKey="net" name="Net Revenue" fill="#FF6B00" radius={[0, 6, 6, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 3-Column SQL Executive Summaries (AN-03, AN-10, AN-12) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* AN-03 */}
          <div className="rounded-2xl bg-[#121218] border border-white/8 p-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-bold text-white">Distribusi Status Order</h2>
                <span className="text-[10px] font-mono text-zinc-500">AN-03</span>
              </div>
              <div className="h-2.5 w-full rounded-full overflow-hidden flex bg-white/5 mb-4">
                {statusDist.map((s) => (
                  <div
                    key={s.order_status}
                    style={{
                      width: `${s.percentage_share}%`,
                      backgroundColor: STATUS_COLORS[s.order_status] ?? '#71717A',
                    }}
                    title={`${ORDER_STATUS_LABELS[s.order_status] ?? s.order_status}: ${s.percentage_share}%`}
                  />
                ))}
              </div>
              <div className="space-y-2">
                {statusDist.map((s) => (
                  <div
                    key={s.order_status}
                    className="flex items-center justify-between text-xs tabular-nums"
                  >
                    <span className="flex items-center gap-2 text-zinc-300">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: STATUS_COLORS[s.order_status] ?? '#71717A' }}
                      />
                      {ORDER_STATUS_LABELS[s.order_status] ?? s.order_status}
                    </span>
                    <span className="text-zinc-400">
                      <strong className="text-white">{s.order_count}</strong> ({s.percentage_share}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* AN-10 */}
          <div className="rounded-2xl bg-[#121218] border border-white/8 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-white">Ringkasan Refund</h2>
              <span className="text-[10px] font-mono text-zinc-500">AN-10</span>
            </div>
            <div className="space-y-2.5">
              {refundSummary.map((r) => (
                <div
                  key={r.refund_status}
                  className="rounded-xl bg-[#191922] border border-white/6 px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs tabular-nums"
                >
                  <div>
                    <p className="font-semibold text-white">
                      {REFUND_STATUS_LABELS[r.refund_status] ?? r.refund_status}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      {r.refund_records} record · {r.affected_payments} payment
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-rose-400">{formatIDR(r.total_refund_amount)}</p>
                    <p className="text-[10px] font-mono text-zinc-500">
                      {r.pct_of_gross_paid_revenue}% gross
                    </p>
                  </div>
                </div>
              ))}
              {refundSummary.length === 0 && (
                <p className="text-xs text-zinc-500 py-6 text-center">Tidak ada data refund</p>
              )}
            </div>
          </div>

          {/* AN-12 */}
          <div className="rounded-2xl bg-[#121218] border border-white/8 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-white">Layanan Bantuan AI vs Admin</h2>
              <span className="text-[10px] font-mono text-zinc-500">AN-12</span>
            </div>
            <div className="rounded-xl bg-[#191922] border border-white/6 p-3 mb-3">
              <div className="flex items-center justify-between text-[11px] mb-1.5 tabular-nums">
                <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                  <Bot className="w-3.5 h-3.5" /> AI: {supportTotals.ai} ({aiSharePct}%)
                </span>
                <span className="inline-flex items-center gap-1 text-[#FF6B00] font-semibold">
                  <UserCheck className="w-3.5 h-3.5" /> Admin: {supportTotals.admin} (
                  {totalAiAdmin ? 100 - aiSharePct : 0}%)
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#FF6B00]/30 overflow-hidden">
                <div
                  className="h-full bg-emerald-400 transition-all duration-500"
                  style={{ width: `${aiSharePct}%` }}
                />
              </div>
            </div>
            <div className="space-y-2">
              {supportPerf.map((t) => (
                <div
                  key={t.ticket_status}
                  className="flex items-center justify-between text-xs tabular-nums"
                >
                  <span className="text-zinc-300">
                    {TICKET_STATUS_LABELS[t.ticket_status] ?? t.ticket_status}
                  </span>
                  <span className="text-zinc-400">
                    <strong className="text-white">{t.ticket_count}</strong> tiket ({t.ai_response_count}{' '}
                    AI · {t.admin_response_count} Admin)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Payment Method & Provider Success Rates (AN-07) */}
        <div className="rounded-2xl bg-[#121218] border border-white/8 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-bold text-white">Rasio Keberhasilan Pembayaran</h2>
            <div className="inline-flex items-center p-0.5 rounded-lg bg-[#191922] border border-white/8 text-[11px]">
              <button
                type="button"
                onClick={() => setPayView('method')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  payView === 'method'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Per Metode
              </button>
              <button
                type="button"
                onClick={() => setPayView('provider')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  payView === 'provider'
                    ? 'bg-[#FF6B00] text-white'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Per Provider · AN-07
              </button>
            </div>
          </div>

          {payView === 'method' ? (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {paymentPerf.map((m) => (
                <div
                  key={m.method}
                  className="rounded-xl bg-[#191922] border border-white/6 hover:border-white/15 transition-colors p-3.5"
                >
                  <p className="text-xs text-zinc-400">{m.method}</p>
                  <p className="text-lg font-bold text-white mt-1 tabular-nums">
                    <CountUp value={m.rate} format={(n) => `${n.toFixed(1)}%`} />
                  </p>
                  <div className="w-full h-1.5 rounded-full bg-white/8 my-2 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#FF6B00] transition-all duration-700 ease-out"
                      style={{ width: `${m.rate}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-zinc-500 tabular-nums">
                    {m.success} / {m.total} attempt
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                    <th className="py-2.5 px-3">Provider</th>
                    <th className="py-2.5 px-3">Metode</th>
                    <th className="py-2.5 px-3 text-right">Attempt</th>
                    <th className="py-2.5 px-3 text-right">Sukses</th>
                    <th className="py-2.5 px-3 text-right">Gagal</th>
                    <th className="py-2.5 px-3 text-right">Expired</th>
                    <th className="py-2.5 px-3 text-right">Success Rate</th>
                    <th className="py-2.5 px-3 text-right">Gross Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                  {providerPerf.map((p) => (
                    <tr
                      key={`${p.provider_name}-${p.payment_method}`}
                      className="hover:bg-white/[0.02]"
                    >
                      <td className="py-2.5 px-3 font-semibold text-white">{p.provider_name}</td>
                      <td className="py-2.5 px-3 text-zinc-400">
                        {PAYMENT_METHOD_LABELS[p.payment_method] ?? p.payment_method}
                      </td>
                      <td className="py-2.5 px-3 text-right text-zinc-300">{p.total_attempts}</td>
                      <td className="py-2.5 px-3 text-right text-emerald-400">
                        {p.success_attempts}
                      </td>
                      <td className="py-2.5 px-3 text-right text-rose-400">{p.failed_attempts}</td>
                      <td className="py-2.5 px-3 text-right text-zinc-400">
                        {p.expired_attempts}
                      </td>
                      <td className="py-2.5 px-3 text-right font-semibold text-white">
                        {p.success_rate_pct}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[#FF6B00]">
                        {formatIDR(p.gross_paid_amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </BackOfficeLayout>
  );
};
