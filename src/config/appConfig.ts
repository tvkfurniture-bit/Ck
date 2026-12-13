import type { CartItem, UserRole } from '../types/domain';

const GAS_URL_STORAGE_KEY = 'ck360_gas_api_url';
const TOKEN_STORAGE_KEY = 'ck360_session_token';

/**
 * Resolves the Google Apps Script Web App URL from Vite build env
 * or browser-configured endpoint (Web App URL is a public endpoint, not a secret).
 */
export function getGasApiUrl(): string {
  try {
    const envUrl =
      typeof import.meta !== 'undefined' &&
      (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_GAS_API_URL;
    if (envUrl && envUrl.trim()) return envUrl.trim();
  } catch {
    // Ignore in non-Vite test environments
  }
  if (typeof window !== 'undefined' && window.localStorage) {
    return (window.localStorage.getItem(GAS_URL_STORAGE_KEY) || '').trim();
  }
  return '';
}

export function setGasApiUrl(url: string): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    const clean = url.trim();
    if (clean) {
      window.localStorage.setItem(GAS_URL_STORAGE_KEY, clean);
    } else {
      window.localStorage.removeItem(GAS_URL_STORAGE_KEY);
    }
  }
}

export function getStoredToken(): string {
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  }
  return '';
}

export function setStoredToken(token: string): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }
}

export const APP_META = {
  name: 'Cloud Kitchen 360°',
  shortName: 'CK360°',
  tagline: 'Freshly Crafted Meals, Automated From Order to GST Ledger',
  currencySymbol: '₹',
  prepSlaMins: 20,
  dispatchSlaMins: 35,
  foodCostWarningPct: 35,
  loyaltyEarnPer100Inr: 5,
  maxLoyaltyRedeemPct: 25
} as const;

export const STAFF_ROLES: UserRole[] = [
  'OWNER',
  'KITCHEN_MANAGER',
  'CHEF_KDS',
  'INVENTORY_CLERK',
  'DELIVERY_COORDINATOR',
  'ACCOUNTANT'
];

export const ROLE_DEFAULT_HOME: Record<UserRole, string> = {
  OWNER: '/app/owner',
  KITCHEN_MANAGER: '/app/dashboard',
  CHEF_KDS: '/app/kds',
  INVENTORY_CLERK: '/app/inventory',
  DELIVERY_COORDINATOR: '/app/delivery',
  ACCOUNTANT: '/app/finance',
  CUSTOMER: '/account'
};

export const APP_ROUTE_ROLES: Record<string, UserRole[]> = {
  '/app/owner': ['OWNER'],
  '/app/dashboard': ['OWNER', 'KITCHEN_MANAGER', 'INVENTORY_CLERK', 'ACCOUNTANT'],
  '/app/orders': STAFF_ROLES,
  '/app/kds': ['OWNER', 'KITCHEN_MANAGER', 'CHEF_KDS'],
  '/app/delivery': ['OWNER', 'KITCHEN_MANAGER', 'DELIVERY_COORDINATOR'],
  '/app/recipes': ['OWNER', 'KITCHEN_MANAGER', 'CHEF_KDS', 'INVENTORY_CLERK', 'ACCOUNTANT'],
  '/app/inventory': ['OWNER', 'KITCHEN_MANAGER', 'INVENTORY_CLERK', 'CHEF_KDS', 'ACCOUNTANT'],
  '/app/procurement': ['OWNER', 'KITCHEN_MANAGER', 'INVENTORY_CLERK', 'ACCOUNTANT'],
  '/app/finance': ['OWNER', 'ACCOUNTANT', 'KITCHEN_MANAGER'],
  '/app/workforce': STAFF_ROLES,
  '/app/crm': ['OWNER', 'KITCHEN_MANAGER', 'ACCOUNTANT'],
  '/app/ai-assistant': ['OWNER', 'KITCHEN_MANAGER', 'INVENTORY_CLERK', 'ACCOUNTANT'],
  '/app/admin': ['OWNER', 'ACCOUNTANT']
};

export function formatInr(amount: number | string | undefined | null): string {
  const num = Number(amount || 0);
  if (!Number.isFinite(num)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(num);
}

export function formatShortDate(isoOrDate: string | undefined | null): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return String(isoOrDate);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

export function formatDateTime(iso: string | undefined | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Generates a zero-commission UPI payment deep link (compatible with GPay, PhonePe, Paytm, BHIM).
 */
export function buildUpiDeepLink(
  vpa: string,
  payeeName: string,
  amount: number,
  note: string
): string {
  const cleanVpa = vpa.trim();
  if (!cleanVpa) return '';
  const params = new URLSearchParams({
    pa: cleanVpa,
    pn: payeeName.trim() || APP_META.name,
    am: amount.toFixed(2),
    cu: 'INR',
    tn: note.slice(0, 60)
  });
  return `upi://pay?${params.toString()}`;
}

/**
 * Generates a free WhatsApp wa.me deep link for structured ordering or CRM outreach.
 */
export function buildWhatsAppOrderUrl(
  kitchenPhone: string,
  cart: CartItem[],
  customerName: string,
  totalAmount: number,
  deliveryType: string,
  addressSummary?: string
): string {
  const digits = kitchenPhone.replace(/\D/g, '');
  const fullPhone = digits.length === 10 ? `91${digits}` : digits;
  const lines = cart.map((c) => {
    const mods = c.selectedModifiers.map((m) => m.name).join(', ');
    return `• ${c.qty}x ${c.item.name}${mods ? ` (${mods})` : ''}`;
  });
  const text = [
    `*New Order — ${APP_META.name}*`,
    `Customer: ${customerName || 'Guest'}`,
    `Mode: ${deliveryType}`,
    addressSummary ? `Address: ${addressSummary}` : '',
    '',
    '*Items:*',
    ...lines,
    '',
    `*Estimated Total:* ${formatInr(totalAmount)}`
  ]
    .filter(Boolean)
    .join('\n');

  return fullPhone
    ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(text)}`
    : `https://wa.me/?text=${encodeURIComponent(text)}`;
}
