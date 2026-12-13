import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Flame,
  Mail,
  Plus,
  RefreshCw,
  RotateCcw,
  Truck,
  XCircle
} from 'lucide-react';
import { formatDateTime, formatInr } from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { apiClient, parseCsvText } from '../../services/apiClient';
import type { KotTicket, MenuItem, OrderChannel, OrderRecord } from '../../types/domain';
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
// 1. CENTRALIZED ORDER HUB (/app/orders — Module 01)
// ============================================================================
export const OrdersHubPage: React.FC = () => {
  const { hasRole, showToast } = useAuth();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [channelFilter, setChannelFilter] = useState<string>('ALL');

  // Modals
  const [newOrderOpen, setNewOrderOpen] = useState(false);
  const [csvModalOpen, setCsvModalOpen] = useState(false);
  const [cancelOrderTarget, setCancelOrderTarget] = useState<OrderRecord | null>(null);
  const [cancelReason, setCancelReason] = useState('');

  // Manual Order Form
  const [channel, setChannel] = useState<OrderChannel>('PHONE');
  const [extId, setExtId] = useState('');
  const [custName, setCustName] = useState('');
  const [custPhone, setCustPhone] = useState('');
  const [selectedItemId, setSelectedItemId] = useState('');
  const [selectedQty, setSelectedQty] = useState('1');
  const [csvText, setCsvText] = useState(
    'channel,external_order_id,customer_name,customer_phone,item_sku_or_name,qty\n'
  );
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [ordList, menuList] = await Promise.all([
        apiClient.listOrders({ limit: 250 }),
        apiClient.getPublicMenu()
      ]);
      setOrders(ordList);
      setMenuItems(menuList.items);
      if (menuList.items.length > 0 && !selectedItemId) {
        setSelectedItemId(menuList.items[0].item_id);
      }
    } catch (err) {
      showToast('error', 'Failed to load orders', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [selectedItemId, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredOrders =
    channelFilter === 'ALL'
      ? orders
      : orders.filter((o) => o.channel === channelFilter);

  const handleStatusUpdate = async (orderId: string, nextStatus: string, reason?: string) => {
    try {
      await apiClient.updateOrderStatus({ order_id: orderId, order_status: nextStatus, reason });
      showToast('success', `Order updated to ${nextStatus}`);
      await load();
    } catch (err) {
      showToast('error', 'Update Failed', (err as Error).message);
    }
  };

  const handleCreateManualOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItemId) return;
    setBusy(true);
    try {
      const res = await apiClient.createStaffOrder({
        channel,
        external_order_id: extId,
        customer_name: custName,
        customer_phone: custPhone,
        delivery_type: 'DELIVERY',
        payment_method: channel === 'SWIGGY' || channel === 'ZOMATO' ? 'AGGREGATOR' : 'COD',
        items: [{ item_id: selectedItemId, qty: Number(selectedQty || 1) }]
      });
      showToast('success', `Created ${res.order.order_number}`, 'KOT dispatched to KDS.');
      setNewOrderOpen(false);
      setExtId('');
      setCustName('');
      setCustPhone('');
      await load();
    } catch (err) {
      showToast('error', 'Order Creation Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleCsvImport = async () => {
    setBusy(true);
    try {
      const parsed = parseCsvText(csvText);
      if (parsed.length === 0) {
        showToast('warning', 'Empty CSV', 'Include a header row and at least one data row.');
        setBusy(false);
        return;
      }
      const res = await apiClient.importAggregatorCsv(parsed);
      showToast(
        'success',
        `Imported ${res.imported} orders`,
        `${res.skippedDuplicates} duplicates skipped, ${res.errors.length} errors.`
      );
      setCsvModalOpen(false);
      await load();
    } catch (err) {
      showToast('error', 'Import Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleGmailSync = async () => {
    setBusy(true);
    try {
      const res = await apiClient.syncAggregatorGmail();
      showToast(
        'info',
        'Gmail Sync Complete',
        `Scanned ${res.processedEmails} emails • Imported ${res.importedOrders} • Review Queue: ${res.reviewQueue}`
      );
      await load();
    } catch (err) {
      showToast('error', 'Gmail Sync Error', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShellLayout
      title="Centralized Order Hub"
      subtitle="Web, WhatsApp, Swiggy, Zomato & Phone orders in one queue"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {hasRole(['OWNER', 'KITCHEN_MANAGER']) && (
            <Button
              size="sm"
              variant="outline"
              loading={busy}
              onClick={handleGmailSync}
              icon={<Mail className="w-4 h-4" />}
            >
              <span className="hidden sm:inline">Gmail Sync</span>
            </Button>
          )}
          {hasRole(['OWNER', 'KITCHEN_MANAGER', 'ACCOUNTANT']) && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCsvModalOpen(true)}
              icon={<FileSpreadsheet className="w-4 h-4" />}
            >
              <span className="hidden sm:inline">CSV Import</span>
            </Button>
          )}
          {hasRole(['OWNER', 'KITCHEN_MANAGER', 'DELIVERY_COORDINATOR', 'ACCOUNTANT']) && (
            <Button
              size="sm"
              onClick={() => setNewOrderOpen(true)}
              icon={<Plus className="w-4 h-4" />}
            >
              New Order
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-5">
        {/* Channel Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {['ALL', 'WEB', 'WHATSAPP', 'SWIGGY', 'ZOMATO', 'PHONE'].map((ch) => (
            <button
              key={ch}
              type="button"
              onClick={() => setChannelFilter(ch)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border shrink-0 transition ${
                channelFilter === ch
                  ? 'bg-brand-500 text-white border-brand-500 shadow-sm'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>

        {loading ? (
          <SkeletonBlock className="h-80" />
        ) : (
          <DataTable
            rows={filteredOrders}
            searchText={(o) =>
              `${o.order_number} ${o.customer_name || ''} ${o.customer_phone || ''} ${o.external_order_id || ''}`
            }
            searchPlaceholder="Search order #, customer, phone, or Swiggy/Zomato ID..."
            columns={[
              {
                key: 'order',
                header: 'Order',
                sortValue: (o) => o.created_at,
                render: (o) => (
                  <div>
                    <p className="font-bold text-slate-900">{o.order_number}</p>
                    <p className="text-[11px] text-slate-400">{formatDateTime(o.created_at)}</p>
                  </div>
                )
              },
              {
                key: 'channel',
                header: 'Channel',
                render: (o) => (
                  <div className="space-y-0.5">
                    <Badge tone="blue">{o.channel}</Badge>
                    {o.external_order_id && (
                      <p className="text-[10px] text-slate-400">Ext: {o.external_order_id}</p>
                    )}
                  </div>
                )
              },
              {
                key: 'customer',
                header: 'Customer',
                render: (o) => (
                  <div>
                    <p className="font-medium text-slate-800">{o.customer_name || 'Guest'}</p>
                    <p className="text-xs text-slate-400">{o.customer_phone}</p>
                  </div>
                )
              },
              {
                key: 'items',
                header: 'Dishes',
                render: (o) => (
                  <span className="text-xs text-slate-600">
                    {o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                  </span>
                )
              },
              {
                key: 'total',
                header: 'Total',
                align: 'right',
                sortValue: (o) => o.total_amount,
                render: (o) => (
                  <div>
                    <p className="font-bold text-slate-900">{formatInr(o.total_amount)}</p>
                    <p className="text-[10px] text-slate-400">
                      {o.payment_method} ({o.payment_status})
                    </p>
                  </div>
                )
              },
              {
                key: 'status',
                header: 'Status',
                render: (o) => (
                  <Badge
                    tone={
                      o.order_status === 'DELIVERED'
                        ? 'green'
                        : o.order_status === 'CANCELLED'
                        ? 'red'
                        : 'amber'
                    }
                  >
                    {o.order_status}
                  </Badge>
                )
              },
              {
                key: 'actions',
                header: 'Actions',
                render: (o) => (
                  <div className="flex flex-wrap gap-1.5">
                    {o.order_status === 'CONFIRMED' && (
                      <Button
                        size="sm"
                        variant="kitchen"
                        onClick={() => handleStatusUpdate(o.order_id, 'PREPARING')}
                      >
                        Start Prep
                      </Button>
                    )}
                    {o.order_status === 'READY' && (
                      <Button
                        size="sm"
                        onClick={() => handleStatusUpdate(o.order_id, 'DISPATCHED')}
                      >
                        Dispatch
                      </Button>
                    )}
                    {o.order_status === 'DISPATCHED' && (
                      <Button
                        size="sm"
                        variant="kitchen"
                        onClick={() => handleStatusUpdate(o.order_id, 'DELIVERED')}
                      >
                        Delivered
                      </Button>
                    )}
                    {!['DELIVERED', 'CANCELLED'].includes(o.order_status) && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setCancelOrderTarget(o);
                          setCancelReason('');
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                )
              }
            ]}
          />
        )}
      </div>

      {/* Staff Manual / Aggregator Order Modal */}
      <Modal
        open={newOrderOpen}
        onClose={() => setNewOrderOpen(false)}
        title="Enter Phone / Aggregator Order"
      >
        <form onSubmit={handleCreateManualOrder} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Channel"
              value={channel}
              onChange={(e) => setChannel(e.target.value as OrderChannel)}
              options={[
                { value: 'PHONE', label: 'Phone / Walk-in' },
                { value: 'WHATSAPP', label: 'WhatsApp' },
                { value: 'SWIGGY', label: 'Swiggy' },
                { value: 'ZOMATO', label: 'Zomato' }
              ]}
            />
            <InputField
              label="External Order ID (optional)"
              placeholder="Swiggy/Zomato ID"
              value={extId}
              onChange={(e) => setExtId(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <InputField
              label="Customer Name"
              required
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
            />
            <InputField
              label="Customer Phone"
              required
              value={custPhone}
              onChange={(e) => setCustPhone(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <SelectField
                label="Menu Dish"
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
                options={menuItems.map((m) => ({
                  value: m.item_id,
                  label: `${m.name} (${formatInr(m.selling_price)})`
                }))}
              />
            </div>
            <InputField
              label="Qty"
              type="number"
              min={1}
              value={selectedQty}
              onChange={(e) => setSelectedQty(e.target.value)}
            />
          </div>
          <Button type="submit" loading={busy} className="w-full">
            Confirm Order &amp; Send KOT
          </Button>
        </form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        open={csvModalOpen}
        onClose={() => setCsvModalOpen(false)}
        title="Import Swiggy / Zomato Orders CSV"
        maxWidth="lg"
      >
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Paste CSV lines with columns: <code>channel,external_order_id,customer_name,customer_phone,item_sku_or_name,qty</code>. Duplicate external IDs are skipped automatically.
          </p>
          <textarea
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full p-3 rounded-xl border border-slate-200 font-mono text-xs"
          />
          <Button onClick={handleCsvImport} loading={busy}>
            Import Batch to Kitchen
          </Button>
        </div>
      </Modal>

      {/* Cancel Reason Modal */}
      <Modal
        open={Boolean(cancelOrderTarget)}
        onClose={() => setCancelOrderTarget(null)}
        title={`Cancel Order ${cancelOrderTarget?.order_number || ''}`}
        maxWidth="sm"
      >
        <div className="space-y-4">
          <InputField
            label="Cancellation Reason"
            required
            placeholder="e.g. Customer requested cancellation"
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
          />
          <Button
            variant="danger"
            className="w-full"
            onClick={async () => {
              if (!cancelOrderTarget) return;
              await handleStatusUpdate(cancelOrderTarget.order_id, 'CANCELLED', cancelReason);
              setCancelOrderTarget(null);
            }}
          >
            Confirm Cancellation
          </Button>
        </div>
      </Modal>
    </AppShellLayout>
  );
};

// ============================================================================
// 2. LIVE KITCHEN DISPLAY SYSTEM (KDS) (/app/kds — Module 02)
// ============================================================================
export const KdsBoardPage: React.FC = () => {
  const { showToast } = useAuth();
  const [tickets, setTickets] = useState<KotTicket[]>([]);
  const [productivity, setProductivity] = useState({
    activeCount: 0,
    completedToday: 0,
    avgPrepMinsToday: 0,
    remakesToday: 0
  });
  const [loading, setLoading] = useState(true);
  const [darkBoard, setDarkBoard] = useState(true);
  const [remakeTarget, setRemakeTarget] = useState<KotTicket | null>(null);
  const [remakeReason, setRemakeReason] = useState('');

  const loadKds = useCallback(async () => {
    try {
      const res = await apiClient.getKdsBoard();
      setTickets(res.tickets);
      setProductivity(res.productivity);
    } catch (err) {
      showToast('error', 'KDS Sync Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void loadKds();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void loadKds();
      }
    }, 20000);
    return () => window.clearInterval(timer);
  }, [loadKds]);

  const handleKotAction = async (
    kotId: string,
    status: string,
    extra?: { priority?: string; remake_reason?: string }
  ) => {
    try {
      await apiClient.updateKotStatus({ kot_id: kotId, status, ...extra });
      showToast('success', `KOT ${status}`);
      await loadKds();
    } catch (err) {
      showToast('error', 'KOT Action Failed', (err as Error).message);
    }
  };

  return (
    <AppShellLayout
      title="Kitchen Display System (KDS)"
      subtitle="Auto-refreshes every 20s • FIFO recipe stock deducts on Start Prep"
      actions={
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setDarkBoard((d) => !d)}
          >
            {darkBoard ? 'Light KDS' : 'Dark KDS'}
          </Button>
          <Button
            size="sm"
            variant="outline"
            icon={<RefreshCw className="w-4 h-4" />}
            onClick={loadKds}
          >
            Sync
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KpiStatCard
            label="Active Kitchen Queue"
            value={productivity.activeCount}
            icon={<Flame className="w-5 h-5" />}
            tone="brand"
          />
          <KpiStatCard
            label="Completed Today"
            value={productivity.completedToday}
            icon={<CheckCircle2 className="w-5 h-5" />}
            tone="green"
          />
          <KpiStatCard
            label="Avg Prep Time"
            value={`${productivity.avgPrepMinsToday} min`}
            icon={<Clock className="w-5 h-5" />}
            tone="slate"
          />
          <KpiStatCard
            label="Remakes Logged"
            value={productivity.remakesToday}
            icon={<RotateCcw className="w-5 h-5" />}
            tone={productivity.remakesToday > 0 ? 'red' : 'slate'}
          />
        </div>

        <div
          className={`rounded-3xl p-4 sm:p-5 transition-colors ${
            darkBoard ? 'bg-obsidian-950 text-white' : 'bg-slate-100 text-slate-900'
          }`}
        >
          {loading ? (
            <SkeletonBlock className="h-64" />
          ) : tickets.length === 0 ? (
            <div className="py-16 text-center opacity-75">
              <Flame className="w-10 h-10 mx-auto mb-2 text-brand-400" />
              <p className="text-base font-bold">Kitchen Pass is Clear</p>
              <p className="text-xs mt-1">New confirmed orders automatically generate KOT cards here.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {tickets.map((kot) => {
                const slaColor = kot.is_sla_breached
                  ? 'border-rose-500 ring-2 ring-rose-500/40'
                  : kot.status === 'PREPARING'
                  ? 'border-amber-400'
                  : kot.status === 'READY'
                  ? 'border-emerald-500'
                  : 'border-slate-700';

                return (
                  <div
                    key={kot.kot_id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 ${
                      darkBoard ? 'bg-obsidian-900' : 'bg-white shadow-sm'
                    } ${slaColor}`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-base font-extrabold">{kot.order_number}</span>
                            <Badge tone={kot.priority === 'RUSH' ? 'red' : 'brand'}>
                              {kot.priority}
                            </Badge>
                          </div>
                          <p className="text-[11px] opacity-70 mt-0.5">
                            {kot.channel} • {kot.delivery_type}
                          </p>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold tabular-nums ${
                            kot.is_sla_breached
                              ? 'bg-rose-600 text-white'
                              : kot.elapsed_mins >= 10
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-emerald-600 text-white'
                          }`}
                        >
                          {kot.elapsed_mins}m
                        </span>
                      </div>

                      {kot.remake_reason && (
                        <div className="p-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-300">
                          Remake: {kot.remake_reason}
                        </div>
                      )}

                      <ul className="space-y-2 border-t border-slate-700/40 pt-3">
                        {kot.items_summary.map((item, idx) => (
                          <li key={idx} className="text-sm">
                            <div className="font-bold">
                              <span className="text-brand-400 mr-1.5">{item.qty}×</span>
                              {item.name}
                            </div>
                            {item.modifiers?.length > 0 && (
                              <p className="text-xs opacity-75 pl-5">
                                +{item.modifiers.map((m) => m.name).join(', ')}
                              </p>
                            )}
                            {item.notes && (
                              <p className="text-xs text-amber-400 pl-5">Note: {item.notes}</p>
                            )}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-700/40">
                      {kot.status === 'QUEUED' && (
                        <Button
                          size="md"
                          variant="primary"
                          className="col-span-2"
                          onClick={() => handleKotAction(kot.kot_id, 'PREPARING')}
                        >
                          Start Preparing (Deduct Stock)
                        </Button>
                      )}
                      {kot.status === 'PREPARING' && (
                        <Button
                          size="md"
                          variant="kitchen"
                          className="col-span-2"
                          onClick={() => handleKotAction(kot.kot_id, 'READY')}
                        >
                          Bump Order Ready
                        </Button>
                      )}
                      {kot.priority !== 'RUSH' && kot.status !== 'READY' && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            handleKotAction(kot.kot_id, kot.status, { priority: 'RUSH' })
                          }
                        >
                          Mark Rush
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRemakeTarget(kot);
                          setRemakeReason('');
                        }}
                      >
                        Remake
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(remakeTarget)}
        onClose={() => setRemakeTarget(null)}
        title={`Trigger Remake — ${remakeTarget?.order_number || ''}`}
        maxWidth="sm"
      >
        <div className="space-y-4">
          <InputField
            label="Remake Reason (mandatory)"
            required
            placeholder="e.g. Spilled during packing / wrong spice level"
            value={remakeReason}
            onChange={(e) => setRemakeReason(e.target.value)}
          />
          <Button
            variant="danger"
            className="w-full"
            onClick={async () => {
              if (!remakeTarget || !remakeReason.trim()) return;
              await handleKotAction(remakeTarget.kot_id, 'REMAKE', {
                remake_reason: remakeReason.trim()
              });
              setRemakeTarget(null);
            }}
          >
            Send RUSH Remake to Queue
          </Button>
        </div>
      </Modal>
    </AppShellLayout>
  );
};

// ============================================================================
// 3. DELIVERY & DISPATCH MANAGEMENT (/app/delivery — Module 08)
// ============================================================================
export const DeliveryDispatchPage: React.FC = () => {
  const { showToast } = useAuth();
  const [riders, setRiders] = useState<Array<{ user_id: string; name: string; phone: string }>>([]);
  const [deliveries, setDeliveries] = useState<OrderRecord[]>([]);
  const [selectedRiderByOrder, setSelectedRiderByOrder] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.getDeliveryDashboard();
      setRiders(res.riders);
      setDeliveries(res.activeDeliveries);
    } catch (err) {
      showToast('error', 'Delivery Load Error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDispatch = async (orderId: string) => {
    try {
      const riderId = selectedRiderByOrder[orderId] || riders[0]?.user_id || '';
      await apiClient.assignRiderAndDispatch({ order_id: orderId, rider_id: riderId });
      showToast('success', 'Order Dispatched');
      await load();
    } catch (err) {
      showToast('error', 'Dispatch Failed', (err as Error).message);
    }
  };

  const handleDelivered = async (orderId: string) => {
    try {
      await apiClient.updateOrderStatus({ order_id: orderId, order_status: 'DELIVERED' });
      showToast('success', 'Delivered & Settled', 'Ledger and loyalty points updated.');
      await load();
    } catch (err) {
      showToast('error', 'Error', (err as Error).message);
    }
  };

  return (
    <AppShellLayout
      title="Delivery & Order Fulfilment"
      subtitle="Assign riders, monitor dispatch SLAs & confirm deliveries"
      actions={
        <Button size="sm" variant="outline" onClick={load} icon={<RefreshCw className="w-4 h-4" />}>
          Refresh
        </Button>
      }
    >
      {loading ? (
        <SkeletonBlock className="h-64" />
      ) : deliveries.length === 0 ? (
        <EmptyState
          title="No active deliveries or pickups"
          description="Confirmed and ready orders awaiting dispatch appear here automatically."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {deliveries.map((ord) => (
            <Card
              key={ord.order_id}
              className={`space-y-3 ${ord.is_delayed ? 'border-rose-300 bg-rose-50/30' : ''}`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold text-slate-900">
                      {ord.order_number}
                    </span>
                    <Badge tone={ord.order_status === 'READY' ? 'green' : 'blue'}>
                      {ord.order_status}
                    </Badge>
                    {ord.is_delayed && (
                      <Badge tone="red">
                        <AlertTriangle className="w-3 h-3" /> {ord.elapsed_mins}m SLA
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {ord.customer_name} • {ord.customer_phone} ({ord.delivery_type})
                  </p>
                </div>
                <span className="font-bold text-slate-900 tabular-nums">
                  {formatInr(ord.total_amount)}
                </span>
              </div>

              {ord.address?.line1 && (
                <p className="text-xs text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  {ord.address.line1}, {ord.address.area} {ord.address.pincode}
                </p>
              )}

              <div className="flex flex-wrap items-end gap-2 pt-2 border-t border-slate-100">
                {ord.order_status === 'READY' && (
                  <>
                    <div className="flex-1 min-w-[160px]">
                      <SelectField
                        label="Assign Rider"
                        value={selectedRiderByOrder[ord.order_id] || riders[0]?.user_id || ''}
                        onChange={(e) =>
                          setSelectedRiderByOrder((prev) => ({
                            ...prev,
                            [ord.order_id]: e.target.value
                          }))
                        }
                        options={
                          riders.length > 0
                            ? riders.map((r) => ({ value: r.user_id, label: r.name }))
                            : [{ value: '', label: 'Self / Aggregator Rider' }]
                        }
                      />
                    </div>
                    <Button
                      icon={<Truck className="w-4 h-4" />}
                      onClick={() => handleDispatch(ord.order_id)}
                    >
                      Dispatch
                    </Button>
                  </>
                )}

                {ord.order_status === 'DISPATCHED' && (
                  <Button
                    variant="kitchen"
                    className="w-full"
                    icon={<CheckCircle2 className="w-4 h-4" />}
                    onClick={() => handleDelivered(ord.order_id)}
                  >
                    Mark Delivered ({ord.payment_method === 'COD' ? 'Collect Cash' : 'Paid'})
                  </Button>
                )}

                {['CONFIRMED', 'PREPARING'].includes(ord.order_status) && (
                  <span className="text-xs text-slate-500 inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" /> Kitchen preparing ({ord.elapsed_mins}m elapsed)
                  </span>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </AppShellLayout>
  );
};
