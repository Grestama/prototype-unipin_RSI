import React, { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { useDebounce } from '../../hooks/useDebounce';
import { downloadCSV, formatDateTime, formatIDR } from '../../utils/format';
import {
  CustomerSegmentKey,
  queryAn04GamePopularity,
  queryAn05TopProducts,
  queryAn06CustomerSegments,
  queryAn08PartnerDeliveryPerf,
  queryAn09VoucherEffectiveness,
  queryAn10RefundSummary,
  queryAn11PaymentRetries,
  queryAn12SupportAiVsAdmin,
} from '../../utils/sqlAnalytics';

type AnalyticsTab = 'catalog' | 'customers' | 'partners' | 'operations';

const TABS: { key: AnalyticsTab; label: string; tag: string }[] = [
  { key: 'catalog', label: 'Gim & Top 15 Produk', tag: 'AN-04 · AN-05' },
  { key: 'customers', label: 'Pelanggan & Promo', tag: 'AN-06 · AN-09' },
  { key: 'partners', label: 'Mitra & Retry', tag: 'AN-08 · AN-11' },
  { key: 'operations', label: 'Refund & Support', tag: 'AN-10 · AN-12' },
];

const SEGMENT_LABELS: Record<CustomerSegmentKey, string> = {
  loyal_customer: 'Loyal (6+)',
  repeat_customer: 'Repeat (2–5)',
  single_paid_customer: 'Single (1)',
  no_paid_order: 'Belum Bayar',
};

export const ManagementAnalytics: React.FC = () => {
  const { db, getOrderDetails, matchesDatePreset, pushToast } = useDb();
  const [tab, setTab] = useState<AnalyticsTab>('catalog');
  const [segmentFilter, setSegmentFilter] = useState<CustomerSegmentKey | 'all'>('all');
  const [custQuery, setCustQuery] = useState('');
  const debouncedCustQuery = useDebounce(custQuery, 150);

  const orders = useMemo(() => getOrderDetails(), [getOrderDetails]);

  const gamePop = useMemo(() => queryAn04GamePopularity(orders), [orders]);
  const topProducts = useMemo(() => queryAn05TopProducts(db, orders, 15), [db, orders]);
  const segResult = useMemo(() => queryAn06CustomerSegments(db, orders), [db, orders]);
  const voucherPerf = useMemo(() => queryAn09VoucherEffectiveness(db, orders), [db, orders]);
  const partnerPerf = useMemo(
    () => queryAn08PartnerDeliveryPerf(db, matchesDatePreset),
    [db, matchesDatePreset]
  );
  const retries = useMemo(
    () => queryAn11PaymentRetries(db, matchesDatePreset),
    [db, matchesDatePreset]
  );
  const refundSummary = useMemo(
    () => queryAn10RefundSummary(db, matchesDatePreset),
    [db, matchesDatePreset]
  );
  const supportPerf = useMemo(
    () => queryAn12SupportAiVsAdmin(db, matchesDatePreset),
    [db, matchesDatePreset]
  );

  const filteredCustomers = useMemo(() => {
    const q = debouncedCustQuery.trim().toLowerCase();
    return segResult.rows.filter((r) => {
      if (segmentFilter !== 'all' && r.customer_segment !== segmentFilter) return false;
      if (q && !r.full_name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [segResult.rows, segmentFilter, debouncedCustQuery]);

  const recoveredRetryCount = retries.filter((r) => r.success_attempts > 0).length;

  const exportCsv = (
    file: string,
    headers: string[],
    rows: (string | number | null)[][],
    label: string
  ) => {
    downloadCSV(file, headers, rows);
    pushToast(`${label} diunduh`);
  };

  return (
    <BackOfficeLayout title="Analitik SQL">
      <div className="space-y-5">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#FF6B00] border-[#FF6B00] text-white shadow-lg shadow-[#FF6B00]/20'
                    : 'bg-[#121218] border-white/8 text-zinc-300 hover:border-white/20 hover:text-white'
                }`}
              >
                <span>{t.label}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                    active ? 'bg-black/20 text-white' : 'bg-white/5 text-zinc-400'
                  }`}
                >
                  {t.tag}
                </span>
              </button>
            );
          })}
        </div>

        {/* TAB 1: AN-04 & AN-05 */}
        {tab === 'catalog' && (
          <div className="space-y-5 animate-fade-in">
            <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-white">Popularitas Gim</h2>
                  <span className="text-[10px] font-mono text-zinc-500">AN-04</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'an04-popularitas-gim.csv',
                      ['Game', 'Kategori', 'Total Order', 'Paid Order', 'Gross Paid', 'Refund', 'Net Revenue'],
                      gamePop.map((g) => [
                        g.game_name,
                        g.category,
                        g.total_orders,
                        g.paid_orders,
                        g.gross_paid_revenue,
                        g.processed_refund_amount,
                        g.net_revenue,
                      ]),
                      'CSV AN-04'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-zinc-300 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                      <th className="py-3 px-4">Gim</th>
                      <th className="py-3 px-4">Kategori</th>
                      <th className="py-3 px-4 text-right">Total Order</th>
                      <th className="py-3 px-4 text-right">Paid</th>
                      <th className="py-3 px-4 text-right">Gross Paid</th>
                      <th className="py-3 px-4 text-right">Refund</th>
                      <th className="py-3 px-4 text-right">Net Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                    {gamePop.map((g) => (
                      <tr key={g.id_game} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-semibold text-white">{g.game_name}</td>
                        <td className="py-3 px-4 text-zinc-400">{g.category}</td>
                        <td className="py-3 px-4 text-right text-zinc-300">{g.total_orders}</td>
                        <td className="py-3 px-4 text-right text-zinc-200">{g.paid_orders}</td>
                        <td className="py-3 px-4 text-right text-zinc-200">
                          {formatIDR(g.gross_paid_revenue)}
                        </td>
                        <td className="py-3 px-4 text-right text-rose-400">
                          {formatIDR(g.processed_refund_amount)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#FF6B00]">
                          {formatIDR(g.net_revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-white">Top 15 Produk Top-Up</h2>
                  <span className="text-[10px] font-mono text-zinc-500">AN-05</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'an05-top-15-produk.csv',
                      ['Rank', 'Game', 'Produk', 'Status', 'Paid Orders', 'Qty', 'Gross Paid'],
                      topProducts.map((p, idx) => [
                        idx + 1,
                        p.game_name,
                        p.product_name,
                        p.product_status,
                        p.paid_orders,
                        p.total_qty_paid,
                        p.gross_paid_revenue,
                      ]),
                      'CSV AN-05'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-zinc-300 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                      <th className="py-3 px-4">#</th>
                      <th className="py-3 px-4">Gim</th>
                      <th className="py-3 px-4">Produk</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Paid Order</th>
                      <th className="py-3 px-4 text-right">Total Qty</th>
                      <th className="py-3 px-4 text-right">Gross Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                    {topProducts.map((p, idx) => (
                      <tr key={p.id_product} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-mono text-zinc-500">{idx + 1}</td>
                        <td className="py-3 px-4 text-zinc-300">{p.game_name}</td>
                        <td className="py-3 px-4 font-semibold text-white">{p.product_name}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={p.product_status} />
                        </td>
                        <td className="py-3 px-4 text-right text-zinc-200">{p.paid_orders}</td>
                        <td className="py-3 px-4 text-right text-zinc-300">{p.total_qty_paid}</td>
                        <td className="py-3 px-4 text-right font-bold text-[#FF6B00]">
                          {formatIDR(p.gross_paid_revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: AN-06 & AN-09 */}
        {tab === 'customers' && (
          <div className="space-y-5 animate-fade-in">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
              {(
                [
                  {
                    key: 'loyal_customer',
                    label: 'Loyal (6+ Order)',
                    count: segResult.buckets.loyal,
                    color: 'text-[#FF6B00]',
                  },
                  {
                    key: 'repeat_customer',
                    label: 'Repeat (2–5 Order)',
                    count: segResult.buckets.repeat,
                    color: 'text-white',
                  },
                  {
                    key: 'single_paid_customer',
                    label: 'Single Order',
                    count: segResult.buckets.single,
                    color: 'text-zinc-300',
                  },
                  {
                    key: 'no_paid_order',
                    label: 'Belum Transaksi',
                    count: segResult.buckets.unpaid,
                    color: 'text-zinc-500',
                  },
                ] as const
              ).map((b) => {
                const active = segmentFilter === b.key;
                return (
                  <button
                    key={b.key}
                    type="button"
                    onClick={() => setSegmentFilter(active ? 'all' : b.key)}
                    className={`text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FF6B00]/12 border-[#FF6B00]/50'
                        : 'bg-[#121218] border-white/8 hover:border-white/20'
                    }`}
                  >
                    <p className="text-xs text-zinc-400">{b.label}</p>
                    <p className={`text-2xl font-extrabold mt-1.5 tabular-nums ${b.color}`}>
                      {b.count}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/8 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-white">Segmentasi Pelanggan</h2>
                  <span className="text-[10px] font-mono text-zinc-500">AN-06</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-zinc-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={custQuery}
                      onChange={(e) => setCustQuery(e.target.value)}
                      placeholder="Cari pelanggan..."
                      className="h-8 pl-8 pr-3 rounded-lg bg-[#191922] border border-white/8 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-[#FF6B00]/50"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      exportCsv(
                        'an06-segmentasi-pelanggan.csv',
                        ['Nama', 'Status Akun', 'Total Order', 'Paid Order', 'Segmen', 'Gross Spend', 'Refund'],
                        filteredCustomers.map((c) => [
                          c.full_name,
                          c.account_status,
                          c.total_orders,
                          c.paid_orders,
                          c.customer_segment,
                          c.gross_paid_spend,
                          c.refunded_amount,
                        ]),
                        'CSV AN-06'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-zinc-300 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" /> CSV
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#121218]">
                    <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                      <th className="py-3 px-4">Pelanggan</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Segmen</th>
                      <th className="py-3 px-4 text-right">Order</th>
                      <th className="py-3 px-4 text-right">Paid</th>
                      <th className="py-3 px-4 text-right">Gross Spend</th>
                      <th className="py-3 px-4 text-right">Refund</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                    {filteredCustomers.map((c) => (
                      <tr key={c.id_customer} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-semibold text-white">{c.full_name}</td>
                        <td className="py-3 px-4">
                          <StatusBadge status={c.account_status} />
                        </td>
                        <td className="py-3 px-4 font-mono text-[11px] text-zinc-300">
                          {SEGMENT_LABELS[c.customer_segment]}
                        </td>
                        <td className="py-3 px-4 text-right text-zinc-300">{c.total_orders}</td>
                        <td className="py-3 px-4 text-right text-white font-semibold">
                          {c.paid_orders}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#FF6B00]">
                          {formatIDR(c.gross_paid_spend)}
                        </td>
                        <td className="py-3 px-4 text-right text-rose-400">
                          {formatIDR(c.refunded_amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-white">Efektivitas Promosi & Voucher</h2>
                  <span className="text-[10px] font-mono text-zinc-500">AN-09</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'an09-efektivitas-voucher.csv',
                      ['Kode', 'Promosi', 'Tipe', 'Nilai', 'Pemakaian', 'Total Diskon', 'Omzet Terbayar'],
                      voucherPerf.map((v) => [
                        v.voucher_code,
                        v.promotion_name,
                        v.discount_type,
                        v.discount_value,
                        v.times_used,
                        v.total_discount_given,
                        v.paid_revenue_from_voucher_orders,
                      ]),
                      'CSV AN-09'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-zinc-300 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                      <th className="py-3 px-4">Kode</th>
                      <th className="py-3 px-4">Promosi</th>
                      <th className="py-3 px-4">Diskon</th>
                      <th className="py-3 px-4 text-right">Pemakaian</th>
                      <th className="py-3 px-4 text-right">Total Diskon</th>
                      <th className="py-3 px-4 text-right">Omzet Terbayar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                    {voucherPerf.map((v) => (
                      <tr key={v.id_voucher} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-mono font-bold text-[#FF6B00]">
                          {v.voucher_code}
                        </td>
                        <td className="py-3 px-4 text-zinc-300">{v.promotion_name}</td>
                        <td className="py-3 px-4 text-zinc-400">
                          {v.discount_type === 'percentage'
                            ? `${v.discount_value}%`
                            : formatIDR(v.discount_value)}
                        </td>
                        <td className="py-3 px-4 text-right text-zinc-200">{v.times_used}</td>
                        <td className="py-3 px-4 text-right text-zinc-300">
                          {formatIDR(v.total_discount_given)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-white">
                          {formatIDR(v.paid_revenue_from_voucher_orders)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: AN-08 & AN-11 */}
        {tab === 'partners' && (
          <div className="space-y-5 animate-fade-in">
            <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-white">Performa Pengiriman per Mitra Gim</h2>
                  <span className="text-[10px] font-mono text-zinc-500">AN-08</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'an08-performa-mitra.csv',
                      ['Mitra', 'Total', 'Sukses', 'Proses', 'Gagal', 'Success Rate (%)', 'Rata-rata Durasi (dtk)'],
                      partnerPerf.map((p) => [
                        p.partner_name,
                        p.total_deliveries,
                        p.success_deliveries,
                        p.processing_deliveries,
                        p.failed_deliveries,
                        p.delivery_success_rate_pct,
                        p.avg_success_seconds ?? '',
                      ]),
                      'CSV AN-08'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-zinc-300 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                      <th className="py-3 px-4">Mitra</th>
                      <th className="py-3 px-4 text-right">Total</th>
                      <th className="py-3 px-4 text-right">Sukses</th>
                      <th className="py-3 px-4 text-right">Proses</th>
                      <th className="py-3 px-4 text-right">Gagal</th>
                      <th className="py-3 px-4 text-right">Success Rate</th>
                      <th className="py-3 px-4 text-right">Rata-rata Durasi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                    {partnerPerf.map((p) => (
                      <tr key={p.partner_name} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-semibold text-white">{p.partner_name}</td>
                        <td className="py-3 px-4 text-right text-zinc-200">{p.total_deliveries}</td>
                        <td className="py-3 px-4 text-right text-emerald-400">
                          {p.success_deliveries}
                        </td>
                        <td className="py-3 px-4 text-right text-amber-400">
                          {p.processing_deliveries}
                        </td>
                        <td className="py-3 px-4 text-right text-rose-400">
                          {p.failed_deliveries}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-white">
                          {p.delivery_success_rate_pct}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-zinc-300">
                          {p.avg_success_seconds !== null ? `${p.avg_success_seconds} dtk` : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/8 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <h2 className="text-sm font-bold text-white">Analisis Retry Pembayaran</h2>
                  <span className="text-[10px] font-mono text-zinc-500">AN-11</span>
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-white/5 text-zinc-300">
                    {retries.length} order multi-attempt · {recoveredRetryCount} berhasil pulih
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'an11-retry-pembayaran.csv',
                      ['Order Code', 'Tanggal', 'Total Attempt', 'Gagal/Expired', 'Sukses', 'Status Order'],
                      retries.map((r) => [
                        r.order_code,
                        r.order_created_at,
                        r.total_attempts,
                        r.unsuccessful_attempts,
                        r.success_attempts,
                        r.order_status,
                      ]),
                      'CSV AN-11'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-zinc-300 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
              <div className="overflow-x-auto max-h-96 overflow-y-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-[#121218]">
                    <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                      <th className="py-3 px-4">Order</th>
                      <th className="py-3 px-4">Waktu Order</th>
                      <th className="py-3 px-4 text-right">Attempt</th>
                      <th className="py-3 px-4 text-right">Gagal/Expired</th>
                      <th className="py-3 px-4 text-right">Sukses</th>
                      <th className="py-3 px-4">Status Order</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                    {retries.map((r) => (
                      <tr key={r.id_order} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4 font-mono font-semibold text-white">
                          {r.order_code}
                        </td>
                        <td className="py-3 px-4 text-zinc-400">
                          {formatDateTime(r.order_created_at)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-[#FF6B00]">
                          {r.total_attempts}x
                        </td>
                        <td className="py-3 px-4 text-right text-rose-400">
                          {r.unsuccessful_attempts}
                        </td>
                        <td className="py-3 px-4 text-right text-emerald-400">
                          {r.success_attempts}
                        </td>
                        <td className="py-3 px-4">
                          <StatusBadge status={r.order_status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: AN-10 & AN-12 */}
        {tab === 'operations' && (
          <div className="space-y-5 animate-fade-in">
            <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-white">Ringkasan Refund per Status</h2>
                  <span className="text-[10px] font-mono text-zinc-500">AN-10</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'an10-ringkasan-refund.csv',
                      ['Status Refund', 'Records', 'Affected Payments', 'Total Refund', '% Gross Paid'],
                      refundSummary.map((r) => [
                        r.refund_status,
                        r.refund_records,
                        r.affected_payments,
                        r.total_refund_amount,
                        r.pct_of_gross_paid_revenue,
                      ]),
                      'CSV AN-10'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-zinc-300 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Record</th>
                      <th className="py-3 px-4 text-right">Payment Terdampak</th>
                      <th className="py-3 px-4 text-right">Total Nominal</th>
                      <th className="py-3 px-4 text-right">% Gross Paid</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                    {refundSummary.map((r) => (
                      <tr key={r.refund_status} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4">
                          <StatusBadge status={r.refund_status} />
                        </td>
                        <td className="py-3 px-4 text-right text-zinc-200">{r.refund_records}</td>
                        <td className="py-3 px-4 text-right text-zinc-300">
                          {r.affected_payments}
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-rose-400">
                          {formatIDR(r.total_refund_amount)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-zinc-300">
                          {r.pct_of_gross_paid_revenue}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
              <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-white">Kinerja Layanan Bantuan AI vs Admin</h2>
                  <span className="text-[10px] font-mono text-zinc-500">AN-12</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportCsv(
                      'an12-support-ai-vs-admin.csv',
                      ['Status Tiket', 'Jumlah Tiket', 'Respons AI', 'Respons Admin'],
                      supportPerf.map((s) => [
                        s.ticket_status,
                        s.ticket_count,
                        s.ai_response_count,
                        s.admin_response_count,
                      ]),
                      'CSV AN-12'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] font-medium text-zinc-300 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> CSV
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                      <th className="py-3 px-4">Status Tiket</th>
                      <th className="py-3 px-4 text-right">Jumlah Tiket</th>
                      <th className="py-3 px-4 text-right">Respons AI</th>
                      <th className="py-3 px-4 text-right">Respons Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                    {supportPerf.map((s) => (
                      <tr key={s.ticket_status} className="hover:bg-white/[0.02]">
                        <td className="py-3 px-4">
                          <StatusBadge status={s.ticket_status} />
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-white">
                          {s.ticket_count}
                        </td>
                        <td className="py-3 px-4 text-right text-emerald-400">
                          {s.ai_response_count}
                        </td>
                        <td className="py-3 px-4 text-right text-[#FF6B00]">
                          {s.admin_response_count}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </BackOfficeLayout>
  );
};
