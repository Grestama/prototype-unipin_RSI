import React, { useMemo, useState } from 'react';
import { Download, Check, Loader2 } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { downloadCSV, formatIDR } from '../../utils/format';

export const FinanceReports: React.FC = () => {
  const { getMonthlySummary, pushToast } = useDb();
  const rows = useMemo(() => getMonthlySummary(), [getMonthlySummary]);
  const [exportState, setExportState] = useState<'idle' | 'preparing' | 'done'>('idle');

  const totals = useMemo(() => {
    return rows.reduce(
      (acc, r) => ({
        orders: acc.orders + r.total_orders,
        paid: acc.paid + r.paid_orders,
        gross: acc.gross + r.gross_paid_revenue,
        refund: acc.refund + r.processed_refund_amount,
        net: acc.net + r.net_revenue,
      }),
      { orders: 0, paid: 0, gross: 0, refund: 0, net: 0 }
    );
  }, [rows]);

  const handleExport = () => {
    if (exportState === 'preparing') return;
    setExportState('preparing');
    setTimeout(() => {
      downloadCSV(
        'unipin-laporan-keuangan.csv',
        ['Bulan', 'Total Order', 'Paid Order', 'Gross Paid (IDR)', 'Processed Refund (IDR)', 'Net Revenue (IDR)'],
        rows.map((r) => [
          r.order_month,
          r.total_orders,
          r.paid_orders,
          r.gross_paid_revenue,
          r.processed_refund_amount,
          r.net_revenue,
        ])
      );
      setExportState('done');
      pushToast('Laporan CSV diunduh');
      setTimeout(() => setExportState('idle'), 1800);
    }, 220);
  };

  return (
    <BackOfficeLayout title="Laporan Keuangan">
      <div className="space-y-4">
        <div className="flex justify-end">
          <button
            onClick={handleExport}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-white text-xs font-bold transition-all cursor-pointer ${
              exportState === 'done'
                ? 'bg-emerald-600'
                : 'bg-[#FF6B00] hover:bg-[#FF8224]'
            }`}
          >
            {exportState === 'preparing' ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Menyiapkan...
              </>
            ) : exportState === 'done' ? (
              <>
                <Check className="w-4 h-4 animate-check-pop" />
                Terunduh
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Ekspor CSV
              </>
            )}
          </button>
        </div>

        <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                  <th className="py-3 px-4">Bulan</th>
                  <th className="py-3 px-4 text-right">Order</th>
                  <th className="py-3 px-4 text-right">Lunas</th>
                  <th className="py-3 px-4 text-right">Gross Paid</th>
                  <th className="py-3 px-4 text-right">Refund</th>
                  <th className="py-3 px-4 text-right">Net Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                {rows.map((r) => (
                  <tr key={r.order_month} className="hover:bg-white/[0.02]">
                    <td className="py-3.5 px-4 font-mono font-semibold text-white">{r.order_month}</td>
                    <td className="py-3.5 px-4 text-right text-zinc-300">{r.total_orders}</td>
                    <td className="py-3.5 px-4 text-right text-zinc-300">{r.paid_orders}</td>
                    <td className="py-3.5 px-4 text-right text-white">{formatIDR(r.gross_paid_revenue)}</td>
                    <td className="py-3.5 px-4 text-right text-rose-400">
                      {formatIDR(r.processed_refund_amount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-bold text-[#FF6B00]">
                      {formatIDR(r.net_revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-white/15 bg-white/[0.03] text-xs font-bold tabular-nums">
                  <td className="py-3.5 px-4 text-white">Total</td>
                  <td className="py-3.5 px-4 text-right text-white">{totals.orders}</td>
                  <td className="py-3.5 px-4 text-right text-white">{totals.paid}</td>
                  <td className="py-3.5 px-4 text-right text-white">{formatIDR(totals.gross)}</td>
                  <td className="py-3.5 px-4 text-right text-rose-400">{formatIDR(totals.refund)}</td>
                  <td className="py-3.5 px-4 text-right text-[#FF6B00]">{formatIDR(totals.net)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>
    </BackOfficeLayout>
  );
};
