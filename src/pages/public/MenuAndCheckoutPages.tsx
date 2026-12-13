import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  Check,
  Clock,
  Copy,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  Search,
  Share2,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Utensils
} from 'lucide-react';
import {
  buildUpiDeepLink,
  buildWhatsAppOrderUrl,
  formatDateTime,
  formatInr
} from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { apiClient, computeCartTotalsPreview } from '../../services/apiClient';
import type {
  CustomerAddress,
  DietType,
  MenuItem,
  MenuModifier,
  PaymentMethod
} from '../../types/domain';
import { PublicLayout } from '../../components/layout/Layouts';
import {
  Badge,
  Button,
  Card,
  DietIndicator,
  EmptyState,
  InputField,
  Modal,
  SkeletonBlock
} from '../../components/ui/Primitives';
import { DishThumbnail } from '../../components/ui/VisualAssets';

// ============================================================================
// 1. DIGITAL MENU & 3-PANE ORDERING WORKSPACE (Chili POS + D.CC Layout)
// ============================================================================
export const MenuPage: React.FC = () => {
  const {
    user,
    customer,
    isStaff,
    publicSettings,
    backendConfigured,
    cart,
    cartCount,
    addToCart,
    updateCartItemQty,
    removeCartItem,
    clearCart,
    showToast
  } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [items, setItems] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<Array<{ name: string; count: number }>>([]);
  const [loading, setLoading] = useState(false);

  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [dietFilter, setDietFilter] = useState<'ALL' | DietType>('ALL');

  // Modifier modal for dishes with customizable add-ons
  const [modModalItem, setModModalItem] = useState<MenuItem | null>(null);
  const [selectedMods, setSelectedMods] = useState<MenuModifier[]>([]);
  const [itemNote, setItemNote] = useState('');

  // Checkout state in Right Order Summary Rail
  const [deliveryType, setDeliveryType] = useState<'DELIVERY' | 'PICKUP'>(
    searchParams.get('mode') === 'PICKUP' ? 'PICKUP' : 'DELIVERY'
  );
  const [paymentMode, setPaymentMode] = useState<'COD' | 'UPI' | 'WHATSAPP'>('COD');
  const [couponInput, setCouponInput] = useState(searchParams.get('coupon') || '');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number } | null>(
    null
  );
  const [useLoyalty, setUseLoyalty] = useState(false);
  const [utrRef, setUtrRef] = useState('');

  // Address / Walk-in customer fields
  const savedAddresses = useMemo<CustomerAddress[]>(() => {
    if (!customer?.addresses_json) return [];
    try {
      return JSON.parse(customer.addresses_json) as CustomerAddress[];
    } catch {
      return [];
    }
  }, [customer]);

  const [addressLine, setAddressLine] = useState('');
  const [addressArea, setAddressArea] = useState('');
  const [addressPincode, setAddressPincode] = useState('');
  const [staffWalkinName, setStaffWalkinName] = useState('');
  const [staffWalkinPhone, setStaffWalkinPhone] = useState('');

  const [placingOrder, setPlacingOrder] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);

  useEffect(() => {
    if (savedAddresses.length > 0 && !addressLine) {
      const first = savedAddresses[0];
      setAddressLine(first.line1 || '');
      setAddressArea(first.area || '');
      setAddressPincode(first.pincode || '');
    }
  }, [savedAddresses, addressLine]);

  useEffect(() => {
    if (!backendConfigured) return;
    setLoading(true);
    apiClient
      .getPublicMenu()
      .then((res) => {
        setItems(res.items);
        setCategories(res.categories);
      })
      .catch((err) => {
        showToast('error', 'Failed to load menu', (err as Error).message);
      })
      .finally(() => setLoading(false));
  }, [backendConfigured, showToast]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== 'ALL' && item.category !== selectedCategory) return false;
      if (dietFilter !== 'ALL' && item.diet_type !== dietFilter) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, selectedCategory, dietFilter, searchQuery]);

  const totals = useMemo(
    () =>
      computeCartTotalsPreview(
        cart,
        publicSettings,
        appliedCoupon?.discount || 0,
        useLoyalty ? customer?.loyalty_points || 0 : 0,
        customer?.loyalty_points || 0,
        deliveryType
      ),
    [cart, publicSettings, appliedCoupon, useLoyalty, customer, deliveryType]
  );

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    try {
      const res = await apiClient.validateCouponPublic({
        code: couponInput.trim(),
        subtotal: totals.subtotal,
        channel: 'WEB'
      });
      if (res.error) {
        setAppliedCoupon(null);
        showToast('warning', 'Coupon Invalid', res.error);
      } else if (res.coupon) {
        setAppliedCoupon({ code: res.coupon.code, discount: res.discount });
        showToast('success', 'Coupon Applied', `Saved ${formatInr(res.discount)}`);
      }
    } catch (err) {
      showToast('error', 'Coupon Check Failed', (err as Error).message);
    }
  };

  const getCartQtyForSimpleItem = (itemId: string): { qty: number; index: number } => {
    const idx = cart.findIndex(
      (c) => c.item.item_id === itemId && c.selectedModifiers.length === 0
    );
    return { qty: idx >= 0 ? cart[idx].qty : 0, index: idx };
  };

  const handleQuickAddClick = (item: MenuItem) => {
    if (item.modifiers && item.modifiers.length > 0) {
      setModModalItem(item);
      setSelectedMods([]);
      setItemNote('');
      return;
    }
    addToCart(item, 1, []);
  };

  const handlePlaceOrder = async () => {
    if (cart.length === 0) {
      showToast('warning', 'Empty Cart', 'Please add at least one dish first.');
      return;
    }

    if (deliveryType === 'DELIVERY' && !addressLine.trim()) {
      showToast('warning', 'Address Required', 'Please enter your delivery street/flat address.');
      return;
    }

    if (paymentMode === 'WHATSAPP') {
      const waUrl = buildWhatsAppOrderUrl(
        publicSettings.whatsapp_order_phone,
        cart,
        user?.name || staffWalkinName || 'Customer',
        totals.grandTotal,
        deliveryType,
        deliveryType === 'DELIVERY' ? `${addressLine}, ${addressArea} ${addressPincode}` : ''
      );
      window.open(waUrl, '_blank', 'noopener,noreferrer');
      if (!user) return;
    }

    if (!user) {
      showToast(
        'info',
        'Sign In to Complete Direct Order',
        'Your cart is saved! Please sign in or create an account to confirm and track your order.'
      );
      navigate('/login?redirect=/menu');
      return;
    }

    if (paymentMode === 'UPI' && publicSettings.upi_vpa && utrRef.trim().length < 6) {
      showToast(
        'warning',
        'UPI UTR Required',
        'Complete your UPI payment and enter the 12-digit UTR/Transaction ID to verify.'
      );
      return;
    }

    setPlacingOrder(true);
    try {
      const orderPayload = {
        channel: paymentMode === 'WHATSAPP' ? 'WHATSAPP' : isStaff ? 'PHONE' : 'WEB',
        delivery_type: deliveryType,
        payment_method: (paymentMode === 'WHATSAPP' ? 'COD' : paymentMode) as PaymentMethod,
        utr_ref: paymentMode === 'UPI' ? utrRef.trim() : '',
        coupon_code: appliedCoupon?.code || '',
        redeem_points: useLoyalty ? totals.loyaltyPointsUsed : 0,
        address:
          deliveryType === 'DELIVERY'
            ? { line1: addressLine.trim(), area: addressArea.trim(), pincode: addressPincode.trim() }
            : {},
        customer_name: isStaff ? staffWalkinName : undefined,
        customer_phone: isStaff ? staffWalkinPhone : undefined,
        items: cart.map((c) => ({
          item_id: c.item.item_id,
          qty: c.qty,
          modifiers: c.selectedModifiers.map((m) => m.name),
          notes: c.notes || ''
        }))
      };

      const res = isStaff
        ? await apiClient.createStaffOrder(orderPayload)
        : await apiClient.createCustomerOrder(orderPayload);

      clearCart();
      setAppliedCoupon(null);
      setUtrRef('');
      setMobileCartOpen(false);
      showToast(
        'success',
        `Order Confirmed: ${res.order.order_number}`,
        'Sent directly to the Kitchen Display System!'
      );
      if (isStaff) {
        navigate('/app/orders');
      } else {
        navigate('/account/orders');
      }
    } catch (err) {
      showToast('error', 'Order Failed', (err as Error).message);
    } finally {
      setPlacingOrder(false);
    }
  };

  const upiLink = buildUpiDeepLink(
    publicSettings.upi_vpa,
    publicSettings.upi_payee_name,
    totals.grandTotal,
    `Order-${publicSettings.business_name}`
  );

  const OrderSummaryRail = (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-4 sm:p-5 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Order Summary</h2>
          <p className="text-xs text-slate-500">
            {user ? `Ordering as ${user.name}` : 'Direct Kitchen Checkout'}
          </p>
        </div>
        {cart.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-rose-600 hover:bg-rose-50 px-2.5 py-1 rounded-lg"
          >
            Clear
          </button>
        )}
      </div>

      {/* Chili POS / Menuland Segmented Order Type */}
      <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100">
        {(['DELIVERY', 'PICKUP'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setDeliveryType(m)}
            className={`py-2 rounded-lg text-xs font-bold transition ${
              deliveryType === m
                ? 'bg-kitchen-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {m === 'DELIVERY' ? 'Delivery' : 'Take Away'}
          </button>
        ))}
      </div>

      {/* Cart Items List */}
      {cart.length === 0 ? (
        <div className="py-10 text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
          <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-700">Your dish tray is empty</p>
          <p className="text-xs text-slate-400 mt-0.5">Select dishes from the menu to start.</p>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
          {cart.map((c, idx) => {
            const modCost = c.selectedModifiers.reduce((a, m) => a + m.price, 0);
            const lineTotal = (c.item.selling_price + modCost) * c.qty;
            return (
              <div
                key={`${c.item.item_id}-${idx}`}
                className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50/80 border border-slate-100"
              >
                <DishThumbnail
                  imageUrl={c.item.image_url}
                  name={c.item.name}
                  category={c.item.category}
                  dietType={c.item.diet_type}
                  className="w-12 h-12 rounded-lg shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">{c.item.name}</p>
                  {c.selectedModifiers.length > 0 && (
                    <p className="text-[11px] text-slate-500 truncate">
                      +{c.selectedModifiers.map((m) => m.name).join(', ')}
                    </p>
                  )}
                  <div className="flex items-center justify-between mt-1.5">
                    <div className="inline-flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-1.5 py-0.5">
                      <button
                        type="button"
                        onClick={() => updateCartItemQty(idx, c.qty - 1)}
                        className="p-0.5 text-slate-600 hover:text-brand-600"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-bold tabular-nums w-4 text-center">
                        {c.qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartItemQty(idx, c.qty + 1)}
                        className="p-0.5 text-slate-600 hover:text-brand-600"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 tabular-nums">
                        {formatInr(lineTotal)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeCartItem(idx)}
                        className="text-slate-400 hover:text-rose-600"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Delivery Address / Staff Walk-In */}
      {isStaff && (
        <div className="grid grid-cols-2 gap-2">
          <InputField
            label="Guest Name"
            placeholder="Walk-in / Phone"
            value={staffWalkinName}
            onChange={(e) => setStaffWalkinName(e.target.value)}
          />
          <InputField
            label="Guest Phone"
            placeholder="10-digit"
            value={staffWalkinPhone}
            onChange={(e) => setStaffWalkinPhone(e.target.value)}
          />
        </div>
      )}

      {deliveryType === 'DELIVERY' && (
        <div className="space-y-2 pt-1 border-t border-slate-100">
          <InputField
            label="Delivery Address"
            placeholder="Flat / House No, Street"
            value={addressLine}
            onChange={(e) => setAddressLine(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-2">
            <InputField
              label="Area / Locality"
              placeholder="Locality"
              value={addressArea}
              onChange={(e) => setAddressArea(e.target.value)}
            />
            <InputField
              label="Pincode"
              placeholder="560001"
              value={addressPincode}
              onChange={(e) => setAddressPincode(e.target.value)}
            />
          </div>
        </div>
      )}

      {/* Promo Code & Loyalty Points */}
      <div className="space-y-2 pt-1 border-t border-slate-100">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
              placeholder="Promo code"
              className="w-full h-10 pl-8 pr-3 rounded-xl border border-slate-200 text-xs font-semibold uppercase focus:outline-none focus:border-brand-500"
            />
          </div>
          <Button size="sm" variant="secondary" onClick={handleApplyCoupon}>
            Apply
          </Button>
        </div>
        {appliedCoupon && (
          <p className="text-xs text-kitchen-700 font-semibold flex items-center gap-1">
            <Check className="w-3.5 h-3.5" /> {appliedCoupon.code} applied (-
            {formatInr(appliedCoupon.discount)})
          </p>
        )}

        {customer && customer.loyalty_points > 0 && (
          <label className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50 border border-amber-200/70 cursor-pointer">
            <span className="text-xs font-semibold text-amber-900">
              Redeem Loyalty ({customer.loyalty_points} pts avail)
            </span>
            <input
              type="checkbox"
              checked={useLoyalty}
              onChange={(e) => setUseLoyalty(e.target.checked)}
              className="w-4 h-4 accent-brand-500"
            />
          </label>
        )}
      </div>

      {/* Deterministic Totals */}
      <div className="rounded-xl bg-slate-50 p-3.5 space-y-1.5 text-xs border border-slate-100">
        <div className="flex justify-between text-slate-600">
          <span>Subtotal</span>
          <span className="tabular-nums font-medium">{formatInr(totals.subtotal)}</span>
        </div>
        {totals.totalDiscount > 0 && (
          <div className="flex justify-between text-kitchen-700">
            <span>Discount {totals.loyaltyPointsUsed > 0 ? `+ ${totals.loyaltyPointsUsed} pts` : ''}</span>
            <span className="tabular-nums font-semibold">-{formatInr(totals.totalDiscount)}</span>
          </div>
        )}
        <div className="flex justify-between text-slate-600">
          <span>Estimated GST</span>
          <span className="tabular-nums font-medium">{formatInr(totals.taxAmount)}</span>
        </div>
        {deliveryType === 'DELIVERY' && (
          <div className="flex justify-between text-slate-600">
            <span>Delivery Fee</span>
            <span className="tabular-nums font-medium">
              {totals.deliveryFee === 0 ? 'FREE' : formatInr(totals.deliveryFee)}
            </span>
          </div>
        )}
        <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2 border-t border-slate-200">
          <span>Grand Total</span>
          <span className="tabular-nums">{formatInr(totals.grandTotal)}</span>
        </div>
      </div>

      {/* Chili POS Payment Tiles */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { id: 'COD' as const, label: 'Cash / COD', icon: <Banknote className="w-4 h-4" /> },
          { id: 'UPI' as const, label: 'UPI / QR', icon: <QrCode className="w-4 h-4" /> },
          { id: 'WHATSAPP' as const, label: 'WhatsApp', icon: <MessageCircle className="w-4 h-4" /> }
        ].map((pm) => (
          <button
            key={pm.id}
            type="button"
            onClick={() => setPaymentMode(pm.id)}
            className={`p-2.5 rounded-xl border text-center flex flex-col items-center gap-1 transition ${
              paymentMode === pm.id
                ? 'bg-kitchen-50 border-kitchen-600 text-kitchen-700 font-bold'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50 font-medium'
            }`}
          >
            {pm.icon}
            <span className="text-[11px]">{pm.label}</span>
          </button>
        ))}
      </div>

      {paymentMode === 'UPI' && (
        <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 space-y-2">
          {publicSettings.upi_vpa ? (
            <>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  UPI ID: <code className="font-mono">{publicSettings.upi_vpa}</code>
                </span>
                {upiLink && (
                  <a
                    href={upiLink}
                    className="text-brand-600 font-bold hover:underline inline-flex items-center gap-1"
                  >
                    <Smartphone className="w-3.5 h-3.5" /> Open UPI App
                  </a>
                )}
              </div>
              <InputField
                label="Enter UPI UTR / Transaction Ref"
                placeholder="12-digit UTR number"
                value={utrRef}
                onChange={(e) => setUtrRef(e.target.value)}
              />
            </>
          ) : (
            <p className="text-xs text-slate-600">
              Kitchen UPI ID not configured yet in Admin Settings. Choose Cash on Delivery or WhatsApp.
            </p>
          )}
        </div>
      )}

      <Button
        size="lg"
        className="w-full"
        loading={placingOrder}
        onClick={handlePlaceOrder}
      >
        {paymentMode === 'WHATSAPP' ? 'Send Order via WhatsApp' : 'Place Order'}
      </Button>
    </div>
  );

  return (
    <PublicLayout>
      <div className="bg-canvas min-h-[calc(100vh-4rem)]">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* CENTER CATALOG PANE (8 cols on lg+) */}
          <div className="lg:col-span-8 space-y-5">
            {/* Search & Dietary Bar */}
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-soft p-3.5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search product, dish, or ingredient here..."
                  className="w-full h-11 pl-10 pr-4 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:outline-none focus:bg-white focus:border-brand-500"
                />
              </div>
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {(['ALL', 'VEG', 'NONVEG', 'VEGAN', 'JAIN'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDietFilter(d)}
                    className={`px-3 py-2 rounded-xl text-xs font-semibold shrink-0 border transition ${
                      dietFilter === d
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {d === 'NONVEG' ? 'Non-Veg' : d}
                  </button>
                ))}
              </div>
            </div>

            {/* Chili POS Style Horizontal Category Icon Pills */}
            <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('ALL')}
                className={`min-w-[110px] p-3 rounded-2xl border text-left transition shrink-0 ${
                  selectedCategory === 'ALL'
                    ? 'bg-kitchen-50 border-kitchen-600 text-kitchen-700 shadow-sm'
                    : 'bg-white border-slate-200/80 text-slate-700 hover:border-slate-300'
                }`}
              >
                <Utensils className="w-4 h-4 mb-1.5" />
                <p className="text-xs font-bold">All Items</p>
                <p className="text-[11px] opacity-75 tabular-nums">{items.length} dishes</p>
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`min-w-[116px] p-3 rounded-2xl border text-left transition shrink-0 ${
                    selectedCategory === cat.name
                      ? 'bg-kitchen-50 border-kitchen-600 text-kitchen-700 shadow-sm'
                      : 'bg-white border-slate-200/80 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <Sparkles className="w-4 h-4 mb-1.5" />
                  <p className="text-xs font-bold truncate">{cat.name}</p>
                  <p className="text-[11px] opacity-75 tabular-nums">{cat.count} items</p>
                </button>
              ))}
            </div>

            {/* Dish Cards Grid */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <SkeletonBlock key={i} className="h-72" />
                ))}
              </div>
            ) : filteredItems.length === 0 ? (
              <EmptyState
                title="No matching dishes found"
                description={
                  items.length === 0
                    ? 'No menu items are published in your Google Sheet yet. Staff can add menu items and standardized recipes in /app/recipes.'
                    : 'Try clearing your search or switching dietary/category filters.'
                }
                action={
                  items.length > 0 ? (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('ALL');
                        setDietFilter('ALL');
                      }}
                    >
                      Reset Filters
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 pb-20 lg:pb-6">
                {filteredItems.map((item) => {
                  const simpleState = getCartQtyForSimpleItem(item.item_id);
                  const inCart = simpleState.qty > 0;
                  return (
                    <Card
                      key={item.item_id}
                      padding="none"
                      className={`overflow-hidden flex flex-col transition-all ${
                        inCart ? 'ring-2 ring-kitchen-500 border-kitchen-500' : 'hover:shadow-card'
                      }`}
                    >
                      <Link to={`/menu/${item.item_id}`} className="relative block">
                        <DishThumbnail
                          imageUrl={item.image_url}
                          name={item.name}
                          category={item.category}
                          dietType={item.diet_type}
                          className="h-40 w-full"
                        />
                        {item.is_featured && (
                          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-extrabold uppercase">
                            Chef Pick
                          </span>
                        )}
                      </Link>
                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-slate-400 uppercase">
                              {item.category}
                            </span>
                            <DietIndicator dietType={item.diet_type} />
                          </div>
                          <Link
                            to={`/menu/${item.item_id}`}
                            className="mt-1 block text-sm font-bold text-slate-900 hover:text-brand-600 line-clamp-1"
                          >
                            {item.name}
                          </Link>
                          <p className="text-xs text-slate-500 line-clamp-2 mt-1">
                            {item.description || 'Prepared fresh with standardized kitchen recipe.'}
                          </p>
                        </div>

                        <div className="space-y-2.5 pt-2 border-t border-slate-100">
                          <div className="flex items-center justify-between">
                            <span className="text-base font-extrabold text-slate-900 tabular-nums">
                              {formatInr(item.selling_price)}
                            </span>
                            <span className="text-[11px] text-slate-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {item.prep_time_mins} mins
                            </span>
                          </div>

                          {inCart && (!item.modifiers || item.modifiers.length === 0) ? (
                            <div className="flex items-center justify-between h-10 px-2 rounded-xl border border-kitchen-500 bg-kitchen-50">
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartItemQty(simpleState.index, simpleState.qty - 1)
                                }
                                className="w-8 h-8 rounded-lg bg-white text-kitchen-700 font-bold flex items-center justify-center shadow-sm"
                                aria-label="Decrease"
                              >
                                <Minus className="w-4 h-4" />
                              </button>
                              <span className="text-sm font-extrabold text-kitchen-700 tabular-nums">
                                {simpleState.qty}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCartItemQty(simpleState.index, simpleState.qty + 1)
                                }
                                className="w-8 h-8 rounded-lg bg-kitchen-600 text-white font-bold flex items-center justify-center shadow-sm"
                                aria-label="Increase"
                              >
                                <Plus className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleQuickAddClick(item)}
                              className="w-full h-10 rounded-xl bg-kitchen-50 hover:bg-kitchen-600 text-kitchen-700 hover:text-white font-bold text-xs transition border border-kitchen-200/80"
                            >
                              {item.modifiers?.length ? 'Customize & Add' : 'Add to Dish'}
                            </button>
                          )}
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* RIGHT PERSISTENT ORDER SUMMARY RAIL (4 cols on lg+) */}
          <div className="hidden lg:block lg:col-span-4 sticky top-20">{OrderSummaryRail}</div>
        </div>

        {/* Mobile Sticky Cart Bar */}
        {cartCount > 0 && (
          <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 p-3 bg-white border-t border-slate-200 shadow-2xl">
            <Button className="w-full justify-between" onClick={() => setMobileCartOpen(true)}>
              <span>
                {cartCount} item{cartCount > 1 ? 's' : ''} • {formatInr(totals.grandTotal)}
              </span>
              <span>View Order &amp; Checkout →</span>
            </Button>
          </div>
        )}

        {/* Mobile Checkout Modal */}
        <Modal
          open={mobileCartOpen}
          onClose={() => setMobileCartOpen(false)}
          title="Order Summary & Checkout"
          maxWidth="md"
        >
          {OrderSummaryRail}
        </Modal>

        {/* Modifiers Customization Modal */}
        <Modal
          open={Boolean(modModalItem)}
          onClose={() => setModModalItem(null)}
          title={`Customize ${modModalItem?.name || ''}`}
          maxWidth="sm"
        >
          {modModalItem && (
            <div className="space-y-4">
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase text-slate-500">Available Add-ons</p>
                {modModalItem.modifiers.map((m) => {
                  const checked = selectedMods.some((sm) => sm.name === m.name);
                  return (
                    <label
                      key={m.name}
                      className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            if (e.target.checked) setSelectedMods((prev) => [...prev, m]);
                            else
                              setSelectedMods((prev) => prev.filter((x) => x.name !== m.name));
                          }}
                          className="w-4 h-4 accent-brand-500"
                        />
                        <span className="text-sm font-medium text-slate-800">{m.name}</span>
                      </div>
                      <span className="text-xs font-bold text-slate-700 tabular-nums">
                        +{formatInr(m.price)}
                      </span>
                    </label>
                  );
                })}
              </div>
              <InputField
                label="Cooking Instructions (optional)"
                placeholder="e.g. Less spicy, no onion"
                value={itemNote}
                onChange={(e) => setItemNote(e.target.value)}
              />
              <Button
                className="w-full"
                onClick={() => {
                  addToCart(modModalItem, 1, selectedMods, itemNote);
                  showToast('success', 'Added to Order', modModalItem.name);
                  setModModalItem(null);
                }}
              >
                Add Item to Order
              </Button>
            </div>
          )}
        </Modal>
      </div>
    </PublicLayout>
  );
};

// ============================================================================
// 2. DISH DETAIL PAGE (Verified Reviews + Social Sharing + Modifiers)
// ============================================================================
export const MenuItemDetailPage: React.FC = () => {
  const { itemId } = useParams<{ itemId: string }>();
  const { addToCart, showToast } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState<MenuItem | null>(null);
  const [reviews, setReviews] = useState<
    Array<{ ticket_id: string; rating: number; subject: string; message: string; created_at: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [selectedMods, setSelectedMods] = useState<MenuModifier[]>([]);

  useEffect(() => {
    if (!itemId) return;
    setLoading(true);
    apiClient
      .getMenuItemDetail(itemId)
      .then((res) => {
        setItem(res.item);
        setReviews(res.verifiedReviews);
      })
      .catch((err) => {
        showToast('error', 'Dish Load Error', (err as Error).message);
      })
      .finally(() => setLoading(false));
  }, [itemId, showToast]);

  const shareUrl = typeof window !== 'undefined' ? window.location.href : '';

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-8">
        <button
          type="button"
          onClick={() => navigate('/menu')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Digital Menu
        </button>

        {loading ? (
          <SkeletonBlock className="h-80" />
        ) : !item ? (
          <EmptyState
            title="Dish not found"
            description="This menu item may have been removed or is unavailable."
          />
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
              <div className="md:col-span-6">
                <Card padding="none" className="overflow-hidden">
                  <DishThumbnail
                    imageUrl={item.image_url}
                    name={item.name}
                    category={item.category}
                    dietType={item.diet_type}
                    className="h-72 sm:h-96 w-full"
                  />
                </Card>
              </div>
              <div className="md:col-span-6 space-y-5">
                <div className="flex items-center justify-between">
                  <Badge tone="brand">{item.category}</Badge>
                  <DietIndicator dietType={item.diet_type} />
                </div>
                <div>
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                    {item.name}
                  </h1>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {item.description || 'Crafted fresh to order using standardized ingredients.'}
                  </p>
                </div>

                <div className="flex items-baseline gap-3">
                  <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
                    {formatInr(item.selling_price)}
                  </span>
                  <span className="text-xs text-slate-500">
                    +{item.tax_rate_pct}% GST • Est. prep {item.prep_time_mins} mins
                  </span>
                </div>

                {item.modifiers && item.modifiers.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <p className="text-xs font-bold uppercase text-slate-500">Optional Add-ons</p>
                    {item.modifiers.map((m) => (
                      <label
                        key={m.name}
                        className="flex items-center justify-between p-2.5 rounded-xl border border-slate-200 cursor-pointer"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={selectedMods.some((sm) => sm.name === m.name)}
                            onChange={(e) => {
                              if (e.target.checked) setSelectedMods((prev) => [...prev, m]);
                              else
                                setSelectedMods((prev) =>
                                  prev.filter((x) => x.name !== m.name)
                                );
                            }}
                            className="accent-brand-500"
                          />
                          <span className="text-sm text-slate-800">{m.name}</span>
                        </div>
                        <span className="text-xs font-bold tabular-nums">
                          +{formatInr(m.price)}
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <div className="inline-flex items-center border border-slate-200 rounded-xl bg-white h-12 px-2">
                    <button
                      type="button"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                      className="p-2 text-slate-600"
                      aria-label="Decrease"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-8 text-center font-bold tabular-nums">{qty}</span>
                    <button
                      type="button"
                      onClick={() => setQty((q) => q + 1)}
                      className="p-2 text-slate-600"
                      aria-label="Increase"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                  <Button
                    size="lg"
                    className="flex-1"
                    onClick={() => {
                      addToCart(item, qty, selectedMods);
                      showToast('success', 'Added to Cart', `${qty} × ${item.name}`);
                      navigate('/menu');
                    }}
                  >
                    Add to Order
                  </Button>
                </div>

                {/* Social Sharing */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                  <span className="text-xs font-semibold text-slate-500 flex items-center gap-1">
                    <Share2 className="w-3.5 h-3.5" /> Share dish:
                  </span>
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(
                      `Check out ${item.name} (${formatInr(item.selling_price)}) at ${shareUrl}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                  >
                    WhatsApp
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(shareUrl);
                      showToast('info', 'Link Copied');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1 hover:bg-slate-200"
                  >
                    <Copy className="w-3 h-3" /> Copy Link
                  </button>
                </div>
              </div>
            </div>

            {/* Verified Customer Reviews */}
            <Card className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">Verified Customer Reviews</h2>
              {reviews.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No verified customer reviews submitted for this dish yet. Order and share your feedback from your Customer Portal!
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {reviews.map((rv) => (
                    <div
                      key={rv.ticket_id}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-100 space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1 text-amber-500">
                          {Array.from({ length: rv.rating }).map((_, idx) => (
                            <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                          ))}
                        </div>
                        <span className="text-[11px] text-slate-400">
                          {formatDateTime(rv.created_at)}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-900">{rv.subject}</p>
                      <p className="text-xs text-slate-600">{rv.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </>
        )}
      </div>
    </PublicLayout>
  );
};
