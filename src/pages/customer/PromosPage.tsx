import React, { useState } from 'react';
import { Copy, Check, TicketPercent, ChevronDown } from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { TopNav } from '../../components/TopNav';
import { StatusBadge } from '../../components/StatusBadge';
import { AmbientBackground } from '../../components/AmbientBackground';
import { FloatingChatWidget } from '../../components/FloatingChatWidget';
import { formatIDR, formatShortDate } from '../../utils/format';

export const PromosPage: React.FC = () => {
  const { db, pushToast } = useDb();
  const [copied, setCopied] = useState<string | null>(null);
  const [showPast, setShowPast] = useState(false);

  const activeVouchers = db.vouchers.filter((v) => v.voucher_status === 'active');
  const pastVouchers = db.vouchers.filter((v) => v.voucher_status !== 'active');

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(code);
    pushToast(`Kode ${code} disalin`);
    setTimeout(() => setCopied(null), 1600);
  };

  const renderVoucherCard = (v: (typeof db.vouchers)[number]) => {
    const promo = db.promotions.find((p) => p.id_promotion === v.id_promotion);
    const used = db.voucher_usages.filter((u) => u.id_voucher === v.id_voucher).length;

    return (
      <div
        key={v.id_voucher}
        className="rounded-2xl bg-[#121218] border border-white/8 p-5 flex flex-col justify-between gap-4"
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-[#FF6B00] bg-[#FF6B00]/12 px-2.5 py-1 rounded-lg">
              <TicketPercent className="w-3.5 h-3.5" />
              {v.voucher_code}
            </span>
            <StatusBadge status={v.voucher_status} />
          </div>

          <p className="text-base font-bold text-white">
            {v.discount_type === 'percentage'
              ? `Diskon ${v.discount_value}%`
              : `Potongan ${formatIDR(v.discount_value)}`}
          </p>

          <p className="text-xs text-zinc-400">
            {promo?.promotion_name ?? 'Voucher Umum'} · Min. {formatIDR(v.min_order_amount)}
          </p>
        </div>

        <div className="pt-3 border-t border-white/6 flex items-center justify-between text-xs">
          <span className="text-zinc-500 tabular-nums">
            Terpakai {used}
            {v.usage_limit ? `/${v.usage_limit}` : ''}
          </span>
          {v.voucher_status === 'active' ? (
            <button
              onClick={() => copyCode(v.voucher_code)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FF6B00] hover:bg-[#FF8224] text-white font-semibold transition-colors cursor-pointer"
            >
              {copied === v.voucher_code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              Salin
            </button>
          ) : (
            <span className="text-zinc-500">{formatShortDate(v.valid_until)}</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#141824] flex flex-col relative">
      <AmbientBackground />
      <TopNav />
      <main className="relative z-10 flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 space-y-6 animate-page-enter">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-white">Promo & Voucher</h1>
          <span className="text-xs text-zinc-400">{activeVouchers.length} aktif</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {activeVouchers.map(renderVoucherCard)}
        </div>

        <div className="pt-2">
          <button
            onClick={() => setShowPast((s) => !s)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white cursor-pointer"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${showPast ? 'rotate-180' : ''}`} />
            Riwayat Promo Sebelumnya ({pastVouchers.length})
          </button>

          {showPast && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-4 opacity-75">
              {pastVouchers.map(renderVoucherCard)}
            </div>
          )}
        </div>
      </main>
      <FloatingChatWidget />
    </div>
  );
};
