import React, { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  Tag,
  Sparkles,
  ShieldCheck,
  Minus,
  Plus,
  X,
  Check,
  Copy,
  ChevronDown,
  QrCode,
  Wallet,
  Landmark,
  CreditCard,
  Store,
  Zap,
  Headphones,
} from 'lucide-react';
import { useDb } from '../../store/dbStore';
import { TopNav } from '../../components/TopNav';
import { GameArtwork, GAME_META } from '../../components/GameArtwork';
import { ItemIcon } from '../../components/ItemIcon';
import { AmbientBackground } from '../../components/AmbientBackground';
import { FloatingChatWidget } from '../../components/FloatingChatWidget';
import { formatIDR, PAYMENT_METHOD_LABELS } from '../../utils/format';
import { PaymentProviderType } from '../../types/db';

const METHOD_GROUPS: { type: PaymentProviderType; label: string; icon: React.ReactNode }[] = [
  { type: 'qris', label: 'QRIS', icon: <QrCode className="w-4 h-4 text-[#FF6B00]" /> },
  { type: 'ewallet', label: 'E-Wallet', icon: <Wallet className="w-4 h-4 text-[#FFB800]" /> },
  { type: 'virtual_account', label: 'Virtual Account', icon: <Landmark className="w-4 h-4 text-emerald-400" /> },
  { type: 'card', label: 'Kartu Kredit / Debit', icon: <CreditCard className="w-4 h-4 text-zinc-300" /> },
  { type: 'retail', label: 'Gerai Retail', icon: <Store className="w-4 h-4 text-amber-400" /> },
];

