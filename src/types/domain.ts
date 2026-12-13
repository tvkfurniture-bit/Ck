export type UserRole =
  | 'OWNER'
  | 'KITCHEN_MANAGER'
  | 'CHEF_KDS'
  | 'INVENTORY_CLERK'
  | 'DELIVERY_COORDINATOR'
  | 'ACCOUNTANT'
  | 'CUSTOMER';

export type OrderChannel = 'WEB' | 'WHATSAPP' | 'SWIGGY' | 'ZOMATO' | 'PHONE';

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PREPARING'
  | 'READY'
  | 'DISPATCHED'
  | 'DELIVERED'
  | 'CANCELLED';

export type KotStatus = 'QUEUED' | 'PREPARING' | 'READY' | 'REMAKE' | 'CANCELLED';
export type KotPriority = 'NORMAL' | 'HIGH' | 'RUSH';
export type PaymentMethod = 'COD' | 'UPI' | 'AGGREGATOR';
export type PaymentStatus = 'PENDING' | 'PAID' | 'REFUNDED';
export type DeliveryType = 'DELIVERY' | 'PICKUP';
export type DietType = 'VEG' | 'NONVEG' | 'VEGAN' | 'JAIN';

export interface ApiResponse<T> {
  ok: boolean;
  code: string;
  data?: T;
  message?: string;
  meta?: {
    timestamp: string;
    version: string;
  };
}

export interface UserProfile {
  user_id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  status: 'ACTIVE' | 'SUSPENDED';
  kitchen_id: string;
  created_at: string;
  last_login: string;
}

export interface CustomerAddress {
  label: string;
  line1: string;
  area: string;
  city: string;
  pincode: string;
  landmark?: string;
}

export interface CustomerProfile {
  customer_id: string;
  user_id: string;
  name: string;
  phone: string;
  email: string;
  dob: string;
  addresses_json: string;
  loyalty_points: number;
  referral_code: string;
  referred_by: string;
  total_orders: number;
  total_spent: number;
  last_order_at: string;
  rfm_segment: string;
  computed_segment?: string;
}

export interface PublicSettings {
  business_name: string;
  tagline: string;
  fssai_number: string;
  default_gst_pct: number;
  delivery_fee_inr: number;
  free_delivery_above_inr: number;
  upi_vpa: string;
  upi_payee_name: string;
  whatsapp_order_phone: string;
  support_email: string;
  opening_time: string;
  closing_time: string;
  social_links: {
    instagram?: string;
    facebook?: string;
    x?: string;
    youtube?: string;
  };
}

export interface AdminSettings extends PublicSettings {
  kitchen_id: string;
  gstin: string;
  expense_auto_approve_limit_inr: number;
  po_owner_approval_required_above_inr: number;
  aggregator_gmail_query: string;
}

export interface MenuModifier {
  name: string;
  price: number;
}

export interface MenuItem {
  item_id: string;
  sku: string;
  name: string;
  category: string;
  diet_type: DietType;
  description: string;
  image_url: string;
  selling_price: number;
  tax_rate_pct: number;
  hsn_sac: string;
  prep_time_mins: number;
  recipe_id?: string;
  is_available: boolean;
  is_featured: boolean;
  modifiers: MenuModifier[];
  // Staff costing fields
  calculated_cost?: number;
  food_cost_pct?: number;
  contribution_margin?: number;
  has_recipe?: boolean;
  is_high_food_cost?: boolean;
}

export interface CartItem {
  item: MenuItem;
  qty: number;
  selectedModifiers: MenuModifier[];
  notes?: string;
}

export interface RecipeIngredientLine {
  line_id?: string;
  recipe_id?: string;
  inv_item_id: string;
  inv_name?: string;
  qty_required: number;
  unit: string;
  base_unit?: string;
  avg_unit_cost?: number;
  line_cost?: number;
}

export interface RecipeWithCosting {
  recipe_id: string;
  item_id: string;
  item_name: string;
  category: string;
  selling_price: number;
  yield_qty: number;
  yield_unit: string;
  loss_pct: number;
  calculated_cost: number;
  food_cost_pct: number;
  contribution_margin: number;
  is_high_food_cost: boolean;
  sop_steps: string[];
  ingredients: RecipeIngredientLine[];
  updated_at: string;
}

export interface InventoryBatch {
  batch_id: string;
  inv_item_id: string;
  grn_id: string;
  batch_code: string;
  qty_remaining: number;
  unit_cost: number;
  expiry_date: string;
  status: 'ACTIVE' | 'EXPIRED' | 'DEPLETED';
}

