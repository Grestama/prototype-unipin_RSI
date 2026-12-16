import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Edit3, ArrowRight, Check, X } from 'lucide-react';
import { useDb } from '../store/dbStore';
import { TopNav } from '../components/TopNav';
import { BackOfficeLayout } from '../components/BackOfficeLayout';
import { StatusBadge } from '../components/StatusBadge';
import { AmbientBackground } from '../components/AmbientBackground';
import { CountUp } from '../components/CountUp';
import {
  formatDateTime,
  formatIDR,
  formatShortDate,
  getInitials,
  ROLE_LABELS,
} from '../utils/format';

export const ProfilePage: React.FC = () => {
  const { db, currentUser, getOrderDetails, updateProfile } = useDb();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(currentUser.full_name);
  const [phoneInput, setPhoneInput] = useState(currentUser.phone ?? '');

  const allOrders = useMemo(() => getOrderDetails('all'), [getOrderDetails]);

  const startEdit = () => {
    setNameInput(currentUser.full_name);
    setPhoneInput(currentUser.phone ?? '');
    setEditing(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile(nameInput, phoneInput);
    setEditing(false);
  };

  // Role-specific computed stats & activity
  const customerData = useMemo(() => {
    const mine = allOrders.filter((o) => o.id_customer === currentUser.id_user);
    const paid = mine.filter((o) => o.successful_payment_id !== null);
    const totalSpend = paid.reduce((s, o) => s + (o.paid_amount ?? 0), 0);
    const openTickets = db.support_tickets.filter(
      (t) => t.id_customer === currentUser.id_user && ['open', 'escalated', 'answered_by_ai'].includes(t.ticket_status)
    ).length;
    const vouchersUsed = db.voucher_usages.filter((u) => u.id_customer === currentUser.id_user);
    return { mine, paidCount: paid.length, totalSpend, openTickets, vouchersUsed };
  }, [allOrders, db.support_tickets, db.voucher_usages, currentUser.id_user]);

  const adminData = useMemo(() => {
    const activeProducts = db.products.filter((p) => p.product_status === 'active').length;
    const activeGames = db.games.filter((g) => g.game_status === 'active').length;
    const escalated = db.support_tickets.filter((t) => ['open', 'escalated'].includes(t.ticket_status)).length;
    const logs = db.activity_logs.filter((l) => l.id_actor === currentUser.id_user).slice(0, 8);
    return { activeProducts, activeGames, totalOrders: allOrders.length, escalated, logs };
  }, [db.products, db.games, db.support_tickets, db.activity_logs, allOrders.length, currentUser.id_user]);

  const financeData = useMemo(() => {
    const grossPaid = db.payments
      .filter((p) => p.payment_status === 'success')
      .reduce((s, p) => s + p.amount, 0);
    const waiting = db.refunds.filter((r) => ['requested', 'under_review'].includes(r.refund_status)).length;
    const processedList = db.refunds.filter((r) => r.refund_status === 'processed');
    const processedAmt = processedList.reduce((s, r) => s + r.refund_amount, 0);
    const reviewedByMe = db.refunds.filter((r) => r.reviewed_by === currentUser.id_user);
    return { grossPaid, waiting, processedCount: processedList.length, processedAmt, reviewedByMe };
  }, [db.payments, db.refunds, currentUser.id_user]);

  const mgmtData = useMemo(() => {
    const paid = allOrders.filter((o) => o.successful_payment_id !== null);
    const gross = paid.reduce((s, o) => s + (o.paid_amount ?? 0), 0);
    const refund = allOrders.reduce((s, o) => s + o.processed_refund_amount, 0);
    return { paidCount: paid.length, gross, refund, net: gross - refund };
  }, [allOrders]);

  const content = (
    <div className="space-y-6">
      {/* Identity Card */}
      <section className="rounded-2xl bg-[#121218] border border-white/8 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-[#FF6B00]/18 border border-[#FF6B00]/30 text-[#FF6B00] text-xl font-extrabold flex items-center justify-center shrink-0">
            {getInitials(currentUser.full_name)}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-white">{currentUser.full_name}</h2>
              <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[#FF6B00]/15 text-[#FF6B00] font-semibold">
                {ROLE_LABELS[currentUser.role]}
              </span>
              <StatusBadge status={currentUser.account_status} />
            </div>
            <p className="text-xs text-zinc-400">
              {currentUser.email} · {currentUser.phone ?? '—'} · Bergabung {formatShortDate(currentUser.created_at)}
            </p>
          </div>
        </div>

        <button
          onClick={startEdit}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#191922] hover:bg-white/10 border border-white/10 text-xs font-semibold text-white transition-colors self-start sm:self-center cursor-pointer"
        >
          <Edit3 className="w-3.5 h-3.5" />
          Edit Profil
        </button>
      </section>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-2xl bg-[#121218] border border-[#FF6B00]/35 p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
        >
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Nama Lengkap</label>
            <input
              required
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Nomor Telepon</label>
            <input
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              className="w-full h-9 px-3 rounded-xl bg-[#191922] border border-white/10 text-xs text-white focus:outline-none focus:border-[#FF6B00]"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              Simpan
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="h-9 px-3 rounded-xl bg-[#191922] text-zinc-300 text-xs cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </form>
      )}

      {/* Role-Adaptive KPIs & Activity */}
      {currentUser.role === 'customer' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCard label="Total Pesanan" value={String(customerData.mine.length)} />
            <StatCard label="Pembayaran Lunas" value={String(customerData.paidCount)} />
            <StatCard label="Total Belanja" value={formatIDR(customerData.totalSpend)} accent />
            <StatCard label="Tiket Aktif" value={String(customerData.openTickets)} />
          </div>

          <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Transaksi Terbaru</h3>
              <button
                onClick={() => navigate('/orders')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
              >
                Lihat Semua
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-white/6">
              {customerData.mine.slice(0, 6).map((o) => (
                <div key={o.id_order} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-white">{o.product_name_snapshot}</p>
                    <p className="text-[11px] font-mono text-zinc-500">
                      {o.order_code} · {formatDateTime(o.order_created_at)}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-zinc-200 tabular-nums">{formatIDR(o.total_amount)}</span>
                    <StatusBadge status={o.order_status} context="order" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {currentUser.role === 'admin' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCard label="Produk Aktif" value={`${adminData.activeProducts} / ${db.products.length}`} />
            <StatCard label="Game Aktif" value={String(adminData.activeGames)} />
            <StatCard label="Total Pesanan" value={String(adminData.totalOrders)} />
            <StatCard label="Tiket Perlu Aksi" value={String(adminData.escalated)} accent />
          </div>

          <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Aktivitas Admin Terbaru</h3>
              <button
                onClick={() => navigate('/admin')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
              >
                Buka Dashboard
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-white/6">
              {adminData.logs.map((l) => (
                <div key={l.id_log} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-white">{l.action_name}</span>
                    <span className="text-zinc-500 ml-2">
                      {l.entity_name} #{l.entity_id}
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-500 tabular-nums">{formatDateTime(l.created_at)}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {currentUser.role === 'finance' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCard label="Gross Paid" value={formatIDR(financeData.grossPaid)} />
            <StatCard label="Antrean Refund" value={String(financeData.waiting)} accent />
            <StatCard label="Refund Selesai" value={String(financeData.processedCount)} />
            <StatCard label="Total Refund" value={formatIDR(financeData.processedAmt)} />
          </div>

          <div className="rounded-2xl bg-[#121218] border border-white/8 overflow-hidden">
            <div className="px-5 py-3.5 border-b border-white/8 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Refund Ditinjau</h3>
              <button
                onClick={() => navigate('/finance/refunds')}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#FF6B00] hover:underline cursor-pointer"
              >
                Kelola Refund
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="divide-y divide-white/6">
              {financeData.reviewedByMe.slice(0, 6).map((rf) => (
                <div key={rf.id_refund} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-white tabular-nums">
                      Refund #{rf.id_refund} · {formatIDR(rf.refund_amount)}
                    </p>
                    <p className="text-[11px] text-zinc-500 line-clamp-1">{rf.reason}</p>
                  </div>
                  <StatusBadge status={rf.refund_status} context="refund" />
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {currentUser.role === 'management' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <StatCard label="Paid Orders" value={String(mgmtData.paidCount)} />
            <StatCard label="Gross Paid" value={formatIDR(mgmtData.gross)} />
            <StatCard label="Processed Refund" value={formatIDR(mgmtData.refund)} />
            <StatCard label="Net Revenue" value={formatIDR(mgmtData.net)} accent />
          </div>

          <div className="rounded-2xl bg-[#121218] border border-white/8 p-5 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">Executive Dashboard (Read-Only)</h3>
              <p className="text-xs text-zinc-400 mt-0.5">Pantau tren pendapatan, performa game, dan integritas data.</p>
            </div>
            <button
              onClick={() => navigate('/management')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-bold cursor-pointer"
            >
              Lihat Dashboard
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </>
      )}
    </div>
  );

  if (currentUser.role === 'customer') {
    return (
      <div className="min-h-screen bg-[#141824] flex flex-col relative">
        <AmbientBackground />
        <TopNav />
        <main className="relative z-10 flex-1 max-w-[1100px] w-full mx-auto px-4 sm:px-6 py-8 animate-page-enter">{content}</main>
      </div>
    );
  }

  return <BackOfficeLayout title="Profil Saya">{content}</BackOfficeLayout>;
};

const StatCard: React.FC<{ label: string; value: string; accent?: boolean }> = ({
  label,
  value,
  accent,
}) => {
  const isPureInt = /^\d+$/.test(value.trim());
  const isCurrency = value.startsWith('Rp');
  const numeric = isPureInt
    ? Number(value)
    : isCurrency
      ? Number(value.replace(/[^\d]/g, ''))
      : null;

  return (
    <div className="rounded-2xl bg-[#121218] border border-white/8 hover:border-white/15 transition-colors p-4">
      <p className="text-xs text-zinc-400">{label}</p>
      <p className={`text-xl font-extrabold mt-1.5 tabular-nums ${accent ? 'text-[#FF6B00]' : 'text-white'}`}>
        {numeric !== null ? (
          <CountUp value={numeric} format={isCurrency ? formatIDR : (n) => String(Math.round(n))} />
        ) : (
          value
        )}
      </p>
    </div>
  );
};
