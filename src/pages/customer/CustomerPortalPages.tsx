import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  ClipboardList,
  Copy,
  Gift,
  HeartHandshake,
  MapPin,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  ShoppingBag,
  Star,
  Trash2
} from 'lucide-react';
import { formatDateTime, formatInr } from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../services/apiClient';
import type {
  CouponCampaign,
  CrmTicket,
  CustomerAddress,
  CustomerProfile,
  OrderRecord
} from '../../types/domain';
import { AppShellLayout } from '../../components/layout/Layouts';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  InputField,
  KpiStatCard,
  Modal,
  SelectField,
  SkeletonBlock
} from '../../components/ui/Primitives';

// ============================================================================
// 1. CUSTOMER DASHBOARD OVERVIEW
// ============================================================================
export const CustomerDashboardPage: React.FC = () => {
  const { customer, showToast } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [coupons, setCoupons] = useState<CouponCampaign[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiClient.getMyOrders(), apiClient.getMyLoyaltyAndSupport()])
      .then(([ordList, loy]) => {
        setOrders(ordList);
        setCoupons(loy.activeCoupons);
      })
      .catch((err) => showToast('error', 'Load Error', (err as Error).message))
      .finally(() => setLoading(false));
  }, [showToast]);

  const activeOrder = orders.find(
    (o) => !['DELIVERED', 'CANCELLED'].includes(o.order_status)
  );

  return (
    <AppShellLayout
      title={`Welcome, ${customer?.name || 'Valued Diner'}`}
      subtitle="Track live orders, redeem loyalty rewards, and reorder favorites"
      actions={
        <Button size="sm" onClick={() => navigate('/menu')} icon={<ShoppingBag className="w-4 h-4" />}>
          Order Food
        </Button>
      }
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <KpiStatCard
            label="Loyalty Points"
            value={customer?.loyalty_points || 0}
            subtext="1 pt = ₹1 at checkout"
            icon={<Award className="w-5 h-5" />}
            tone="brand"
          />
          <KpiStatCard
            label="Delivered Orders"
            value={customer?.total_orders || 0}
            subtext="Direct kitchen orders"
            icon={<ClipboardList className="w-5 h-5" />}
            tone="green"
          />
          <KpiStatCard
            label="Lifetime Spend"
            value={formatInr(customer?.total_spent || 0)}
            icon={<HeartHandshake className="w-5 h-5" />}
            tone="slate"
          />
          <KpiStatCard
            label="Referral Code"
            value={customer?.referral_code || '—'}
            subtext="50 pts per friend's 1st order"
            icon={<Gift className="w-5 h-5" />}
            tone="amber"
          />
        </div>

        {loading ? (
          <SkeletonBlock className="h-40" />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7 space-y-4">
              <h2 className="text-base font-bold text-slate-900">Active Kitchen Order</h2>
              {activeOrder ? (
                <div className="p-4 rounded-2xl bg-brand-50/60 border border-brand-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-slate-500">Order {activeOrder.order_number}</p>
                      <p className="text-lg font-extrabold text-brand-700">
                        {activeOrder.order_status}
                      </p>
                    </div>
                    <Badge tone="brand">{formatInr(activeOrder.total_amount)}</Badge>
                  </div>
                  <p className="text-xs text-slate-600">
                    {activeOrder.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                  </p>
                  <Button size="sm" variant="outline" onClick={() => navigate('/account/orders')}>
                    View Full Details
                  </Button>
                </div>
              ) : (
                <EmptyState
                  title="No active order right now"
                  description="Hungry? Explore today's fresh dishes and track preparation live."
                  action={
                    <Button size="sm" onClick={() => navigate('/menu')}>
                      Browse Digital Menu
                    </Button>
                  }
                />
              )}
            </Card>

            <Card className="lg:col-span-5 space-y-3">
              <h2 className="text-base font-bold text-slate-900">Available Promo Codes</h2>
              {coupons.length === 0 ? (
                <p className="text-xs text-slate-500">No active public promo codes right now.</p>
              ) : (
                <div className="space-y-2">
                  {coupons.slice(0, 4).map((cp) => (
                    <div
                      key={cp.campaign_id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-extrabold text-brand-600">{cp.code}</p>
                        <p className="text-[11px] text-slate-600">{cp.title}</p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/menu?coupon=${cp.code}`)}
                      >
                        Use
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </div>
    </AppShellLayout>
  );
};

// ============================================================================
// 2. CUSTOMER ORDERS & PRINTABLE GST RECEIPTS
// ============================================================================
export const CustomerOrdersPage: React.FC = () => {
  const { publicSettings, addToCart, showToast } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);
  const [reviewOrder, setReviewOrder] = useState<OrderRecord | null>(null);
  const [rating, setRating] = useState('5');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');

  const loadOrders = useCallback(() => {
    setLoading(true);
    apiClient
      .getMyOrders()
      .then(setOrders)
      .catch((err) => showToast('error', 'Load Error', (err as Error).message))
      .finally(() => setLoading(false));
  }, [showToast]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleReorder = async (ord: OrderRecord) => {
    try {
      const menu = await apiClient.getPublicMenu();
      const menuMap = new Map(menu.items.map((m) => [m.item_id, m]));
      let added = 0;
      ord.items.forEach((line) => {
        const live = menuMap.get(line.item_id);
        if (live) {
          addToCart(live, line.qty, line.modifiers || []);
          added++;
        }
      });
      if (added > 0) {
        showToast('success', 'Items Added to Cart', `${added} dish(es) ready for checkout.`);
        navigate('/menu');
      } else {
        showToast('warning', 'Unavailable', 'Items from this order are currently unavailable.');
      }
    } catch (err) {
      showToast('error', 'Reorder Failed', (err as Error).message);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrder) return;
    try {
      await apiClient.submitCustomerTicket({
        type: 'FEEDBACK',
        order_id: reviewOrder.order_id,
        rating: Number(rating),
        subject: subject || `Review for ${reviewOrder.order_number}`,
        message
      });
      showToast('success', 'Review Submitted', 'Thank you for your genuine feedback!');
      setReviewOrder(null);
      setSubject('');
      setMessage('');
    } catch (err) {
      showToast('error', 'Review Failed', (err as Error).message);
    }
  };

  return (
    <AppShellLayout title="My Orders & GST Invoices" subtitle="Complete direct order history">
      {loading ? (
        <SkeletonBlock className="h-64" />
      ) : orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Your confirmed online orders and downloadable GST invoices will appear here."
          action={
            <Button onClick={() => navigate('/menu')}>Browse Menu</Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <Card key={ord.order_id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-slate-900">
                      {ord.order_number}
                    </span>
                    <Badge
                      tone={
                        ord.order_status === 'DELIVERED'
                          ? 'green'
                          : ord.order_status === 'CANCELLED'
                          ? 'red'
                          : 'brand'
                      }
                    >
                      {ord.order_status}
                    </Badge>
                    <Badge tone="neutral">{ord.delivery_type}</Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{formatDateTime(ord.created_at)}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-base font-extrabold text-slate-900 tabular-nums mr-2">
                    {formatInr(ord.total_amount)}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<Printer className="w-3.5 h-3.5" />}
                    onClick={() => setInvoiceOrder(ord)}
                  >
                    GST Invoice
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    icon={<RotateCcw className="w-3.5 h-3.5" />}
                    onClick={() => handleReorder(ord)}
                  >
                    Reorder
                  </Button>
                  {ord.order_status === 'DELIVERED' && (
                    <Button
                      size="sm"
                      variant="kitchen"
                      icon={<Star className="w-3.5 h-3.5" />}
                      onClick={() => setReviewOrder(ord)}
                    >
                      Rate
                    </Button>
                  )}
                </div>
              </div>

              <div className="text-xs text-slate-600 border-t border-slate-100 pt-2.5">
                {ord.items.map((it) => `${it.qty}× ${it.name}`).join(' • ')}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Printable GST Tax Invoice Modal */}
      <Modal
        open={Boolean(invoiceOrder)}
        onClose={() => setInvoiceOrder(null)}
        title={`Tax Invoice — ${invoiceOrder?.order_number || ''}`}
        maxWidth="md"
      >
        {invoiceOrder && (
          <div className="space-y-4 text-sm">
            <div className="flex justify-between border-b border-slate-200 pb-3">
              <div>
                <p className="font-bold text-slate-900">{publicSettings.business_name}</p>
                <p className="text-xs text-slate-500">FSSAI: {publicSettings.fssai_number}</p>
              </div>
              <div className="text-right text-xs text-slate-600">
                <p>Invoice: {invoiceOrder.order_number}</p>
                <p>{formatDateTime(invoiceOrder.created_at)}</p>
              </div>
            </div>
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 text-left">Item</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoiceOrder.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-2">{it.name}</td>
                    <td className="py-2 text-right tabular-nums">{it.qty}</td>
                    <td className="py-2 text-right tabular-nums">{formatInr(it.line_subtotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-slate-200 pt-3 space-y-1 text-xs">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatInr(invoiceOrder.subtotal)}</span>
              </div>
              {invoiceOrder.discount_amount > 0 && (
                <div className="flex justify-between text-kitchen-700">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatInr(invoiceOrder.discount_amount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>CGST + SGST</span>
                <span className="tabular-nums">{formatInr(invoiceOrder.tax_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span>Delivery Fee</span>
                <span className="tabular-nums">{formatInr(invoiceOrder.delivery_fee)}</span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2 border-t border-slate-200">
                <span>Total ({invoiceOrder.payment_method})</span>
                <span className="tabular-nums">{formatInr(invoiceOrder.total_amount)}</span>
              </div>
            </div>
            <div className="no-print flex justify-end pt-2">
              <Button icon={<Printer className="w-4 h-4" />} onClick={() => window.print()}>
                Print / Save PDF
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Review Modal */}
      <Modal
        open={Boolean(reviewOrder)}
        onClose={() => setReviewOrder(null)}
        title={`Rate Order ${reviewOrder?.order_number || ''}`}
        maxWidth="sm"
      >
        <form onSubmit={handleSubmitReview} className="space-y-4">
          <SelectField
            label="Rating"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
            options={[
              { value: '5', label: '5 Stars — Excellent' },
              { value: '4', label: '4 Stars — Very Good' },
              { value: '3', label: '3 Stars — Good' },
              { value: '2', label: '2 Stars — Needs Improvement' },
              { value: '1', label: '1 Star — Poor' }
            ]}
          />
          <InputField
            label="Headline"
            required
            placeholder="e.g. Fresh packaging and hot food"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Review Details</label>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-sm"
            />
          </div>
          <Button type="submit" className="w-full">
            Submit Verified Review
          </Button>
        </form>
      </Modal>
    </AppShellLayout>
  );
};

// ============================================================================
// 3. LOYALTY & REFERRAL HUB
// ============================================================================
export const CustomerLoyaltyPage: React.FC = () => {
  const { showToast } = useAuth();
  const [data, setData] = useState<{
    customer: CustomerProfile;
    referredCount: number;
    activeCoupons: CouponCampaign[];
  } | null>(null);

  useEffect(() => {
    apiClient
      .getMyLoyaltyAndSupport()
      .then((res) => setData(res))
      .catch((err) => showToast('error', 'Failed', (err as Error).message));
  }, [showToast]);

  const refCode = data?.customer.referral_code || '';
  const refUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}#/register?ref=${refCode}`
      : '';

  return (
    <AppShellLayout title="Loyalty & Referrals" subtitle="Earn points and share with friends">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="space-y-4">
          <Badge tone="brand">Your Referral Link</Badge>
          <h2 className="text-xl font-extrabold text-slate-900">
            Invite Friends, Earn 50 Points Each
          </h2>
          <p className="text-sm text-slate-600">
            Share your personal invitation link. Once your friend completes their first delivered order, 50 bonus loyalty points (₹50 value) are automatically credited to your balance.
          </p>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono break-all">
            {refUrl || 'Loading...'}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              icon={<Copy className="w-4 h-4" />}
              onClick={() => {
                navigator.clipboard?.writeText(refUrl);
                showToast('success', 'Referral Link Copied');
              }}
            >
              Copy Link
            </Button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Order fresh meals directly and get loyalty rewards! Join using my referral link: ${refUrl}`
              )}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-kitchen-600 text-white text-xs font-semibold"
            >
              <Share2 className="w-3.5 h-3.5" /> Share via WhatsApp
            </a>
          </div>
        </Card>

        <Card className="space-y-4">
          <Badge tone="green">Points Summary</Badge>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-cream-100 border border-amber-200/70">
              <p className="text-xs text-slate-600">Available Points</p>
              <p className="text-3xl font-extrabold text-brand-600 tabular-nums mt-1">
                {data?.customer.loyalty_points ?? 0}
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
              <p className="text-xs text-slate-600">Friends Joined</p>
              <p className="text-3xl font-extrabold text-slate-900 tabular-nums mt-1">
                {data?.referredCount ?? 0}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-500">
            Redeem up to 25% of your cart subtotal on direct website orders using your loyalty balance.
          </p>
        </Card>
      </div>
    </AppShellLayout>
  );
};

// ============================================================================
// 4. PROFILE, SAVED ADDRESSES & PASSWORD
// ============================================================================
export const CustomerProfilePage: React.FC = () => {
  const { customer, refreshSession, showToast } = useAuth();
  const [name, setName] = useState(customer?.name || '');
  const [dob, setDob] = useState(customer?.dob || '');
  const [addresses, setAddresses] = useState<CustomerAddress[]>(() => {
    try {
      return customer?.addresses_json ? JSON.parse(customer.addresses_json) : [];
    } catch {
      return [];
    }
  });
  const [newLabel, setNewLabel] = useState('Home');
  const [newLine1, setNewLine1] = useState('');
  const [newArea, setNewArea] = useState('');
  const [newPincode, setNewPincode] = useState('');

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiClient.updateMyProfile({ name, dob, addresses: addresses as unknown as Array<Record<string, string>> });
      await refreshSession();
      showToast('success', 'Profile Saved');
    } catch (err) {
      showToast('error', 'Save Failed', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddress = () => {
    if (!newLine1.trim()) return;
    setAddresses((prev) => [
      ...prev.slice(0, 4),
      { label: newLabel, line1: newLine1, area: newArea, city: '', pincode: newPincode }
    ]);
    setNewLine1('');
    setNewArea('');
    setNewPincode('');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.changePassword({ currentPassword: currPass, newPassword: newPass });
      showToast('success', 'Password Updated');
      setCurrPass('');
      setNewPass('');
    } catch (err) {
      showToast('error', 'Password Update Failed', (err as Error).message);
    }
  };

  return (
    <AppShellLayout title="Profile & Addresses" subtitle="Manage delivery locations and security">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7 space-y-5">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <h2 className="text-base font-bold text-slate-900">Personal Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <InputField label="Full Name" value={name} onChange={(e) => setName(e.target.value)} />
              <InputField
                label="Date of Birth"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
              />
            </div>

            <div className="pt-3 border-t border-slate-100 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-brand-500" /> Saved Delivery Addresses
              </h3>
              {addresses.map((addr, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-2"
                >
                  <div className="text-xs">
                    <span className="font-bold text-slate-800">{addr.label}: </span>
                    <span className="text-slate-600">
                      {addr.line1}, {addr.area} {addr.pincode}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddresses((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1 text-slate-400 hover:text-rose-600"
                    aria-label="Remove address"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <InputField
                  label="Label"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                />
                <InputField
                  label="Street / Flat"
                  value={newLine1}
                  onChange={(e) => setNewLine1(e.target.value)}
                />
                <InputField
                  label="Area"
                  value={newArea}
                  onChange={(e) => setNewArea(e.target.value)}
                />
                <InputField
                  label="Pincode"
                  value={newPincode}
                  onChange={(e) => setNewPincode(e.target.value)}
                />
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={handleAddAddress}
              >
                Add Address to List
              </Button>
            </div>

            <Button type="submit" loading={saving}>
              Save Profile Changes
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <h2 className="text-base font-bold text-slate-900">Change Password</h2>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <InputField
              label="Current Password"
              type="password"
              required
              value={currPass}
              onChange={(e) => setCurrPass(e.target.value)}
            />
            <InputField
              label="New Password (min 8 chars)"
              type="password"
              minLength={8}
              required
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
            />
            <Button type="submit" variant="secondary">
              Update Password
            </Button>
          </form>
        </Card>
      </div>
    </AppShellLayout>
  );
};

// ============================================================================
// 5. CUSTOMER SUPPORT & FEEDBACK TICKETS
// ============================================================================
export const CustomerSupportPage: React.FC = () => {
  const { showToast } = useAuth();
  const [tickets, setTickets] = useState<CrmTicket[]>([]);
  const [type, setType] = useState<'SUPPORT' | 'COMPLAINT' | 'FEEDBACK'>('SUPPORT');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    apiClient
      .getMyLoyaltyAndSupport()
      .then((res) => setTickets(res.myTickets))
      .catch((err) => showToast('error', 'Failed', (err as Error).message));
  }, [showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.submitCustomerTicket({ type, subject, message });
      showToast('success', 'Ticket Submitted');
      setSubject('');
      setMessage('');
      load();
    } catch (err) {
      showToast('error', 'Error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShellLayout title="Support & Feedback" subtitle="Direct kitchen customer care">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5">
          <h2 className="text-base font-bold text-slate-900 mb-4">New Support Ticket</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <SelectField
              label="Category"
              value={type}
              onChange={(e) => setType(e.target.value as 'SUPPORT' | 'COMPLAINT' | 'FEEDBACK')}
              options={[
                { value: 'SUPPORT', label: 'General Support' },
                { value: 'COMPLAINT', label: 'Order Issue / Complaint' },
                { value: 'FEEDBACK', label: 'Compliment / Feedback' }
              ]}
            />
            <InputField
              label="Subject"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            />
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700">Details</label>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <Button type="submit" loading={busy} className="w-full">
              Submit Ticket
            </Button>
          </form>
        </Card>

        <Card className="lg:col-span-7 space-y-3">
          <h2 className="text-base font-bold text-slate-900">My Ticket History</h2>
          {tickets.length === 0 ? (
            <EmptyState
              title="No support tickets yet"
              description="Any feedback or support queries you raise appear here with live resolution status."
            />
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <div
                  key={t.ticket_id}
                  className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{t.subject}</span>
                    <Badge
                      tone={t.status === 'RESOLVED' ? 'green' : 'amber'}
                    >
                      {t.status === 'RESOLVED' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : null}
                      {t.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600">{t.message}</p>
                  <p className="text-[10px] text-slate-400">
                    {t.type} • {formatDateTime(t.created_at)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </AppShellLayout>
  );
};