export interface InventoryItem {
  inv_item_id: string;
  name: string;
  category: 'RAW' | 'PACKAGING' | 'CLEANING';
  base_unit: 'g' | 'kg' | 'ml' | 'l' | 'pcs';
  current_stock: number;
  reorder_level: number;
  par_level: number;
  avg_unit_cost: number;
  preferred_supplier_id: string;
  preferred_supplier_name?: string;
  storage_zone: string;
  stock_value: number;
  is_low_stock: boolean;
  active_batches: InventoryBatch[];
}

export interface StockMovement {
  move_id: string;
  inv_item_id: string;
  item_name: string;
  base_unit: string;
  batch_id: string;
  move_type: 'GRN_IN' | 'RECIPE_OUT' | 'WASTAGE' | 'ADJUSTMENT';
  qty_delta: number;
  unit_cost: number;
  value_impact: number;
  reason: string;
  ref_id: string;
  created_by: string;
  created_at: string;
}

export interface Supplier {
  supplier_id: string;
  name: string;
  contact_person: string;
  phone: string;
  email: string;
  gstin: string;
  category: string;
  payment_terms_days: number;
  outstanding_balance: number;
  rating: number;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface PurchaseOrderLine {
  inv_item_id: string;
  name: string;
  qty: number;
  unit: string;
  unit_price: number;
  tax_pct: number;
  line_total?: number;
}

export interface PurchaseOrder {
  po_id: string;
  po_number: string;
  supplier_id: string;
  supplier_name: string;
  items: PurchaseOrderLine[];
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  status:
    | 'PR_DRAFT'
    | 'PENDING_APPROVAL'
    | 'APPROVED'
    | 'PARTIAL_GRN'
    | 'RECEIVED'
    | 'CANCELLED';
  requested_by: string;
  approved_by: string;
  expected_date: string;
  created_at: string;
}

export interface GrnRecord {
  grn_id: string;
  po_id: string;
  supplier_id: string;
  supplier_name: string;
  invoice_number: string;
  invoice_date: string;
  invoice_drive_url: string;
  items_received: Array<{
    inv_item_id: string;
    name: string;
    qty_received: number;
    unit: string;
    base_qty: number;
    unit_cost: number;
    base_unit_cost: number;
    tax_pct: number;
    line_total: number;
  }>;
  total_amount: number;
  payment_status: 'UNPAID' | 'PARTIAL' | 'PAID';
  received_by: string;
  created_at: string;
}

export interface OrderLineItem {
  item_id: string;
  sku: string;
  name: string;
  category: string;
  qty: number;
  unit_price: number;
  tax_rate_pct: number;
  modifiers: MenuModifier[];
  notes?: string;
  line_subtotal: number;
}

export interface OrderRecord {
  order_id: string;
  order_number: string;
  channel: OrderChannel;
  external_order_id: string;
  customer_id: string;
  customer_name?: string;
  customer_phone?: string;
  items: OrderLineItem[];
  subtotal: number;
  discount_amount: number;
  coupon_code: string;
  loyalty_redeemed: number;
  tax_amount: number;
  delivery_fee: number;
  total_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  utr_ref: string;
  order_status: OrderStatus;
  delivery_type: DeliveryType;
  address: Partial<CustomerAddress>;
  rider_id: string;
  created_at: string;
  delivered_at: string;
  elapsed_mins?: number;
  is_delayed?: boolean;
}

export interface KotTicket {
  kot_id: string;
  order_id: string;
  order_number: string;
  station: string;
  items_summary: OrderLineItem[];
  priority: KotPriority;
  status: KotStatus;
  assigned_chef_id: string;
  started_at: string;
  completed_at: string;
  prep_seconds: number;
  remake_reason: string;
  channel: OrderChannel;
  delivery_type: DeliveryType;
  order_created_at: string;
  elapsed_mins: number;
  is_sla_breached: boolean;
}

export interface FinancialLedgerEntry {
  entry_id: string;
  entry_date: string;
  type: 'SALE' | 'EXPENSE' | 'SUPPLIER_PAY' | 'REFUND' | 'PETTY_CASH';
  category: string;
  description: string;
  ref_id: string;
  payment_mode: string;
  gross_amount: number;
  tax_amount: number;
  net_amount: number;
  gstin_party: string;
  approval_status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approved_by: string;
  receipt_url: string;
  created_by: string;
  created_at: string;
}

export interface DailyReconciliation {
  recon_id: string;
  recon_date: string;
  opening_cash: number;
  cash_sales: number;
  upi_sales: number;
  aggregator_sales: number;
  cash_expenses: number;
  expected_cash: number;
  actual_cash: number;
  variance: number;
  notes: string;
  closed_by: string;
  verified_by: string;
}

export interface PnlAndGstSummary {
  period: { fromDate: string; toDate: string };
  pnl: {
    totalOrders: number;
    grossSales: number;
    discounts: number;
    refundsTotal: number;
    outputGst: number;
    netSalesExTax: number;
    cogs: number;
    foodCostPct: number;
    grossProfit: number;
    wastageCost: number;
    operatingExpenses: number;
    netProfit: number;
    netMarginPct: number;
  };
  gst: {
    taxableSales: number;
    outputCgst: number;
    outputSgst: number;
    totalOutputGst: number;
    inputTaxCredit: number;
    netGstPayable: number;
  };
  totalPayables: number;
  channelBreakdown: Record<string, { orders: number; revenue: number; tax: number }>;
  expenseByCategory: Record<string, number>;
}

export interface EmployeeProfile {
  emp_id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  job_title: string;
  department: string;
  hire_date: string;
  monthly_salary: number;
  hourly_rate: number;
  status: string;
  kots_completed: number;
  deliveries_completed: number;
}

export interface ShiftAttendance {
  shift_id: string;
  emp_id: string;
  emp_name: string;
  job_title: string;
  shift_date: string;
  start_time: string;
  end_time: string;
  check_in_at: string;
  check_out_at: string;
  leave_status: 'NONE' | 'REQUESTED' | 'APPROVED' | 'REJECTED';
  calendar_event_id: string;
  tasks: Array<{ title: string; done: boolean }>;
}

export interface CouponCampaign {
  campaign_id: string;
  code: string;
  title: string;
  discount_type: 'PCT' | 'FLAT';
  discount_value: number;
  min_order: number;
  max_discount: number;
  usage_limit: number;
  used_count: number;
  valid_from: string;
  valid_to: string;
  channel_scope: string;
  status: 'ACTIVE' | 'PAUSED';
  attributed_revenue?: number;
  attributed_discount?: number;
  attributed_orders?: number;
}

export interface CrmTicket {
  ticket_id: string;
  type: 'FEEDBACK' | 'COMPLAINT' | 'CATERING_LEAD' | 'SUPPORT';
  customer_id: string;
  order_id: string;
  rating: number;
  subject: string;
  message: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  assigned_to: string;
  created_at: string;
}

export interface SopChecklist {
  doc_id: string;
  title: string;
  category: 'SOP' | 'CHECKLIST' | 'LICENSE' | 'REPORT';
  role_scope: string;
  checklist_items: Array<{ label: string; required?: boolean }>;
  drive_url: string;
  last_completed_at: string;
  completed_by: string;
}

export interface AppNotification {
  notif_id: string;
  target_role: string;
  target_user_id: string;
  severity: 'INFO' | 'WARNING' | 'CRITICAL';
  title: string;
  message: string;
  is_read: boolean | string;
  created_at: string;
}

export interface AuditLogEntry {
  log_id: string;
  actor_id: string;
  actor_role: string;
  action: string;
  entity: string;
  entity_id: string;
  diff_json: string;
  timestamp: string;
}

export interface BiDashboardData {
  livePulse: {
    todayOrders: number;
    todayRevenue: number;
    activeKotsCount: number;
    delayedOrders: number;
    lowStockCount: number;
    expiringBatchesCount: number;
    pendingPoApprovals: number;
    pendingExpenseApprovals: number;
    staffCheckedInToday: number;
  };
  pendingApprovals: {
    purchaseOrders: PurchaseOrder[];
    expenses: FinancialLedgerEntry[];
  };
  pnlSummary: PnlAndGstSummary;
  dailyTrend: Array<{ date: string; orders: number; revenue: number; wastage: number }>;
  peakHours: Array<{ hour: number; label: string; orders: number; revenue: number }>;
  menuEngineering: Array<{
    item_id: string;
    name: string;
    category: string;
    qty_sold: number;
    revenue: number;
    selling_price: number;
    recipe_cost: number;
    unit_margin: number;
    food_cost_pct: number;
    quadrant: 'STAR' | 'PLOWHORSE' | 'PUZZLE' | 'DOG';
  }>;
}

export interface AiAssistantResponse {
  mode: 'GEMINI_LIVE' | 'DETERMINISTIC_FALLBACK';
  geminiConfigured: boolean;
  answer: string;
  groundedContext: Record<string, unknown>;
}
