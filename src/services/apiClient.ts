import { APP_META, getGasApiUrl, getStoredToken } from '../config/appConfig';
import type {
  AdminSettings,
  AiAssistantResponse,
  ApiResponse,
  AppNotification,
  AuditLogEntry,
  BiDashboardData,
  CartItem,
  CouponCampaign,
  CrmTicket,
  CustomerProfile,
  DailyReconciliation,
  EmployeeProfile,
  FinancialLedgerEntry,
  GrnRecord,
  InventoryItem,
  KotTicket,
  MenuItem,
  OrderRecord,
  PnlAndGstSummary,
  PublicSettings,
  PurchaseOrder,
  RecipeWithCosting,
  ShiftAttendance,
  SopChecklist,
  StockMovement,
  Supplier,
  UserProfile
} from '../types/domain';

export class ApiError extends Error {
  public readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }

  get isUnauthorized(): boolean {
    return this.code === 'UNAUTHORIZED';
  }

  get isNotConfigured(): boolean {
    return this.code === 'NOT_CONFIGURED';
  }
}

/**
 * Sends a single JSON action request to the authoritative Google Apps Script Web App.
 * Uses text/plain Content-Type to prevent browser CORS preflight failures on GAS.
 */
export async function callGasApi<T>(
  action: string,
  payload?: Record<string, unknown>,
  tokenOverride?: string
): Promise<T> {
  const url = getGasApiUrl();
  if (!url) {
    throw new ApiError(
      'NOT_CONFIGURED',
      'Google Apps Script Web App URL is not configured. Open Connection Setup to link your backend.'
    );
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        action,
        token: tokenOverride !== undefined ? tokenOverride : getStoredToken(),
        payload: payload || {}
      })
    });
  } catch (networkErr) {
    throw new ApiError(
      'NETWORK_ERROR',
      'Unable to reach Google Apps Script backend. Check internet connection and Web App URL.'
    );
  }

  let parsed: ApiResponse<T>;
  try {
    const text = await response.text();
    parsed = JSON.parse(text) as ApiResponse<T>;
  } catch {
    throw new ApiError(
      'INVALID_RESPONSE',
      'Backend returned an unexpected non-JSON response. Verify Web App deployment permissions ("Anyone").'
    );
  }

  if (!parsed.ok) {
    throw new ApiError(
      parsed.code || 'SERVER_ERROR',
      parsed.message || 'Request failed.'
    );
  }

  return parsed.data as T;
}

// ============================================================================
// DETERMINISTIC CLIENT PREVIEW & UTILITY HELPERS (Authoritative Math Mirrors)
// ============================================================================

