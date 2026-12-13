import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Boxes,
  Check,
  Clock,
  Flame,
  IndianRupee,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  TrendingUp,
  Users,
  X
} from 'lucide-react';
import { formatDateTime, formatInr } from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { apiClient } from '../../services/apiClient';
import type { BiDashboardData } from '../../types/domain';
import { AppShellLayout } from '../../components/layout/Layouts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  EmptyState,
  KpiStatCard,
  SkeletonBlock
} from '../../components/ui/Primitives';
import { PeakHourBarChart, RevenueTrendChart } from '../../components/ui/VisualAssets';

// ============================================================================
// 1. OWNER'S MOBILE CONTROL CENTRE (/app/owner — Module 15)
// ============================================================================
export const OwnerMobileControlPage: React.FC = () => {
  const { showToast } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<BiDashboardData | null>(null);
  const [anomalies, setAnomalies] = useState<
    Array<{ severity: string; area: string; detail: string }>
  >([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [bi, anom] = await Promise.all([
        apiClient.getBiAndOwnerDashboard(30),
        apiClient.getOperationalAnomalies()
      ]);
      setData(bi);
      setAnomalies(anom);
    } catch (err) {
      showToast('error', 'Dashboard Load Failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePoApproval = async (poId: string, approve: boolean) => {
    setBusyId(poId);
    try {
      const res = await apiClient.approvePurchaseOrder(poId, approve);
      showToast(
        'success',
        approve ? 'PO Approved' : 'PO Rejected',
        res.emailDispatch.sent ? 'Supplier notified via Gmail.' : undefined
      );
      await load();
    } catch (err) {
      showToast('error', 'Action Failed', (err as Error).message);
    } finally {
      setBusyId('');
    }
  };

  const handleExpenseApproval = async (entryId: string, approve: boolean) => {
    setBusyId(entryId);
    try {
      await apiClient.approveExpense(entryId, approve);
      showToast('success', approve ? 'Expense Approved' : 'Expense Rejected');
      await load();
    } catch (err) {
      showToast('error', 'Action Failed', (err as Error).message);
    } finally {
      setBusyId('');
    }
  };

  return (
    <AppShellLayout
      title="Owner's Control Centre"
      subtitle="Live mobile command, approvals & operational alerts"
      actions={
        <Button
          size="sm"
          variant="outline"
          onClick={load}
          icon={<RefreshCw className="w-4 h-4" />}
        >
          Refresh
        </Button>
      }
    >
      {loading && !data ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => (
              <SkeletonBlock key={i} className="h-24" />
            ))}
          </div>
          <SkeletonBlock className="h-56" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          {/* Live Mobile-Friendly Pulse Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <KpiStatCard
              label="Today's Revenue"
              value={formatInr(data.livePulse.todayRevenue)}
              subtext={`${data.livePulse.todayOrders} orders today`}
              icon={<IndianRupee className="w-5 h-5" />}
              tone="brand"
            />
            <KpiStatCard
              label="Active Kitchen KOTs"
              value={data.livePulse.activeKotsCount}
              subtext={`${data.livePulse.delayedOrders} SLA delayed`}
              icon={<Flame className="w-5 h-5" />}
              tone={data.livePulse.delayedOrders > 0 ? 'red' : 'green'}
            />
            <KpiStatCard
              label="Stock & Batch Alerts"
              value={data.livePulse.lowStockCount}
              subtext={`${data.livePulse.expiringBatchesCount} expiring soon`}
              icon={<Boxes className="w-5 h-5" />}
              tone={data.livePulse.lowStockCount > 0 ? 'amber' : 'green'}
            />
            <KpiStatCard
              label="Staff Checked-In"
              value={data.livePulse.staffCheckedInToday}
              subtext={`${data.livePulse.pendingPoApprovals + data.livePulse.pendingExpenseApprovals} approvals waiting`}
              icon={<Users className="w-5 h-5" />}
              tone="slate"
            />
          </div>

          {/* Operational Anomalies */}
          {anomalies.length > 0 && (
            <Card className="border-amber-200 bg-amber-50/50 space-y-2.5">
              <h2 className="text-sm font-bold text-amber-950 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> Operational Alerts
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {anomalies.map((a, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-white border border-amber-200/80 flex items-start gap-2.5"
                  >
                    <Badge tone={a.severity === 'CRITICAL' ? 'red' : 'amber'}>
                      {a.severity}
                    </Badge>
                    <div>
                      <p className="text-xs font-bold text-slate-900">{a.area}</p>
                      <p className="text-xs text-slate-600">{a.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* 1-Tap Mobile Approvals: POs & Expenses */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Purchase Orders Awaiting Approval
                </h2>
                <Badge tone="brand">{data.pendingApprovals.purchaseOrders.length}</Badge>
              </div>
              {data.pendingApprovals.purchaseOrders.length === 0 ? (
                <EmptyState
                  title="All POs cleared"
                  description="No Purchase Orders are pending Owner approval right now."
                />
              ) : (
                <div className="space-y-3">
                  {data.pendingApprovals.purchaseOrders.map((po) => (
                    <div
                      key={po.po_id}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{po.po_number}</p>
                          <p className="text-xs text-slate-500">
                            Expected {po.expected_date} • {formatDateTime(po.created_at)}
                          </p>
                        </div>
                        <span className="text-base font-extrabold text-slate-900 tabular-nums">
                          {formatInr(po.total_amount)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="md"
                          variant="kitchen"
                          loading={busyId === po.po_id}
                          icon={<Check className="w-4 h-4" />}
                          onClick={() => handlePoApproval(po.po_id, true)}
                        >
                          Approve
                        </Button>
                        <Button
                          size="md"
                          variant="outline"
                          loading={busyId === po.po_id}
                          icon={<X className="w-4 h-4" />}
                          onClick={() => handlePoApproval(po.po_id, false)}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  Expenses Awaiting Approval
                </h2>
                <Badge tone="amber">{data.pendingApprovals.expenses.length}</Badge>
              </div>
              {data.pendingApprovals.expenses.length === 0 ? (
                <EmptyState
                  title="No pending expenses"
                  description="All expenses above the auto-approval threshold have been reviewed."
                />
              ) : (
                <div className="space-y-3">
                  {data.pendingApprovals.expenses.map((exp) => (
                    <div
                      key={exp.entry_id}
                      className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{exp.category}</p>
                          <p className="text-xs text-slate-600">{exp.description}</p>
                          <p className="text-[11px] text-slate-400">
                            {exp.entry_date} • {exp.payment_mode}
                          </p>
                        </div>
                        <span className="text-base font-extrabold text-slate-900 tabular-nums">
                          {formatInr(exp.gross_amount)}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <Button
                          size="md"
                          variant="kitchen"
                          loading={busyId === exp.entry_id}
                          icon={<Check className="w-4 h-4" />}
                          onClick={() => handleExpenseApproval(exp.entry_id, true)}
                        >
                          Approve
                        </Button>
                        <Button
                          size="md"
                          variant="outline"
                          loading={busyId === exp.entry_id}
                          icon={<X className="w-4 h-4" />}
                          onClick={() => handleExpenseApproval(exp.entry_id, false)}
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>

          {/* 30-Day Financial Snapshot + Quick Mobile Jumps */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-8 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">30-Day Sales &amp; Wastage</h2>
                <Button size="sm" variant="ghost" onClick={() => navigate('/app/dashboard')}>
                  Full BI Report →
                </Button>
              </div>
              <RevenueTrendChart data={data.dailyTrend} />
            </Card>

            <Card className="lg:col-span-4 space-y-3">
              <h2 className="text-base font-bold text-slate-900">Quick Control Actions</h2>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  { label: 'Live KDS', to: '/app/kds', icon: <Clock className="w-4 h-4" /> },
                  { label: 'Order Hub', to: '/app/orders', icon: <ShoppingBag className="w-4 h-4" /> },
                  { label: 'GST & P&L', to: '/app/finance', icon: <TrendingUp className="w-4 h-4" /> },
                  { label: 'AI Insights', to: '/app/ai-assistant', icon: <Sparkles className="w-4 h-4" /> }
                ].map((act) => (
                  <button
                    key={act.to}
                    type="button"
                    onClick={() => navigate(act.to)}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-brand-50 hover:border-brand-200 text-left flex flex-col gap-2 transition"
                  >
                    <span className="text-brand-600">{act.icon}</span>
                    <span className="text-xs font-bold text-slate-800">{act.label}</span>
                  </button>
                ))}
              </div>
            </Card>
          </div>
        </div>
      ) : null}
    </AppShellLayout>
  );
};

// ============================================================================
// 2. ENTERPRISE BI & ANALYTICS DASHBOARD (/app/dashboard — Module 12)
// ============================================================================
export const BiAnalyticsDashboardPage: React.FC = () => {
  const { showToast } = useAuth();
  const [days, setDays] = useState(30);
  const [data, setData] = useState<BiDashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(
    async (lookback: number) => {
      setLoading(true);
      try {
        const res = await apiClient.getBiAndOwnerDashboard(lookback);
        setData(res);
      } catch (err) {
        showToast('error', 'BI Load Failed', (err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    void load(days);
  }, [days, load]);

  const quadrantTone = {
    STAR: 'green',
    PLOWHORSE: 'blue',
    PUZZLE: 'amber',
    DOG: 'red'
  } as const;

  return (
    <AppShellLayout
      title="Business Intelligence & Analytics"
      subtitle="Profitability, food cost, channel mix, peak hours & menu engineering"
      actions={
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {[7, 30, 90].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDays(d)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                days === d ? 'bg-white text-brand-600 shadow-sm' : 'text-slate-600'
              }`}
            >
              {d}D
            </button>
          ))}
        </div>
      }
    >
      {loading && !data ? (
        <SkeletonBlock className="h-96" />
      ) : data ? (
        <div className="space-y-6">
          {/* Deterministic P&L KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <KpiStatCard
              label={`Net Sales (${days}D ex-GST)`}
              value={formatInr(data.pnlSummary.pnl.netSalesExTax)}
              subtext={`${data.pnlSummary.pnl.totalOrders} orders`}
              icon={<IndianRupee className="w-5 h-5" />}
              tone="brand"
            />
            <KpiStatCard
              label="Food Cost (COGS)"
              value={`${data.pnlSummary.pnl.foodCostPct}%`}
              subtext={formatInr(data.pnlSummary.pnl.cogs)}
              icon={<Flame className="w-5 h-5" />}
              tone={data.pnlSummary.pnl.foodCostPct > 35 ? 'red' : 'green'}
            />
            <KpiStatCard
              label="Wastage & OpEx"
              value={formatInr(
                data.pnlSummary.pnl.wastageCost + data.pnlSummary.pnl.operatingExpenses
              )}
              subtext={`Waste: ${formatInr(data.pnlSummary.pnl.wastageCost)}`}
              icon={<AlertTriangle className="w-5 h-5" />}
              tone="amber"
            />
            <KpiStatCard
              label="Net Operating Profit"
              value={formatInr(data.pnlSummary.pnl.netProfit)}
              subtext={`${data.pnlSummary.pnl.netMarginPct}% net margin`}
              icon={<TrendingUp className="w-5 h-5" />}
              tone={data.pnlSummary.pnl.netProfit >= 0 ? 'green' : 'red'}
            />
          </div>

          {/* Trend & Peak Hour Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-7 space-y-3">
              <h2 className="text-base font-bold text-slate-900">
                Daily Revenue &amp; Wastage Trend
              </h2>
              <RevenueTrendChart data={data.dailyTrend} />
            </Card>
            <Card className="lg:col-span-5 space-y-3">
              <h2 className="text-base font-bold text-slate-900">Peak-Hour Demand Heatmap</h2>
              <PeakHourBarChart hours={data.peakHours} />
            </Card>
          </div>

          {/* Channel Breakdown */}
          <Card className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">Sales Channel Performance</h2>
            {Object.keys(data.pnlSummary.channelBreakdown).length === 0 ? (
              <p className="text-xs text-slate-500">No orders recorded in this window yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {Object.entries(data.pnlSummary.channelBreakdown).map(([ch, stats]) => (
                  <div
                    key={ch}
                    className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"
                  >
                    <p className="text-xs font-bold text-slate-500">{ch}</p>
                    <p className="text-lg font-extrabold text-slate-900 tabular-nums mt-1">
                      {formatInr(stats.revenue)}
                    </p>
                    <p className="text-[11px] text-slate-500">{stats.orders} orders</p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Menu Engineering Matrix */}
          <Card className="space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Product-Wise Profitability &amp; Menu Engineering Matrix
              </h2>
              <p className="text-xs text-slate-500">
                Stars (High Pop + High Margin), Plowhorses (High Pop + Low Margin), Puzzles (Low Pop + High Margin), Dogs (Low Pop + Low Margin).
              </p>
            </div>
            <DataTable
              rows={data.menuEngineering}
              searchText={(r) => `${r.name} ${r.category} ${r.quadrant}`}
              searchPlaceholder="Filter dishes or quadrants..."
              columns={[
                {
                  key: 'name',
                  header: 'Menu Item',
                  sortValue: (r) => r.name,
                  render: (r) => (
                    <div>
                      <p className="font-bold text-slate-900">{r.name}</p>
                      <p className="text-xs text-slate-400">{r.category}</p>
                    </div>
                  )
                },
                {
                  key: 'qty',
                  header: 'Qty Sold',
                  align: 'right',
                  sortValue: (r) => r.qty_sold,
                  render: (r) => r.qty_sold
                },
                {
                  key: 'revenue',
                  header: 'Revenue',
                  align: 'right',
                  sortValue: (r) => r.revenue,
                  render: (r) => formatInr(r.revenue)
                },
                {
                  key: 'cost',
                  header: 'Food Cost %',
                  align: 'right',
                  sortValue: (r) => r.food_cost_pct,
                  render: (r) => (
                    <span
                      className={
                        r.food_cost_pct > 35 ? 'text-rose-600 font-bold' : 'text-slate-700'
                      }
                    >
                      {r.food_cost_pct}%
                    </span>
                  )
                },
                {
                  key: 'margin',
                  header: 'Unit Margin',
                  align: 'right',
                  sortValue: (r) => r.unit_margin,
                  render: (r) => formatInr(r.unit_margin)
                },
                {
                  key: 'quadrant',
                  header: 'Matrix',
                  sortValue: (r) => r.quadrant,
                  render: (r) => (
                    <Badge tone={quadrantTone[r.quadrant]}>{r.quadrant}</Badge>
                  )
                }
              ]}
            />
          </Card>
        </div>
      ) : null}
    </AppShellLayout>
  );
};
