import React, { useState } from 'react';
import { X, CheckCircle2, Clock, XCircle, RefreshCw, RotateCcw, CreditCard, Send } from 'lucide-react';
import { useDb } from '../store/dbStore';
import { formatDateTime, formatIDR, PAYMENT_METHOD_LABELS } from '../utils/format';
import { StatusBadge } from './StatusBadge';

interface OrderDetailDrawerProps {
  orderId: number | null;
  onClose: () => void;
}

export const OrderDetailDrawer: React.FC<OrderDetailDrawerProps> = ({ orderId, onClose }) => {
  const {
    db,
    currentUser,
    getOrderDetailById,
    simulatePaymentAttempt,
    completeDeliveryCallback,
    requestRefund,
    pushToast,
  } = useDb();

  const [retryProviderId, setRetryProviderId] = useState<number>(1);
  const [refundReason, setRefundReason] = useState('Pengiriman gagal dari mitra gim');
  const [showRefundForm, setShowRefundForm] = useState(false);

  if (orderId === null) return null;
  const order = getOrderDetailById(orderId);
  if (!order) return null;

  const attempts = db.payments
    .filter((p) => p.id_order === order.id_order)
    .sort((a, b) => a.id_payment - b.id_payment);
  const providerMap = new Map(db.payment_providers.map((p) => [p.id_payment_provider, p]));
  const refunds = order.successful_payment_id
    ? db.refunds.filter((r) => r.id_payment === order.successful_payment_id)
    : [];

  const activeProviders = db.payment_providers.filter((p) => p.provider_status === 'active');

  const canRetryPayment =
    (currentUser.role === 'customer' || currentUser.role === 'management') &&
    order.id_customer === currentUser.id_user &&
    order.successful_payment_id === null &&
    ['pending_payment', 'expired'].includes(order.order_status);

  const canRequestRefund =
    (currentUser.role === 'customer' || currentUser.role === 'management') &&
    order.id_customer === currentUser.id_user &&
    order.successful_payment_id !== null &&
    order.delivery_status === 'failed' &&
    refunds.filter((r) => r.refund_status !== 'rejected').reduce((s, r) => s + r.refund_amount, 0) <
      (order.paid_amount ?? 0);

  const canAdminCallback =
    (currentUser.role === 'admin' || currentUser.role === 'management') &&
    order.delivery_status === 'processing';

  const handleRetry = (outcome: 'success' | 'failed') => {
    const res = simulatePaymentAttempt({
      orderId: order.id_order,
      providerId: retryProviderId,
      outcome,
      deliveryOutcome: 'success',
    });
    if (!res.ok) pushToast(res.error ?? 'Gagal memproses', 'error');
    else pushToast(outcome === 'success' ? 'Pembayaran berhasil & item terkirim' : 'Percobaan bayar gagal (simulasi)', outcome === 'success' ? 'success' : 'info');
  };

  const handleRefundSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!order.successful_payment_id || !order.paid_amount) return;
    const activeSum = refunds
      .filter((r) => r.refund_status !== 'rejected')
      .reduce((s, r) => s + r.refund_amount, 0);
    const remaining = order.paid_amount - activeSum;
    const res = requestRefund({
      paymentId: order.successful_payment_id,
      amount: remaining,
      reason: refundReason,
    });
    if (!res.ok) pushToast(res.error ?? 'Gagal mengajukan refund', 'error');
    else setShowRefundForm(false);
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-[70] flex justify-end bg-black/70 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#121218] border-l border-white/10 h-full flex flex-col shadow-2xl animate-drawer-in"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/8 flex items-center justify-between">
          <div>
            <p className="text-[11px] font-mono text-zinc-400">{order.order_code}</p>
            <h2 className="text-base font-bold text-white">{order.game_name}</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/6 transition-colors cursor-pointer"
            aria-label="Tutup detail"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* 3-Track Status Strip */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-[#191922] border border-white/6 p-3">
              <p className="text-[11px] text-zinc-500 mb-1.5">Pesanan</p>
              <StatusBadge status={order.order_status} context="order" />
            </div>
            <div className="rounded-xl bg-[#191922] border border-white/6 p-3">
              <p className="text-[11px] text-zinc-500 mb-1.5">Pembayaran</p>
              <StatusBadge status={order.latest_payment_status} context="payment" />
            </div>
            <div className="rounded-xl bg-[#191922] border border-white/6 p-3">
              <p className="text-[11px] text-zinc-500 mb-1.5">Pengiriman</p>
              <StatusBadge status={order.delivery_status} context="delivery" />
            </div>
          </div>

          {/* Snapshot Summary */}
          <div className="rounded-xl bg-[#191922] border border-white/6 p-4 space-y-2.5 text-[13px]">
            <div className="flex justify-between">
              <span className="text-zinc-400">Produk</span>
              <span className="font-medium text-white">
                {order.product_name_snapshot} × {order.quantity}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Akun Game</span>
              <span className="font-mono text-zinc-200">
                {order.game_user_id}
                {order.game_server_id ? ` (${order.game_server_id})` : ''}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Pelanggan</span>
              <span className="text-zinc-200">{order.customer_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Waktu</span>
              <span className="text-zinc-300 tabular-nums">{formatDateTime(order.order_created_at)}</span>
            </div>
            {order.voucher_code && (
              <div className="flex justify-between">
                <span className="text-zinc-400">Voucher</span>
                <span className="font-mono text-emerald-400">
                  {order.voucher_code} (-{formatIDR(order.discount_amount)})
                </span>
              </div>
            )}
            <div className="pt-2.5 border-t border-white/8 flex justify-between items-center">
              <span className="text-zinc-400 font-medium">Total</span>
              <span className="text-base font-bold text-[#FF6B00] tabular-nums">
                {formatIDR(order.total_amount)}
              </span>
            </div>
          </div>

          {/* Payment Attempts */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Riwayat Pembayaran ({attempts.length})
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#FF6B00]/12 text-[#FF6B00]">
                SIMULASI
              </span>
            </div>
            {attempts.length === 0 ? (
              <div className="rounded-xl bg-[#191922] border border-white/6 p-4 text-xs text-zinc-500">
                Belum ada percobaan pembayaran.
              </div>
            ) : (
              <div className="space-y-2">
                {attempts.map((p) => {
                  const prov = providerMap.get(p.id_payment_provider);
                  return (
                    <div
                      key={p.id_payment}
                      className="rounded-xl bg-[#191922] border border-white/6 px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {p.payment_status === 'success' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : p.payment_status === 'pending' ? (
                          <Clock className="w-4 h-4 text-amber-400 shrink-0" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="text-xs font-medium text-white truncate">
                            {prov?.provider_name ?? PAYMENT_METHOD_LABELS[p.payment_method]}
                          </p>
                          <p className="text-[11px] font-mono text-zinc-500 truncate">
                            {p.provider_reference} · {formatDateTime(p.created_at)}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={p.payment_status} context="payment" />
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Delivery Info */}
          {order.id_delivery && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
                Pengiriman Mitra
              </h3>
              <div className="rounded-xl bg-[#191922] border border-white/6 p-3.5 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-zinc-400">{order.partner_reference}</span>
                  <StatusBadge status={order.delivery_status} context="delivery" />
                </div>
                {order.delivery_result && <p className="text-zinc-300">{order.delivery_result}</p>}
              </div>
            </div>
          )}

          {/* Refunds */}
          {refunds.length > 0 && (
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-2.5">
                Refund ({refunds.length})
              </h3>
              <div className="space-y-2">
                {refunds.map((rf) => (
                  <div
                    key={rf.id_refund}
                    className="rounded-xl bg-[#191922] border border-white/6 p-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white tabular-nums">{formatIDR(rf.refund_amount)}</p>
                      <p className="text-zinc-400 mt-0.5">{rf.reason}</p>
                    </div>
                    <StatusBadge status={rf.refund_status} context="refund" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Contextual Actions */}
          {canRetryPayment && (
            <div className="rounded-xl bg-[#191922] border border-[#FF6B00]/25 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <CreditCard className="w-4 h-4 text-[#FF6B00]" />
                Lanjutkan Pembayaran Simulasi
              </div>
              <select
                value={retryProviderId}
                onChange={(e) => setRetryProviderId(Number(e.target.value))}
                className="w-full rounded-lg bg-[#121218] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
              >
                {activeProviders.map((p) => (
                  <option key={p.id_payment_provider} value={p.id_payment_provider}>
                    {p.provider_name}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <button
                  onClick={() => handleRetry('success')}
                  className="flex-1 py-2 px-3 rounded-lg bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  Bayar Sukses
                </button>
                <button
                  onClick={() => handleRetry('failed')}
                  className="py-2 px-3 rounded-lg bg-white/6 hover:bg-white/10 text-zinc-300 text-xs font-medium transition-colors cursor-pointer"
                >
                  Simulasi Gagal
                </button>
              </div>
            </div>
          )}

          {canRequestRefund && (
            <div className="rounded-xl bg-[#191922] border border-white/10 p-4">
              {!showRefundForm ? (
                <button
                  onClick={() => setShowRefundForm(true)}
                  className="w-full inline-flex items-center justify-center gap-2 py-2 px-3 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-xs font-semibold transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Ajukan Refund
                </button>
              ) : (
                <form onSubmit={handleRefundSubmit} className="space-y-3">
                  <label className="block text-xs font-medium text-zinc-300">Alasan Refund</label>
                  <input
                    value={refundReason}
                    onChange={(e) => setRefundReason(e.target.value)}
                    className="w-full rounded-lg bg-[#121218] border border-white/10 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
                  />
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2 rounded-lg bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-semibold cursor-pointer"
                    >
                      Kirim Pengajuan
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowRefundForm(false)}
                      className="py-2 px-3 rounded-lg bg-white/6 text-zinc-300 text-xs cursor-pointer"
                    >
                      Batal
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {canAdminCallback && (
            <div className="rounded-xl bg-[#191922] border border-sky-500/25 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-white">
                <RefreshCw className="w-4 h-4 text-sky-400" />
                Simulasi Callback Mitra
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => completeDeliveryCallback(order.id_order, 'success')}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  Kirim Sukses
                </button>
                <button
                  onClick={() => completeDeliveryCallback(order.id_order, 'failed')}
                  className="flex-1 py-2 px-3 rounded-lg bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                >
                  Tandai Gagal
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
