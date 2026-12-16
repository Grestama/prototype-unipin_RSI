import React, { useMemo, useState } from 'react';
import {
  Printer,
  FileSpreadsheet,
  FileJson,
  FileText,
  Copy,
  Check,
  Trash2,
  Clock,
  Sparkles,
} from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { DatePreset } from '../../types/db';
import {
  downloadExcelXLS,
  downloadJSON,
  downloadMultiSectionCSV,
  ExportReportSection,
  formatDateTime,
  formatIDR,
  nowSqlTimestamp,
  PAYMENT_METHOD_LABELS,
} from '../../utils/format';
import {
  PresetMatcher,
  queryAn02MonthlyFinance,
  queryAn03OrderStatusDist,
  queryAn04GamePopularity,
  queryAn05TopProducts,
  queryAn06CustomerSegments,
  queryAn07PaymentProviderPerf,
  queryAn08PartnerDeliveryPerf,
  queryAn09VoucherEffectiveness,
  queryAn10RefundSummary,
  queryAn11PaymentRetries,
  queryAn12SupportAiVsAdmin,
  queryAn13WeeklyTrend,
  queryVer08TableStats,
} from '../../utils/sqlAnalytics';

type SectionKey =
  | 'AN-01'
  | 'AN-02'
  | 'AN-03'
  | 'AN-04'
  | 'AN-05'
  | 'AN-06'
  | 'AN-07'
  | 'AN-08'
  | 'AN-09'
  | 'AN-10'
  | 'AN-11'
  | 'AN-12'
  | 'AN-13'
  | 'VER-08'
  | 'IC';

interface ReportHistoryEntry {
  id: string;
  title: string;
  period: DatePreset;
  format: string;
  sectionKeys: SectionKey[];
  createdAt: string;
}

const HISTORY_STORAGE_KEY = 'unipin_mgmt_report_history_v1';

const PERIOD_LABELS: Record<DatePreset, string> = {
  all: 'Agt–Okt 2026 (Semua)',
  '2026-08': 'Agustus 2026',
  '2026-09': 'September 2026',
  '2026-10': 'Oktober 2026',
  recent: 'Baru-baru ini',
};

const REPORT_PRESETS: { id: string; label: string; keys: SectionKey[] }[] = [
  {
    id: 'exec',
    label: 'Eksekutif Lengkap',
    keys: ['AN-01', 'AN-02', 'AN-03', 'AN-04', 'AN-07', 'AN-08', 'AN-10', 'IC'],
  },
  {
    id: 'finance',
    label: 'Laporan Keuangan',
    keys: ['AN-01', 'AN-02', 'AN-10', 'AN-09'],
  },
  {
    id: 'catalog',
    label: 'Katalog & Pelanggan',
    keys: ['AN-04', 'AN-05', 'AN-06', 'AN-09', 'AN-13'],
  },
  {
    id: 'ops',
    label: 'Operasional & Integritas',
    keys: ['AN-07', 'AN-08', 'AN-11', 'AN-12', 'VER-08', 'IC'],
  },
];

