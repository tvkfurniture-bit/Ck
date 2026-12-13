import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Database,
  ExternalLink,
  Mail,
  MessageCircle,
  Plus,
  Send,
  Shield,
  Sparkles,
  Tag,
  TrendingUp,
  UserPlus
} from 'lucide-react';
import { formatDateTime, formatInr, STAFF_ROLES } from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../services/apiClient';
import type {
  AdminSettings,
  AiAssistantResponse,
  AuditLogEntry,
  CouponCampaign,
  CrmTicket,
  CustomerProfile,
  SopChecklist,
  UserProfile,
  UserRole
} from '../../types/domain';
import { AppShellLayout } from '../../components/layout/Layouts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  InputField,
  KpiStatCard,
  Modal,
  SelectField,
  SkeletonBlock
} from '../../components/ui/Primitives';

// ============================================================================
// 1. CRM, LOYALTY, COUPONS & MARKETING (/app/crm — Modules 09 & 10)
// ============================================================================
export const CrmAndMarketingPage: React.FC = () => {
  const { hasRole, showToast } = useAuth();
  const isOwner = hasRole(['OWNER']);

  const [tab, setTab] = useState<'customers' | 'coupons' | 'campaigns' | 'tickets'>('customers');
  const [customers, setCustomers] = useState<CustomerProfile[]>([]);
  const [segments, setSegments] = useState<Record<string, number>>({});
  const [coupons, setCoupons] = useState<CouponCampaign[]>([]);
  const [tickets, setTickets] = useState<CrmTicket[]>([]);
  const [emailQuota, setEmailQuota] = useState({
    remainingGoogleQuota: 0,
    sentTodayByApp: 0,
    safeCap: 85
  });
  const [loading, setLoading] = useState(true);

  // Coupon Modal
  const [cpOpen, setCpOpen] = useState(false);
  const [cpCode, setCpCode] = useState('');
  const [cpTitle, setCpTitle] = useState('');
  const [cpType, setCpType] = useState<'PCT' | 'FLAT'>('PCT');
  const [cpVal, setCpVal] = useState('15');
  const [cpMin, setCpMin] = useState('249');
  const [cpMax, setCpMax] = useState('150');

  // Campaign Launcher
  const [campSeg, setCampSeg] = useState('ALL');
  const [campSubj, setCampSubj] = useState('');
  const [campMsg, setCampMsg] = useState('');
  const [campCoupon, setCampCoupon] = useState('');
  const [waQueue, setWaQueue] = useState<
    Array<{ customer_id: string; name: string; phone: string; wa_url: string }>
  >([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getCrmOverview();
      setCustomers(res.customers);
      setSegments(res.segments);
      setCoupons(res.coupons);
      setTickets(res.tickets);
      setEmailQuota(res.emailQuota);
    } catch (err) {
      showToast('error', 'CRM Load Failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.saveCoupon({
        code: cpCode,
        title: cpTitle,
        discount_type: cpType,
        discount_value: Number(cpVal),
        min_order: Number(cpMin),
        max_discount: Number(cpMax)
      });
      showToast('success', 'Coupon Saved');
      setCpOpen(false);
      setCpCode('');
      setCpTitle('');
      await load();
    } catch (err) {
      showToast('error', 'Coupon Error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleLaunchCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiClient.launchCampaign({
        segment: campSeg,
        subject: campSubj,
        message: campMsg,
        coupon_code: campCoupon
      });
      setWaQueue(res.whatsappQueue);
      setEmailQuota(res.emailQuota);
      showToast(
        'success',
        'Campaign Processed',
        `Emailed ${res.sentEmails}/${res.targetCount} • Skipped (Quota): ${res.skippedQuota} • ${res.whatsappQueue.length} WhatsApp links ready`
      );
    } catch (err) {
      showToast('error', 'Campaign Error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShellLayout
      title="CRM, Loyalty & Marketing Automation"
      subtitle="RFM segmentation, promo ROI, feedback & quota-safe campaigns"
      actions={
        isOwner ? (
          <Button size="sm" onClick={() => setCpOpen(true)} icon={<Tag className="w-4 h-4" />}>
            New Coupon
          </Button>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {['CHAMPION', 'LOYAL', 'RECENT', 'NEW', 'DORMANT'].map((seg) => (
            <Card key={seg} padding="sm">
              <p className="text-[11px] font-bold text-slate-400">{seg}</p>
              <p className="text-2xl font-extrabold text-slate-900 tabular-nums mt-0.5">
                {segments[seg] || 0}
              </p>
            </Card>
          ))}
        </div>

        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'customers' as const, label: `Customers (${customers.length})` },
            { id: 'coupons' as const, label: `Coupons (${coupons.length})` },
            ...(isOwner ? [{ id: 'campaigns' as const, label: 'Campaign Launcher' }] : []),
            { id: 'tickets' as const, label: `Tickets & Leads (${tickets.length})` }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border shrink-0 ${
                tab === t.id
                  ? 'bg-brand-500 text-white border-brand-500'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <SkeletonBlock className="h-72" />
        ) : tab === 'customers' ? (
          <DataTable
            rows={customers}
            searchText={(c) => `${c.name} ${c.phone} ${c.email} ${c.computed_segment}`}
            columns={[
              {
                key: 'name',
                header: 'Customer',
                render: (c) => (
                  <div>
                    <p className="font-bold text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-400">
                      {c.phone} {c.email ? `• ${c.email}` : ''}
                    </p>
                  </div>
                )
              },
              {
                key: 'seg',
                header: 'RFM Segment',
                render: (c) => (
                  <Badge
                    tone={
                      c.computed_segment === 'CHAMPION'
                        ? 'green'
                        : c.computed_segment === 'DORMANT'
                        ? 'red'
                        : 'blue'
                    }
                  >
                    {c.computed_segment || c.rfm_segment}
                  </Badge>
                )
              },
              { key: 'ord', header: 'Orders', align: 'right', render: (c) => c.total_orders },
              {
                key: 'spent',
                header: 'Total Spent',
                align: 'right',
                render: (c) => formatInr(c.total_spent)
              },
              { key: 'pts', header: 'Points', align: 'right', render: (c) => c.loyalty_points }
            ]}
          />
        ) : tab === 'coupons' ? (
          <DataTable
            rows={coupons}
            searchText={(c) => `${c.code} ${c.title}`}
            columns={[
              {
                key: 'code',
                header: 'Code',
                render: (c) => (
                  <div>
                    <p className="font-extrabold text-brand-600">{c.code}</p>
                    <p className="text-xs text-slate-500">{c.title}</p>
                  </div>
                )
              },
              {
                key: 'val',
                header: 'Offer',
                render: (c) =>
                  c.discount_type === 'PCT'
                    ? `${c.discount_value}% (Max ₹${c.max_discount})`
                    : formatInr(c.discount_value)
              },
              {
                key: 'used',
                header: 'Used / Limit',
                align: 'right',
                render: (c) => `${c.used_count} / ${c.usage_limit}`
              },
              {
                key: 'rev',
                header: 'Attributed Sales',
                align: 'right',
                render: (c) => formatInr(c.attributed_revenue || 0)
              },
              {
                key: 'status',
                header: 'Status',
                render: (c) => <Badge tone={c.status === 'ACTIVE' ? 'green' : 'neutral'}>{c.status}</Badge>
              }
            ]}
          />
        ) : tab === 'campaigns' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Gmail + WhatsApp Campaign Builder
                </h2>
                <Badge tone="blue">
                  <Mail className="w-3 h-3" /> {emailQuota.sentTodayByApp}/{emailQuota.safeCap} sent today
                </Badge>
              </div>
              <form onSubmit={handleLaunchCampaign} className="space-y-3">
                <SelectField
                  label="Target RFM Segment"
                  value={campSeg}
                  onChange={(e) => setCampSeg(e.target.value)}
                  options={[
                    { value: 'ALL', label: 'All Customers' },
                    { value: 'CHAMPION', label: 'Champions' },
                    { value: 'LOYAL', label: 'Loyal Customers' },
                    { value: 'DORMANT', label: 'Dormant (30d+ Win-Back)' }
                  ]}
                />
                <InputField
                  label="Email Subject"
                  required
                  value={campSubj}
                  onChange={(e) => setCampSubj(e.target.value)}
                />
                <InputField
                  label="Include Promo Code (optional)"
                  value={campCoupon}
                  onChange={(e) => setCampCoupon(e.target.value.toUpperCase())}
                />
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">Message</label>
                  <textarea
                    required
                    rows={4}
                    value={campMsg}
                    onChange={(e) => setCampMsg(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <Button type="submit" loading={busy} icon={<Send className="w-4 h-4" />}>
                  Send Emails &amp; Build WhatsApp Links
                </Button>
              </form>
            </Card>

            <Card className="lg:col-span-6 space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                Free 1-Click WhatsApp Outreach Queue
              </h2>
              {waQueue.length === 0 ? (
                <EmptyState
                  title="No campaign queue generated"
                  description="Launch a campaign on the left to generate personalized wa.me deep links with zero BSP messaging fees."
                />
              ) : (
                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {waQueue.map((w) => (
                    <div
                      key={w.customer_id}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">{w.name}</p>
                        <p className="text-[11px] text-slate-500">{w.phone}</p>
                      </div>
                      <a
                        href={w.wa_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-kitchen-600 text-white text-xs font-semibold"
                      >
                        <MessageCircle className="w-3.5 h-3.5" /> Open WhatsApp
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        ) : (
          <DataTable
            rows={tickets}
            searchText={(t) => `${t.subject} ${t.message} ${t.type} ${t.status}`}
            columns={[
              { key: 'type', header: 'Type', render: (t) => <Badge tone="blue">{t.type}</Badge> },
              {
                key: 'subj',
                header: 'Subject & Details',
                render: (t) => (
                  <div>
                    <p className="font-bold text-slate-900">{t.subject}</p>
                    <p className="text-xs text-slate-500 line-clamp-2">{t.message}</p>
                  </div>
                )
              },
              {
                key: 'date',
                header: 'Created',
                render: (t) => <span className="text-xs">{formatDateTime(t.created_at)}</span>
              },
              {
                key: 'status',
                header: 'Status',
                render: (t) => (
                  <Badge tone={t.status === 'RESOLVED' ? 'green' : 'amber'}>{t.status}</Badge>
                )
              },
              {
                key: 'act',
                header: 'Resolve',
                render: (t) =>
                  t.status !== 'RESOLVED' ? (
                    <Button
                      size="sm"
                      variant="kitchen"
                      onClick={async () => {
                        await apiClient.updateTicketStatus(t.ticket_id, 'RESOLVED');
                        showToast('success', 'Ticket Resolved');
                        void load();
                      }}
                    >
                      Resolve
                    </Button>
                  ) : null
              }
            ]}
          />
        )}
      </div>

      {/* Coupon Modal */}
      <Modal open={cpOpen} onClose={() => setCpOpen(false)} title="Create Promotional Coupon">
        <form onSubmit={handleSaveCoupon} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Promo Code" required value={cpCode} onChange={(e) => setCpCode(e.target.value.toUpperCase())} placeholder="DIRECT15" />
            <InputField label="Campaign Title" required value={cpTitle} onChange={(e) => setCpTitle(e.target.value)} placeholder="Direct Order Welcome" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Discount Type"
              value={cpType}
              onChange={(e) => setCpType(e.target.value as 'PCT' | 'FLAT')}
              options={[
                { value: 'PCT', label: 'Percentage (%)' },
                { value: 'FLAT', label: 'Flat Amount (INR)' }
              ]}
            />
            <InputField label="Value" type="number" required value={cpVal} onChange={(e) => setCpVal(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Min Order (INR)" type="number" value={cpMin} onChange={(e) => setCpMin(e.target.value)} />
            <InputField label="Max Discount Cap" type="number" value={cpMax} onChange={(e) => setCpMax(e.target.value)} />
          </div>
          <Button type="submit" loading={busy} className="w-full">Save Coupon</Button>
        </form>
      </Modal>
    </AppShellLayout>
  );
};

// ============================================================================
// 2. AI BUSINESS ASSISTANT (/app/ai-assistant — Module 13)
// ============================================================================
export const AiAssistantPage: React.FC = () => {
  const { showToast } = useAuth();
  const [question, setQuestion] = useState('');
  const [answerRes, setAnswerRes] = useState<AiAssistantResponse | null>(null);
  const [forecast, setForecast] = useState<{
    dishForecast: Array<{ item_id: string; name: string; sold_last_28d: number; projected_next_7d: number }>;
    ingredientShortfalls: Array<{
      inv_item_id: string;
      name: string;
      base_unit: string;
      current_stock: number;
      projected_7d_need: number;
      recommended_buy: number;
    }>;
  } | null>(null);
  const [anomalies, setAnomalies] = useState<Array<{ severity: string; area: string; detail: string }>>([]);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    Promise.all([apiClient.getDemandForecast(), apiClient.getOperationalAnomalies()])
      .then(([fc, anom]) => {
        setForecast(fc);
        setAnomalies(anom);
      })
      .catch((err) => showToast('error', 'AI Context Error', (err as Error).message));
  }, [showToast]);

  const handleAsk = async (qOverride?: string) => {
    const q = (qOverride ?? question).trim();
    if (!q) return;
    setQuestion(q);
    setAsking(true);
    try {
      const res = await apiClient.askAiAssistant(q);
      setAnswerRes(res);
    } catch (err) {
      showToast('error', 'Assistant Error', (err as Error).message);
    } finally {
      setAsking(false);
    }
  };

  const quickPrompts = [
    'Which dishes are our top profit drivers and which have high food cost?',
    'Summarize our 30-day sales, food cost %, and net margin.',
    'What ingredients need urgent procurement in the next 7 days?'
  ];

  return (
    <AppShellLayout
      title="AI Business Assistant"
      subtitle="Grounded Gemini free-tier analytics, anomaly detection & 7-day demand forecast"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Card className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Bot className="w-5 h-5 text-brand-500" /> Natural-Language Operations Query
              </h2>
              {answerRes && (
                <Badge tone={answerRes.mode === 'GEMINI_LIVE' ? 'green' : 'amber'}>
                  {answerRes.mode === 'GEMINI_LIVE' ? 'Gemini Live' : 'Deterministic Fallback'}
                </Badge>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {quickPrompts.map((qp) => (
                <button
                  key={qp}
                  type="button"
                  onClick={() => void handleAsk(qp)}
                  className="text-left text-xs px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-brand-50 hover:text-brand-700 text-slate-700 font-medium transition"
                >
                  {qp}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleAsk();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="Ask about sales, margins, wastage, or 7-day demand..."
                className="flex-1 h-11 px-4 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-brand-500"
              />
              <Button type="submit" loading={asking} icon={<Sparkles className="w-4 h-4" />}>
                Ask AI
              </Button>
            </form>

            {answerRes && (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {answerRes.answer}
              </div>
            )}
          </Card>

          <Card className="lg:col-span-5 space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Live Anomaly &amp; Risk Feed
            </h2>
            {anomalies.length === 0 ? (
              <EmptyState
                title="No anomalies detected"
                description="Wastage, food cost ratio, SLA timers, and stock thresholds are within healthy bounds."
              />
            ) : (
              <div className="space-y-2.5">
                {anomalies.map((a, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1"
                  >
                    <div className="flex items-center gap-2">
                      <Badge tone={a.severity === 'CRITICAL' ? 'red' : 'amber'}>
                        {a.severity}
                      </Badge>
                      <span className="text-xs font-bold text-slate-900">{a.area}</span>
                    </div>
                    <p className="text-xs text-slate-700">{a.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* 7-Day Deterministic Demand & Ingredient Forecast */}
        {forecast && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="space-y-3">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-brand-500" /> 7-Day Dish Demand Forecast
              </h2>
              <DataTable
                rows={forecast.dishForecast}
                columns={[
                  { key: 'dish', header: 'Dish', render: (d) => <strong>{d.name}</strong> },
                  { key: 's28', header: 'Last 28D Sold', align: 'right', render: (d) => d.sold_last_28d },
                  {
                    key: 'p7',
                    header: 'Projected 7D',
                    align: 'right',
                    render: (d) => <Badge tone="brand">{d.projected_next_7d} portions</Badge>
                  }
                ]}
              />
            </Card>

            <Card className="space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                Projected 7-Day Ingredient Shortfalls
              </h2>
              <DataTable
                rows={forecast.ingredientShortfalls}
                emptyTitle="Stock sufficient for 7-day demand"
                emptyDescription="No ingredient shortfalls projected based on trailing 28-day consumption."
                columns={[
                  { key: 'ing', header: 'Ingredient', render: (s) => <strong>{s.name}</strong> },
                  {
                    key: 'curr',
                    header: 'In Stock',
                    align: 'right',
                    render: (s) => `${s.current_stock} ${s.base_unit}`
                  },
                  {
                    key: 'need',
                    header: '7D Need',
                    align: 'right',
                    render: (s) => `${s.projected_7d_need} ${s.base_unit}`
                  },
                  {
                    key: 'buy',
                    header: 'Recommended Buy',
                    align: 'right',
                    render: (s) => (
                      <Badge tone="amber">
                        {s.recommended_buy} {s.base_unit}
                      </Badge>
                    )
                  }
                ]}
              />
            </Card>
          </div>
        )}
      </div>
    </AppShellLayout>
  );
};

// ============================================================================
// 3. ADMINISTRATION, RBAC, SOPs, AUDIT LOGS & BACKUPS (/app/admin — Module 14)
// ============================================================================
export const AdminControlPage: React.FC = () => {
  const { hasRole, showToast } = useAuth();
  const isOwner = hasRole(['OWNER']);

  const [tab, setTab] = useState<'staff' | 'sops' | 'audit' | 'settings'>(
    isOwner ? 'staff' : 'audit'
  );
  const [staff, setStaff] = useState<UserProfile[]>([]);
  const [sops, setSops] = useState<SopChecklist[]>([]);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [backups, setBackups] = useState<
    Array<{ fileId: string; name: string; createdAt: string; url: string }>
  >([]);
  const [settings, setSettings] = useState<AdminSettings | null>(null);
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [loading, setLoading] = useState(true);

  // Staff modal
  const [staffOpen, setStaffOpen] = useState(false);
  const [stName, setStName] = useState('');
  const [stEmail, setStEmail] = useState('');
  const [stPhone, setStPhone] = useState('');
  const [stRole, setStRole] = useState<UserRole>('CHEF_KDS');
  const [stPass, setStPass] = useState('');

  // SOP modal
  const [sopOpen, setSopOpen] = useState(false);
  const [sopTitle, setSopTitle] = useState('');
  const [sopItemsText, setSopItemsText] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [sopList, auditList] = await Promise.all([
        apiClient.listSopChecklists(),
        apiClient.listAuditLogs(150)
      ]);
      setSops(sopList);
      setLogs(auditList);
      if (isOwner) {
        const [stList, bkpList, setRes] = await Promise.all([
          apiClient.listStaffUsers(),
          apiClient.listBackups(),
          apiClient.getAdminSettings()
        ]);
        setStaff(stList);
        setBackups(bkpList);
        setSettings(setRes.settings);
        setGeminiConfigured(setRes.geminiConfigured);
      }
    } catch (err) {
      showToast('error', 'Admin Load Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [isOwner, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.createStaffUser({
        name: stName,
        email: stEmail,
        phone: stPhone,
        role: stRole,
        password: stPass
      });
      showToast('success', 'Staff Account Created');
      setStaffOpen(false);
      setStName('');
      setStEmail('');
      setStPhone('');
      setStPass('');
      await load();
    } catch (err) {
      showToast('error', 'Create Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setBusy(true);
    try {
      const updated = await apiClient.saveAdminSettings(settings);
      setSettings(updated);
      showToast('success', 'Settings Saved');
    } catch (err) {
      showToast('error', 'Save Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShellLayout
      title="Administration & Process Control"
      subtitle="RBAC staff access, SOP checklists, audit trails, Drive backups & settings"
    >
      <div className="space-y-5">
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {[
            ...(isOwner ? [{ id: 'staff' as const, label: `Staff RBAC (${staff.length})` }] : []),
            { id: 'sops' as const, label: `SOP Checklists (${sops.length})` },
            { id: 'audit' as const, label: `Audit Logs (${logs.length})` },
            ...(isOwner ? [{ id: 'settings' as const, label: 'Backups, Triggers & Settings' }] : [])
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border shrink-0 ${
                tab === t.id
                  ? 'bg-brand-500 text-white border-brand-500'
                  : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading ? (
          <SkeletonBlock className="h-72" />
        ) : tab === 'staff' ? (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setStaffOpen(true)} icon={<UserPlus className="w-4 h-4" />}>
                Add Staff User
              </Button>
            </div>
            <DataTable
              rows={staff}
              searchText={(u) => `${u.name} ${u.email} ${u.role}`}
              columns={[
                {
                  key: 'name',
                  header: 'User',
                  render: (u) => (
                    <div>
                      <p className="font-bold text-slate-900">{u.name}</p>
                      <p className="text-xs text-slate-400">{u.email}</p>
                    </div>
                  )
                },
                { key: 'role', header: 'Role', render: (u) => <Badge tone="blue">{u.role}</Badge> },
                {
                  key: 'status',
                  header: 'Status',
                  render: (u) => (
                    <Badge tone={u.status === 'ACTIVE' ? 'green' : 'red'}>{u.status}</Badge>
                  )
                },
                {
                  key: 'act',
                  header: 'Toggle',
                  render: (u) => (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await apiClient.updateStaffUser({
                          user_id: u.user_id,
                          status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
                        });
                        showToast('info', 'Account Updated');
                        void load();
                      }}
                    >
                      {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                    </Button>
                  )
                }
              ]}
            />
          </div>
        ) : tab === 'sops' ? (
          <div className="space-y-4">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setSopOpen(true)} icon={<Plus className="w-4 h-4" />}>
                New SOP / Checklist
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sops.map((sop) => (
                <Card key={sop.doc_id} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-slate-900">{sop.title}</h3>
                    <Badge tone="neutral">{sop.category}</Badge>
                  </div>
                  <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside">
                    {sop.checklist_items.map((ci, i) => (
                      <li key={i}>{ci.label}</li>
                    ))}
                  </ul>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                    <span>
                      {sop.last_completed_at
                        ? `Done by ${sop.completed_by} (${formatDateTime(sop.last_completed_at)})`
                        : 'Pending completion'}
                    </span>
                    <Button
                      size="sm"
                      variant="kitchen"
                      icon={<ClipboardCheck className="w-3.5 h-3.5" />}
                      onClick={async () => {
                        await apiClient.completeSopChecklist(sop.doc_id);
                        showToast('success', 'SOP Marked Completed');
                        void load();
                      }}
                    >
                      Complete
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        ) : tab === 'audit' ? (
          <DataTable
            rows={logs}
            searchText={(l) => `${l.action} ${l.entity} ${l.actor_role} ${l.diff_json}`}
            columns={[
              {
                key: 'time',
                header: 'Timestamp',
                render: (l) => <span className="text-xs">{formatDateTime(l.timestamp)}</span>
              },
              {
                key: 'actor',
                header: 'Actor',
                render: (l) => <Badge tone="neutral">{l.actor_role}</Badge>
              },
              { key: 'action', header: 'Action', render: (l) => <strong>{l.action}</strong> },
              { key: 'ent', header: 'Entity', render: (l) => `${l.entity} (${l.entity_id})` },
              {
                key: 'diff',
                header: 'Details',
                render: (l) => (
                  <code className="text-[11px] text-slate-500 break-all">{l.diff_json}</code>
                )
              }
            ]}
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {settings && (
              <Card className="lg:col-span-7 space-y-4">
                <h2 className="text-base font-bold text-slate-900">Global Kitchen Settings</h2>
                <form onSubmit={handleSaveSettings} className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <InputField
                      label="Business Name"
                      value={settings.business_name}
                      onChange={(e) => setSettings({ ...settings, business_name: e.target.value })}
                    />
                    <InputField
                      label="FSSAI Number"
                      value={settings.fssai_number}
                      onChange={(e) => setSettings({ ...settings, fssai_number: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <InputField
                      label="GSTIN"
                      value={settings.gstin}
                      onChange={(e) => setSettings({ ...settings, gstin: e.target.value })}
                    />
                    <InputField
                      label="UPI VPA (Zero-Fee Pay)"
                      placeholder="kitchen@upi"
                      value={settings.upi_vpa}
                      onChange={(e) => setSettings({ ...settings, upi_vpa: e.target.value })}
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <InputField
                      label="WhatsApp Phone"
                      value={settings.whatsapp_order_phone}
                      onChange={(e) =>
                        setSettings({ ...settings, whatsapp_order_phone: e.target.value })
                      }
                    />
                    <InputField
                      label="Delivery Fee (INR)"
                      type="number"
                      value={settings.delivery_fee_inr}
                      onChange={(e) =>
                        setSettings({ ...settings, delivery_fee_inr: Number(e.target.value) })
                      }
                    />
                    <InputField
                      label="Free Delivery Above"
                      type="number"
                      value={settings.free_delivery_above_inr}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          free_delivery_above_inr: Number(e.target.value)
                        })
                      }
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <InputField
                      label="Instagram URL (Footer)"
                      value={settings.social_links?.instagram || ''}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          social_links: { ...settings.social_links, instagram: e.target.value }
                        })
                      }
                    />
                    <InputField
                      label="Expense Auto-Approve Limit"
                      type="number"
                      value={settings.expense_auto_approve_limit_inr}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          expense_auto_approve_limit_inr: Number(e.target.value)
                        })
                      }
                    />
                  </div>
                  <Button type="submit" loading={busy}>Save Settings</Button>
                </form>
              </Card>
            )}

            <Card className="lg:col-span-5 space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-brand-500" /> Automation &amp; Drive Backups
              </h2>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs flex items-center justify-between">
                <span>Gemini Free-Tier Key</span>
                <Badge tone={geminiConfigured ? 'green' : 'amber'}>
                  {geminiConfigured ? 'Configured' : 'Not Set (Fallback Active)'}
                </Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="kitchen"
                  loading={busy}
                  icon={<Database className="w-4 h-4" />}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const bkp = await apiClient.runBackupNow();
                      showToast('success', 'Backup Created', bkp.jsonFileName);
                      await load();
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  Run Drive Backup Now
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    const res = await apiClient.installTriggers();
                    showToast('success', `${res.installed} Automation Triggers Installed`);
                  }}
                >
                  Install 5 Scheduled Triggers
                </Button>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto pt-2 border-t border-slate-100">
                <p className="text-xs font-bold text-slate-500 uppercase">Recent Drive Backups</p>
                {backups.map((b) => (
                  <a
                    key={b.fileId}
                    href={b.url}
                    target="_blank"
                    rel="noreferrer"
                    className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 flex items-center justify-between text-xs"
                  >
                    <span className="truncate font-medium text-slate-800">{b.name}</span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </a>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* Add Staff Modal */}
      <Modal open={staffOpen} onClose={() => setStaffOpen(false)} title="Create Staff Account">
        <form onSubmit={handleCreateStaff} className="space-y-3">
          <InputField label="Full Name" required value={stName} onChange={(e) => setStName(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Email" type="email" required value={stEmail} onChange={(e) => setStEmail(e.target.value)} />
            <InputField label="Phone" required value={stPhone} onChange={(e) => setStPhone(e.target.value)} />
          </div>
          <SelectField
            label="Role"
            value={stRole}
            onChange={(e) => setStRole(e.target.value as UserRole)}
            options={STAFF_ROLES.map((r) => ({ value: r, label: r }))}
          />
          <InputField label="Initial Password (min 8 chars)" type="password" minLength={8} required value={stPass} onChange={(e) => setStPass(e.target.value)} />
          <Button type="submit" loading={busy} className="w-full">Create Staff User</Button>
        </form>
      </Modal>

      {/* New SOP Modal */}
      <Modal open={sopOpen} onClose={() => setSopOpen(false)} title="Create Operational SOP / Checklist">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await apiClient.saveSopChecklist({
                title: sopTitle,
                category: 'CHECKLIST',
                checklist_items: sopItemsText
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((label) => ({ label }))
              });
              showToast('success', 'Checklist Saved');
              setSopOpen(false);
              setSopTitle('');
              setSopItemsText('');
              await load();
            } finally {
              setBusy(false);
            }
          }}
          className="space-y-3"
        >
          <InputField label="Checklist Title" required value={sopTitle} onChange={(e) => setSopTitle(e.target.value)} placeholder="Daily Morning Kitchen Opening SOP" />
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-slate-700">Checklist Steps (one per line)</label>
            <textarea
              required
              rows={5}
              value={sopItemsText}
              onChange={(e) => setSopItemsText(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-200 text-xs"
            />
          </div>
          <Button type="submit" loading={busy} className="w-full">Save Checklist</Button>
        </form>
      </Modal>
    </AppShellLayout>
  );
};
