import React, { useMemo, useState } from 'react';
import { CheckCircle2, AlertTriangle, RefreshCw, Loader2, Download, Database } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { downloadCSV, formatShortDate } from '../../utils/format';
import { queryVer08TableStats } from '../../utils/sqlAnalytics';

export const ManagementIntegrity: React.FC = () => {
  const { db, getIntegrityChecks, pushToast } = useDb();
  const checks = useMemo(() => getIntegrityChecks(), [getIntegrityChecks]);
  const tableStats = useMemo(() => queryVer08TableStats(db), [db]);
  const totalRows = useMemo(
    () => tableStats.reduce((sum, t) => sum + t.row_count, 0),
    [tableStats]
  );
  const passedCount = checks.filter((c) => c.passed).length;

  const [scanning, setScanning] = useState(false);
  const [scannedIndex, setScannedIndex] = useState<number>(checks.length);

  const runLiveScan = () => {
    if (scanning) return;
    setScanning(true);
    setScannedIndex(0);

    let idx = 0;
    const timer = setInterval(() => {
      idx += 1;
      setScannedIndex(idx);
      if (idx >= checks.length) {
        clearInterval(timer);
        setScanning(false);
        pushToast(`${passedCount} / ${checks.length} aturan integritas lulus`);
      }
    }, 55);
  };

  const handleExportAudit = () => {
    downloadCSV(
      'unipin-audit-integritas-ic01-ic15.csv',
      ['Kode', 'Aturan Integritas', 'Pelanggaran (baris)', 'Status'],
      checks.map((c) => [c.code, c.label, c.violations, c.passed ? 'LULUS' : 'GAGAL'])
    );
    pushToast('Audit IC-01 s.d. IC-15 diunduh');
  };

  return (
    <BackOfficeLayout title="Integritas & Skema">
      <div className="space-y-5">
        <div className="rounded-2xl bg-[#121218] border border-white/8 p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-zinc-400">Status Validasi Skema (IC-01 s.d. IC-15)</p>
            <p className="text-lg font-extrabold text-emerald-400 mt-1 tabular-nums">
              {scanning
                ? `${scannedIndex} / ${checks.length} Memeriksa...`
                : `${passedCount} / ${checks.length} Lulus`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[11px] font-mono px-2.5 py-1 rounded-full bg-emerald-500/12 text-emerald-400">
              {checks.reduce((s, c) => s + c.violations, 0)} PELANGGARAN
            </span>
            <button
              type="button"
              onClick={handleExportAudit}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/6 hover:bg-white/10 text-zinc-200 text-xs font-semibold transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Ekspor Audit CSV
            </button>
            <button
              type="button"
              onClick={runLiveScan}
              disabled={scanning}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${scanning ? 'animate-spin' : ''}`} />
              Jalankan Scan Ulang
            </button>
          </div>
        </div>

        <div className="rounded-2xl bg-[#121218] border border-white/8 divide-y divide-white/6">
          {checks.map((c, idx) => {
            const isVerified = idx < scannedIndex;
            const isCurrent = scanning && idx === scannedIndex;

            return (
              <div
                key={c.code}
                className={`px-5 py-3.5 flex items-center justify-between gap-3 text-xs transition-colors ${
                  isCurrent ? 'bg-[#FF6B00]/10' : ''
                }`}
              >
                <div className="flex items-center gap-3">
                  {isCurrent ? (
                    <Loader2 className="w-4 h-4 text-[#FF6B00] animate-spin shrink-0" />
                  ) : !isVerified ? (
                    <span className="w-4 h-4 rounded-full border border-white/20 shrink-0" />
                  ) : c.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 animate-check-pop" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  )}
                  <div>
                    <span className="font-mono font-bold text-zinc-300 mr-2">{c.code}</span>
                    <span className="text-white">{c.label}</span>
                  </div>
                </div>
                <span className="font-mono text-zinc-400 tabular-nums">
                  {isVerified ? `${c.violations} baris` : '—'}
                </span>
              </div>
            );
          })}
        </div>

        {/* VER-08: 17 Tabel & 2 View */}
        <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-white/8 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#FF6B00]" />
              <h2 className="text-sm font-bold text-white">Ringkasan 17 Tabel & 2 View</h2>
              <span className="text-[10px] font-mono text-zinc-500">VER-08</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono">
              <span className="px-2 py-0.5 rounded bg-white/5 text-zinc-300">
                Total: {totalRows.toLocaleString('id-ID')} baris
              </span>
              <span className="px-2 py-0.5 rounded bg-[#FF6B00]/15 text-[#FF6B00]">
                v_order_detail
              </span>
              <span className="px-2 py-0.5 rounded bg-[#FF6B00]/15 text-[#FF6B00]">
                v_monthly_order_summary
              </span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                  <th className="py-3 px-4">Nama Tabel</th>
                  <th className="py-3 px-4 text-right">Jumlah Baris</th>
                  <th className="py-3 px-4">Tanggal Awal</th>
                  <th className="py-3 px-4">Tanggal Akhir</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-xs tabular-nums">
                {tableStats.map((t) => (
                  <tr key={t.table_name} className="hover:bg-white/[0.02]">
                    <td className="py-2.5 px-4 font-mono font-semibold text-white">
                      {t.table_name}
                    </td>
                    <td className="py-2.5 px-4 text-right font-bold text-[#FF6B00]">
                      {t.row_count.toLocaleString('id-ID')}
                    </td>
                    <td className="py-2.5 px-4 text-zinc-400">
                      {t.min_date ? formatShortDate(t.min_date) : '—'}
                    </td>
                    <td className="py-2.5 px-4 text-zinc-400">
                      {t.max_date ? formatShortDate(t.max_date) : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </BackOfficeLayout>
  );
};
