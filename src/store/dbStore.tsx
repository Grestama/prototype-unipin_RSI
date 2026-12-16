import React, { createContext, useContext, useState, useMemo, useCallback, useEffect } from 'react';
import rawSeed from '../data/seedData.json';
import { EXTRA_GAMES, EXTRA_PARTNERS, EXTRA_PRODUCTS } from '../data/digitalExtensions';
import {
  ActivityLog,
  ActiveStatus,
  DatabaseState,
  DatePreset,
  DeliveryStatus,
  Game,
  GamePartner,
  MediaAsset,
  MonthlySummaryRow,
  Order,
  OrderDetailView,
  Payment,
  PaymentStatus,
  Product,
  Promotion,
  Refund,
  RefundStatus,
  SupportTicket,
  User,
  UserRole,
  Voucher,
} from '../types/db';
import { nowSqlTimestamp } from '../utils/format';

const STORAGE_KEY = 'unipin_demo_db_v2';
const USER_STORAGE_KEY = 'unipin_demo_active_user_v1';

export const DEMO_PERSONAS: Record<UserRole, { id_user: number; label: string; route: string }> = {
  customer: { id_user: 1, label: 'Pelanggan', route: '/' },
  admin: { id_user: 56, label: 'Admin', route: '/admin/orders' },
  finance: { id_user: 58, label: 'Finance', route: '/finance' },
  management: { id_user: 60, label: 'Manajemen', route: '/management' },
};

export interface ToastItem {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface VoucherValidationResult {
  valid: boolean;
  message: string;
  voucher?: Voucher;
  discountAmount: number;
}

export interface IntegrityCheckResult {
  code: string;
  label: string;
  violations: number;
  passed: boolean;
}

interface DbContextValue {
  db: DatabaseState;
  currentUser: User;
  datePreset: DatePreset;
  setDatePreset: (preset: DatePreset) => void;
  switchRole: (role: UserRole) => string;
  switchUserById: (idUser: number) => void;
  resetDemoData: () => void;
  toasts: ToastItem[];
  pushToast: (message: string, type?: ToastItem['type']) => void;
  dismissToast: (id: number) => void;

  // View & Analytics Selectors
  getOrderDetails: (preset?: DatePreset) => OrderDetailView[];
  getOrderDetailById: (idOrder: number) => OrderDetailView | undefined;
  getMonthlySummary: () => MonthlySummaryRow[];
  getIntegrityChecks: () => IntegrityCheckResult[];
  matchesDatePreset: (dateStr: string, preset?: DatePreset) => boolean;

  // Customer & Shared Actions
  updateProfile: (fullName: string, phone: string) => void;
  validateVoucher: (code: string, subtotal: number, customerId?: number) => VoucherValidationResult;
  createOrder: (input: {
    productId: number;
    gameUserId: string;
    gameServerId: string | null;
    quantity: number;
    voucherCode?: string;
  }) => { ok: boolean; error?: string; order?: Order };
  simulatePaymentAttempt: (input: {
    orderId: number;
    providerId: number;
    outcome: 'success' | 'failed' | 'expired';
    deliveryOutcome?: 'success' | 'processing' | 'failed';
  }) => { ok: boolean; error?: string; payment?: Payment; deliveryCode?: string; deliveryResult?: string };
  createSupportTicket: (input: {
    orderId: number | null;
    subject: string;
    question: string;
  }) => { ok: boolean; ticket?: SupportTicket };
  escalateTicket: (ticketId: number) => void;
  requestRefund: (input: {
    paymentId: number;
    amount: number;
    reason: string;
  }) => { ok: boolean; error?: string };

  // Admin Operator CRUD Actions
  adminCreateOrder: (input: {
    customerId: number;
    productId: number;
    gameUserId: string;
    gameServerId: string | null;
    quantity: number;
  }) => { ok: boolean; error?: string; order?: Order };
  adminUpdateOrderStatus: (orderId: number, status: 'cancelled' | 'expired') => { ok: boolean; error?: string };
  deleteOrder: (orderId: number) => { ok: boolean; error?: string };
  completeDeliveryCallback: (orderId: number, outcome: 'success' | 'failed') => void;
  adminReplyTicket: (ticketId: number, responseText: string, resolve: boolean) => void;
  adminUpdateTicketStatus: (ticketId: number, status: SupportTicket['ticket_status']) => void;
  deleteSupportTicket: (ticketId: number) => void;
  upsertProduct: (payload: Omit<Product, 'id_product'> & { id_product?: number }) => void;
  toggleProductStatus: (idProduct: number) => void;
  deleteProduct: (idProduct: number) => { ok: boolean; error?: string };
  upsertGame: (payload: Omit<Game, 'id_game' | 'created_at'> & { id_game?: number }) => void;
  toggleGameStatus: (idGame: number) => void;
  deleteGame: (idGame: number) => { ok: boolean; error?: string };
  upsertPartner: (payload: Omit<GamePartner, 'id_partner' | 'created_at'> & { id_partner?: number }) => void;
  togglePartnerStatus: (idPartner: number) => void;
  deletePartner: (idPartner: number) => { ok: boolean; error?: string };
  upsertPromotion: (payload: Omit<Promotion, 'id_promotion'> & { id_promotion?: number }) => void;
  deletePromotion: (idPromotion: number) => { ok: boolean; error?: string };
  upsertVoucher: (payload: Omit<Voucher, 'id_voucher'> & { id_voucher?: number }) => void;
  deleteVoucher: (idVoucher: number) => { ok: boolean; error?: string };
  upsertUser: (payload: Omit<User, 'id_user' | 'created_at'> & { id_user?: number }) => void;
  toggleUserStatus: (idUser: number) => void;
  deleteUser: (idUser: number) => { ok: boolean; error?: string };
  upsertMediaAsset: (
    payload: Omit<MediaAsset, 'id_asset' | 'created_at'> & { id_asset?: number }
  ) => { ok: boolean; error?: string };
  toggleMediaAssetStatus: (idAsset: number) => void;
  deleteMediaAsset: (idAsset: number) => void;

