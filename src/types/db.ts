export type UserRole = 'customer' | 'admin' | 'finance' | 'management';
export type AccountStatus = 'active' | 'inactive' | 'suspended';
export type ActiveStatus = 'active' | 'inactive';
export type PaymentProviderType = 'qris' | 'ewallet' | 'virtual_account' | 'card' | 'retail';
export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'expired'
  | 'cancelled'
  | 'refunded';
export type PaymentStatus = 'pending' | 'success' | 'failed' | 'expired';
export type DeliveryStatus = 'queued' | 'processing' | 'success' | 'failed';
export type RefundStatus = 'requested' | 'under_review' | 'approved' | 'rejected' | 'processed';
export type PromotionStatus = 'draft' | 'active' | 'inactive' | 'expired';
export type VoucherStatus = 'active' | 'inactive' | 'expired';
export type TicketStatus = 'open' | 'answered_by_ai' | 'escalated' | 'resolved' | 'closed';

export interface User {
  id_user: number;
  full_name: string;
  email: string;
  role: UserRole;
  phone: string | null;
  account_status: AccountStatus;
  created_at: string;
  updated_at?: string;
}

export interface GamePartner {
  id_partner: number;
  partner_name: string;
  contact_api: string;
  partner_status: ActiveStatus;
  created_at: string;
}

export interface Game {
  id_game: number;
  id_partner: number;
  game_name: string;
  category: string;
  game_status: ActiveStatus;
  created_at: string;
}

export interface Product {
  id_product: number;
  id_game: number;
  product_name: string;
  nominal_amount: number;
  nominal_unit: string;
  price: number;
  description: string | null;
  requires_user_id: boolean;
  requires_server_id: boolean;
  product_status: ActiveStatus;
  created_at?: string;
  updated_at?: string;
}

export interface PaymentProvider {
  id_payment_provider: number;
  provider_name: string;
  provider_type: PaymentProviderType;
  is_simulated: boolean;
  provider_status: ActiveStatus;
}

export interface Promotion {
  id_promotion: number;
  promotion_name: string;
  description: string | null;
  start_at: string;
  end_at: string;
  promotion_status: PromotionStatus;
}

export interface Voucher {
  id_voucher: number;
  id_promotion: number | null;
  voucher_code: string;
  discount_type: 'percentage' | 'fixed';
  discount_value: number;
  max_discount_amount: number | null;
  min_order_amount: number;
  usage_limit: number | null;
  per_user_limit: number;
  valid_from: string;
  valid_until: string;
  voucher_status: VoucherStatus;
}

export interface Order {
  id_order: number;
  order_code: string;
  id_customer: number;
  id_product: number;
  product_name_snapshot: string;
  nominal_amount_snapshot: number;
  nominal_unit_snapshot: string;
  game_user_id: string;
  game_server_id: string | null;
  unit_price: number;
  quantity: number;
  subtotal_amount: number;
  discount_amount: number;
  total_amount: number;
  order_status: OrderStatus;
  created_at: string;
  updated_at: string;
}

export interface VoucherUsage {
  id_voucher_usage: number;
  id_voucher: number;
  id_order: number;
  id_customer: number;
  discount_amount: number;
  used_at: string;
}

export interface Payment {
  id_payment: number;
  id_order: number;
  id_payment_provider: number;
  payment_method: PaymentProviderType;
  amount: number;
  payment_status: PaymentStatus;
  provider_reference: string;
  is_simulated: boolean;
  created_at: string;
  paid_at: string | null;
}

export interface TopupDelivery {
  id_delivery: number;
  id_order: number;
  id_partner: number;
  delivery_status: DeliveryStatus;
  partner_reference: string;
  delivery_result: string | null;
  sent_at: string;
  completed_at: string | null;
}

export interface Refund {
  id_refund: number;
  id_payment: number;
  reviewed_by: number | null;
  refund_amount: number;
  reason: string;
  refund_status: RefundStatus;
  requested_at: string;
  reviewed_at: string | null;
  processed_at: string | null;
}

export interface AiProvider {
  id_ai_provider: number;
  provider_name: string;
  model_name: string;
  is_simulated: boolean;
  provider_status: ActiveStatus;
}

export interface SupportTicket {
  id_ticket: number;
  id_customer: number;
  id_order: number | null;
  subject: string;
  question: string;
  ticket_status: TicketStatus;
  created_at: string;
  closed_at: string | null;
}

export interface AiResponse {
  id_response: number;
  id_ticket: number;
  id_ai_provider: number | null;
  responder_type: 'ai' | 'admin';
  response_text: string;
  created_at: string;
}

export interface MediaAsset {
  id_asset: number;
  file_name: string;
  asset_url: string;
  mime_type: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/svg+xml';
  alt_text: string | null;
  id_game: number | null;
  id_product: number | null;
  id_promotion: number | null;
  asset_status: ActiveStatus;
  created_at: string;
}

export interface ActivityLog {
  id_log: number;
  id_actor: number | null;
  action_name: string;
  entity_name: string;
  entity_id: string;
  before_data: Record<string, unknown> | null;
  after_data: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface DatabaseState {
  users: User[];
  game_partners: GamePartner[];
  games: Game[];
  products: Product[];
  payment_providers: PaymentProvider[];
  promotions: Promotion[];
  vouchers: Voucher[];
  orders: Order[];
  voucher_usages: VoucherUsage[];
  payments: Payment[];
  topup_deliveries: TopupDelivery[];
  refunds: Refund[];
  ai_providers: AiProvider[];
  support_tickets: SupportTicket[];
  ai_responses: AiResponse[];
  media_assets: MediaAsset[];
  activity_logs: ActivityLog[];
}

// Mirrors v_order_detail (1 row per order)
export interface OrderDetailView {
  id_order: number;
  order_code: string;
  order_created_at: string;
  order_status: OrderStatus;
  id_customer: number;
  customer_name: string;
  customer_email: string;
  id_game: number;
  game_name: string;
  game_category: string;
  id_product: number;
  product_name_snapshot: string;
  nominal_amount_snapshot: number;
  nominal_unit_snapshot: string;
  game_user_id: string;
  game_server_id: string | null;
  unit_price: number;
  quantity: number;
  subtotal_amount: number;
  discount_amount: number;
  total_amount: number;
  voucher_code: string | null;
  payment_attempts: number;
  latest_payment_id: number | null;
  latest_payment_method: PaymentProviderType | null;
  latest_payment_status: PaymentStatus | null;
  latest_payment_reference: string | null;
  latest_payment_at: string | null;
  successful_payment_id: number | null;
  paid_amount: number | null;
  paid_at: string | null;
  id_delivery: number | null;
  delivery_status: DeliveryStatus | null;
  partner_reference: string | null;
  delivery_sent_at: string | null;
  delivery_completed_at: string | null;
  delivery_result: string | null;
  refund_record_count: number;
  processed_refund_amount: number;
}

// Mirrors v_monthly_order_summary
export interface MonthlySummaryRow {
  order_month: string;
  total_orders: number;
  paid_orders: number;
  completed_orders: number;
  total_order_value: number;
  gross_paid_revenue: number;
  processed_refund_amount: number;
  net_revenue: number;
}

export type DatePreset = 'all' | '2026-08' | '2026-09' | '2026-10' | 'recent';
