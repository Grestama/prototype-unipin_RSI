import {
  DatabaseState,
  DatePreset,
  OrderDetailView,
  PaymentProviderType,
} from '../types/db';

export type PresetMatcher = (dateStr: string, preset?: DatePreset) => boolean;

// VER-08: Jumlah baris seluruh 17 tabel & cakupan tanggal
export interface Ver08TableStat {
  table_name: keyof DatabaseState;
  row_count: number;
  min_date: string | null;
  max_date: string | null;
}

// AN-02: Laporan keuangan bulanan (Payments success vs Processed Refunds)
export interface An02MonthlyFinanceRow {
  revenue_month: string;
  paid_transaction_count: number;
  gross_paid_revenue: number;
  processed_refund_amount: number;
  net_revenue: number;
}

// AN-03: KPI Distribusi status order
export interface An03OrderStatusRow {
  order_status: string;
  order_count: number;
  percentage_share: number;
  total_order_value: number;
}

// AN-04: Popularitas gim berdasarkan paid orders dan net revenue
export interface An04GamePopularityRow {
  id_game: number;
  game_name: string;
  category: string;
  total_orders: number;
  paid_orders: number;
  gross_paid_revenue: number;
  processed_refund_amount: number;
  net_revenue: number;
}

// AN-05: Top produk top-up berdasarkan gross paid revenue
export interface An05TopProductRow {
  id_product: number;
  game_name: string;
  product_name: string;
  product_status: string;
  paid_orders: number;
  total_qty_paid: number;
  gross_paid_revenue: number;
}

// AN-06: Segmentasi pelanggan berulang
export type CustomerSegmentKey =
  | 'loyal_customer'
  | 'repeat_customer'
  | 'single_paid_customer'
  | 'no_paid_order';

export interface An06CustomerSegmentRow {
  id_customer: number;
  full_name: string;
  account_status: string;
  total_orders: number;
  paid_orders: number;
  customer_segment: CustomerSegmentKey;
  gross_paid_spend: number;
  refunded_amount: number;
}

export interface An06SegmentResult {
  rows: An06CustomerSegmentRow[];
  buckets: {
    loyal: number;
    repeat: number;
    single: number;
    unpaid: number;
  };
}

// AN-07: Performa metode pembayaran & provider simulasi
export interface An07PaymentProviderRow {
  provider_name: string;
  payment_method: PaymentProviderType;
  total_attempts: number;
  success_attempts: number;
  failed_attempts: number;
  pending_attempts: number;
  expired_attempts: number;
  success_rate_pct: number;
  gross_paid_amount: number;
}

// AN-08: Performa pengiriman top-up per mitra gim
export interface An08PartnerDeliveryRow {
  partner_name: string;
  total_deliveries: number;
  success_deliveries: number;
  processing_deliveries: number;
  failed_deliveries: number;
  delivery_success_rate_pct: number;
  avg_success_seconds: number | null;
}

// AN-09: Efektivitas promosi & penggunaan voucher
export interface An09VoucherRow {
  id_voucher: number;
  voucher_code: string;
  promotion_name: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  times_used: number;
  total_discount_given: number;
  paid_revenue_from_voucher_orders: number;
}

// AN-10: Ringkasan refund berdasarkan status & rasio terhadap gross paid revenue
export interface An10RefundSummaryRow {
  refund_status: string;
  refund_records: number;
  affected_payments: number;
  total_refund_amount: number;
  pct_of_gross_paid_revenue: number;
}

// AN-11: Analisis retry pembayaran (order > 1 percobaan)
export interface An11PaymentRetryRow {
  id_order: number;
  order_code: string;
  order_created_at: string;
  total_attempts: number;
  unsuccessful_attempts: number;
  success_attempts: number;
  order_status: string;
}

// AN-12: Kinerja layanan bantuan AI vs eskalasi Admin
export interface An12SupportPerformanceRow {
  ticket_status: string;
  ticket_count: number;
  ai_response_count: number;
  admin_response_count: number;
}

// AN-13: Tren mingguan volume transaksi & net revenue
export interface An13WeeklyTrendRow {
  iso_year_week: string;
  week_label: string;
  week_start_date: string;
  week_end_date: string;
  total_orders: number;
  paid_orders: number;
  gross_paid_revenue: number;
  processed_refund_amount: number;
  net_revenue: number;
}