  // Finance Actions
  reviewRefund: (
    refundId: number,
    action: 'under_review' | 'approved' | 'rejected' | 'processed'
  ) => { ok: boolean; error?: string };
}

const DbContext = createContext<DbContextValue | null>(null);

function buildInitialSeed(): DatabaseState {
  const base = structuredClone(rawSeed as unknown as DatabaseState);
  base.game_partners = [...base.game_partners, ...EXTRA_PARTNERS];
  base.games = [...base.games, ...EXTRA_GAMES];
  base.products = [...base.products, ...EXTRA_PRODUCTS];
  return base;
}

function loadInitialDb(): DatabaseState {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as DatabaseState;
      if (parsed && Array.isArray(parsed.orders) && Array.isArray(parsed.users)) {
        const partnerIds = new Set(parsed.game_partners.map((p) => p.id_partner));
        const gameIds = new Set(parsed.games.map((g) => g.id_game));
        const prodIds = new Set(parsed.products.map((p) => p.id_product));
        return {
          ...parsed,
          game_partners: [
            ...parsed.game_partners,
            ...EXTRA_PARTNERS.filter((p) => !partnerIds.has(p.id_partner)),
          ],
          games: [...parsed.games, ...EXTRA_GAMES.filter((g) => !gameIds.has(g.id_game))],
          products: [
            ...parsed.products,
            ...EXTRA_PRODUCTS.filter((p) => !prodIds.has(p.id_product)),
          ],
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return buildInitialSeed();
}

export const DbProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [db, setDb] = useState<DatabaseState>(() => loadInitialDb());
  const [activeUserId, setActiveUserId] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(USER_STORAGE_KEY);
      if (saved) return Number(saved);
    } catch {
      // ignore
    }
    return DEMO_PERSONAS.customer.id_user;
  });
  const [datePreset, setDatePreset] = useState<DatePreset>('all');
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // ignore quota error
    }
  }, [db]);

  useEffect(() => {
    try {
      localStorage.setItem(USER_STORAGE_KEY, String(activeUserId));
    } catch {
      // ignore
    }
  }, [activeUserId]);

  const pushToast = useCallback((message: string, type: ToastItem['type'] = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const currentUser = useMemo(() => {
    return db.users.find((u) => u.id_user === activeUserId) ?? db.users[0];
  }, [db.users, activeUserId]);

  const switchRole = useCallback((role: UserRole) => {
    const persona = DEMO_PERSONAS[role];
    setActiveUserId(persona.id_user);
    return persona.route;
  }, []);

  const switchUserById = useCallback((idUser: number) => {
    setActiveUserId(idUser);
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = buildInitialSeed();
    setDb(fresh);
    setActiveUserId(DEMO_PERSONAS.customer.id_user);
    localStorage.removeItem(STORAGE_KEY);
    pushToast('Data simulasi direset ke kondisi awal', 'info');
  }, [pushToast]);

  const matchesDatePreset = useCallback(
    (dateStr: string, preset: DatePreset = datePreset) => {
      if (preset === 'all') return true;
      const ym = dateStr.slice(0, 7);
      if (preset === '2026-08' || preset === '2026-09' || preset === '2026-10') {
        return ym === preset;
      }
      if (preset === 'recent') {
        return ym >= '2026-10';
      }
      return true;
    },
    [datePreset]
  );

  const appendLog = (
    state: DatabaseState,
    actorId: number | null,
    actionName: string,
    entityName: string,
    entityId: string | number,
    beforeData: Record<string, unknown> | null,
    afterData: Record<string, unknown> | null
  ): ActivityLog[] => {
    const nextId = state.activity_logs.reduce((m, l) => Math.max(m, l.id_log), 0) + 1;
    const newLog: ActivityLog = {
      id_log: nextId,
      id_actor: actorId,
      action_name: actionName,
      entity_name: entityName,
      entity_id: String(entityId),
      before_data: beforeData,
      after_data: afterData,
      ip_address: '127.0.0.1',
      created_at: nowSqlTimestamp(),
    };
    return [newLog, ...state.activity_logs];
  };

  // Mirrors v_order_detail cleanly (1 row per order)
  const allOrderDetails = useMemo<OrderDetailView[]>(() => {
    const userMap = new Map(db.users.map((u) => [u.id_user, u]));
    const productMap = new Map(db.products.map((p) => [p.id_product, p]));
    const gameMap = new Map(db.games.map((g) => [g.id_game, g]));
    const voucherMap = new Map(db.vouchers.map((v) => [v.id_voucher, v]));
    const usageByOrder = new Map(db.voucher_usages.map((vu) => [vu.id_order, vu]));
    const deliveryByOrder = new Map(db.topup_deliveries.map((td) => [td.id_order, td]));

    // Pre-group payments by order
    const paymentsByOrder = new Map<number, Payment[]>();
    for (const p of db.payments) {
      const list = paymentsByOrder.get(p.id_order);
      if (list) list.push(p);
      else paymentsByOrder.set(p.id_order, [p]);
    }

    // Pre-aggregate refunds by id_payment (anti-double-counting rule)
    const refundStatsByPayment = new Map<number, { count: number; processed: number }>();
    for (const r of db.refunds) {
      const prev = refundStatsByPayment.get(r.id_payment) ?? { count: 0, processed: 0 };
      prev.count += 1;
      if (r.refund_status === 'processed') prev.processed += r.refund_amount;
      refundStatsByPayment.set(r.id_payment, prev);
    }

    return db.orders
      .map((o) => {
        const cust = userMap.get(o.id_customer);
        const prod = productMap.get(o.id_product);
        const game = prod ? gameMap.get(prod.id_game) : undefined;
        const vu = usageByOrder.get(o.id_order);
        const voucher = vu ? voucherMap.get(vu.id_voucher) : undefined;
        const attempts = paymentsByOrder.get(o.id_order) ?? [];
        attempts.sort((a, b) =>
          a.created_at === b.created_at
            ? b.id_payment - a.id_payment
            : b.created_at.localeCompare(a.created_at)
        );
        const latestPay = attempts[0] ?? null;
        const successPay = attempts.find((p) => p.payment_status === 'success') ?? null;
        const delivery = deliveryByOrder.get(o.id_order) ?? null;
        const rf = successPay ? refundStatsByPayment.get(successPay.id_payment) : undefined;

        return {
          id_order: o.id_order,
          order_code: o.order_code,
          order_created_at: o.created_at,
          order_status: o.order_status,
          id_customer: o.id_customer,
          customer_name: cust?.full_name ?? 'Unknown',
          customer_email: cust?.email ?? '',
          id_game: game?.id_game ?? 0,
          game_name: game?.game_name ?? 'Game',
          game_category: game?.category ?? '-',
          id_product: o.id_product,
          product_name_snapshot: o.product_name_snapshot,
          nominal_amount_snapshot: o.nominal_amount_snapshot,
          nominal_unit_snapshot: o.nominal_unit_snapshot,
          game_user_id: o.game_user_id,
          game_server_id: o.game_server_id,
          unit_price: o.unit_price,
          quantity: o.quantity,
          subtotal_amount: o.subtotal_amount,
          discount_amount: o.discount_amount,
          total_amount: o.total_amount,
          voucher_code: voucher?.voucher_code ?? null,
          payment_attempts: attempts.length,
          latest_payment_id: latestPay?.id_payment ?? null,
          latest_payment_method: latestPay?.payment_method ?? null,
          latest_payment_status: latestPay?.payment_status ?? null,
          latest_payment_reference: latestPay?.provider_reference ?? null,
          latest_payment_at: latestPay?.created_at ?? null,
          successful_payment_id: successPay?.id_payment ?? null,
          paid_amount: successPay?.amount ?? null,
          paid_at: successPay?.paid_at ?? null,
          id_delivery: delivery?.id_delivery ?? null,
          delivery_status: delivery?.delivery_status ?? null,
          partner_reference: delivery?.partner_reference ?? null,
          delivery_sent_at: delivery?.sent_at ?? null,
          delivery_completed_at: delivery?.completed_at ?? null,
          delivery_result: delivery?.delivery_result ?? null,
          refund_record_count: rf?.count ?? 0,
          processed_refund_amount: rf?.processed ?? 0,
        };
      })
      .sort((a, b) =>
        b.order_created_at === a.order_created_at
          ? b.id_order - a.id_order
          : b.order_created_at.localeCompare(a.order_created_at)
      );
  }, [db]);

  const getOrderDetails = useCallback(
    (preset: DatePreset = datePreset) => {
      if (preset === 'all') return allOrderDetails;
      return allOrderDetails.filter((o) => matchesDatePreset(o.order_created_at, preset));
    },
    [allOrderDetails, datePreset, matchesDatePreset]
  );

  const getOrderDetailById = useCallback(
    (idOrder: number) => allOrderDetails.find((o) => o.id_order === idOrder),
    [allOrderDetails]
  );

  const getMonthlySummary = useCallback((): MonthlySummaryRow[] => {
    const map = new Map<string, MonthlySummaryRow>();
    for (const o of allOrderDetails) {
      const month = o.order_created_at.slice(0, 7);
      const row = map.get(month) ?? {
        order_month: month,
        total_orders: 0,
        paid_orders: 0,
        completed_orders: 0,
        total_order_value: 0,
        gross_paid_revenue: 0,
        processed_refund_amount: 0,
        net_revenue: 0,
      };
      row.total_orders += 1;
      row.total_order_value += o.total_amount;
      if (o.successful_payment_id !== null && o.paid_amount !== null) {
        row.paid_orders += 1;
        row.gross_paid_revenue += o.paid_amount;
      }
      if (o.order_status === 'completed') row.completed_orders += 1;
      row.processed_refund_amount += o.processed_refund_amount;
      row.net_revenue = row.gross_paid_revenue - row.processed_refund_amount;
      map.set(month, row);
    }
    return Array.from(map.values()).sort((a, b) => a.order_month.localeCompare(b.order_month));
  }, [allOrderDetails]);

  const getIntegrityChecks = useCallback((): IntegrityCheckResult[] => {
    const orderMap = new Map(db.orders.map((o) => [o.id_order, o]));
    const productMap = new Map(db.products.map((p) => [p.id_product, p]));
    const gameMap = new Map(db.games.map((g) => [g.id_game, g]));
    const userMap = new Map(db.users.map((u) => [u.id_user, u]));
    const paymentMap = new Map(db.payments.map((p) => [p.id_payment, p]));
    const voucherMap = new Map(db.vouchers.map((v) => [v.id_voucher, v]));

    // IC-01
    const ic01 = db.orders.filter(
      (o) => o.subtotal_amount !== o.unit_price * o.quantity || o.total_amount !== o.subtotal_amount - o.discount_amount
    ).length;

    // IC-02
    const ic02 = db.voucher_usages.filter((vu) => orderMap.get(vu.id_order)?.id_customer !== vu.id_customer).length;

    // IC-03
    const usageOrderMap = new Map(db.voucher_usages.map((vu) => [vu.id_order, vu]));
    const ic03 = db.orders.filter((o) => {
      const vu = usageOrderMap.get(o.id_order);
      if (o.discount_amount > 0 && !vu) return true;
      if (vu && o.discount_amount !== vu.discount_amount) return true;
      return false;
    }).length;

    // IC-04: Voucher period & minimum order check
    const normTs = (ts: string) => ts.replace('T', ' ').slice(0, 19);
    const ic04 = db.voucher_usages.filter((vu) => {
      const v = voucherMap.get(vu.id_voucher);
      const o = orderMap.get(vu.id_order);
      if (!v || !o) return true;
      const used = normTs(vu.used_at);
      return (
        used < normTs(v.valid_from) ||
        used > normTs(v.valid_until) ||
        o.subtotal_amount < v.min_order_amount
      );
    }).length;

    // IC-05: Global voucher usage limit check
    const usageByVoucher = new Map<number, number>();
    const usageByVoucherCustomer = new Map<string, number>();
    for (const vu of db.voucher_usages) {
      usageByVoucher.set(vu.id_voucher, (usageByVoucher.get(vu.id_voucher) ?? 0) + 1);
      const vcKey = `${vu.id_voucher}::${vu.id_customer}`;
      usageByVoucherCustomer.set(vcKey, (usageByVoucherCustomer.get(vcKey) ?? 0) + 1);
    }
    const ic05 = db.vouchers.filter(
      (v) => v.usage_limit !== null && (usageByVoucher.get(v.id_voucher) ?? 0) > v.usage_limit
    ).length;

    // IC-06: Per-customer voucher usage limit check
    let ic06 = 0;
    for (const [vcKey, count] of usageByVoucherCustomer.entries()) {
      const idVoucher = Number(vcKey.split('::')[0]);
      const v = voucherMap.get(idVoucher);
      if (!v || count > v.per_user_limit) ic06++;
    }

    // IC-07: Max 1 success payment per order
    const successCountByOrder = new Map<number, number>();
    for (const p of db.payments) {
      if (p.payment_status === 'success') {
        successCountByOrder.set(p.id_order, (successCountByOrder.get(p.id_order) ?? 0) + 1);
      }
    }
    const ic07 = Array.from(successCountByOrder.values()).filter((c) => c > 1).length;

    // IC-08: Success payment amount matches order.total_amount
    const ic08 = db.payments.filter(
      (p) => p.payment_status === 'success' && orderMap.get(p.id_order)?.total_amount !== p.amount
    ).length;

    // IC-09: Refunds <= paid amount & linked to success payment
    const refundSumByPayment = new Map<number, number>();
    let ic09 = 0;
    for (const r of db.refunds) {
      const pay = paymentMap.get(r.id_payment);
      if (!pay || pay.payment_status !== 'success') ic09++;
      if (r.refund_status !== 'rejected') {
        refundSumByPayment.set(r.id_payment, (refundSumByPayment.get(r.id_payment) ?? 0) + r.refund_amount);
      }
    }
    for (const [pid, sum] of refundSumByPayment.entries()) {
      const pay = paymentMap.get(pid);
      if (pay && sum > pay.amount) ic09++;
    }

    // IC-10: Delivery has success payment & matches game partner
    const ic10 = db.topup_deliveries.filter((td) => {
      const o = orderMap.get(td.id_order);
      const prod = o ? productMap.get(o.id_product) : undefined;
      const game = prod ? gameMap.get(prod.id_game) : undefined;
      const hasSuccess = (successCountByOrder.get(td.id_order) ?? 0) === 1;
      return !hasSuccess || game?.id_partner !== td.id_partner;
    }).length;

    // IC-11: Server ID required check
    const ic11 = db.orders.filter((o) => {
      const prod = productMap.get(o.id_product);
      return prod?.requires_server_id && (!o.game_server_id || !o.game_server_id.trim());
    }).length;

    // IC-12: Support ticket order ownership
    const ic12 = db.support_tickets.filter(
      (t) => t.id_order !== null && orderMap.get(t.id_order)?.id_customer !== t.id_customer
    ).length;

    // IC-13: Refund reviewer is finance or management role
    const ic13 = db.refunds.filter(
      (r) =>
        r.reviewed_by !== null &&
        !['finance', 'management'].includes(userMap.get(r.reviewed_by)?.role ?? '')
    ).length;

    // IC-14: Simulated flag
    const ic14 =
      db.payment_providers.filter((p) => !p.is_simulated).length +
      db.payments.filter((p) => !p.is_simulated).length +
      db.ai_providers.filter((a) => !a.is_simulated).length;

    // IC-15: Single media owner & 1:1 view count
    const mediaInvalid = db.media_assets.filter((m) => {
      const owners = [m.id_game, m.id_product, m.id_promotion].filter((x) => x !== null).length;
      return owners !== 1;
    }).length;
    const ic15 = allOrderDetails.length === db.orders.length ? 0 : 1;

    const checks = [
      { code: 'IC-01', label: 'Kalkulasi Subtotal & Total Order', violations: ic01 },
      { code: 'IC-02', label: 'Kepemilikan Pemakaian Voucher', violations: ic02 },
      { code: 'IC-03', label: 'Sinkronisasi Diskon Order & Voucher', violations: ic03 },
      { code: 'IC-04', label: 'Periode Berlaku & Minimum Order Voucher', violations: ic04 },
      { code: 'IC-05', label: 'Batas Penggunaan Global Voucher', violations: ic05 },
      { code: 'IC-06', label: 'Batas Penggunaan Voucher per Pelanggan', violations: ic06 },
      { code: 'IC-07', label: 'Maks. 1 Pembayaran Sukses per Order', violations: ic07 },
      { code: 'IC-08', label: 'Nominal Pembayaran = Total Order', violations: ic08 },
      { code: 'IC-09', label: 'Akumulasi Refund <= Nominal Bayar', violations: ic09 },
      { code: 'IC-10', label: 'Delivery Wajib Lunas & Sesuai Mitra', violations: ic10 },
      { code: 'IC-11', label: 'Kelengkapan Server ID Wajib', violations: ic11 },
      { code: 'IC-12', label: 'Isolasi Kepemilikan Order Tiket', violations: ic12 },
      { code: 'IC-13', label: 'Reviewer Refund Wajib Finance / Manajemen', violations: ic13 },
      { code: 'IC-14', label: 'Penanda Simulasi (is_simulated = 1)', violations: ic14 },
      { code: 'IC-15', label: 'View Order 1:1 & Single-Owner Media', violations: ic15 + mediaInvalid },
    ];

    return checks.map((c) => ({ ...c, passed: c.violations === 0 }));
  }, [db, allOrderDetails]);

  const updateProfile = useCallback(
    (fullName: string, phone: string) => {
      const cleanName = fullName.trim();
      if (!cleanName) return;
      setDb((prev) => {
        const target = prev.users.find((u) => u.id_user === currentUser.id_user);
        if (!target) return prev;
        const nextUsers = prev.users.map((u) =>
          u.id_user === currentUser.id_user
            ? { ...u, full_name: cleanName, phone: phone.trim() || null, updated_at: nowSqlTimestamp() }
            : u
        );
        return {
          ...prev,
          users: nextUsers,
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            'UPDATE_PROFILE',
            'users',
            currentUser.id_user,
            { full_name: target.full_name, phone: target.phone },
            { full_name: cleanName, phone: phone.trim() || null }
          ),
        };
      });
      pushToast('Profil berhasil diperbarui');
    },
    [currentUser.id_user, pushToast]
  );

  const validateVoucher = useCallback(
    (code: string, subtotal: number, customerId: number = currentUser.id_user): VoucherValidationResult => {
      const clean = code.trim().toUpperCase();
      if (!clean) return { valid: false, message: 'Masukkan kode voucher', discountAmount: 0 };

      const voucher = db.vouchers.find((v) => v.voucher_code.toUpperCase() === clean);
      if (!voucher) {
        return { valid: false, message: 'Kode voucher tidak ditemukan', discountAmount: 0 };
      }
      if (voucher.voucher_status !== 'active') {
        return {
          valid: false,
          message: voucher.voucher_status === 'expired' ? 'Voucher sudah kedaluwarsa' : 'Voucher sedang nonaktif',
          discountAmount: 0,
        };
      }
      if (subtotal < voucher.min_order_amount) {
        return {
          valid: false,
          message: `Min. transaksi Rp ${voucher.min_order_amount.toLocaleString('id-ID')}`,
          discountAmount: 0,
        };
      }
      const totalUsed = db.voucher_usages.filter((u) => u.id_voucher === voucher.id_voucher).length;
      if (voucher.usage_limit !== null && totalUsed >= voucher.usage_limit) {
        return { valid: false, message: 'Kuota voucher sudah habis', discountAmount: 0 };
      }
      const userUsed = db.voucher_usages.filter(
        (u) => u.id_voucher === voucher.id_voucher && u.id_customer === customerId
      ).length;
      if (userUsed >= voucher.per_user_limit) {
        return { valid: false, message: 'Batas pemakaian akun Anda tercapai', discountAmount: 0 };
      }

      let discount =
        voucher.discount_type === 'percentage'
          ? Math.round((subtotal * voucher.discount_value) / 100)
          : voucher.discount_value;
      if (voucher.max_discount_amount !== null) {
        discount = Math.min(discount, voucher.max_discount_amount);
      }
      discount = Math.min(discount, subtotal);

      return {
        valid: true,
        message: 'Voucher diterapkan',
        voucher,
        discountAmount: discount,
      };
    },
    [db.vouchers, db.voucher_usages, currentUser.id_user]
  );

  const createOrder = useCallback(
    (input: {
      productId: number;
      gameUserId: string;
      gameServerId: string | null;
      quantity: number;
      voucherCode?: string;
    }): { ok: boolean; error?: string; order?: Order } => {
      const product = db.products.find((p) => p.id_product === input.productId);
      if (!product || product.product_status !== 'active') {
        return { ok: false, error: 'Produk tidak tersedia' };
      }
      if (product.requires_user_id && !input.gameUserId.trim()) {
        return { ok: false, error: 'User ID wajib diisi' };
      }
      if (product.requires_server_id && (!input.gameServerId || !input.gameServerId.trim())) {
        return { ok: false, error: 'Server ID wajib diisi untuk gim ini' };
      }

      const qty = Math.max(1, Math.floor(input.quantity));
      const subtotal = product.price * qty;
      let discount = 0;
      let appliedVoucher: Voucher | undefined;

      if (input.voucherCode && input.voucherCode.trim()) {
        const res = validateVoucher(input.voucherCode, subtotal, currentUser.id_user);
        if (!res.valid) {
          return { ok: false, error: res.message };
        }
        discount = res.discountAmount;
        appliedVoucher = res.voucher;
      }

      const nextOrderId = db.orders.reduce((m, o) => Math.max(m, o.id_order), 0) + 1;
      const ts = nowSqlTimestamp();
      const dateCode = ts.slice(0, 10).replace(/-/g, '');
      const orderCode = `UNP-${dateCode}-${String(nextOrderId).padStart(4, '0')}`;

      const newOrder: Order = {
        id_order: nextOrderId,
        order_code: orderCode,
        id_customer: currentUser.id_user,
        id_product: product.id_product,
        product_name_snapshot: product.product_name,
        nominal_amount_snapshot: product.nominal_amount,
        nominal_unit_snapshot: product.nominal_unit,
        game_user_id: input.gameUserId.trim(),
        game_server_id: input.gameServerId ? input.gameServerId.trim() : null,
        unit_price: product.price,
        quantity: qty,
        subtotal_amount: subtotal,
        discount_amount: discount,
        total_amount: subtotal - discount,
        order_status: 'pending_payment',
        created_at: ts,
        updated_at: ts,
      };

      setDb((prev) => {
        const nextUsages = [...prev.voucher_usages];
        if (appliedVoucher && discount > 0) {
          const nextUsageId = nextUsages.reduce((m, u) => Math.max(m, u.id_voucher_usage), 0) + 1;
          nextUsages.push({
            id_voucher_usage: nextUsageId,
            id_voucher: appliedVoucher.id_voucher,
            id_order: newOrder.id_order,
            id_customer: currentUser.id_user,
            discount_amount: discount,
            used_at: ts,
          });
        }
        return {
          ...prev,
          orders: [...prev.orders, newOrder],
          voucher_usages: nextUsages,
          activity_logs: appendLog(prev, currentUser.id_user, 'CREATE_ORDER', 'orders', newOrder.id_order, null, {
            order_code: newOrder.order_code,
            total_amount: newOrder.total_amount,
          }),
        };
      });

      return { ok: true, order: newOrder };
    },
    [db.products, db.orders, currentUser.id_user, validateVoucher]
  );

  const simulatePaymentAttempt = useCallback(
    (input: {
      orderId: number;
      providerId: number;
      outcome: 'success' | 'failed' | 'expired';
      deliveryOutcome?: 'success' | 'processing' | 'failed';
    }): { ok: boolean; error?: string; payment?: Payment; deliveryCode?: string; deliveryResult?: string } => {
      const order = db.orders.find((o) => o.id_order === input.orderId);
      const provider = db.payment_providers.find((p) => p.id_payment_provider === input.providerId);
      if (!order || !provider) return { ok: false, error: 'Order atau metode bayar tidak ditemukan' };

      const alreadyPaid = db.payments.some(
        (p) => p.id_order === order.id_order && p.payment_status === 'success'
      );
      if (alreadyPaid) {
        return { ok: false, error: 'Order ini sudah memiliki pembayaran sukses' };
      }

      const attemptNum = db.payments.filter((p) => p.id_order === order.id_order).length + 1;
      const nextPayId = db.payments.reduce((m, p) => Math.max(m, p.id_payment), 0) + 1;
      const ts = nowSqlTimestamp();

      const payment: Payment = {
        id_payment: nextPayId,
        id_order: order.id_order,
        id_payment_provider: provider.id_payment_provider,
        payment_method: provider.provider_type,
        amount: order.total_amount,
        payment_status: input.outcome,
        provider_reference: `SIM-PAY-${String(order.id_order).padStart(4, '0')}-A${attemptNum}`,
        is_simulated: true,
        created_at: ts,
        paid_at: input.outcome === 'success' ? ts : null,
      };

      const deliveryOutcome: DeliveryStatus = input.deliveryOutcome ?? 'success';
      const prod = db.products.find((pr) => pr.id_product === order.id_product);
      const game = prod ? db.games.find((g) => g.id_game === prod.id_game) : undefined;
      const idPartner = game?.id_partner ?? 1;

      let generatedCode: string | undefined;
      let deliveryResultMsg = '';
      if (input.outcome === 'success') {
        if (deliveryOutcome === 'success') {
          if (game?.category === 'Listrik') {
            const rand4 = () => String(Math.floor(1000 + Math.random() * 9000));
            generatedCode = `${rand4()}-${rand4()}-${rand4()}-${rand4()}-${rand4()}`;
            deliveryResultMsg = `SIMULATED_OK: Token PLN ${generatedCode} berhasil dikirim ke ${order.game_user_id}.`;
          } else if (game?.category === 'Voucher' || game?.category === 'Platform') {
            const seg = () => Math.random().toString(36).slice(2, 6).toUpperCase();
            generatedCode = `UNP-${seg()}-${seg()}-${seg()}`;
            deliveryResultMsg = `SIMULATED_OK: Kode voucher ${generatedCode} dikirim ke ${order.game_user_id}.`;
          } else if (game?.category === 'Kuota') {
            deliveryResultMsg = `SIMULATED_OK: Paket ${order.product_name_snapshot} aktif di nomor ${order.game_user_id}.`;
          } else if (game?.category === 'E-Wallet') {
            deliveryResultMsg = `SIMULATED_OK: Saldo ${order.nominal_amount_snapshot.toLocaleString('id-ID')} terkirim ke E-Wallet ${order.game_user_id}.`;
          } else if (game?.category === 'Tagihan') {
            const seg = () => Math.random().toString(36).slice(2, 6).toUpperCase();
            generatedCode = `INV-${seg()}-${seg()}`;
            deliveryResultMsg = `SIMULATED_OK: Pembayaran ${order.product_name_snapshot} lunas untuk ID ${order.game_user_id} (Ref: ${generatedCode}).`;
          } else {
            deliveryResultMsg = `SIMULATED_OK: Top-up ${order.nominal_amount_snapshot} ${order.nominal_unit_snapshot} dikirim ke ${order.game_user_id}.`;
          }
        } else if (deliveryOutcome === 'processing') {
          deliveryResultMsg = 'SIMULATED_IN_PROGRESS: Menunggu callback mitra.';
        } else {
          deliveryResultMsg = 'SIMULATED_FAILED: Endpoint mitra menolak pengiriman.';
        }
      }

      setDb((prev) => {
        let nextOrderStatus: Order['order_status'] = order.order_status;
        const nextDeliveries = [...prev.topup_deliveries];

        if (input.outcome === 'success') {
          const nextDlvId = nextDeliveries.reduce((m, d) => Math.max(m, d.id_delivery), 0) + 1;
          nextOrderStatus =
            deliveryOutcome === 'success'
              ? 'completed'
              : deliveryOutcome === 'processing'
                ? 'processing'
                : 'failed';
          nextDeliveries.push({
            id_delivery: nextDlvId,
            id_order: order.id_order,
            id_partner: idPartner,
            delivery_status: deliveryOutcome,
            partner_reference: `SIM-DLV-${String(idPartner).padStart(2, '0')}-${String(order.id_order).padStart(
              4,
              '0'
            )}`,
            delivery_result: deliveryResultMsg,
            sent_at: ts,
            completed_at: deliveryOutcome === 'processing' ? null : ts,
          });
        } else if (input.outcome === 'expired') {
          nextOrderStatus = 'expired';
        } else {
          nextOrderStatus = 'pending_payment';
        }

        const nextOrders = prev.orders.map((o) =>
          o.id_order === order.id_order ? { ...o, order_status: nextOrderStatus, updated_at: ts } : o
        );

        return {
          ...prev,
          payments: [...prev.payments, payment],
          topup_deliveries: nextDeliveries,
          orders: nextOrders,
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            `SIMULATE_PAYMENT_${input.outcome.toUpperCase()}`,
            'payments',
            payment.id_payment,
            { order_status: order.order_status },
            { payment_status: input.outcome, order_status: nextOrderStatus }
          ),
        };
      });

      return { ok: true, payment, deliveryCode: generatedCode, deliveryResult: deliveryResultMsg || undefined };
    },
    [db.orders, db.payment_providers, db.payments, db.products, db.games, currentUser.id_user]
  );

  const completeDeliveryCallback = useCallback(
    (orderId: number, outcome: 'success' | 'failed') => {
      const ts = nowSqlTimestamp();
      setDb((prev) => {
        const order = prev.orders.find((o) => o.id_order === orderId);
        const delivery = prev.topup_deliveries.find((d) => d.id_order === orderId);
        if (!order || !delivery) return prev;

        const nextOrderStatus: Order['order_status'] = outcome === 'success' ? 'completed' : 'failed';
        return {
          ...prev,
          topup_deliveries: prev.topup_deliveries.map((d) =>
            d.id_order === orderId
              ? {
                  ...d,
                  delivery_status: outcome,
                  completed_at: ts,
                  delivery_result:
                    outcome === 'success'
                      ? `SIMULATED_OK: Callback diterima, top-up terkirim ke ${order.game_user_id}.`
                      : 'SIMULATED_FAILED: Callback gagal dari mitra gim; siap diajukan refund.',
                }
              : d
          ),
          orders: prev.orders.map((o) =>
            o.id_order === orderId ? { ...o, order_status: nextOrderStatus, updated_at: ts } : o
          ),
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            'DELIVERY_CALLBACK_SIMULATED',
            'topup_deliveries',
            delivery.id_delivery,
            { delivery_status: delivery.delivery_status },
            { delivery_status: outcome, order_status: nextOrderStatus }
          ),
        };
      });
      pushToast(`Status pengiriman diperbarui (${outcome})`);
    },
    [currentUser.id_user, pushToast]
  );

  const requestRefund = useCallback(
    (input: { paymentId: number; amount: number; reason: string }): { ok: boolean; error?: string } => {
      const pay = db.payments.find((p) => p.id_payment === input.paymentId);
      if (!pay || pay.payment_status !== 'success') {
        return { ok: false, error: 'Pembayaran sukses tidak ditemukan' };
      }
      const existingActive = db.refunds
        .filter((r) => r.id_payment === pay.id_payment && r.refund_status !== 'rejected')
        .reduce((s, r) => s + r.refund_amount, 0);

      if (input.amount <= 0 || existingActive + input.amount > pay.amount) {
        return {
          ok: false,
          error: `Total refund melebihi batas dana (sisa Rp ${(pay.amount - existingActive).toLocaleString('id-ID')})`,
        };
      }
      if (!input.reason.trim()) {
        return { ok: false, error: 'Alasan refund wajib diisi' };
      }

      const nextId = db.refunds.reduce((m, r) => Math.max(m, r.id_refund), 0) + 1;
      const newRefund: Refund = {
        id_refund: nextId,
        id_payment: pay.id_payment,
        reviewed_by: null,
        refund_amount: input.amount,
        reason: input.reason.trim(),
        refund_status: 'requested',
        requested_at: nowSqlTimestamp(),
        reviewed_at: null,
        processed_at: null,
      };

      setDb((prev) => ({
        ...prev,
        refunds: [newRefund, ...prev.refunds],
        activity_logs: appendLog(prev, currentUser.id_user, 'REQUEST_REFUND', 'refunds', nextId, null, {
          id_payment: pay.id_payment,
          refund_amount: input.amount,
        }),
      }));
      pushToast('Pengajuan refund berhasil dikirim ke Finance');
      return { ok: true };
    },
    [db.payments, db.refunds, currentUser.id_user, pushToast]
  );

  const reviewRefund = useCallback(
    (
      refundId: number,
      action: 'under_review' | 'approved' | 'rejected' | 'processed'
    ): { ok: boolean; error?: string } => {
      if (currentUser.role !== 'finance' && currentUser.role !== 'management') {
        return { ok: false, error: 'Hanya Finance atau Manajemen yang berwenang meninjau refund' };
      }
      const refund = db.refunds.find((r) => r.id_refund === refundId);
      const pay = refund ? db.payments.find((p) => p.id_payment === refund.id_payment) : undefined;
      if (!refund || !pay) return { ok: false, error: 'Data refund tidak ditemukan' };

      if (action !== 'rejected') {
        const otherActive = db.refunds
          .filter(
            (r) =>
              r.id_payment === pay.id_payment &&
              r.id_refund !== refund.id_refund &&
              r.refund_status !== 'rejected'
          )
          .reduce((s, r) => s + r.refund_amount, 0);
        if (otherActive + refund.refund_amount > pay.amount) {
          return { ok: false, error: 'Akumulasi refund melampaui nominal pembayaran sukses' };
        }
      }

      const ts = nowSqlTimestamp();
      setDb((prev) => {
        const nextRefunds = prev.refunds.map((r) =>
          r.id_refund === refundId
            ? {
                ...r,
                refund_status: action as RefundStatus,
                reviewed_by: currentUser.id_user,
                reviewed_at: r.reviewed_at ?? ts,
                processed_at: action === 'processed' ? ts : r.processed_at,
              }
            : r
        );

        let nextOrders = prev.orders;
        if (action === 'processed') {
          nextOrders = prev.orders.map((o) =>
            o.id_order === pay.id_order ? { ...o, order_status: 'refunded', updated_at: ts } : o
          );
        }

        return {
          ...prev,
          refunds: nextRefunds,
          orders: nextOrders,
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            action === 'processed' ? 'PROCESS_REFUND' : 'REVIEW_REFUND',
            'refunds',
            refundId,
            { refund_status: refund.refund_status },
            { refund_status: action, refund_amount: refund.refund_amount }
          ),
        };
      });

      pushToast(`Refund #${refundId} diperbarui: ${action}`);
      return { ok: true };
    },
    [currentUser.role, currentUser.id_user, db.refunds, db.payments, pushToast]
  );

  const createSupportTicket = useCallback(
    (input: { orderId: number | null; subject: string; question: string }) => {
      const ts = nowSqlTimestamp();
      const nextTicketId = db.support_tickets.reduce((m, t) => Math.max(m, t.id_ticket), 0) + 1;
      const ticket: SupportTicket = {
        id_ticket: nextTicketId,
        id_customer: currentUser.id_user,
        id_order: input.orderId,
        subject: input.subject.trim(),
        question: input.question.trim(),
        ticket_status: 'answered_by_ai',
        created_at: ts,
        closed_at: null,
      };

      const q = input.question.toLowerCase();
      let aiText =
        'Terima kasih telah menghubungi bantuan. Pesanan Anda tercatat pada sistem dan sedang dipantau. Klik Eskalasi jika membutuhkan penanganan Admin.';
      if (q.includes('refund') || q.includes('kembali')) {
        aiText =
          'Asisten AI tidak berwenang menyetujui atau memproses refund. Silakan ajukan refund dari detail pesanan gagal atau eskalasi tiket ini ke Admin & Finance.';
      } else if (q.includes('server') || q.includes('user id')) {
        aiText =
          'Buka profil di dalam gim untuk melihat User ID serta Server/Zone ID (angka di dalam tanda kurung).';
      } else if (q.includes('bayar') || q.includes('gagal') || q.includes('ganda')) {
        aiText =
          'Sistem membatasi maksimal 1 pembayaran sukses per order. Percobaan gagal/kedaluwarsa tidak memotong transaksi dua kali.';
      }

      setDb((prev) => {
        const nextRespId = prev.ai_responses.reduce((m, r) => Math.max(m, r.id_response), 0) + 1;
        return {
          ...prev,
          support_tickets: [ticket, ...prev.support_tickets],
          ai_responses: [
            ...prev.ai_responses,
            {
              id_response: nextRespId,
              id_ticket: nextTicketId,
              id_ai_provider: 1,
              responder_type: 'ai',
              response_text: aiText,
              created_at: ts,
            },
          ],
          activity_logs: appendLog(prev, currentUser.id_user, 'CREATE_SUPPORT_TICKET', 'support_tickets', nextTicketId, null, {
            subject: ticket.subject,
          }),
        };
      });

      pushToast('Tiket dibuat & dijawab oleh AI Simulasi');
      return { ok: true, ticket };
    },
    [db.support_tickets, currentUser.id_user, pushToast]
  );

  const escalateTicket = useCallback(
    (ticketId: number) => {
      setDb((prev) => {
        const t = prev.support_tickets.find((x) => x.id_ticket === ticketId);
        if (!t) return prev;
        return {
          ...prev,
          support_tickets: prev.support_tickets.map((x) =>
            x.id_ticket === ticketId ? { ...x, ticket_status: 'escalated' } : x
          ),
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            'ESCALATE_SUPPORT_TICKET',
            'support_tickets',
            ticketId,
            { ticket_status: t.ticket_status },
            { ticket_status: 'escalated' }
          ),
        };
      });
      pushToast('Tiket dieskalasi ke Admin', 'info');
    },
    [currentUser.id_user, pushToast]
  );

  const adminReplyTicket = useCallback(
    (ticketId: number, responseText: string, resolve: boolean) => {
      if (!responseText.trim()) return;
      const ts = nowSqlTimestamp();
      setDb((prev) => {
        const t = prev.support_tickets.find((x) => x.id_ticket === ticketId);
        if (!t) return prev;
        const nextRespId = prev.ai_responses.reduce((m, r) => Math.max(m, r.id_response), 0) + 1;
        const nextStatus = resolve ? 'resolved' : 'escalated';
        return {
          ...prev,
          support_tickets: prev.support_tickets.map((x) =>
            x.id_ticket === ticketId
              ? { ...x, ticket_status: nextStatus, closed_at: resolve ? ts : x.closed_at }
              : x
          ),
          ai_responses: [
            ...prev.ai_responses,
            {
              id_response: nextRespId,
              id_ticket: ticketId,
              id_ai_provider: null,
              responder_type: 'admin',
              response_text: responseText.trim(),
              created_at: ts,
            },
          ],
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            'ADMIN_REPLY_TICKET',
            'support_tickets',
            ticketId,
            { ticket_status: t.ticket_status },
            { ticket_status: nextStatus }
          ),
        };
      });
      pushToast('Balasan Admin terkirim');
    },
    [currentUser.id_user, pushToast]
  );

  // Admin CRUD actions
  const upsertProduct = useCallback(
    (payload: Omit<Product, 'id_product'> & { id_product?: number }) => {
      setDb((prev) => {
        if (payload.id_product) {
          const old = prev.products.find((p) => p.id_product === payload.id_product);
          return {
            ...prev,
            products: prev.products.map((p) =>
              p.id_product === payload.id_product ? { ...p, ...payload, id_product: p.id_product } : p
            ),
            activity_logs: appendLog(
              prev,
              currentUser.id_user,
              'UPDATE_PRODUCT',
              'products',
              payload.id_product,
              old ? { price: old.price, product_status: old.product_status } : null,
              { price: payload.price, product_status: payload.product_status }
            ),
          };
        }
        const nextId = prev.products.reduce((m, p) => Math.max(m, p.id_product), 0) + 1;
        const created: Product = { ...payload, id_product: nextId };
        return {
          ...prev,
          products: [...prev.products, created],
          activity_logs: appendLog(prev, currentUser.id_user, 'CREATE_PRODUCT', 'products', nextId, null, {
            product_name: created.product_name,
            price: created.price,
          }),
        };
      });
      pushToast(payload.id_product ? 'Produk diperbarui' : 'Produk ditambahkan');
    },
    [currentUser.id_user, pushToast]
  );

  const toggleProductStatus = useCallback(
    (idProduct: number) => {
      setDb((prev) => {
        const target = prev.products.find((p) => p.id_product === idProduct);
        if (!target) return prev;
        const nextStatus: ActiveStatus = target.product_status === 'active' ? 'inactive' : 'active';
        return {
          ...prev,
          products: prev.products.map((p) =>
            p.id_product === idProduct ? { ...p, product_status: nextStatus } : p
          ),
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            nextStatus === 'inactive' ? 'DEACTIVATE_PRODUCT' : 'ACTIVATE_PRODUCT',
            'products',
            idProduct,
            { product_status: target.product_status },
            { product_status: nextStatus }
          ),
        };
      });
      pushToast('Status produk diperbarui');
    },
    [currentUser.id_user, pushToast]
  );

  const upsertGame = useCallback(
    (payload: Omit<Game, 'id_game' | 'created_at'> & { id_game?: number }) => {
      setDb((prev) => {
        if (payload.id_game) {
          const old = prev.games.find((g) => g.id_game === payload.id_game);
          return {
            ...prev,
            games: prev.games.map((g) =>
              g.id_game === payload.id_game ? { ...g, ...payload, id_game: g.id_game } : g
            ),
            activity_logs: appendLog(
              prev,
              currentUser.id_user,
              'UPDATE_GAME',
              'games',
              payload.id_game,
              old ? { game_name: old.game_name, game_status: old.game_status } : null,
              { game_name: payload.game_name, game_status: payload.game_status }
            ),
          };
        }
        const nextId = prev.games.reduce((m, g) => Math.max(m, g.id_game), 0) + 1;
        const created: Game = { ...payload, id_game: nextId, created_at: nowSqlTimestamp() };
        return {
          ...prev,
          games: [...prev.games, created],
          activity_logs: appendLog(prev, currentUser.id_user, 'CREATE_GAME', 'games', nextId, null, {
            game_name: created.game_name,
          }),
        };
      });
      pushToast(payload.id_game ? 'Game diperbarui' : 'Game ditambahkan');
    },
    [currentUser.id_user, pushToast]
  );

  const toggleGameStatus = useCallback(
    (idGame: number) => {
      setDb((prev) => {
        const target = prev.games.find((g) => g.id_game === idGame);
        if (!target) return prev;
        const nextStatus: ActiveStatus = target.game_status === 'active' ? 'inactive' : 'active';
        return {
          ...prev,
          games: prev.games.map((g) => (g.id_game === idGame ? { ...g, game_status: nextStatus } : g)),
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            'UPDATE_GAME_STATUS',
            'games',
            idGame,
            { game_status: target.game_status },
            { game_status: nextStatus }
          ),
        };
      });
      pushToast('Status game diperbarui');
    },
    [currentUser.id_user, pushToast]
  );

  const upsertPartner = useCallback(
    (payload: Omit<GamePartner, 'id_partner' | 'created_at'> & { id_partner?: number }) => {
      setDb((prev) => {
        if (payload.id_partner) {
          return {
            ...prev,
            game_partners: prev.game_partners.map((p) =>
              p.id_partner === payload.id_partner ? { ...p, ...payload, id_partner: p.id_partner } : p
            ),
            activity_logs: appendLog(
              prev,
              currentUser.id_user,
              'UPDATE_PARTNER',
              'game_partners',
              payload.id_partner,
              null,
              { partner_name: payload.partner_name, partner_status: payload.partner_status }
            ),
          };
        }
        const nextId = prev.game_partners.reduce((m, p) => Math.max(m, p.id_partner), 0) + 1;
        return {
          ...prev,
          game_partners: [
            ...prev.game_partners,
            { ...payload, id_partner: nextId, created_at: nowSqlTimestamp() },
          ],
          activity_logs: appendLog(prev, currentUser.id_user, 'CREATE_PARTNER', 'game_partners', nextId, null, {
            partner_name: payload.partner_name,
          }),
        };
      });
      pushToast('Data mitra disimpan');
    },
    [currentUser.id_user, pushToast]
  );

  const upsertPromotion = useCallback(
    (payload: Omit<Promotion, 'id_promotion'> & { id_promotion?: number }) => {
      setDb((prev) => {
        if (payload.id_promotion) {
          return {
            ...prev,
            promotions: prev.promotions.map((p) =>
              p.id_promotion === payload.id_promotion
                ? { ...p, ...payload, id_promotion: p.id_promotion }
                : p
            ),
            activity_logs: appendLog(
              prev,
              currentUser.id_user,
              'UPDATE_PROMOTION',
              'promotions',
              payload.id_promotion,
              null,
              { promotion_name: payload.promotion_name, promotion_status: payload.promotion_status }
            ),
          };
        }
        const nextId = prev.promotions.reduce((m, p) => Math.max(m, p.id_promotion), 0) + 1;
        return {
          ...prev,
          promotions: [...prev.promotions, { ...payload, id_promotion: nextId }],
          activity_logs: appendLog(prev, currentUser.id_user, 'CREATE_PROMOTION', 'promotions', nextId, null, {
            promotion_name: payload.promotion_name,
          }),
        };
      });
      pushToast('Promosi disimpan');
    },
    [currentUser.id_user, pushToast]
  );

  const upsertVoucher = useCallback(
    (payload: Omit<Voucher, 'id_voucher'> & { id_voucher?: number }) => {
      setDb((prev) => {
        if (payload.id_voucher) {
          return {
            ...prev,
            vouchers: prev.vouchers.map((v) =>
              v.id_voucher === payload.id_voucher ? { ...v, ...payload, id_voucher: v.id_voucher } : v
            ),
            activity_logs: appendLog(
              prev,
              currentUser.id_user,
              'UPDATE_VOUCHER',
              'vouchers',
              payload.id_voucher,
              null,
              { voucher_code: payload.voucher_code, voucher_status: payload.voucher_status }
            ),
          };
        }
        const nextId = prev.vouchers.reduce((m, v) => Math.max(m, v.id_voucher), 0) + 1;
        return {
          ...prev,
          vouchers: [...prev.vouchers, { ...payload, id_voucher: nextId }],
          activity_logs: appendLog(prev, currentUser.id_user, 'CREATE_VOUCHER', 'vouchers', nextId, null, {
            voucher_code: payload.voucher_code,
          }),
        };
      });
      pushToast('Voucher disimpan');
    },
    [currentUser.id_user, pushToast]
  );

  const upsertUser = useCallback(
    (payload: Omit<User, 'id_user' | 'created_at'> & { id_user?: number }) => {
      setDb((prev) => {
        if (payload.id_user) {
          const old = prev.users.find((u) => u.id_user === payload.id_user);
          return {
            ...prev,
            users: prev.users.map((u) =>
              u.id_user === payload.id_user ? { ...u, ...payload, id_user: u.id_user } : u
            ),
            activity_logs: appendLog(
              prev,
              currentUser.id_user,
              'UPDATE_USER',
              'users',
              payload.id_user,
              old ? { role: old.role, account_status: old.account_status } : null,
              { role: payload.role, account_status: payload.account_status }
            ),
          };
        }
        const nextId = prev.users.reduce((m, u) => Math.max(m, u.id_user), 0) + 1;
        return {
          ...prev,
          users: [...prev.users, { ...payload, id_user: nextId, created_at: nowSqlTimestamp() }],
          activity_logs: appendLog(prev, currentUser.id_user, 'CREATE_USER', 'users', nextId, null, {
            email: payload.email,
            role: payload.role,
          }),
        };
      });
      pushToast('Akun pengguna disimpan');
    },
    [currentUser.id_user, pushToast]
  );

  const toggleUserStatus = useCallback(
    (idUser: number) => {
      setDb((prev) => {
        const target = prev.users.find((u) => u.id_user === idUser);
        if (!target) return prev;
        const nextStatus = target.account_status === 'active' ? 'inactive' : 'active';
        return {
          ...prev,
          users: prev.users.map((u) =>
            u.id_user === idUser ? { ...u, account_status: nextStatus } : u
          ),
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            nextStatus === 'inactive' ? 'DEACTIVATE_USER' : 'ACTIVATE_USER',
            'users',
            idUser,
            { account_status: target.account_status },
            { account_status: nextStatus }
          ),
        };
      });
      pushToast('Status akun diperbarui');
    },
    [currentUser.id_user, pushToast]
  );

  const upsertMediaAsset = useCallback(
    (payload: Omit<MediaAsset, 'id_asset' | 'created_at'> & { id_asset?: number }) => {
      const owners = [payload.id_game, payload.id_product, payload.id_promotion].filter(
        (v) => v !== null
      ).length;
      if (owners !== 1) {
        return { ok: false, error: 'Aset wajib memiliki tepat 1 pemilik (Game, Produk, atau Promosi)' };
      }

      setDb((prev) => {
        if (payload.id_asset) {
          return {
            ...prev,
            media_assets: prev.media_assets.map((m) =>
              m.id_asset === payload.id_asset ? { ...m, ...payload, id_asset: m.id_asset } : m
            ),
            activity_logs: appendLog(
              prev,
              currentUser.id_user,
              'UPDATE_MEDIA_ASSET_STATUS',
              'media_assets',
              payload.id_asset,
              null,
              { file_name: payload.file_name, asset_status: payload.asset_status }
            ),
          };
        }
        const nextId = prev.media_assets.reduce((m, a) => Math.max(m, a.id_asset), 0) + 1;
        return {
          ...prev,
          media_assets: [
            ...prev.media_assets,
            { ...payload, id_asset: nextId, created_at: nowSqlTimestamp() },
          ],
          activity_logs: appendLog(prev, currentUser.id_user, 'UPLOAD_MEDIA_ASSET', 'media_assets', nextId, null, {
            file_name: payload.file_name,
          }),
        };
      });
      pushToast('Aset media disimpan');
      return { ok: true };
    },
    [currentUser.id_user, pushToast]
  );

  const adminCreateOrder = useCallback(
    (input: {
      customerId: number;
      productId: number;
      gameUserId: string;
      gameServerId: string | null;
      quantity: number;
    }): { ok: boolean; error?: string; order?: Order } => {
      const customer = db.users.find((u) => u.id_user === input.customerId);
      if (!customer) return { ok: false, error: 'Pelanggan tidak ditemukan' };
      const product = db.products.find((p) => p.id_product === input.productId);
      if (!product) return { ok: false, error: 'Produk tidak ditemukan' };
      if (product.requires_user_id && !input.gameUserId.trim()) {
        return { ok: false, error: 'User ID wajib diisi' };
      }
      if (product.requires_server_id && (!input.gameServerId || !input.gameServerId.trim())) {
        return { ok: false, error: 'Server ID wajib diisi untuk produk ini' };
      }

      const qty = Math.max(1, Math.floor(input.quantity));
      const subtotal = product.price * qty;
      const nextOrderId = db.orders.reduce((m, o) => Math.max(m, o.id_order), 0) + 1;
      const ts = nowSqlTimestamp();
      const dateCode = ts.slice(0, 10).replace(/-/g, '');
      const orderCode = `UNP-${dateCode}-${String(nextOrderId).padStart(4, '0')}`;

      const newOrder: Order = {
        id_order: nextOrderId,
        order_code: orderCode,
        id_customer: customer.id_user,
        id_product: product.id_product,
        product_name_snapshot: product.product_name,
        nominal_amount_snapshot: product.nominal_amount,
        nominal_unit_snapshot: product.nominal_unit,
        game_user_id: input.gameUserId.trim(),
        game_server_id: input.gameServerId ? input.gameServerId.trim() : null,
        unit_price: product.price,
        quantity: qty,
        subtotal_amount: subtotal,
        discount_amount: 0,
        total_amount: subtotal,
        order_status: 'pending_payment',
        created_at: ts,
        updated_at: ts,
      };

      setDb((prev) => ({
        ...prev,
        orders: [newOrder, ...prev.orders],
        activity_logs: appendLog(prev, currentUser.id_user, 'ADMIN_CREATE_ORDER', 'orders', nextOrderId, null, {
          order_code: orderCode,
          customer: customer.full_name,
          total_amount: subtotal,
        }),
      }));
      pushToast(`Order manual ${orderCode} dibuat`);
      return { ok: true, order: newOrder };
    },
    [db.users, db.products, db.orders, currentUser.id_user, pushToast]
  );

  const adminUpdateOrderStatus = useCallback(
    (orderId: number, status: 'cancelled' | 'expired'): { ok: boolean; error?: string } => {
      const order = db.orders.find((o) => o.id_order === orderId);
      if (!order) return { ok: false, error: 'Order tidak ditemukan' };
      const hasSuccess = db.payments.some((p) => p.id_order === orderId && p.payment_status === 'success');
      if (hasSuccess) {
        return { ok: false, error: 'Order sudah lunas, tidak dapat dibatalkan oleh operator' };
      }
      const ts = nowSqlTimestamp();
      setDb((prev) => ({
        ...prev,
        orders: prev.orders.map((o) =>
          o.id_order === orderId ? { ...o, order_status: status, updated_at: ts } : o
        ),
        activity_logs: appendLog(
          prev,
          currentUser.id_user,
          'ADMIN_UPDATE_ORDER_STATUS',
          'orders',
          orderId,
          { order_status: order.order_status },
          { order_status: status }
        ),
      }));
      pushToast(`Status order ${order.order_code} diperbarui`);
      return { ok: true };
    },
    [db.orders, db.payments, currentUser.id_user, pushToast]
  );

  const deleteOrder = useCallback(
    (orderId: number): { ok: boolean; error?: string } => {
      const order = db.orders.find((o) => o.id_order === orderId);
      if (!order) return { ok: false, error: 'Order tidak ditemukan' };
      const hasRef =
        db.payments.some((p) => p.id_order === orderId) ||
        db.topup_deliveries.some((d) => d.id_order === orderId) ||
        db.voucher_usages.some((v) => v.id_order === orderId) ||
        db.support_tickets.some((t) => t.id_order === orderId);
      if (hasRef) {
        return {
          ok: false,
          error: 'Order memiliki riwayat pembayaran/pengiriman/tiket terkait (dilindungi FK)',
        };
      }
      setDb((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id_order !== orderId),
        activity_logs: appendLog(
          prev,
          currentUser.id_user,
          'DELETE_ORDER',
          'orders',
          orderId,
          { order_code: order.order_code },
          null
        ),
      }));
      pushToast(`Order ${order.order_code} dihapus`);
      return { ok: true };
    },
    [db.orders, db.payments, db.topup_deliveries, db.voucher_usages, db.support_tickets, currentUser.id_user, pushToast]
  );

  const adminUpdateTicketStatus = useCallback(
    (ticketId: number, status: SupportTicket['ticket_status']) => {
      const ts = nowSqlTimestamp();
      setDb((prev) => {
        const target = prev.support_tickets.find((t) => t.id_ticket === ticketId);
        if (!target) return prev;
        const closedAt = status === 'resolved' || status === 'closed' ? target.closed_at ?? ts : null;
        return {
          ...prev,
          support_tickets: prev.support_tickets.map((t) =>
            t.id_ticket === ticketId ? { ...t, ticket_status: status, closed_at: closedAt } : t
          ),
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            'ADMIN_UPDATE_TICKET_STATUS',
            'support_tickets',
            ticketId,
            { ticket_status: target.ticket_status },
            { ticket_status: status }
          ),
        };
      });
      pushToast('Status tiket diperbarui');
    },
    [currentUser.id_user, pushToast]
  );

  const deleteSupportTicket = useCallback(
    (ticketId: number) => {
      setDb((prev) => {
        const target = prev.support_tickets.find((t) => t.id_ticket === ticketId);
        if (!target) return prev;
        return {
          ...prev,
          support_tickets: prev.support_tickets.filter((t) => t.id_ticket !== ticketId),
          ai_responses: prev.ai_responses.filter((r) => r.id_ticket !== ticketId),
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            'DELETE_SUPPORT_TICKET',
            'support_tickets',
            ticketId,
            { subject: target.subject },
            null
          ),
        };
      });
      pushToast('Tiket dihapus');
    },
    [currentUser.id_user, pushToast]
  );

  const deleteProduct = useCallback(
    (idProduct: number): { ok: boolean; error?: string } => {
      const target = db.products.find((p) => p.id_product === idProduct);
      if (!target) return { ok: false, error: 'Produk tidak ditemukan' };
      const hasRef =
        db.orders.some((o) => o.id_product === idProduct) ||
        db.media_assets.some((m) => m.id_product === idProduct);
      if (hasRef) {
        return { ok: false, error: 'Produk sudah dipakai pada order/aset media (nonaktifkan saja)' };
      }
      setDb((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id_product !== idProduct),
        activity_logs: appendLog(
          prev,
          currentUser.id_user,
          'DELETE_PRODUCT',
          'products',
          idProduct,
          { product_name: target.product_name },
          null
        ),
      }));
      pushToast('Produk dihapus');
      return { ok: true };
    },
    [db.products, db.orders, db.media_assets, currentUser.id_user, pushToast]
  );

  const deleteGame = useCallback(
    (idGame: number): { ok: boolean; error?: string } => {
      const target = db.games.find((g) => g.id_game === idGame);
      if (!target) return { ok: false, error: 'Game tidak ditemukan' };
      const hasRef =
        db.products.some((p) => p.id_game === idGame) ||
        db.media_assets.some((m) => m.id_game === idGame);
      if (hasRef) {
        return { ok: false, error: 'Game masih memiliki produk atau aset media aktif' };
      }
      setDb((prev) => ({
        ...prev,
        games: prev.games.filter((g) => g.id_game !== idGame),
        activity_logs: appendLog(
          prev,
          currentUser.id_user,
          'DELETE_GAME',
          'games',
          idGame,
          { game_name: target.game_name },
          null
        ),
      }));
      pushToast('Game dihapus');
      return { ok: true };
    },
    [db.games, db.products, db.media_assets, currentUser.id_user, pushToast]
  );

  const togglePartnerStatus = useCallback(
    (idPartner: number) => {
      setDb((prev) => {
        const target = prev.game_partners.find((p) => p.id_partner === idPartner);
        if (!target) return prev;
        const nextStatus: ActiveStatus = target.partner_status === 'active' ? 'inactive' : 'active';
        return {
          ...prev,
          game_partners: prev.game_partners.map((p) =>
            p.id_partner === idPartner ? { ...p, partner_status: nextStatus } : p
          ),
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            'TOGGLE_PARTNER_STATUS',
            'game_partners',
            idPartner,
            { partner_status: target.partner_status },
            { partner_status: nextStatus }
          ),
        };
      });
      pushToast('Status mitra diperbarui');
    },
    [currentUser.id_user, pushToast]
  );

  const deletePartner = useCallback(
    (idPartner: number): { ok: boolean; error?: string } => {
      const target = db.game_partners.find((p) => p.id_partner === idPartner);
      if (!target) return { ok: false, error: 'Mitra tidak ditemukan' };
      const hasRef =
        db.games.some((g) => g.id_partner === idPartner) ||
        db.topup_deliveries.some((d) => d.id_partner === idPartner);
      if (hasRef) {
        return { ok: false, error: 'Mitra masih tertaut pada game atau riwayat pengiriman' };
      }
      setDb((prev) => ({
        ...prev,
        game_partners: prev.game_partners.filter((p) => p.id_partner !== idPartner),
        activity_logs: appendLog(
          prev,
          currentUser.id_user,
          'DELETE_PARTNER',
          'game_partners',
          idPartner,
          { partner_name: target.partner_name },
          null
        ),
      }));
      pushToast('Mitra dihapus');
      return { ok: true };
    },
    [db.game_partners, db.games, db.topup_deliveries, currentUser.id_user, pushToast]
  );

  const deletePromotion = useCallback(
    (idPromotion: number): { ok: boolean; error?: string } => {
      const target = db.promotions.find((p) => p.id_promotion === idPromotion);
      if (!target) return { ok: false, error: 'Kampanye tidak ditemukan' };
      const hasRef =
        db.vouchers.some((v) => v.id_promotion === idPromotion) ||
        db.media_assets.some((m) => m.id_promotion === idPromotion);
      if (hasRef) {
        return { ok: false, error: 'Kampanye masih tertaut ke voucher atau aset media' };
      }
      setDb((prev) => ({
        ...prev,
        promotions: prev.promotions.filter((p) => p.id_promotion !== idPromotion),
        activity_logs: appendLog(
          prev,
          currentUser.id_user,
          'DELETE_PROMOTION',
          'promotions',
          idPromotion,
          { promotion_name: target.promotion_name },
          null
        ),
      }));
      pushToast('Kampanye dihapus');
      return { ok: true };
    },
    [db.promotions, db.vouchers, db.media_assets, currentUser.id_user, pushToast]
  );

  const deleteVoucher = useCallback(
    (idVoucher: number): { ok: boolean; error?: string } => {
      const target = db.vouchers.find((v) => v.id_voucher === idVoucher);
      if (!target) return { ok: false, error: 'Voucher tidak ditemukan' };
      if (db.voucher_usages.some((vu) => vu.id_voucher === idVoucher)) {
        return { ok: false, error: 'Voucher sudah pernah digunakan dalam transaksi' };
      }
      setDb((prev) => ({
        ...prev,
        vouchers: prev.vouchers.filter((v) => v.id_voucher !== idVoucher),
        activity_logs: appendLog(
          prev,
          currentUser.id_user,
          'DELETE_VOUCHER',
          'vouchers',
          idVoucher,
          { voucher_code: target.voucher_code },
          null
        ),
      }));
      pushToast('Voucher dihapus');
      return { ok: true };
    },
    [db.vouchers, db.voucher_usages, currentUser.id_user, pushToast]
  );

  const deleteUser = useCallback(
    (idUser: number): { ok: boolean; error?: string } => {
      if (idUser === currentUser.id_user) {
        return { ok: false, error: 'Tidak dapat menghapus akun yang sedang aktif' };
      }
      const target = db.users.find((u) => u.id_user === idUser);
      if (!target) return { ok: false, error: 'Pengguna tidak ditemukan' };
      const hasRef =
        db.orders.some((o) => o.id_customer === idUser) ||
        db.voucher_usages.some((v) => v.id_customer === idUser) ||
        db.support_tickets.some((t) => t.id_customer === idUser) ||
        db.refunds.some((r) => r.reviewed_by === idUser);
      if (hasRef) {
        return { ok: false, error: 'Akun memiliki riwayat order/tiket/audit (nonaktifkan saja)' };
      }
      setDb((prev) => ({
        ...prev,
        users: prev.users.filter((u) => u.id_user !== idUser),
        activity_logs: appendLog(
          prev,
          currentUser.id_user,
          'DELETE_USER',
          'users',
          idUser,
          { email: target.email, role: target.role },
          null
        ),
      }));
      pushToast('Akun pengguna dihapus');
      return { ok: true };
    },
    [db.users, db.orders, db.voucher_usages, db.support_tickets, db.refunds, currentUser.id_user, pushToast]
  );

  const toggleMediaAssetStatus = useCallback(
    (idAsset: number) => {
      setDb((prev) => {
        const target = prev.media_assets.find((m) => m.id_asset === idAsset);
        if (!target) return prev;
        const nextStatus: ActiveStatus = target.asset_status === 'active' ? 'inactive' : 'active';
        return {
          ...prev,
          media_assets: prev.media_assets.map((m) =>
            m.id_asset === idAsset ? { ...m, asset_status: nextStatus } : m
          ),
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            'UPDATE_MEDIA_ASSET_STATUS',
            'media_assets',
            idAsset,
            { asset_status: target.asset_status },
            { asset_status: nextStatus }
          ),
        };
      });
      pushToast('Status aset diperbarui');
    },
    [currentUser.id_user, pushToast]
  );

  const deleteMediaAsset = useCallback(
    (idAsset: number) => {
      setDb((prev) => {
        const target = prev.media_assets.find((m) => m.id_asset === idAsset);
        if (!target) return prev;
        return {
          ...prev,
          media_assets: prev.media_assets.filter((m) => m.id_asset !== idAsset),
          activity_logs: appendLog(
            prev,
            currentUser.id_user,
            'DELETE_MEDIA_ASSET',
            'media_assets',
            idAsset,
            { file_name: target.file_name },
            null
          ),
        };
      });
      pushToast('Aset media dihapus');
    },
    [currentUser.id_user, pushToast]
  );

  const value: DbContextValue = {
    db,
    currentUser,
    datePreset,
    setDatePreset,
    switchRole,
    switchUserById,
    resetDemoData,
    toasts,
    pushToast,
    dismissToast,
    getOrderDetails,
    getOrderDetailById,
    getMonthlySummary,
    getIntegrityChecks,
    matchesDatePreset,
    updateProfile,
    validateVoucher,
    createOrder,
    simulatePaymentAttempt,
    createSupportTicket,
    escalateTicket,
    requestRefund,
    adminCreateOrder,
    adminUpdateOrderStatus,
    deleteOrder,
    completeDeliveryCallback,
    adminReplyTicket,
    adminUpdateTicketStatus,
    deleteSupportTicket,
    upsertProduct,
    toggleProductStatus,
    deleteProduct,
    upsertGame,
    toggleGameStatus,
    deleteGame,
    upsertPartner,
    togglePartnerStatus,
    deletePartner,
    upsertPromotion,
    deletePromotion,
    upsertVoucher,
    deleteVoucher,
    upsertUser,
    toggleUserStatus,
    deleteUser,
    upsertMediaAsset,
    toggleMediaAssetStatus,
    deleteMediaAsset,
    reviewRefund,
  };

  return <DbContext.Provider value={value}>{children}</DbContext.Provider>;
};

export function useDb(): DbContextValue {
  const ctx = useContext(DbContext);
  if (!ctx) throw new Error('useDb must be used inside DbProvider');
  return ctx;
}
