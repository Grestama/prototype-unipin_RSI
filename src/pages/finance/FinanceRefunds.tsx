import React, { useState, useMemo } from 'react';
import { useDb } from '../../store/dbStore';
import { BackOfficeLayout } from '../../components/BackOfficeLayout';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateTime, formatIDR } from '../../utils/format';

export const FinanceRefunds: React.FC = () => {
  const { db, reviewRefund, pushToast } = useDb();
  const [statusFilter, setStatusFilter] = useState('all');
  const [flashRefundId, setFlashRefundId] = useState<number | null>(null);

  const paymentMap = useMemo(() => new Map(db.payments.map((p) => [p.id_payment, p])), [db.payments]);
  const orderMap = useMemo(() => new Map(db.orders.map((o) => [o.id_order, o])), [db.orders]);
  const userMap = useMemo(() => new Map(db.users.map((u) => [u.id_user, u])), [db.users]);

  const filtered = useMemo(() => {
    return db.refunds
      .filter((r) => (statusFilter === 'all' ? true : r.refund_status === statusFilter))
      .sort((a, b) => b.requested_at.localeCompare(a.requested_at));
  }, [db.refunds, statusFilter]);

  const handleAction = (
    refundId: number,
    action: 'under_review' | 'approved' | 'rejected' | 'processed'
  ) => {
    const res = reviewRefund(refundId, action);
    if (!res.ok) {
      pushToast(res.error ?? 'Gagal', 'error');
    } else {
      setFlashRefundId(refundId);
      setTimeout(() => setFlashRefundId((cur) => (cur === refundId ? null : cur)), 900);
    }
  };

  return (
    <BackOfficeLayout title="Kelola Refund">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['all', `Semua (${db.refunds.length})`],
              ['requested', 'Diajukan'],
              ['under_review', 'Ditinjau'],
              ['approved', 'Disetujui'],
              ['processed', 'Selesai'],
              ['rejected', 'Ditolak'],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              onClick={() => setStatusFilter(k)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                statusFilter === k
                  ? 'bg-[#FF6B00] text-white font-semibold'
                  : 'bg-[#121218] text-zinc-400 border border-white/6'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/8 text-[11px] text-zinc-500 uppercase">
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Pelanggan</th>
                  <th className="py-3 px-4">Nominal Refund</th>
                  <th className="py-3 px-4">Alasan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Tindakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/6 text-xs">
                {filtered.map((rf) => {
                  const pay = paymentMap.get(rf.id_payment);
                  const ord = pay ? orderMap.get(pay.id_order) : undefined;
                  const cust = ord ? userMap.get(ord.id_customer) : undefined;
                  const pct =
                    pay && pay.amount > 0
                      ? Math.min(100, Math.round((rf.refund_amount / pay.amount) * 100))
                      : 0;

                  return (
                    <tr
                      key={rf.id_refund}
                      className={`hover:bg-white/[0.02] ${
                        flashRefundId === rf.id_refund ? 'animate-row-flash' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <p className="font-mono font-semibold text-white">{ord?.order_code}</p>
                        <p className="text-[11px] text-zinc-500">{formatDateTime(rf.requested_at)}</p>
                      </td>
                      <td className="py-3 px-4 text-zinc-200">{cust?.full_name}</td>
                      <td className="py-3 px-4 min-w-[160px]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="font-bold text-white tabular-nums">{formatIDR(rf.refund_amount)}</p>
                          <span className="text-[10px] font-mono text-zinc-400 tabular-nums">{pct}%</span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-white/8 mt-1.5 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              rf.refund_status === 'rejected'
                                ? 'bg-zinc-600'
                                : rf.refund_status === 'processed'
                                  ? 'bg-emerald-400'
                                  : 'bg-[#FF6B00]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-zinc-500 tabular-nums mt-1">
                          maks. {formatIDR(pay?.amount ?? 0)}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-zinc-300 max-w-xs truncate">{rf.reason}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={rf.refund_status} context="refund" />
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1.5">
                        {rf.refund_status === 'requested' && (
                          <>
                            <button
                              onClick={() => handleAction(rf.id_refund, 'approved')}
                              className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-[11px] font-semibold cursor-pointer"
                            >
                              Setujui
                            </button>
                            <button
                              onClick={() => handleAction(rf.id_refund, 'rejected')}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[11px] font-semibold cursor-pointer"
                            >
                              Tolak
                            </button>
                          </>
                        )}
                        {rf.refund_status === 'under_review' && (
                          <>
                            <button
                              onClick={() => handleAction(rf.id_refund, 'approved')}
                              className="px-2.5 py-1 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 text-[11px] font-semibold cursor-pointer"
                            >
                              Setujui
                            </button>
                            <button
                              onClick={() => handleAction(rf.id_refund, 'rejected')}
                              className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[11px] font-semibold cursor-pointer"
                            >
                              Tolak
                            </button>
                          </>
                        )}
                        {rf.refund_status === 'approved' && (
                          <button
                            onClick={() => handleAction(rf.id_refund, 'processed')}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold cursor-pointer"
                          >
                            Proses Dana
                          </button>
                        )}
                        {['processed', 'rejected'].includes(rf.refund_status) && (
                          <span className="text-[11px] text-zinc-500">
                            {rf.reviewed_by ? userMap.get(rf.reviewed_by)?.full_name : '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </BackOfficeLayout>
  );
};
