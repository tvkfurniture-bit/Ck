import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  getGasApiUrl,
  getStoredToken,
  setGasApiUrl,
  setStoredToken,
  STAFF_ROLES
} from '../config/appConfig';
import { apiClient, ApiError, round2 } from '../services/apiClient';
import type {
  CartItem,
  CustomerProfile,
  MenuItem,
  MenuModifier,
  PublicSettings,
  UserProfile,
  UserRole
} from '../types/domain';

export interface ToastItem {
  id: string;
  variant: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
}

interface AuthContextValue {
  user: UserProfile | null;
  customer: CustomerProfile | null;
  authLoading: boolean;
  isStaff: boolean;
  hasRole: (roles: UserRole[]) => boolean;
  backendConfigured: boolean;
  hasOwner: boolean | null;
  publicSettings: PublicSettings;
  refreshSession: () => Promise<void>;
  refreshPublicSettings: () => Promise<void>;
  configureBackendUrl: (url: string) => Promise<void>;
  loginUser: (email: string, password: string) => Promise<UserProfile>;
  registerUser: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    dob?: string;
    referred_by?: string;
  }) => Promise<UserProfile>;
  logoutUser: () => Promise<void>;
  // Cart state
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (item: MenuItem, qty?: number, modifiers?: MenuModifier[], notes?: string) => void;
  updateCartItemQty: (index: number, nextQty: number) => void;
  removeCartItem: (index: number) => void;
  clearCart: () => void;
  // Toast notifications
  toasts: ToastItem[];
  showToast: (variant: ToastItem['variant'], title: string, message?: string) => void;
  dismissToast: (id: string) => void;
}

const DEFAULT_PUBLIC_SETTINGS: PublicSettings = {
  business_name: 'Cloud Kitchen 360°',
  tagline: 'Freshly Crafted Meals, Engineered for Speed & Hygiene',
  fssai_number: 'PENDING_CONFIGURATION',
  default_gst_pct: 5,
  delivery_fee_inr: 30,
  free_delivery_above_inr: 399,
  upi_vpa: '',
  upi_payee_name: 'Cloud Kitchen 360',
  whatsapp_order_phone: '',
  support_email: '',
  opening_time: '10:00',
  closing_time: '23:00',
  social_links: {}
};

const CART_STORAGE_KEY = 'ck360_cart_v1';

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [customer, setCustomer] = useState<CustomerProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [backendConfigured, setBackendConfigured] = useState<boolean>(Boolean(getGasApiUrl()));
  const [hasOwner, setHasOwner] = useState<boolean | null>(null);
  const [publicSettings, setPublicSettings] = useState<PublicSettings>(DEFAULT_PUBLIC_SETTINGS);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (raw) return JSON.parse(raw) as CartItem[];
    } catch {
      // Ignore corrupt storage
    }
    return [];
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (variant: ToastItem['variant'], title: string, message?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-4), { id, variant, title, message }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const refreshPublicSettings = useCallback(async () => {
    if (!getGasApiUrl()) return;
    try {
      const data = await apiClient.getPublicMenu();
      if (data?.settings) {
        setPublicSettings(data.settings);
      }
    } catch {
      // Public menu settings fallback gracefully if backend not yet initialized
    }
  }, []);

  const refreshSession = useCallback(async () => {
    const url = getGasApiUrl();
    setBackendConfigured(Boolean(url));
    if (!url) {
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    try {
      const health = await apiClient.health();
      setHasOwner(health.hasOwner);
    } catch {
      setHasOwner(null);
    }

    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setCustomer(null);
      setAuthLoading(false);
      return;
    }

    try {
      const me = await apiClient.getMe();
      setUser(me.user);
      setCustomer(me.customer);
    } catch (err) {
      if (err instanceof ApiError && err.isUnauthorized) {
        setStoredToken('');
        setUser(null);
        setCustomer(null);
      }
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
    void refreshPublicSettings();
  }, [refreshSession, refreshPublicSettings]);

  const configureBackendUrl = useCallback(
    async (url: string) => {
      setGasApiUrl(url);
      setBackendConfigured(Boolean(url.trim()));
      await refreshSession();
      await refreshPublicSettings();
    },
    [refreshPublicSettings, refreshSession]
  );

  const loginUser = useCallback(async (email: string, password: string) => {
    const res = await apiClient.login({ email, password });
    setStoredToken(res.token);
    setUser(res.user);
    setCustomer(res.customer);
    return res.user;
  }, []);

  const registerUser = useCallback(
    async (payload: {
      name: string;
      email: string;
      phone: string;
      password: string;
      dob?: string;
      referred_by?: string;
    }) => {
      const res = await apiClient.registerCustomer(payload);
      setStoredToken(res.token);
      setUser(res.user);
      setCustomer(res.customer);
      return res.user;
    },
    []
  );

  const logoutUser = useCallback(async () => {
    try {
      if (getStoredToken()) {
        await apiClient.logout();
      }
    } catch {
      // Proceed with local session teardown even if network fails
    } finally {
      setStoredToken('');
      setUser(null);
      setCustomer(null);
    }
  }, []);

  const addToCart = useCallback(
    (item: MenuItem, qty = 1, modifiers: MenuModifier[] = [], notes = '') => {
      setCart((prev) => {
        const modSig = modifiers
          .map((m) => m.name)
          .sort()
          .join('|');
        const idx = prev.findIndex(
          (c) =>
            c.item.item_id === item.item_id &&
            c.selectedModifiers
              .map((m) => m.name)
              .sort()
              .join('|') === modSig &&
            (c.notes || '') === notes
        );
        if (idx >= 0) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], qty: copy[idx].qty + qty };
          return copy;
        }
        return [...prev, { item, qty, selectedModifiers: modifiers, notes }];
      });
    },
    []
  );

  const updateCartItemQty = useCallback((index: number, nextQty: number) => {
    setCart((prev) => {
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== index);
      }
      return prev.map((c, i) => (i === index ? { ...c, qty: nextQty } : c));
    });
  }, []);

  const removeCartItem = useCallback((index: number) => {
    setCart((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = useMemo(
    () => cart.reduce((acc, c) => acc + c.qty, 0),
    [cart]
  );

  const cartSubtotal = useMemo(() => {
    const sum = cart.reduce((acc, c) => {
      const modPrice = c.selectedModifiers.reduce((mAcc, m) => mAcc + Number(m.price || 0), 0);
      return acc + (Number(c.item.selling_price || 0) + modPrice) * c.qty;
    }, 0);
    return round2(sum);
  }, [cart]);

  const isStaff = useMemo(
    () => Boolean(user && STAFF_ROLES.includes(user.role)),
    [user]
  );

  const hasRole = useCallback(
    (roles: UserRole[]) => Boolean(user && roles.includes(user.role)),
    [user]
  );

  const value: AuthContextValue = {
    user,
    customer,
    authLoading,
    isStaff,
    hasRole,
    backendConfigured,
    hasOwner,
    publicSettings,
    refreshSession,
    refreshPublicSettings,
    configureBackendUrl,
    loginUser,
    registerUser,
    logoutUser,
    cart,
    cartCount,
    cartSubtotal,
    addToCart,
    updateCartItemQty,
    removeCartItem,
    clearCart,
    toasts,
    showToast,
    dismissToast
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider.');
  }
  return ctx;
}