export const TopUpPage: React.FC = () => {
  const { gameId } = useParams<{ gameId: string }>();
  const navigate = useNavigate();
  const { db, currentUser, validateVoucher, createOrder, simulatePaymentAttempt, pushToast } = useDb();

  const game = db.games.find((g) => g.id_game === Number(gameId));
  const partner = game ? db.game_partners.find((p) => p.id_partner === game.id_partner) : undefined;
  const products = useMemo(
    () =>
      db.products
        .filter((p) => p.id_game === Number(gameId) && p.product_status === 'active')
        .sort((a, b) => a.price - b.price),
    [db.products, gameId]
  );

  const activeProviders = useMemo(
    () => db.payment_providers.filter((p) => p.provider_status === 'active'),
    [db.payment_providers]
  );
  const activeVouchers = useMemo(
    () => db.vouchers.filter((v) => v.voucher_status === 'active'),
    [db.vouchers]
  );

  const [selectedProductId, setSelectedProductId] = useState<number>(products[0]?.id_product ?? 0);
  const [userIdInput, setUserIdInput] = useState('');
  const [serverIdInput, setServerIdInput] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [providerId, setProviderId] = useState<number>(activeProviders[0]?.id_payment_provider ?? 1);
  const [openGroup, setOpenGroup] = useState<PaymentProviderType>('qris');
  const [voucherCode, setVoucherCode] = useState('');
  const [appliedVoucher, setAppliedVoucher] = useState<string>('');
  const [simModalOrderId, setSimModalOrderId] = useState<number | null>(null);
  const [simResult, setSimResult] = useState<{
    status: 'success' | 'failed' | 'expired';
    delivery?: 'success' | 'processing' | 'failed';
    orderCode: string;
    deliveryCode?: string;
  } | null>(null);

  const selectedProduct = products.find((p) => p.id_product === selectedProductId) ?? products[0];

  if (!game || !selectedProduct) {
    return (
      <div className="min-h-screen bg-[#0B0D12] relative">
        <AmbientBackground />
        <TopNav />
        <div className="relative z-10 max-w-lg mx-auto py-20 text-center space-y-4">
          <p className="text-zinc-400 text-sm">Produk tidak ditemukan.</p>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 rounded-lg bg-[#FF6B00] text-white text-xs font-bold cursor-pointer"
          >
            Kembali ke Beranda
          </button>
        </div>
      </div>
    );
  }

  const meta = GAME_META[game.id_game];
  const cat = game.category;
  const accountLabel =
    cat === 'Pulsa' || cat === 'Kuota' || cat === 'E-Wallet'
      ? 'Nomor HP *'
      : cat === 'Listrik'
        ? 'ID Pelanggan / No. Meter PLN *'
        : cat === 'Tagihan'
          ? 'No. VA / ID Pelanggan Tagihan *'
          : cat === 'Voucher' || cat === 'Platform'
            ? 'Email / ID Penerima *'
            : 'User ID *';

  const accountPlaceholder =
    cat === 'Pulsa' || cat === 'Kuota' || cat === 'E-Wallet'
      ? 'Contoh: 081234567890'
      : cat === 'Listrik'
        ? 'Contoh: 530012345678'
        : cat === 'Tagihan'
          ? 'Contoh: 0001234567890'
          : cat === 'Voucher' || cat === 'Platform'
            ? 'Contoh: email@domain.test'
            : 'Contoh: 123456789';

  const fillDemoAccount = () => {
    if (cat === 'Pulsa' || cat === 'Kuota' || cat === 'E-Wallet') {
      setUserIdInput('081234567890');
    } else if (cat === 'Listrik') {
      setUserIdInput('530012345678');
    } else if (cat === 'Tagihan') {
      setUserIdInput('0001234567890');
    } else if (cat === 'Voucher' || cat === 'Platform') {
      setUserIdInput(currentUser.email);
    } else {
      setUserIdInput(`PLY01${String(game.id_game).padStart(2, '0')}8899`);
      if (selectedProduct.requires_server_id) {
        setServerIdInput(game.id_game === 1 ? 'SVR-1102' : 'ASIA-01');
      }
    }
  };

  const subtotal = selectedProduct.price * quantity;
  const voucherEval = appliedVoucher ? validateVoucher(appliedVoucher, subtotal, currentUser.id_user) : null;
  const discount = voucherEval?.valid ? voucherEval.discountAmount : 0;
  const total = subtotal - discount;

  const handleApplyVoucher = (codeToApply?: string) => {
    const code = (codeToApply ?? voucherCode).trim().toUpperCase();
    if (!code) {
      setAppliedVoucher('');
      return;
    }
    if (code === appliedVoucher) return;
    const res = validateVoucher(code, subtotal, currentUser.id_user);
    if (!res.valid) {
      pushToast(res.message, 'error');
      setAppliedVoucher('');
    } else {
      setVoucherCode(code);
      setAppliedVoucher(code);
      pushToast(`Voucher ${code} aktif (-${formatIDR(res.discountAmount)})`);
    }
  };

  const handleCheckout = () => {
    if (currentUser.role !== 'customer' && currentUser.role !== 'management') {
      pushToast('Gunakan peran Pelanggan atau Manajemen untuk membuat pesanan', 'error');
      return;
    }
    const res = createOrder({
      productId: selectedProduct.id_product,
      gameUserId: userIdInput,
      gameServerId: selectedProduct.requires_server_id ? serverIdInput : null,
      quantity,
      voucherCode: appliedVoucher || undefined,
    });
    if (!res.ok || !res.order) {
      pushToast(res.error ?? 'Gagal membuat pesanan', 'error');
      return;
    }
    setSimModalOrderId(res.order.id_order);
    setSimResult(null);
  };

  const runSimulation = (
    outcome: 'success' | 'failed' | 'expired',
    deliveryOutcome?: 'success' | 'processing' | 'failed'
  ) => {
    if (!simModalOrderId) return;
    const order = db.orders.find((o) => o.id_order === simModalOrderId);
    const res = simulatePaymentAttempt({
      orderId: simModalOrderId,
      providerId,
      outcome,
      deliveryOutcome,
    });
    if (!res.ok) {
      pushToast(res.error ?? 'Simulasi gagal', 'error');
      return;
    }
    setSimResult({
      status: outcome,
      delivery: outcome === 'success' ? deliveryOutcome ?? 'success' : undefined,
      orderCode: order?.order_code ?? '',
      deliveryCode: res.deliveryCode,
    });
  };

  const copyDeliveryCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    pushToast('Kode disalin');
  };

  const selectedProvider = activeProviders.find((p) => p.id_payment_provider === providerId);
  const step1Done =
    userIdInput.trim().length > 0 &&
    (!selectedProduct.requires_server_id || serverIdInput.trim().length > 0);
  const step2Done = Boolean(selectedProduct);
  const step3Done = Boolean(selectedProvider);

  return (
    <div className="min-h-screen bg-[#0B0D12] flex flex-col relative">
      <AmbientBackground />
      <TopNav />

      <main className="relative z-10 flex-1 max-w-[1100px] w-full mx-auto px-4 sm:px-6 pt-5 pb-28 space-y-5 animate-page-enter">
        <button
          onClick={() => navigate('/')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#14171F] hover:bg-[#FF6B00] border border-[#2A3040] hover:border-[#FF6B00] text-xs font-bold text-zinc-200 hover:text-white transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Katalog
        </button>

        {/* Asymmetric 2-Column Esports Checkout (Lapakgaming / Ourastore / Codashop Style) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Sticky Spotlight Column */}
          <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
            <div className="rounded-2xl bg-[#14171F] border border-[#262B38] overflow-hidden shadow-xl shadow-black/35">
              <div className="p-5 flex items-center gap-4 border-b border-[#222633]">
                <GameArtwork
                  idGame={game.id_game}
                  gameName={game.game_name}
                  className="w-20 h-20 rounded-xl border border-[#2F3547] shrink-0 shadow-lg"
                />
                <div className="min-w-0 space-y-1">
                  <span className="inline-block text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FF6B00] text-white">
                    {game.category}
                  </span>
                  <h1 className="text-lg font-extrabold text-white leading-tight truncate">
                    {game.game_name}
                  </h1>
                  <p className="text-xs text-zinc-400 truncate">
                    {meta?.publisher ?? partner?.partner_name}
                  </p>
                </div>
              </div>

              {/* Trust Badges */}
              <div className="p-4 grid grid-cols-1 gap-2 text-xs border-b border-[#222633]">
                <div className="flex items-center gap-2.5 text-zinc-200">
                  <Zap className="w-4 h-4 text-[#FFB800] shrink-0" />
                  <span>Proses Kilat 1–3 Detik</span>
                </div>
                <div className="flex items-center gap-2.5 text-zinc-200">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>100% Legal &amp; Terverifikasi</span>
                </div>
                <div className="flex items-center gap-2.5 text-zinc-200">
                  <Headphones className="w-4 h-4 text-[#FF6B00] shrink-0" />
                  <span>Layanan Bantuan 24/7</span>
                </div>
              </div>

              {/* Quick Instructions */}
              <div className="p-4 bg-[#11131A] space-y-1.5 text-[11px] text-zinc-400">
                <p className="font-bold text-zinc-200 uppercase tracking-wider text-[10px] mb-1">
                  Cara Top-Up
                </p>
                <p>1. Masukkan data tujuan dengan benar.</p>
                <p>2. Pilih nominal &amp; metode pembayaran.</p>
                <p>3. Selesaikan transaksi, item masuk otomatis.</p>
              </div>
            </div>
          </aside>

          {/* Right Form Funnel Column */}
          <div className="lg:col-span-8 space-y-4">
            {/* Step 1: Data Tujuan */}
            <section className="rounded-2xl bg-[#14171F] border border-[#262B38] overflow-hidden">
              <div className="px-5 py-3.5 bg-[#1B1F2A] border-b border-[#262B38] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {step1Done ? (
                    <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center animate-check-pop">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="w-7 h-7 rounded-lg bg-[#FF6B00] text-white text-xs font-extrabold flex items-center justify-center">
                      1
                    </span>
                  )}
                  <h2 className="text-sm font-extrabold text-white">Masukkan Data Tujuan</h2>
                </div>
                <button
                  type="button"
                  onClick={fillDemoAccount}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#14171F] hover:bg-[#FF6B00] border border-[#2F3547] hover:border-[#FF6B00] text-[11px] font-bold text-[#FFB800] hover:text-white transition-colors cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  Isi ID Demo
                </button>
              </div>

              <div
                className={`p-5 grid gap-3.5 ${
                  selectedProduct.requires_server_id ? 'sm:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                <div>
                  <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                    {accountLabel}
                  </label>
                  <input
                    value={userIdInput}
                    onChange={(e) => setUserIdInput(e.target.value)}
                    placeholder={accountPlaceholder}
                    className="w-full h-10 px-3.5 rounded-lg bg-[#0B0D12] border border-[#2F3547] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF6B00] transition-colors"
                  />
                </div>
                {selectedProduct.requires_server_id && (
                  <div>
                    <label className="block text-xs font-semibold text-zinc-300 mb-1.5">
                      Server ID *
                    </label>
                    <input
                      value={serverIdInput}
                      onChange={(e) => setServerIdInput(e.target.value)}
                      placeholder="Contoh: 2104"
                      className="w-full h-10 px-3.5 rounded-lg bg-[#0B0D12] border border-[#2F3547] text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF6B00] transition-colors"
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Step 2: Pilih Nominal */}
            <section className="rounded-2xl bg-[#14171F] border border-[#262B38] overflow-hidden">
              <div className="px-5 py-3.5 bg-[#1B1F2A] border-b border-[#262B38] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {step2Done ? (
                    <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center animate-check-pop">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="w-7 h-7 rounded-lg bg-[#FF6B00] text-white text-xs font-extrabold flex items-center justify-center">
                      2
                    </span>
                  )}
                  <h2 className="text-sm font-extrabold text-white">Pilih Nominal</h2>
                </div>

                <div className="flex items-center gap-2 bg-[#14171F] border border-[#2F3547] rounded-lg px-2 py-1">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                    aria-label="Kurangi"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="text-xs font-extrabold text-white w-5 text-center tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(5, q + 1))}
                    className="p-1 text-zinc-400 hover:text-white cursor-pointer"
                    aria-label="Tambah"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="p-5 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {products.map((prod, idx) => {
                  const selected = prod.id_product === selectedProduct.id_product;
                  const tier = (idx === 0 ? 0 : idx === products.length - 1 ? 2 : 1) as 0 | 1 | 2;
                  const badge =
                    idx === 1 && products.length >= 3
                      ? 'Hot'
                      : idx === products.length - 1 && products.length >= 3
                        ? 'Promo'
                        : null;

                  return (
                    <button
                      key={prod.id_product}
                      type="button"
                      onClick={() => setSelectedProductId(prod.id_product)}
                      className={`group relative p-3.5 rounded-xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                        selected
                          ? 'bg-[#221A14] border-[#FF6B00] shadow-md shadow-[#FF6B00]/15'
                          : 'bg-[#181C26] border-[#2A3040] hover:border-[#FF6B00]/70'
                      }`}
                    >
                      {selected && (
                        <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-[#FF6B00] flex items-center justify-center">
                          <Check className="w-2.5 h-2.5 text-white stroke-[3]" />
                        </span>
                      )}

                      <ItemIcon
                        nominalUnit={prod.nominal_unit}
                        idGame={game.id_game}
                        category={game.category}
                        tier={tier}
                        className="w-10 h-10 shrink-0"
                      />

                      <div className="min-w-0 flex-1 pr-4">
                        <p className="text-xs font-bold text-white leading-snug line-clamp-2">
                          {prod.product_name}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                          <p className="text-sm font-extrabold text-[#FFB800] tabular-nums">
                            {formatIDR(prod.price)}
                          </p>
                          {badge && (
                            <span
                              className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                badge === 'Promo' ? 'bg-rose-600 text-white' : 'bg-[#FF6B00] text-white'
                              }`}
                            >
                              {badge}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 3: Payment Accordion per Category */}
            <section className="rounded-2xl bg-[#14171F] border border-[#262B38] overflow-hidden">
              <div className="px-5 py-3.5 bg-[#1B1F2A] border-b border-[#262B38] flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {step3Done ? (
                    <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white text-xs font-extrabold flex items-center justify-center animate-check-pop">
                      <Check className="w-4 h-4 stroke-[3]" />
                    </span>
                  ) : (
                    <span className="w-7 h-7 rounded-lg bg-[#FF6B00] text-white text-xs font-extrabold flex items-center justify-center">
                      3
                    </span>
                  )}
                  <h2 className="text-sm font-extrabold text-white">Pilih Pembayaran</h2>
                </div>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#14171F] border border-[#2F3547] text-zinc-400">
                  Simulasi
                </span>
              </div>

              <div className="p-5 space-y-4">
                <div className="space-y-2.5">
                  {METHOD_GROUPS.map((grp) => {
                    const groupProviders = activeProviders.filter(
                      (p) => p.provider_type === grp.type
                    );
                    if (groupProviders.length === 0) return null;
                    const isOpen = openGroup === grp.type;
                    const hasSelected = groupProviders.some(
                      (p) => p.id_payment_provider === providerId
                    );

                    return (
                      <div
                        key={grp.type}
                        className={`rounded-xl border transition-colors overflow-hidden ${
                          hasSelected
                            ? 'border-[#FF6B00] bg-[#181C26]'
                            : 'border-[#2A3040] bg-[#181C26]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setOpenGroup(grp.type)}
                          className="w-full px-4 py-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-[#1E2330]"
                        >
                          <div className="flex items-center gap-2.5">
                            {grp.icon}
                            <span className="text-xs font-bold text-white">{grp.label}</span>
                            {hasSelected && (
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FF6B00] text-white">
                                Terpilih
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-xs font-extrabold text-[#FFB800] tabular-nums">
                              {formatIDR(total)}
                            </span>
                            <ChevronDown
                              className={`w-4 h-4 text-zinc-400 transition-transform ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </div>
                        </button>

                        {isOpen && (
                          <div className="px-4 pb-3.5 pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 border-t border-[#262B38] bg-[#12151D]">
                            {groupProviders.map((prov) => {
                              const active = prov.id_payment_provider === providerId;
                              return (
                                <button
                                  key={prov.id_payment_provider}
                                  type="button"
                                  onClick={() => setProviderId(prov.id_payment_provider)}
                                  className={`px-3.5 py-2.5 rounded-lg border flex items-center justify-between transition-colors cursor-pointer ${
                                    active
                                      ? 'bg-[#221A14] border-[#FF6B00] text-white'
                                      : 'bg-[#181C26] border-[#2A3040] hover:border-[#FF6B00]/60 text-zinc-200'
                                  }`}
                                >
                                  <span className="text-xs font-bold">{prov.provider_name}</span>
                                  <span className="text-xs font-extrabold text-[#FFB800] tabular-nums">
                                    {formatIDR(total)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Voucher Input */}
                <div className="pt-3 border-t border-[#262B38] space-y-2.5">
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="w-3.5 h-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        value={voucherCode}
                        onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                        placeholder="Kode voucher (opsional)"
                        className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#0B0D12] border border-[#2F3547] text-xs text-white placeholder:text-zinc-600 focus:outline-none focus:border-[#FF6B00]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApplyVoucher()}
                      className="px-4 h-9 rounded-lg bg-[#FF6B00] hover:bg-[#FF8224] text-xs font-bold text-white transition-colors cursor-pointer"
                    >
                      Pakai
                    </button>
                  </div>

                  {activeVouchers.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {activeVouchers.map((v) => (
                        <button
                          key={v.id_voucher}
                          type="button"
                          onClick={() => handleApplyVoucher(v.voucher_code)}
                          className={`text-[11px] font-bold px-2.5 py-1 rounded-lg border transition-colors cursor-pointer ${
                            appliedVoucher === v.voucher_code
                              ? 'bg-emerald-600 border-emerald-400 text-white'
                              : 'bg-[#181C26] border-[#2A3040] text-zinc-300 hover:border-[#FF6B00] hover:text-white'
                          }`}
                        >
                          {v.voucher_code}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>

      {/* Sticky Bottom Checkout Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-[#101218] border-t border-[#262B38] shadow-[0_-10px_30px_rgba(0,0,0,0.55)]">
        <div className="max-w-[1100px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <ItemIcon
              nominalUnit={selectedProduct.nominal_unit}
              idGame={game.id_game}
              category={game.category}
              className="w-9 h-9 shrink-0 hidden sm:block"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {selectedProduct.product_name} × {quantity}
              </p>
              <p className="text-[11px] text-zinc-400 truncate">
                {selectedProvider?.provider_name ?? PAYMENT_METHOD_LABELS[openGroup]}
                {discount > 0 && (
                  <span className="text-emerald-400 font-semibold ml-2">(-{formatIDR(discount)})</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4 shrink-0">
            <div key={total} className="text-right animate-check-pop">
              <p className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold">Total</p>
              <p className="text-base sm:text-lg font-extrabold text-[#FFB800] tabular-nums">
                {formatIDR(total)}
              </p>
            </div>
            <button
              onClick={handleCheckout}
              className="px-5 sm:px-6 py-2.5 rounded-lg bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-[#FF6B00]/25 transition-colors cursor-pointer"
            >
              Beli Sekarang
            </button>
          </div>
        </div>
      </div>

      <FloatingChatWidget aboveBottomBar />

      {/* Interactive Payment Simulation Modal */}
      {simModalOrderId !== null && (
        <div
          onClick={() => setSimModalOrderId(null)}
          className="fixed inset-0 z-[70] bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-[#14171F] border border-[#2F3547] p-6 space-y-5 shadow-2xl animate-modal-pop"
          >
            {!simResult ? (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-white">Simulasi Pembayaran</h3>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FF6B00] text-white">
                      DEMO
                    </span>
                  </div>
                  <button
                    onClick={() => setSimModalOrderId(null)}
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/6 transition-colors cursor-pointer"
                    aria-label="Tutup simulasi"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="rounded-xl bg-[#0B0D12] border border-[#262B38] p-4 flex justify-between items-center">
                  <span className="text-xs text-zinc-400">Tagihan</span>
                  <span className="text-lg font-extrabold text-[#FFB800] tabular-nums">
                    {formatIDR(total)}
                  </span>
                </div>

                <div className="space-y-2">
                  <button
                    onClick={() => runSimulation('success', 'success')}
                    className="w-full py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    Bayar Sukses + Kirim Instan
                  </button>
                  <button
                    onClick={() => runSimulation('success', 'processing')}
                    className="w-full py-2.5 px-4 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Bayar Sukses + Kirim Antre (Processing)
                  </button>
                  <button
                    onClick={() => runSimulation('success', 'failed')}
                    className="w-full py-2.5 px-4 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Bayar Sukses + Kirim Gagal (Uji Refund)
                  </button>
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      onClick={() => runSimulation('failed')}
                      className="py-2 rounded-lg bg-[#1B1F2A] hover:bg-[#232836] border border-[#2F3547] text-zinc-200 text-xs font-semibold cursor-pointer"
                    >
                      Bayar Gagal
                    </button>
                    <button
                      onClick={() => runSimulation('expired')}
                      className="py-2 rounded-lg bg-[#1B1F2A] hover:bg-[#232836] border border-[#2F3547] text-zinc-200 text-xs font-semibold cursor-pointer"
                    >
                      Kedaluwarsa
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <div className="text-center space-y-4">
                {simResult.status === 'success' ? (
                  <div className="relative w-14 h-14 mx-auto flex items-center justify-center">
                    {simResult.delivery === 'success' &&
                      [0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
                        <span
                          key={deg}
                          style={{ '--deg': `${deg}deg` } as React.CSSProperties}
                          className={`absolute w-1.5 h-1.5 rounded-full animate-spark ${
                            idx % 2 === 0 ? 'bg-[#FF6B00]' : 'bg-emerald-400'
                          }`}
                        />
                      ))}
                    <CheckCircle2 className="w-11 h-11 text-emerald-400 animate-check-pop relative z-10" />
                  </div>
                ) : simResult.status === 'expired' ? (
                  <Clock className="w-11 h-11 text-zinc-400 mx-auto" />
                ) : (
                  <XCircle className="w-11 h-11 text-rose-400 mx-auto" />
                )}
                <div>
                  <p className="text-xs font-bold text-zinc-400">{simResult.orderCode}</p>
                  <h3 className="text-lg font-extrabold text-white mt-1">
                    {simResult.status === 'success'
                      ? simResult.delivery === 'success'
                        ? 'Top-Up Selesai'
                        : simResult.delivery === 'processing'
                          ? 'Pembayaran Sukses · Menunggu Kirim'
                          : 'Pembayaran Sukses · Pengiriman Gagal'
                      : simResult.status === 'expired'
                        ? 'Pembayaran Kedaluwarsa'
                        : 'Pembayaran Gagal'}
                  </h3>
                </div>

                {simResult.deliveryCode && (
                  <div className="rounded-xl bg-[#0B0D12] border border-emerald-500/40 p-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-emerald-300 truncate">
                      {simResult.deliveryCode}
                    </span>
                    <button
                      onClick={() => copyDeliveryCode(simResult.deliveryCode!)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1B1F2A] hover:bg-[#FF6B00] text-[11px] font-bold text-white shrink-0 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      Salin
                    </button>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => {
                      setSimModalOrderId(null);
                      navigate('/orders');
                    }}
                    className="flex-1 py-2.5 rounded-lg bg-[#FF6B00] hover:bg-[#FF8224] text-white text-xs font-extrabold cursor-pointer"
                  >
                    Lihat Pesanan
                  </button>
                  <button
                    onClick={() => setSimModalOrderId(null)}
                    className="px-4 py-2.5 rounded-lg bg-[#1B1F2A] border border-[#2F3547] text-zinc-300 text-xs font-semibold cursor-pointer"
                  >
                    Tutup
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