function loadHistory(): ReportHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export const ManagementReports: React.FC = () => {
  const {
    db,
    currentUser,
    datePreset,
    getOrderDetails,
    getMonthlySummary,
    getIntegrityChecks,
    matchesDatePreset,
    pushToast,
  } = useDb();

  const [title, setTitle] = useState('Laporan Eksekutif UniPin');
  const [notes, setNotes] = useState(
    'Ringkasan KPI, performa kanal pembayaran, mitra pengiriman, dan audit integritas basis data.'
  );
  const [period, setPeriod] = useState<DatePreset>(datePreset);
  const [selectedKeys, setSelectedKeys] = useState<SectionKey[]>(REPORT_PRESETS[0].keys);
  const [doneAction, setDoneAction] = useState<string | null>(null);
  const [history, setHistory] = useState<ReportHistoryEntry[]>(loadHistory);

  const periodMatcher: PresetMatcher = useMemo(
    () => (dateStr) => (dateStr ? matchesDatePreset(dateStr, period) : false),
    [matchesDatePreset, period]
  );

  const orders = useMemo(() => getOrderDetails(period), [getOrderDetails, period]);
  const paidOrders = useMemo(
    () => orders.filter((o) => o.successful_payment_id !== null),
    [orders]
  );

  const kpi = useMemo(() => {
    const grossPaid = paidOrders.reduce((s, o) => s + (o.paid_amount ?? 0), 0);
    const processedRefund = orders.reduce((s, o) => s + o.processed_refund_amount, 0);
    const netRevenue = grossPaid - processedRefund;
    const deliveries = orders.filter((o) => o.delivery_status !== null);
    const dlvOk = deliveries.filter((o) => o.delivery_status === 'success').length;
    const sla = deliveries.length ? ((dlvOk / deliveries.length) * 100).toFixed(1) : '0.0';
    return {
      totalOrders: orders.length,
      paidCount: paidOrders.length,
      grossPaid,
      processedRefund,
      netRevenue,
      sla,
    };
  }, [orders, paidOrders]);

  const sectionsData = useMemo(() => {
    const an01 = getMonthlySummary().filter(
      (m) => period === 'all' || period === 'recent' || m.order_month === period
    );
    const an02 = queryAn02MonthlyFinance(db, periodMatcher);
    const an03 = queryAn03OrderStatusDist(orders);
    const an04 = queryAn04GamePopularity(orders);
    const an05 = queryAn05TopProducts(db, orders, 15);
    const an06 = queryAn06CustomerSegments(db, orders).rows;
    const an07 = queryAn07PaymentProviderPerf(db, periodMatcher);
    const an08 = queryAn08PartnerDeliveryPerf(db, periodMatcher);
    const an09 = queryAn09VoucherEffectiveness(db, orders);
    const an10 = queryAn10RefundSummary(db, periodMatcher);
    const an11 = queryAn11PaymentRetries(db, periodMatcher);
    const an12 = queryAn12SupportAiVsAdmin(db, periodMatcher);
    const an13 = queryAn13WeeklyTrend(orders);
    const ver08 = queryVer08TableStats(db);
    const ic = getIntegrityChecks();

    const map: Record<
      SectionKey,
      { label: string; exportSection: ExportReportSection; rowCount: number }
    > = {
      'AN-01': {
        label: 'Ringkasan Bulanan',
        rowCount: an01.length,
        exportSection: {
          title: 'AN-01 · Ringkasan Order & Pendapatan Bulanan',
          headers: ['Bulan', 'Order', 'Lunas', 'Selesai', 'Gross Paid', 'Refund', 'Net Revenue'],
          rows: an01.map((r) => [
            r.order_month,
            r.total_orders,
            r.paid_orders,
            r.completed_orders,
            r.gross_paid_revenue,
            r.processed_refund_amount,
            r.net_revenue,
          ]),
        },
      },
      'AN-02': {
        label: 'Keuangan Bulanan',
        rowCount: an02.length,
        exportSection: {
          title: 'AN-02 · Laporan Keuangan Bulanan (Paid vs Refund)',
          headers: ['Bulan', 'Transaksi Lunas', 'Gross Paid', 'Processed Refund', 'Net Revenue'],
          rows: an02.map((r) => [
            r.revenue_month,
            r.paid_transaction_count,
            r.gross_paid_revenue,
            r.processed_refund_amount,
            r.net_revenue,
          ]),
        },
      },
      'AN-03': {
        label: 'Distribusi Status',
        rowCount: an03.length,
        exportSection: {
          title: 'AN-03 · Distribusi Status Order',
          headers: ['Status', 'Jumlah Order', 'Porsi (%)', 'Total Nilai (IDR)'],
          rows: an03.map((r) => [
            r.order_status,
            r.order_count,
            r.percentage_share,
            r.total_order_value,
          ]),
        },
      },
      'AN-04': {
        label: 'Popularitas Gim',
        rowCount: an04.length,
        exportSection: {
          title: 'AN-04 · Popularitas Gim & Net Revenue',
          headers: ['Gim', 'Kategori', 'Order', 'Lunas', 'Gross Paid', 'Refund', 'Net Revenue'],
          rows: an04.map((r) => [
            r.game_name,
            r.category,
            r.total_orders,
            r.paid_orders,
            r.gross_paid_revenue,
            r.processed_refund_amount,
            r.net_revenue,
          ]),
        },
      },
      'AN-05': {
        label: 'Top 15 Produk',
        rowCount: an05.length,
        exportSection: {
          title: 'AN-05 · Top 15 Produk Top-Up',
          headers: ['Gim', 'Produk', 'Status', 'Order Lunas', 'Qty', 'Gross Paid'],
          rows: an05.map((r) => [
            r.game_name,
            r.product_name,
            r.product_status,
            r.paid_orders,
            r.total_qty_paid,
            r.gross_paid_revenue,
          ]),
        },
      },
      'AN-06': {
        label: 'Segmentasi Pelanggan',
        rowCount: an06.length,
        exportSection: {
          title: 'AN-06 · Segmentasi Pelanggan Berulang',
          headers: ['Pelanggan', 'Status', 'Order', 'Lunas', 'Segmen', 'Gross Spend', 'Refund'],
          rows: an06.map((r) => [
            r.full_name,
            r.account_status,
            r.total_orders,
            r.paid_orders,
            r.customer_segment,
            r.gross_paid_spend,
            r.refunded_amount,
          ]),
        },
      },
      'AN-07': {
        label: 'Provider Pembayaran',
        rowCount: an07.length,
        exportSection: {
          title: 'AN-07 · Performa Provider Pembayaran',
          headers: ['Provider', 'Metode', 'Attempt', 'Sukses', 'Gagal', 'Expired', 'Rate (%)', 'Gross Paid'],
          rows: an07.map((r) => [
            r.provider_name,
            PAYMENT_METHOD_LABELS[r.payment_method] ?? r.payment_method,
            r.total_attempts,
            r.success_attempts,
            r.failed_attempts,
            r.expired_attempts,
            r.success_rate_pct,
            r.gross_paid_amount,
          ]),
        },
      },
      'AN-08': {
        label: 'Mitra Pengiriman',
        rowCount: an08.length,
        exportSection: {
          title: 'AN-08 · Performa Pengiriman per Mitra Gim',
          headers: ['Mitra', 'Total', 'Sukses', 'Proses', 'Gagal', 'Success Rate (%)', 'Durasi (dtk)'],
          rows: an08.map((r) => [
            r.partner_name,
            r.total_deliveries,
            r.success_deliveries,
            r.processing_deliveries,
            r.failed_deliveries,
            r.delivery_success_rate_pct,
            r.avg_success_seconds ?? '—',
          ]),
        },
      },
      'AN-09': {
        label: 'Efektivitas Voucher',
        rowCount: an09.length,
        exportSection: {
          title: 'AN-09 · Efektivitas Promosi & Voucher',
          headers: ['Kode', 'Promosi', 'Pemakaian', 'Total Diskon', 'Omzet Terbayar'],
          rows: an09.map((r) => [
            r.voucher_code,
            r.promotion_name,
            r.times_used,
            r.total_discount_given,
            r.paid_revenue_from_voucher_orders,
          ]),
        },
      },
      'AN-10': {
        label: 'Ringkasan Refund',
        rowCount: an10.length,
        exportSection: {
          title: 'AN-10 · Ringkasan Refund vs Gross Paid',
          headers: ['Status', 'Record', 'Payment Terdampak', 'Total Refund', '% Gross Paid'],
          rows: an10.map((r) => [
            r.refund_status,
            r.refund_records,
            r.affected_payments,
            r.total_refund_amount,
            r.pct_of_gross_paid_revenue,
          ]),
        },
      },
      'AN-11': {
        label: 'Retry Pembayaran',
        rowCount: an11.length,
        exportSection: {
          title: 'AN-11 · Analisis Retry Pembayaran (>1 Attempt)',
          headers: ['Order', 'Waktu', 'Total Attempt', 'Gagal/Expired', 'Sukses', 'Status'],
          rows: an11.map((r) => [
            r.order_code,
            r.order_created_at,
            r.total_attempts,
            r.unsuccessful_attempts,
            r.success_attempts,
            r.order_status,
          ]),
        },
      },
      'AN-12': {
        label: 'Bantuan AI vs Admin',
        rowCount: an12.length,
        exportSection: {
          title: 'AN-12 · Kinerja Layanan Bantuan AI vs Admin',
          headers: ['Status Tiket', 'Tiket', 'Respons AI', 'Respons Admin'],
          rows: an12.map((r) => [
            r.ticket_status,
            r.ticket_count,
            r.ai_response_count,
            r.admin_response_count,
          ]),
        },
      },
      'AN-13': {
        label: 'Tren Mingguan',
        rowCount: an13.length,
        exportSection: {
          title: 'AN-13 · Tren Mingguan Transaksi & Net Revenue',
          headers: ['Minggu', 'Periode', 'Order', 'Lunas', 'Gross Paid', 'Refund', 'Net Revenue'],
          rows: an13.map((r) => [
            r.week_label,
            `${r.week_start_date} s.d. ${r.week_end_date}`,
            r.total_orders,
            r.paid_orders,
            r.gross_paid_revenue,
            r.processed_refund_amount,
            r.net_revenue,
          ]),
        },
      },
      'VER-08': {
        label: 'Skema 17 Tabel',
        rowCount: ver08.length,
        exportSection: {
          title: 'VER-08 · Jumlah Baris 17 Tabel Basis Data',
          headers: ['Tabel', 'Jumlah Baris', 'Tanggal Awal', 'Tanggal Akhir'],
          rows: ver08.map((r) => [r.table_name, r.row_count, r.min_date ?? '—', r.max_date ?? '—']),
        },
      },
      IC: {
        label: 'Integritas IC-01–15',
        rowCount: ic.length,
        exportSection: {
          title: 'IC-01 s.d. IC-15 · Audit Integritas Data',
          headers: ['Kode', 'Aturan', 'Pelanggaran', 'Status'],
          rows: ic.map((r) => [r.code, r.label, r.violations, r.passed ? 'LULUS' : 'GAGAL']),
        },
      },
    };

    return map;
  }, [db, period, periodMatcher, orders, getMonthlySummary, getIntegrityChecks]);

  const orderedKeys = Object.keys(sectionsData) as SectionKey[];

  const toggleKey = (key: SectionKey) => {
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const recordHistory = (format: string) => {
    const entry: ReportHistoryEntry = {
      id: `${Date.now()}`,
      title: title.trim() || 'Laporan Eksekutif UniPin',
      period,
      format,
      sectionKeys: [...selectedKeys],
      createdAt: nowSqlTimestamp(),
    };
    const next = [entry, ...history].slice(0, 12);
    setHistory(next);
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const triggerDone = (fmt: string, toastMsg: string) => {
    setDoneAction(fmt);
    pushToast(toastMsg);
    setTimeout(() => setDoneAction((cur) => (cur === fmt ? null : cur)), 1800);
  };

  const getSelectedExportSections = (): ExportReportSection[] => {
    const kpiSection: ExportReportSection = {
      title: 'Ringkasan KPI Utama',
      headers: ['Metrik', 'Nilai'],
      rows: [
        ['Judul Laporan', title.trim() || 'Laporan Eksekutif UniPin'],
        ['Periode', PERIOD_LABELS[period]],
        ['Disusun Oleh', currentUser.full_name],
        ['Total Order', kpi.totalOrders],
        ['Order Lunas', kpi.paidCount],
        ['Gross Paid Revenue', formatIDR(kpi.grossPaid)],
        ['Processed Refund', formatIDR(kpi.processedRefund)],
        ['Net Revenue', formatIDR(kpi.netRevenue)],
        ['SLA Pengiriman', `${kpi.sla}%`],
      ],
    };
    return [kpiSection, ...selectedKeys.map((k) => sectionsData[k].exportSection)];
  };

  const handleExportCSV = () => {
    if (selectedKeys.length === 0) {
      pushToast('Pilih minimal 1 bagian SQL', 'error');
      return;
    }
    const slug = (title.trim() || 'laporan-unipin').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadMultiSectionCSV(`${slug}-${period}.csv`, getSelectedExportSections());
    recordHistory('CSV');
    triggerDone('csv', 'Laporan multi-seksi CSV diunduh');
  };

  const handleExportExcel = () => {
    if (selectedKeys.length === 0) {
      pushToast('Pilih minimal 1 bagian SQL', 'error');
      return;
    }
    const slug = (title.trim() || 'laporan-unipin').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    downloadExcelXLS(
      `${slug}-${period}.xls`,
      title.trim() || 'Laporan Eksekutif UniPin',
      `Periode: ${PERIOD_LABELS[period]} · Disusun: ${currentUser.full_name} · ${formatDateTime(nowSqlTimestamp())}`,
      getSelectedExportSections()
    );
    recordHistory('Excel (.xls)');
    triggerDone('xls', 'Laporan Excel (.xls) diunduh');
  };

  const handleExportJSON = () => {
    if (selectedKeys.length === 0) {
      pushToast('Pilih minimal 1 bagian SQL', 'error');
      return;
    }
    const slug = (title.trim() || 'laporan-unipin').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const payload = {
      report_title: title.trim() || 'Laporan Eksekutif UniPin',
      period,
      generated_at: nowSqlTimestamp(),
      author: currentUser.full_name,
      notes,
      kpi,
      sections: Object.fromEntries(
        selectedKeys.map((k) => [k, sectionsData[k].exportSection])
      ),
    };
    downloadJSON(`${slug}-${period}.json`, payload);
    recordHistory('JSON');
    triggerDone('json', 'Laporan JSON diunduh');
  };

  const handleCopySummary = async () => {
    const mdLines = [
      `# ${title.trim() || 'Laporan Eksekutif UniPin'}`,
      `Periode: ${PERIOD_LABELS[period]} | Disusun oleh: ${currentUser.full_name}`,
      notes ? `\n> ${notes}` : '',
      `\n## Ringkasan KPI`,
      `- Net Revenue: ${formatIDR(kpi.netRevenue)}`,
      `- Gross Paid: ${formatIDR(kpi.grossPaid)} (${kpi.paidCount}/${kpi.totalOrders} order)`,
      `- Processed Refund: ${formatIDR(kpi.processedRefund)}`,
      `- SLA Pengiriman: ${kpi.sla}%`,
      `\nBagian SQL disertakan (${selectedKeys.length}): ${selectedKeys.join(', ')}`,
    ]
      .filter(Boolean)
      .join('\n');

    try {
      await navigator.clipboard.writeText(mdLines);
    } catch {
      // ignore clipboard restrictions in headless contexts
    }
    recordHistory('Salin');
    triggerDone('copy', 'Ringkasan laporan disalin ke clipboard');
  };

  const handlePrint = () => {
    recordHistory('Cetak / PDF');
    triggerDone('print', 'Menyiapkan tampilan cetak PDF');
    setTimeout(() => window.print(), 120);
  };

  const clearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem(HISTORY_STORAGE_KEY);
    } catch {
      // ignore
    }
    pushToast('Riwayat laporan dibersihkan');
  };

  const formatCell = (colHeader: string, val: string | number | null) => {
    if (val === null || val === undefined) return '—';
    if (typeof val === 'number') {
      const lower = colHeader.toLowerCase();
      if (lower.includes('%') || lower.includes('rate') || lower.includes('porsi')) {
        return `${val}%`;
      }
      if (lower.includes('durasi')) {
        return `${val} dtk`;
      }
      if (
        lower.includes('revenue') ||
        lower.includes('paid') ||
        lower.includes('refund') ||
        lower.includes('diskon') ||
        lower.includes('spend') ||
        lower.includes('omzet') ||
        lower.includes('nilai')
      ) {
        return formatIDR(val);
      }
      return val.toLocaleString('id-ID');
    }
    return val;
  };

  return (
    <BackOfficeLayout title="Buat Laporan">
      <div className="space-y-6">
        {/* Config & Export Panel (Hidden when printing) */}
        <div className="rounded-2xl bg-[#121218] border border-white/8 p-5 space-y-5 print:hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5">
              <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                Judul Laporan
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[#191922] border border-white/8 text-sm text-white focus:outline-none focus:border-[#FF6B00]/60"
                placeholder="Judul laporan..."
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                Periode Data
              </label>
              <select
                value={period}
                onChange={(e) => setPeriod(e.target.value as DatePreset)}
                className="w-full h-10 px-3 rounded-xl bg-[#191922] border border-white/8 text-sm text-white focus:outline-none focus:border-[#FF6B00]/60 cursor-pointer"
              >
                {(Object.keys(PERIOD_LABELS) as DatePreset[]).map((p) => (
                  <option key={p} value={p} className="bg-[#121218]">
                    {PERIOD_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-4">
              <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
                Preset Cepat
              </label>
              <div className="flex flex-wrap gap-1.5">
                {REPORT_PRESETS.map((preset) => {
                  const isMatch =
                    preset.keys.length === selectedKeys.length &&
                    preset.keys.every((k) => selectedKeys.includes(k));
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setSelectedKeys(preset.keys)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                        isMatch
                          ? 'bg-[#FF6B00]/18 border-[#FF6B00]/50 text-[#FF6B00]'
                          : 'bg-[#191922] border-white/8 text-zinc-300 hover:text-white'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-zinc-400 mb-1.5">
              Catatan Eksekutif
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl bg-[#191922] border border-white/8 text-xs text-zinc-200 focus:outline-none focus:border-[#FF6B00]/60 resize-none"
              placeholder="Ringkasan temuan atau catatan manajemen..."
            />
          </div>

          {/* SQL Section Toggles */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-medium text-zinc-400">
                Bagian Query SQL Disertakan ({selectedKeys.length} / {orderedKeys.length})
              </span>
              <div className="flex gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setSelectedKeys(orderedKeys)}
                  className="text-[#FF6B00] hover:underline cursor-pointer"
                >
                  Pilih Semua
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedKeys([])}
                  className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
                >
                  Kosongkan
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {orderedKeys.map((key) => {
                const active = selectedKeys.includes(key);
                const info = sectionsData[key];
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleKey(key)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#FF6B00]/16 border-[#FF6B00]/50 text-white'
                        : 'bg-[#191922] border-white/8 text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        active ? 'text-[#FF6B00]' : 'text-zinc-500'
                      }`}
                    >
                      {key}
                    </span>
                    <span>{info.label}</span>
                    <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-white/6 text-zinc-400">
                      {info.rowCount}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Export Action Bar */}
          <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-zinc-400">
              Siap diekspor: <strong className="text-white">{selectedKeys.length} bagian SQL</strong>
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopySummary}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  doneAction === 'copy'
                    ? 'bg-emerald-600 border-emerald-500 text-white'
                    : 'bg-[#191922] hover:bg-white/10 border-white/10 text-zinc-200'
                }`}
              >
                {doneAction === 'copy' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                {doneAction === 'copy' ? 'Tersalin' : 'Salin Ringkasan'}
              </button>

              <button
                type="button"
                onClick={handleExportJSON}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  doneAction === 'json'
                    ? 'bg-emerald-600 border-emerald-500 text-white'
                    : 'bg-[#191922] hover:bg-white/10 border-white/10 text-zinc-200'
                }`}
              >
                {doneAction === 'json' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <FileJson className="w-3.5 h-3.5" />
                )}
                {doneAction === 'json' ? 'Terunduh' : 'Ekspor JSON'}
              </button>

              <button
                type="button"
                onClick={handleExportExcel}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  doneAction === 'xls'
                    ? 'bg-emerald-600 border-emerald-500 text-white'
                    : 'bg-[#191922] hover:bg-white/10 border-white/10 text-zinc-200'
                }`}
              >
                {doneAction === 'xls' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                )}
                {doneAction === 'xls' ? 'Terunduh' : 'Ekspor Excel'}
              </button>

              <button
                type="button"
                onClick={handleExportCSV}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  doneAction === 'csv'
                    ? 'bg-emerald-600 border-emerald-500 text-white'
                    : 'bg-[#191922] hover:bg-white/10 border-white/10 text-zinc-200'
                }`}
              >
                {doneAction === 'csv' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-[#FF6B00]" />
                )}
                {doneAction === 'csv' ? 'Terunduh' : 'Ekspor CSV'}
              </button>

              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold shadow-lg shadow-[#FF6B00]/20 transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / PDF
              </button>
            </div>
          </div>
        </div>

        {/* Live Printable Report Preview */}
        <div
          id="printable-report"
          className="rounded-2xl bg-[#121218] border border-white/8 p-6 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#FF6B00]">
                UniPin Top-Up Platform · Pratinjau Laporan
              </p>
              <h2 className="text-xl font-extrabold text-white mt-1">
                {title.trim() || 'Laporan Eksekutif UniPin'}
              </h2>
              {notes && <p className="text-xs text-zinc-400 mt-1.5 max-w-2xl">{notes}</p>}
            </div>
            <div className="text-left sm:text-right text-[11px] text-zinc-400 space-y-0.5 tabular-nums">
              <p>
                Periode: <strong className="text-white">{PERIOD_LABELS[period]}</strong>
              </p>
              <p>
                Penyusun: <strong className="text-white">{currentUser.full_name}</strong>
              </p>
              <p>Dicetak: {formatDateTime(nowSqlTimestamp())}</p>
            </div>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-[#191922] border border-white/8 p-3.5 print-card">
              <p className="text-[11px] text-zinc-400">Net Revenue</p>
              <p className="text-base font-extrabold text-[#FF6B00] mt-1 tabular-nums">
                {formatIDR(kpi.netRevenue)}
              </p>
            </div>
            <div className="rounded-xl bg-[#191922] border border-white/8 p-3.5 print-card">
              <p className="text-[11px] text-zinc-400">Gross Paid</p>
              <p className="text-base font-extrabold text-white mt-1 tabular-nums">
                {formatIDR(kpi.grossPaid)}
              </p>
            </div>
            <div className="rounded-xl bg-[#191922] border border-white/8 p-3.5 print-card">
              <p className="text-[11px] text-zinc-400">Processed Refund</p>
              <p className="text-base font-extrabold text-rose-400 mt-1 tabular-nums">
                {formatIDR(kpi.processedRefund)}
              </p>
            </div>
            <div className="rounded-xl bg-[#191922] border border-white/8 p-3.5 print-card">
              <p className="text-[11px] text-zinc-400">Paid Orders · SLA</p>
              <p className="text-base font-extrabold text-emerald-400 mt-1 tabular-nums">
                {kpi.paidCount}/{kpi.totalOrders} · {kpi.sla}%
              </p>
            </div>
          </div>

          {/* Dynamic Selected Sections */}
          {selectedKeys.length === 0 ? (
            <p className="text-xs text-zinc-500 text-center py-8">
              Pilih minimal satu bagian SQL di atas untuk menampilkan pratinjau tabel laporan.
            </p>
          ) : (
            <div className="space-y-5">
              {selectedKeys.map((key) => {
                const sec = sectionsData[key].exportSection;
                return (
                  <div
                    key={key}
                    className="rounded-xl bg-[#16161F] border border-white/8 overflow-hidden print-card"
                  >
                    <div className="px-4 py-2.5 border-b border-white/8 flex items-center justify-between">
                      <h3 className="text-xs font-bold text-white">{sec.title}</h3>
                      <span className="text-[10px] font-mono text-zinc-500">
                        {sec.rows.length} baris
                      </span>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-white/8 text-[10px] text-zinc-500 uppercase">
                            {sec.headers.map((h) => (
                              <th key={h} className="py-2 px-3">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/6 text-[11px] tabular-nums">
                          {sec.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td key={cIdx} className="py-2 px-3 text-zinc-200">
                                  {formatCell(sec.headers[cIdx] ?? '', cell)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Report Generation History (Hidden when printing) */}
        <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden print:hidden">
          <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#FF6B00]" />
              <h2 className="text-sm font-bold text-white">Riwayat Pembuatan Laporan</h2>
            </div>
            {history.length > 0 && (
              <button
                type="button"
                onClick={clearHistory}
                className="inline-flex items-center gap-1 text-[11px] text-zinc-400 hover:text-rose-400 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Bersihkan
              </button>
            )}
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-zinc-500 px-5 py-6 text-center">
              Belum ada laporan yang dibuat pada sesi ini.
            </p>
          ) : (
            <div className="divide-y divide-white/6">
              {history.map((item) => (
                <div
                  key={item.id}
                  className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-white">{item.title}</p>
                    <p className="text-[11px] text-zinc-500">
                      {PERIOD_LABELS[item.period]} · {item.sectionKeys.length} bagian SQL ·{' '}
                      {formatDateTime(item.createdAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FF6B00]/15 text-[#FF6B00]">
                      {item.format}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setTitle(item.title);
                        setPeriod(item.period);
                        setSelectedKeys(item.sectionKeys);
                        pushToast('Konfigurasi laporan dimuat ulang');
                      }}
                      className="text-[11px] font-medium text-zinc-300 hover:text-white px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 cursor-pointer"
                    >
                      Muat Ulang
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </BackOfficeLayout>
  );
};