export function round2(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function convertInventoryUnit(
  qty: number,
  fromUnit: string,
  toBaseUnit: string
): number {
  if (!Number.isFinite(qty) || qty < 0) {
    throw new Error('Invalid quantity for unit conversion.');
  }
  const f = fromUnit.trim().toLowerCase();
  const t = toBaseUnit.trim().toLowerCase();
  if (f === t) return qty;
  if (f === 'kg' && t === 'g') return qty * 1000;
  if (f === 'g' && t === 'kg') return qty / 1000;
  if ((f === 'l' || f === 'ltr' || f === 'liter') && t === 'ml') return qty * 1000;
  if (f === 'ml' && (t === 'l' || t === 'ltr' || t === 'liter')) return qty / 1000;
  throw new Error(`Incompatible units: ${fromUnit} -> ${toBaseUnit}`);
}

export function computeRecipeCostPreview(
  ingredients: Array<{
    qty_required: number;
    unit: string;
    base_unit: string;
    avg_unit_cost: number;
  }>,
  yieldQty: number,
  lossPct: number,
  sellingPrice: number
): {
  rawBatchCost: number;
  effectiveYield: number;
  perPortionCost: number;
  foodCostPct: number;
  contributionMargin: number;
} {
  let rawBatchCost = 0;
  for (const ln of ingredients) {
    const baseQty = convertInventoryUnit(ln.qty_required, ln.unit, ln.base_unit);
    rawBatchCost += round2(baseQty * ln.avg_unit_cost);
  }
  rawBatchCost = round2(rawBatchCost);
  const y = yieldQty > 0 ? yieldQty : 1;
  const loss = Math.min(Math.max(lossPct || 0, 0), 90);
  const effectiveYield = Math.max(0.01, y * (1 - loss / 100));
  const perPortionCost = round2(rawBatchCost / effectiveYield);
  const foodCostPct = sellingPrice > 0 ? round2((perPortionCost / sellingPrice) * 100) : 0;
  const contributionMargin = round2(sellingPrice - perPortionCost);

  return {
    rawBatchCost,
    effectiveYield,
    perPortionCost,
    foodCostPct,
    contributionMargin
  };
}

export function computeCartTotalsPreview(
  cart: CartItem[],
  settings: Pick<PublicSettings, 'delivery_fee_inr' | 'free_delivery_above_inr'>,
  couponDiscount: number,
  requestedLoyaltyPoints: number,
  availableLoyaltyPoints: number,
  deliveryType: 'DELIVERY' | 'PICKUP'
): {
  subtotal: number;
  couponDiscount: number;
  loyaltyPointsUsed: number;
  loyaltyDiscount: number;
  totalDiscount: number;
  taxAmount: number;
  deliveryFee: number;
  grandTotal: number;
} {
  let subtotal = 0;
  const lineTotals = cart.map((c) => {
    const modSum = c.selectedModifiers.reduce((a, m) => a + Number(m.price || 0), 0);
    const unitPrice = round2(c.item.selling_price + modSum);
    const lineSub = round2(unitPrice * c.qty);
    subtotal += lineSub;
    return { lineSub, taxRatePct: Number(c.item.tax_rate_pct || 5) };
  });
  subtotal = round2(subtotal);

  const safeCouponDisc = Math.min(round2(Math.max(0, couponDiscount)), subtotal);
  const afterCoupon = Math.max(0, subtotal - safeCouponDisc);
  const maxLoyaltyInr = round2((afterCoupon * APP_META.maxLoyaltyRedeemPct) / 100);
  const loyaltyPointsUsed = Math.min(
    Math.max(0, Math.floor(requestedLoyaltyPoints)),
    Math.max(0, Math.floor(availableLoyaltyPoints)),
    Math.floor(maxLoyaltyInr)
  );
  const loyaltyDiscount = round2(loyaltyPointsUsed);
  const totalDiscount = round2(safeCouponDisc + loyaltyDiscount);

  const ratio = subtotal > 0 ? Math.max(0, (subtotal - totalDiscount) / subtotal) : 1;
  let taxAmount = 0;
  for (const lt of lineTotals) {
    taxAmount += ((lt.lineSub * ratio) * lt.taxRatePct) / 100;
  }
  taxAmount = round2(taxAmount);

  let deliveryFee = 0;
  if (deliveryType === 'DELIVERY' && subtotal > 0) {
    const freeThreshold = Number(settings.free_delivery_above_inr || 0);
    if (freeThreshold <= 0 || subtotal < freeThreshold) {
      deliveryFee = round2(Number(settings.delivery_fee_inr || 0));
    }
  }

  const grandTotal = round2(Math.max(0, subtotal - totalDiscount + taxAmount + deliveryFee));
  return {
    subtotal,
    couponDiscount: safeCouponDisc,
    loyaltyPointsUsed,
    loyaltyDiscount,
    totalDiscount,
    taxAmount,
    deliveryFee,
    grandTotal
  };
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<unknown>>
): void {
  const lines = [
    headers.map(sanitizeCsvCell).join(','),
    ...rows.map((r) => r.map(sanitizeCsvCell).join(','))
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function parseCsvText(csvText: string): Array<Record<string, string>> {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const splitRow = (line: string) => {
    const cols: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cols.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    cols.push(cur.trim());
    return cols;
  };
  const headers = splitRow(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, '_'));
  return lines.slice(1).map((line) => {
    const vals = splitRow(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = vals[idx] || '';
    });
    return obj;
  });
}

// ============================================================================
// TYPED BACKEND API CLIENT
// ============================================================================

export const apiClient = {
  // Public & Auth
  health: () =>
    callGasApi<{ status: string; app: string; version: string; hasOwner: boolean }>('health'),
  initSystem: () =>
    callGasApi<{ initializedTabs: number; seededSettings: number }>('initSystem'),
  bootstrapOwner: (payload: { name: string; email: string; phone: string; password: string }) =>
    callGasApi<{ user: UserProfile }>('bootstrapOwner', payload),
  registerCustomer: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    dob?: string;
    referred_by?: string;
  }) =>
    callGasApi<{
      token: string;
      expires_at: string;
      user: UserProfile;
      customer: CustomerProfile;
    }>('registerCustomer', payload),
  login: (payload: { email: string; password: string }) =>
    callGasApi<{
      token: string;
      expires_at: string;
      user: UserProfile;
      customer: CustomerProfile | null;
    }>('login', payload),
  logout: () => callGasApi<{ loggedOut: boolean }>('logout'),
  getMe: () =>
    callGasApi<{ user: UserProfile; customer: CustomerProfile | null }>('getMe'),
  changePassword: (payload: { currentPassword: string; newPassword: string }) =>
    callGasApi<{ updated: boolean }>('changePassword', payload),

  // Public Storefront
  getPublicMenu: () =>
    callGasApi<{
      items: MenuItem[];
      categories: Array<{ name: string; count: number }>;
      settings: PublicSettings;
    }>('getPublicMenu'),
  getMenuItemDetail: (itemId: string) =>
    callGasApi<{
      item: MenuItem;
      verifiedReviews: Array<{
        ticket_id: string;
        rating: number;
        subject: string;
        message: string;
        created_at: string;
      }>;
    }>('getMenuItemDetail', { item_id: itemId }),
  validateCouponPublic: (payload: { code: string; subtotal: number; channel?: string }) =>
    callGasApi<{ coupon: CouponCampaign | null; discount: number; error: string }>(
      'validateCouponPublic',
      payload
    ),
  trackOrderPublic: (payload: { order_number: string; phone_last4: string }) =>
    callGasApi<{
      order_number: string;
      order_status: string;
      delivery_type: string;
      payment_method: string;
      payment_status: string;
      total_amount: number;
      created_at: string;
      delivered_at: string;
      items_summary: Array<{ name: string; qty: number }>;
    }>('trackOrderPublic', payload),
  submitPublicLead: (payload: {
    type?: 'CATERING_LEAD' | 'SUPPORT';
    contact_info: string;
    subject: string;
    message: string;
  }) => callGasApi<CrmTicket>('submitPublicLead', payload),

  // Notifications
  listNotifications: () => callGasApi<AppNotification[]>('listNotifications'),
  markNotificationRead: (notifId: string) =>
    callGasApi<AppNotification>('markNotificationRead', { notif_id: notifId }),

  // Customer Portal
  createCustomerOrder: (payload: Record<string, unknown>) =>
    callGasApi<{ order: OrderRecord; kot: KotTicket; emailResult: { sent: boolean; reason: string } }>(
      'createCustomerOrder',
      payload
    ),
  getMyOrders: () => callGasApi<OrderRecord[]>('getMyOrders'),
  updateMyProfile: (payload: {
    name?: string;
    dob?: string;
    addresses?: Array<Record<string, string>>;
  }) => callGasApi<CustomerProfile>('updateMyProfile', payload),
  getMyLoyaltyAndSupport: () =>
    callGasApi<{
      customer: CustomerProfile;
      referredCount: number;
      myTickets: CrmTicket[];
      activeCoupons: CouponCampaign[];
    }>('getMyLoyaltyAndSupport'),
  submitCustomerTicket: (payload: {
    type: 'FEEDBACK' | 'COMPLAINT' | 'SUPPORT';
    order_id?: string;
    rating?: number;
    subject: string;
    message: string;
  }) => callGasApi<CrmTicket>('submitCustomerTicket', payload),

  // Orders, KDS & Delivery
  getLiveOperationsDelta: () =>
    callGasApi<{
      timestamp: string;
      todayOrders: number;
      todayRevenue: number;
      delayedOrders: number;
      kds: {
        tickets: KotTicket[];
        productivity: {
          activeCount: number;
          completedToday: number;
          avgPrepMinsToday: number;
          remakesToday: number;
        };
      };
      unreadNotifications: number;
    }>('getLiveOperationsDelta'),
  listOrders: (filters?: { status?: string; channel?: string; limit?: number }) =>
    callGasApi<OrderRecord[]>('listOrders', filters),
  createStaffOrder: (payload: Record<string, unknown>) =>
    callGasApi<{ order: OrderRecord; kot: KotTicket }>('createStaffOrder', payload),
  updateOrderStatus: (payload: {
    order_id: string;
    order_status: string;
    payment_status?: string;
    utr_ref?: string;
    reason?: string;
  }) => callGasApi<OrderRecord>('updateOrderStatus', payload),
  importAggregatorCsv: (rows: Array<Record<string, unknown>>) =>
    callGasApi<{ imported: number; skippedDuplicates: number; errors: string[] }>(
      'importAggregatorCsv',
      { rows }
    ),
  syncAggregatorGmail: () =>
    callGasApi<{ processedEmails: number; importedOrders: number; reviewQueue: number }>(
      'syncAggregatorGmail'
    ),
  getKdsBoard: () =>
    callGasApi<{
      tickets: KotTicket[];
      productivity: {
        activeCount: number;
        completedToday: number;
        avgPrepMinsToday: number;
        remakesToday: number;
      };
    }>('getKdsBoard'),
  updateKotStatus: (payload: {
    kot_id: string;
    status: string;
    priority?: string;
    remake_reason?: string;
  }) => callGasApi<KotTicket>('updateKotStatus', payload),
  getDeliveryDashboard: () =>
    callGasApi<{
      riders: Array<{ user_id: string; name: string; phone: string }>;
      activeDeliveries: OrderRecord[];
    }>('getDeliveryDashboard'),
  assignRiderAndDispatch: (payload: { order_id: string; rider_id: string }) =>
    callGasApi<OrderRecord>('assignRiderAndDispatch', payload),

  // Menu & Recipes
  listMenuWithCosting: () => callGasApi<MenuItem[]>('listMenuWithCosting'),
  saveMenuItem: (payload: Record<string, unknown>) =>
    callGasApi<MenuItem>('saveMenuItem', payload),
  toggleMenuAvailability: (itemId: string, isAvailable: boolean) =>
    callGasApi<MenuItem>('toggleMenuAvailability', {
      item_id: itemId,
      is_available: isAvailable
    }),
  listRecipes: () => callGasApi<RecipeWithCosting[]>('listRecipes'),
  saveRecipe: (payload: Record<string, unknown>) =>
    callGasApi<RecipeWithCosting>('saveRecipe', payload),

  // Inventory & Procurement
  listInventory: () =>
    callGasApi<{
      items: InventoryItem[];
      expiringSoonBatches: Array<Record<string, unknown>>;
      expiredBatches: Array<Record<string, unknown>>;
      lowStockCount: number;
    }>('listInventory'),
  saveInventoryItem: (payload: Record<string, unknown>) =>
    callGasApi<InventoryItem>('saveInventoryItem', payload),
  logWastageOrReconcile: (payload: {
    mode: 'WASTAGE' | 'RECONCILE';
    inv_item_id: string;
    batch_id?: string;
    qty_or_physical: number;
    reason: string;
  }) => callGasApi<{ movement: StockMovement; new_stock: number }>('logWastageOrReconcile', payload),
  listStockMovements: (limit?: number) =>
    callGasApi<StockMovement[]>('listStockMovements', { limit }),
  listSuppliers: () => callGasApi<Supplier[]>('listSuppliers'),
  saveSupplier: (payload: Record<string, unknown>) =>
    callGasApi<Supplier>('saveSupplier', payload),
  getSupplierPriceComparison: () =>
    callGasApi<
      Array<{
        inv_item_id: string;
        item_name: string;
        base_unit: string;
        supplier_id: string;
        supplier_name: string;
        last_unit_cost: number;
        last_date: string;
      }>
    >('getSupplierPriceComparison'),
  listPurchaseOrders: () => callGasApi<PurchaseOrder[]>('listPurchaseOrders'),
  createPurchaseOrder: (payload: Record<string, unknown>) =>
    callGasApi<PurchaseOrder>('createPurchaseOrder', payload),
  approvePurchaseOrder: (poId: string, approve: boolean) =>
    callGasApi<{ po: PurchaseOrder; emailDispatch: { sent: boolean; reason: string } }>(
      'approvePurchaseOrder',
      { po_id: poId, approve }
    ),
  listGrnRecords: () => callGasApi<GrnRecord[]>('listGrnRecords'),
  recordGrn: (payload: Record<string, unknown>) =>
    callGasApi<{ grn: GrnRecord; recostedRecipes: number }>('recordGrn', payload),
  recordSupplierPayment: (payload: {
    grn_id: string;
    amount_paid: number;
    payment_mode: string;
    reference?: string;
  }) => callGasApi<{ grn: GrnRecord; nextOutstanding: number }>('recordSupplierPayment', payload),
  scanLowStockPRs: () =>
    callGasApi<{ draftedPos: number; lowStockItems: number; expiringBatches: number }>(
      'scanLowStockPRs'
    ),

  // Finance, GST & Workforce
  listFinancialLedger: (filters?: { fromDate?: string; toDate?: string; type?: string }) =>
    callGasApi<FinancialLedgerEntry[]>('listFinancialLedger', filters),
  recordExpense: (payload: Record<string, unknown>) =>
    callGasApi<FinancialLedgerEntry>('recordExpense', payload),
  approveExpense: (entryId: string, approve: boolean) =>
    callGasApi<FinancialLedgerEntry>('approveExpense', { entry_id: entryId, approve }),
  submitDailyReconciliation: (payload: {
    recon_date: string;
    opening_cash: number;
    actual_cash: number;
    notes?: string;
  }) => callGasApi<DailyReconciliation>('submitDailyReconciliation', payload),
  listDailyReconciliations: () =>
    callGasApi<DailyReconciliation[]>('listDailyReconciliations'),
  getPnlAndGst: (fromDate?: string, toDate?: string) =>
    callGasApi<PnlAndGstSummary>('getPnlAndGst', { fromDate, toDate }),
  listWorkforce: () =>
    callGasApi<{ employees: EmployeeProfile[]; shifts: ShiftAttendance[] }>('listWorkforce'),
  updateEmployeeProfile: (payload: Record<string, unknown>) =>
    callGasApi<EmployeeProfile>('updateEmployeeProfile', payload),
  scheduleShift: (payload: Record<string, unknown>) =>
    callGasApi<ShiftAttendance>('scheduleShift', payload),
  punchAttendance: (mode: 'CHECK_IN' | 'CHECK_OUT') =>
    callGasApi<ShiftAttendance>('punchAttendance', { mode }),
  handleLeave: (payload: Record<string, unknown>) =>
    callGasApi<ShiftAttendance>('handleLeave', payload),

  // CRM, Marketing & SOPs
  getCrmOverview: () =>
    callGasApi<{
      customers: CustomerProfile[];
      segments: Record<string, number>;
      coupons: CouponCampaign[];
      tickets: CrmTicket[];
      emailQuota: { remainingGoogleQuota: number; sentTodayByApp: number; safeCap: number };
    }>('getCrmOverview'),
  updateTicketStatus: (ticketId: string, status: string) =>
    callGasApi<CrmTicket>('updateTicketStatus', { ticket_id: ticketId, status }),
  saveCoupon: (payload: Record<string, unknown>) =>
    callGasApi<CouponCampaign>('saveCoupon', payload),
  launchCampaign: (payload: {
    segment: string;
    subject: string;
    message: string;
    coupon_code?: string;
  }) =>
    callGasApi<{
      targetCount: number;
      sentEmails: number;
      skippedQuota: number;
      whatsappQueue: Array<{ customer_id: string; name: string; phone: string; wa_url: string }>;
      emailQuota: { remainingGoogleQuota: number; sentTodayByApp: number; safeCap: number };
    }>('launchCampaign', payload),
  listSopChecklists: () => callGasApi<SopChecklist[]>('listSopChecklists'),
  saveSopChecklist: (payload: Record<string, unknown>) =>
    callGasApi<SopChecklist>('saveSopChecklist', payload),
  completeSopChecklist: (docId: string) =>
    callGasApi<SopChecklist>('completeSopChecklist', { doc_id: docId }),

  // BI & AI
  getBiAndOwnerDashboard: (days?: number) =>
    callGasApi<BiDashboardData>('getBiAndOwnerDashboard', { days }),
  getDemandForecast: () =>
    callGasApi<{
      windowDays: number;
      dishForecast: Array<{
        item_id: string;
        name: string;
        sold_last_28d: number;
        projected_next_7d: number;
      }>;
      ingredientShortfalls: Array<{
        inv_item_id: string;
        name: string;
        base_unit: string;
        current_stock: number;
        projected_7d_need: number;
        recommended_buy: number;
      }>;
    }>('getDemandForecast'),
  getOperationalAnomalies: () =>
    callGasApi<Array<{ severity: string; area: string; detail: string }>>(
      'getOperationalAnomalies'
    ),
  askAiAssistant: (question: string) =>
    callGasApi<AiAssistantResponse>('askAiAssistant', { question }),

  // Admin & Drive
  listStaffUsers: () => callGasApi<UserProfile[]>('listStaffUsers'),
  createStaffUser: (payload: Record<string, unknown>) =>
    callGasApi<UserProfile>('createStaffUser', payload),
  updateStaffUser: (payload: Record<string, unknown>) =>
    callGasApi<UserProfile>('updateStaffUser', payload),
  listAuditLogs: (limit?: number, entity?: string) =>
    callGasApi<AuditLogEntry[]>('listAuditLogs', { limit, entity }),
  uploadDriveFile: (payload: {
    folderKey: 'INVOICES' | 'MENU_IMAGES' | 'SOPS' | 'REPORTS';
    fileName: string;
    mimeType: string;
    base64Data: string;
    isPublicReadable?: boolean;
  }) =>
    callGasApi<{
      fileId: string;
      name: string;
      viewUrl: string;
      imageUrl: string;
      sizeBytes: number;
    }>('uploadDriveFile', payload),
  runBackupNow: () =>
    callGasApi<{
      jsonFileId: string;
      jsonFileName: string;
      sheetCopyId: string;
      prunedCount: number;
      timestamp: string;
    }>('runBackupNow'),
  listBackups: () =>
    callGasApi<
      Array<{
        fileId: string;
        name: string;
        mimeType: string;
        sizeBytes: number;
        createdAt: string;
        url: string;
      }>
    >('listBackups'),
  getAdminSettings: () =>
    callGasApi<{
      settings: AdminSettings;
      geminiConfigured: boolean;
      emailQuota: { remainingGoogleQuota: number; sentTodayByApp: number; safeCap: number };
    }>('getAdminSettings'),
  saveAdminSettings: (settings: Partial<AdminSettings>) =>
    callGasApi<AdminSettings>('saveAdminSettings', { settings }),
  installTriggers: () => callGasApi<{ installed: number }>('installTriggers')
};
