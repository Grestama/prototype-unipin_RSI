import React, { useState, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateTime, formatIDR, PAYMENT_METHOD_LABELS } from '../../utils/format';

const PAGE_SIZE = 15;

export const FinancePayments: React.FC = () => {
  const { db, matchesDatePreset } = useDb();
  const [statusFilter, setStatusFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [page, setPage] = useState(1);

  const orderMap = useMemo(() => new Map(db.orders.map((o) => [o.id_order, o])), [db.orders]);
  const providerMap = useMemo(
    () => new Map(db.payment_providers.map((p) => [p.id_payment_provider, p])),
    [db.payment_providers]
  );

  const filtered = useMemo(() => {
    return db.payments
      .filter((p) => {
        if (!matchesDatePreset(p.created_at)) return false;
        if (statusFilter !== 'all' && p.payment_status !== statusFilter) return false;
        if (methodFilter !== 'all' && p.payment_method !== methodFilter) return false;
        return true;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [db.payments, matchesDatePreset, statusFilter, methodFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const rows = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  return (
    <BackOfficeLayout title="Pembayaran">
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-xl bg-[#121218] border border-white/8 text-xs text-zinc-200"
          >
            <option value="all">Semua Status</option>
            <option value="success">Lunas</option>
            <option value="pending">Menunggu</option>
            <option value="failed">Gagal</option>
            <option value="expired">Kedaluwarsa</option>
          </select>

          <select
            value={methodFilter}
            onChange={(e) => {
              setMethodFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-xl bg-[#121218] border border-white/8 text-xs text-zinc-200"
          >
            <option value="all">Semua Metode</option>
            <option value="qris">QRIS</option>
            <option value="ewallet">E-Wallet</option>
            <option value="virtual_account">Virtual Account</option>
            <option value="card">Kartu</option>
            <option value="retail">Retail</option>
          </select>
        </div>

        <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                  <th className="py-3 px-4">Referensi</th>
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4">Nominal</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Mode</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-xs">
                {rows.map((p) => {
                  const ord = orderMap.get(p.id_order);
                  const prov = providerMap.get(p.id_payment_provider);
                  return (
                    <tr key={p.id_payment} className="hover:bg-white/[0.02]">
                      <td className="py-3 px-4">
                        <p className="font-mono font-semibold text-white">{p.provider_reference}</p>
                        <p className="text-[11px] text-zinc-500">{formatDateTime(p.created_at)}</p>
                      </td>
                      <td className="py-3 px-4 font-mono text-zinc-300">{ord?.order_code}</td>
                      <td className="py-3 px-4">
                        <p className="text-zinc-200">{prov?.provider_name}</p>
                        <p className="text-[11px] text-zinc-500">{PAYMENT_METHOD_LABELS[p.payment_method]}</p>
                      </td>
                      <td className="py-3 px-4 font-semibold text-white tabular-nums">
                        {formatIDR(p.amount)}
                      </td>
                      <td className="py-3 px-4">
                        <StatusBadge status={p.payment_status} context="payment" />
                      </td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/6 text-zinc-400">
                          SIMULASI
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-white/8 flex items-center justify-between text-xs text-zinc-400">
            <span className="tabular-nums">
              Halaman {safePage} / {totalPages} · {filtered.length} percobaan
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
    </BackOfficeLayout>
  );
};