function minMaxDates(dates: (string | null | undefined)[]): {
  min_date: string | null;
  max_date: string | null;
} {
  let min: string | null = null;
  let max: string | null = null;
  for (const raw of dates) {
    if (!raw) continue;
    const norm = raw.replace('T', ' ').slice(0, 19);
    if (min === null || norm < min) min = norm;
    if (max === null || norm > max) max = norm;
  }
  return { min_date: min, max_date: max };
}

function buildProcessedRefundByPayment(db: DatabaseState): Map<number, number> {
  const map = new Map<number, number>();
  for (const r of db.refunds) {
    if (r.refund_status === 'processed') {
      map.set(r.id_payment, (map.get(r.id_payment) ?? 0) + r.refund_amount);
    }
  }
  return map;
}

function getIsoYearWeek(dateStr: string): string {
  const datePart = dateStr.slice(0, 10);
  const [y, m, d] = datePart.split('-').map(Number);
  if (!y || !m || !d) return '000000';
  const dt = new Date(Date.UTC(y, m - 1, d));
  const dayNum = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(dt.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((dt.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${dt.getUTCFullYear()}${String(weekNo).padStart(2, '0')}`;
}

// VER-08
export function queryVer08TableStats(db: DatabaseState): Ver08TableStat[] {
  const specs: { table_name: keyof DatabaseState; dates: (string | null | undefined)[] }[] = [
    { table_name: 'users', dates: db.users.map((r) => r.created_at) },
    { table_name: 'game_partners', dates: db.game_partners.map((r) => r.created_at) },
    { table_name: 'games', dates: db.games.map((r) => r.created_at) },
    { table_name: 'products', dates: db.products.map((r) => r.created_at) },
    {
      table_name: 'payment_providers',
      dates: db.payment_providers.map((r) => (r as { created_at?: string }).created_at),
    },
    { table_name: 'orders', dates: db.orders.map((r) => r.created_at) },
    { table_name: 'payments', dates: db.payments.map((r) => r.created_at) },
    { table_name: 'topup_deliveries', dates: db.topup_deliveries.map((r) => r.sent_at) },
    { table_name: 'refunds', dates: db.refunds.map((r) => r.requested_at) },
    {
      table_name: 'promotions',
      dates: db.promotions.flatMap((r) => [r.start_at, r.end_at]),
    },
    {
      table_name: 'vouchers',
      dates: db.vouchers.flatMap((r) => [r.valid_from, r.valid_until]),
    },
    { table_name: 'voucher_usages', dates: db.voucher_usages.map((r) => r.used_at) },
    {
      table_name: 'ai_providers',
      dates: db.ai_providers.map((r) => (r as { created_at?: string }).created_at),
    },
    { table_name: 'support_tickets', dates: db.support_tickets.map((r) => r.created_at) },
    { table_name: 'ai_responses', dates: db.ai_responses.map((r) => r.created_at) },
    { table_name: 'media_assets', dates: db.media_assets.map((r) => r.created_at) },
    { table_name: 'activity_logs', dates: db.activity_logs.map((r) => r.created_at) },
  ];

  return specs.map((s) => {
    const rows = db[s.table_name];
    const { min_date, max_date } = minMaxDates(s.dates);
    return {
      table_name: s.table_name,
      row_count: Array.isArray(rows) ? rows.length : 0,
      min_date,
      max_date,
    };
  });
}

// AN-02
export function queryAn02MonthlyFinance(
  db: DatabaseState,
  matchesDatePreset?: PresetMatcher
): An02MonthlyFinanceRow[] {
  const refundMap = buildProcessedRefundByPayment(db);
  const map = new Map<string, An02MonthlyFinanceRow>();

  for (const ps of db.payments) {
    if (ps.payment_status !== 'success' || !ps.paid_at) continue;
    if (matchesDatePreset && !matchesDatePreset(ps.paid_at)) continue;
    const month = ps.paid_at.slice(0, 7);
    const cur = map.get(month) ?? {
      revenue_month: month,
      paid_transaction_count: 0,
      gross_paid_revenue: 0,
      processed_refund_amount: 0,
      net_revenue: 0,
    };
    const rf = refundMap.get(ps.id_payment) ?? 0;
    cur.paid_transaction_count += 1;
    cur.gross_paid_revenue += ps.amount;
    cur.processed_refund_amount += rf;
    cur.net_revenue = cur.gross_paid_revenue - cur.processed_refund_amount;
    map.set(month, cur);
  }

  return Array.from(map.values()).sort((a, b) => a.revenue_month.localeCompare(b.revenue_month));
}

// AN-03
export function queryAn03OrderStatusDist(orders: OrderDetailView[]): An03OrderStatusRow[] {
  const totalCount = orders.length;
  const map = new Map<string, { count: number; value: number }>();

  for (const o of orders) {
    const cur = map.get(o.order_status) ?? { count: 0, value: 0 };
    cur.count += 1;
    cur.value += o.total_amount;
    map.set(o.order_status, cur);
  }

  return Array.from(map.entries())
    .map(([order_status, d]) => ({
      order_status,
      order_count: d.count,
      percentage_share: totalCount ? Number(((d.count * 100) / totalCount).toFixed(2)) : 0,
      total_order_value: d.value,
    }))
    .sort((a, b) => b.order_count - a.order_count || a.order_status.localeCompare(b.order_status));
}

// AN-04
export function queryAn04GamePopularity(orders: OrderDetailView[]): An04GamePopularityRow[] {
  const map = new Map<number, An04GamePopularityRow>();

  for (const o of orders) {
    const cur = map.get(o.id_game) ?? {
      id_game: o.id_game,
      game_name: o.game_name,
      category: o.game_category,
      total_orders: 0,
      paid_orders: 0,
      gross_paid_revenue: 0,
      processed_refund_amount: 0,
      net_revenue: 0,
    };
    cur.total_orders += 1;
    if (o.successful_payment_id !== null && o.paid_amount !== null) {
      cur.paid_orders += 1;
      cur.gross_paid_revenue += o.paid_amount;
    }
    cur.processed_refund_amount += o.processed_refund_amount;
    cur.net_revenue = cur.gross_paid_revenue - cur.processed_refund_amount;
    map.set(o.id_game, cur);
  }

  return Array.from(map.values()).sort(
    (a, b) => b.gross_paid_revenue - a.gross_paid_revenue || b.paid_orders - a.paid_orders
  );
}

// AN-05
export function queryAn05TopProducts(
  db: DatabaseState,
  orders: OrderDetailView[],
  limit = 15
): An05TopProductRow[] {
  const gameMap = new Map(db.games.map((g) => [g.id_game, g]));
  const map = new Map<number, An05TopProductRow>();

  for (const pr of db.products) {
    const g = gameMap.get(pr.id_game);
    map.set(pr.id_product, {
      id_product: pr.id_product,
      game_name: g?.game_name ?? '-',
      product_name: pr.product_name,
      product_status: pr.product_status,
      paid_orders: 0,
      total_qty_paid: 0,
      gross_paid_revenue: 0,
    });
  }

  for (const o of orders) {
    if (o.successful_payment_id === null || o.paid_amount === null) continue;
    const cur = map.get(o.id_product);
    if (!cur) continue;
    cur.paid_orders += 1;
    cur.total_qty_paid += o.quantity;
    cur.gross_paid_revenue += o.paid_amount;
  }

  return Array.from(map.values())
    .sort((a, b) => b.gross_paid_revenue - a.gross_paid_revenue || b.paid_orders - a.paid_orders)
    .slice(0, limit);
}

// AN-06
export function queryAn06CustomerSegments(
  db: DatabaseState,
  orders: OrderDetailView[]
): An06SegmentResult {
  const statsByCustomer = new Map<
    number,
    { totalOrders: number; paidOrders: number; spend: number; refund: number }
  >();

  for (const o of orders) {
    const cur = statsByCustomer.get(o.id_customer) ?? {
      totalOrders: 0,
      paidOrders: 0,
      spend: 0,
      refund: 0,
    };
    cur.totalOrders += 1;
    if (o.successful_payment_id !== null && o.paid_amount !== null) {
      cur.paidOrders += 1;
      cur.spend += o.paid_amount;
    }
    cur.refund += o.processed_refund_amount;
    statsByCustomer.set(o.id_customer, cur);
  }

  const buckets = { loyal: 0, repeat: 0, single: 0, unpaid: 0 };
  const rows: An06CustomerSegmentRow[] = [];

  for (const u of db.users) {
    if (u.role !== 'customer') continue;
    const st = statsByCustomer.get(u.id_user) ?? {
      totalOrders: 0,
      paidOrders: 0,
      spend: 0,
      refund: 0,
    };
    let segment: CustomerSegmentKey = 'no_paid_order';
    if (st.paidOrders >= 6) {
      segment = 'loyal_customer';
      buckets.loyal += 1;
    } else if (st.paidOrders >= 2) {
      segment = 'repeat_customer';
      buckets.repeat += 1;
    } else if (st.paidOrders === 1) {
      segment = 'single_paid_customer';
      buckets.single += 1;
    } else {
      buckets.unpaid += 1;
    }

    rows.push({
      id_customer: u.id_user,
      full_name: u.full_name,
      account_status: u.account_status,
      total_orders: st.totalOrders,
      paid_orders: st.paidOrders,
      customer_segment: segment,
      gross_paid_spend: st.spend,
      refunded_amount: st.refund,
    });
  }

  rows.sort((a, b) => b.paid_orders - a.paid_orders || b.gross_paid_spend - a.gross_paid_spend);
  return { rows, buckets };
}

// AN-07
export function queryAn07PaymentProviderPerf(
  db: DatabaseState,
  matchesDatePreset?: PresetMatcher
): An07PaymentProviderRow[] {
  const providerMap = new Map(db.payment_providers.map((p) => [p.id_payment_provider, p]));
  const map = new Map<string, An07PaymentProviderRow>();

  for (const p of db.payments) {
    if (matchesDatePreset && !matchesDatePreset(p.created_at)) continue;
    const prov = providerMap.get(p.id_payment_provider);
    const providerName = prov?.provider_name ?? `Provider #${p.id_payment_provider}`;
    const key = `${providerName}::${p.payment_method}`;
    const cur = map.get(key) ?? {
      provider_name: providerName,
      payment_method: p.payment_method,
      total_attempts: 0,
      success_attempts: 0,
      failed_attempts: 0,
      pending_attempts: 0,
      expired_attempts: 0,
      success_rate_pct: 0,
      gross_paid_amount: 0,
    };
    cur.total_attempts += 1;
    if (p.payment_status === 'success') {
      cur.success_attempts += 1;
      cur.gross_paid_amount += p.amount;
    } else if (p.payment_status === 'failed') {
      cur.failed_attempts += 1;
    } else if (p.payment_status === 'pending') {
      cur.pending_attempts += 1;
    } else if (p.payment_status === 'expired') {
      cur.expired_attempts += 1;
    }
    cur.success_rate_pct = cur.total_attempts
      ? Number(((cur.success_attempts * 100) / cur.total_attempts).toFixed(2))
      : 0;
    map.set(key, cur);
  }

  return Array.from(map.values()).sort(
    (a, b) => b.gross_paid_amount - a.gross_paid_amount || b.total_attempts - a.total_attempts
  );
}

// AN-08
export function queryAn08PartnerDeliveryPerf(
  db: DatabaseState,
  matchesDatePreset?: PresetMatcher
): An08PartnerDeliveryRow[] {
  const partnerMap = new Map(db.game_partners.map((gp) => [gp.id_partner, gp]));
  const map = new Map<
    string,
    An08PartnerDeliveryRow & { _durSum: number; _durCount: number }
  >();

  for (const td of db.topup_deliveries) {
    if (matchesDatePreset && !matchesDatePreset(td.sent_at)) continue;
    const partnerName = partnerMap.get(td.id_partner)?.partner_name ?? `Partner #${td.id_partner}`;
    const cur = map.get(partnerName) ?? {
      partner_name: partnerName,
      total_deliveries: 0,
      success_deliveries: 0,
      processing_deliveries: 0,
      failed_deliveries: 0,
      delivery_success_rate_pct: 0,
      avg_success_seconds: null,
      _durSum: 0,
      _durCount: 0,
    };

    cur.total_deliveries += 1;
    if (td.delivery_status === 'success') {
      cur.success_deliveries += 1;
      if (td.completed_at) {
        const startMs = Date.parse(td.sent_at.replace(' ', 'T'));
        const endMs = Date.parse(td.completed_at.replace(' ', 'T'));
        if (!Number.isNaN(startMs) && !Number.isNaN(endMs) && endMs >= startMs) {
          cur._durSum += (endMs - startMs) / 1000;
          cur._durCount += 1;
        }
      }
    } else if (td.delivery_status === 'processing') {
      cur.processing_deliveries += 1;
    } else if (td.delivery_status === 'failed') {
      cur.failed_deliveries += 1;
    }

    cur.delivery_success_rate_pct = cur.total_deliveries
      ? Number(((cur.success_deliveries * 100) / cur.total_deliveries).toFixed(2))
      : 0;
    cur.avg_success_seconds = cur._durCount
      ? Number((cur._durSum / cur._durCount).toFixed(1))
      : null;
    map.set(partnerName, cur);
  }

  return Array.from(map.values())
    .map(({ _durSum: _s, _durCount: _c, ...rest }) => rest)
    .sort((a, b) => b.total_deliveries - a.total_deliveries);
}

// AN-09
export function queryAn09VoucherEffectiveness(
  db: DatabaseState,
  orders: OrderDetailView[]
): An09VoucherRow[] {
  const promoMap = new Map(db.promotions.map((p) => [p.id_promotion, p.promotion_name]));
  const orderIdSet = new Set(orders.map((o) => o.id_order));
  const paidByOrder = new Map(
    orders
      .filter((o) => o.successful_payment_id !== null && o.paid_amount !== null)
      .map((o) => [o.id_order, o.paid_amount ?? 0])
  );

  return db.vouchers
    .map((v) => {
      const usages = db.voucher_usages.filter(
        (vu) => vu.id_voucher === v.id_voucher && orderIdSet.has(vu.id_order)
      );
      const totalDiscount = usages.reduce((s, vu) => s + vu.discount_amount, 0);
      const paidRev = usages.reduce((s, vu) => s + (paidByOrder.get(vu.id_order) ?? 0), 0);
      return {
        id_voucher: v.id_voucher,
        voucher_code: v.voucher_code,
        promotion_name:
          (v.id_promotion ? promoMap.get(v.id_promotion) : undefined) ?? 'Standalone Voucher',
        discount_type: v.discount_type,
        discount_value: v.discount_value,
        times_used: usages.length,
        total_discount_given: totalDiscount,
        paid_revenue_from_voucher_orders: paidRev,
      };
    })
    .sort((a, b) => b.times_used - a.times_used || b.total_discount_given - a.total_discount_given);
}

// AN-10
export function queryAn10RefundSummary(
  db: DatabaseState,
  matchesDatePreset?: PresetMatcher
): An10RefundSummaryRow[] {
  const grossPaidTotal = db.payments
    .filter(
      (p) =>
        p.payment_status === 'success' && (!matchesDatePreset || matchesDatePreset(p.created_at))
    )
    .reduce((s, p) => s + p.amount, 0);

  const map = new Map<
    string,
    { records: number; paymentIds: Set<number>; totalAmount: number }
  >();

  for (const r of db.refunds) {
    if (matchesDatePreset && !matchesDatePreset(r.requested_at)) continue;
    const cur = map.get(r.refund_status) ?? {
      records: 0,
      paymentIds: new Set<number>(),
      totalAmount: 0,
    };
    cur.records += 1;
    cur.paymentIds.add(r.id_payment);
    cur.totalAmount += r.refund_amount;
    map.set(r.refund_status, cur);
  }

  return Array.from(map.entries())
    .map(([refund_status, d]) => ({
      refund_status,
      refund_records: d.records,
      affected_payments: d.paymentIds.size,
      total_refund_amount: d.totalAmount,
      pct_of_gross_paid_revenue: grossPaidTotal
        ? Number(((d.totalAmount * 100) / grossPaidTotal).toFixed(2))
        : 0,
    }))
    .sort((a, b) => b.total_refund_amount - a.total_refund_amount);
}

// AN-11
export function queryAn11PaymentRetries(
  db: DatabaseState,
  matchesDatePreset?: PresetMatcher
): An11PaymentRetryRow[] {
  const paymentsByOrder = new Map<
    number,
    { total: number; unsuccessful: number; success: number }
  >();

  for (const p of db.payments) {
    const cur = paymentsByOrder.get(p.id_order) ?? { total: 0, unsuccessful: 0, success: 0 };
    cur.total += 1;
    if (p.payment_status === 'failed' || p.payment_status === 'expired') cur.unsuccessful += 1;
    if (p.payment_status === 'success') cur.success += 1;
    paymentsByOrder.set(p.id_order, cur);
  }

  const rows: An11PaymentRetryRow[] = [];
  for (const o of db.orders) {
    if (matchesDatePreset && !matchesDatePreset(o.created_at)) continue;
    const stats = paymentsByOrder.get(o.id_order);
    if (!stats || stats.total <= 1) continue;
    rows.push({
      id_order: o.id_order,
      order_code: o.order_code,
      order_created_at: o.created_at,
      total_attempts: stats.total,
      unsuccessful_attempts: stats.unsuccessful,
      success_attempts: stats.success,
      order_status: o.order_status,
    });
  }

  return rows.sort((a, b) => b.total_attempts - a.total_attempts || a.id_order - b.id_order);
}

// AN-12
export function queryAn12SupportAiVsAdmin(
  db: DatabaseState,
  matchesDatePreset?: PresetMatcher
): An12SupportPerformanceRow[] {
  const responsesByTicket = new Map<number, { ai: number; admin: number }>();
  for (const ar of db.ai_responses) {
    const cur = responsesByTicket.get(ar.id_ticket) ?? { ai: 0, admin: 0 };
    if (ar.responder_type === 'ai') cur.ai += 1;
    else cur.admin += 1;
    responsesByTicket.set(ar.id_ticket, cur);
  }

  const map = new Map<string, An12SupportPerformanceRow>();
  for (const t of db.support_tickets) {
    if (matchesDatePreset && !matchesDatePreset(t.created_at)) continue;
    const cur = map.get(t.ticket_status) ?? {
      ticket_status: t.ticket_status,
      ticket_count: 0,
      ai_response_count: 0,
      admin_response_count: 0,
    };
    const resp = responsesByTicket.get(t.id_ticket) ?? { ai: 0, admin: 0 };
    cur.ticket_count += 1;
    cur.ai_response_count += resp.ai;
    cur.admin_response_count += resp.admin;
    map.set(t.ticket_status, cur);
  }

  return Array.from(map.values()).sort(
    (a, b) => b.ticket_count - a.ticket_count || a.ticket_status.localeCompare(b.ticket_status)
  );
}

// AN-13
export function queryAn13WeeklyTrend(orders: OrderDetailView[]): An13WeeklyTrendRow[] {
  const map = new Map<string, An13WeeklyTrendRow>();

  for (const o of orders) {
    const yw = getIsoYearWeek(o.order_created_at);
    const dateOnly = o.order_created_at.slice(0, 10);
    const cur = map.get(yw) ?? {
      iso_year_week: yw,
      week_label: `W${yw.slice(4)}`,
      week_start_date: dateOnly,
      week_end_date: dateOnly,
      total_orders: 0,
      paid_orders: 0,
      gross_paid_revenue: 0,
      processed_refund_amount: 0,
      net_revenue: 0,
    };

    if (dateOnly < cur.week_start_date) cur.week_start_date = dateOnly;
    if (dateOnly > cur.week_end_date) cur.week_end_date = dateOnly;
    cur.total_orders += 1;
    if (o.successful_payment_id !== null && o.paid_amount !== null) {
      cur.paid_orders += 1;
      cur.gross_paid_revenue += o.paid_amount;
    }
    cur.processed_refund_amount += o.processed_refund_amount;
    cur.net_revenue = cur.gross_paid_revenue - cur.processed_refund_amount;
    map.set(yw, cur);
  }

  return Array.from(map.values()).sort((a, b) => a.iso_year_week.localeCompare(b.iso_year_week));
}
