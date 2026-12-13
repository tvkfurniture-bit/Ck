import React, { useCallback, useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  Download,
  IndianRupee,
  LogIn,
  LogOut,
  Plus,
  ReceiptIndianRupee,
  TrendingUp,
  Users,
  Wallet,
  X
} from 'lucide-react';
import { formatDateTime, formatInr } from '../../config/appConfig';
import { useAuth } from '../../context/AuthContext';
import { apiClient, downloadCsvFile } from '../../services/apiClient';
import type {
  DailyReconciliation,
  EmployeeProfile,
  FinancialLedgerEntry,
  PnlAndGstSummary,
  ShiftAttendance
} from '../../types/domain';
import { AppShellLayout } from '../../components/layout/Layouts';
import {
  Badge,
  Button,
  Card,
  DataTable,
  InputField,
  KpiStatCard,
  Modal,
  SelectField,
  SkeletonBlock
} from '../../components/ui/Primitives';

// ============================================================================
// 1. FINANCE, RECONCILIATION & GST ACCOUNTING (/app/finance — Modules 06 & 11)
// ============================================================================
export const FinanceAndGstPage: React.FC = () => {
  const { hasRole, showToast } = useAuth();
  const isOwner = hasRole(['OWNER']);
  const canViewLedger = hasRole(['OWNER', 'ACCOUNTANT']);

  const today = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);

  const [tab, setTab] = useState<'pnl' | 'ledger' | 'recon'>('pnl');
  const [fromDate, setFromDate] = useState(thirtyDaysAgo);
  const [toDate, setToDate] = useState(today);
  const [pnl, setPnl] = useState<PnlAndGstSummary | null>(null);
  const [ledger, setLedger] = useState<FinancialLedgerEntry[]>([]);
  const [recons, setRecons] = useState<DailyReconciliation[]>([]);
  const [loading, setLoading] = useState(true);

  // Expense Modal
  const [expOpen, setExpOpen] = useState(false);
  const [expType, setExpType] = useState<'EXPENSE' | 'PETTY_CASH'>('EXPENSE');
  const [expCat, setExpCat] = useState('Utilities & Gas');
  const [expDesc, setExpDesc] = useState('');
  const [expGross, setExpGross] = useState('');
  const [expTax, setExpTax] = useState('0');
  const [expMode, setExpMode] = useState('CASH');
  const [expGstin, setExpGstin] = useState('');

  // Shift Reconciliation Modal
  const [reconOpen, setReconOpen] = useState(false);
  const [reconDate, setReconDate] = useState(today);
  const [openingCash, setOpeningCash] = useState('1000');
  const [actualCash, setActualCash] = useState('');
  const [reconNotes, setReconNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const promises: [
        Promise<PnlAndGstSummary>,
        Promise<DailyReconciliation[]>,
        Promise<FinancialLedgerEntry[]>?
      ] = [
        apiClient.getPnlAndGst(fromDate, toDate),
        apiClient.listDailyReconciliations()
      ];
      if (canViewLedger) {
        promises.push(apiClient.listFinancialLedger({ fromDate, toDate }));
      }
      const [pnlRes, reconRes, ledRes] = await Promise.all(promises);
      setPnl(pnlRes);
      setRecons(reconRes);
      if (ledRes) setLedger(ledRes);
    } catch (err) {
      showToast('error', 'Finance Load Failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [canViewLedger, fromDate, showToast, toDate]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRecordExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const saved = await apiClient.recordExpense({
        type: expType,
        category: expCat,
        description: expDesc,
        gross_amount: Number(expGross),
        tax_amount: Number(expTax || 0),
        payment_mode: expMode,
        gstin_party: expGstin
      });
      showToast(
        'success',
        'Expense Recorded',
        saved.approval_status === 'PENDING'
          ? 'Sent to Owner for approval.'
          : 'Auto-approved inside threshold.'
      );
      setExpOpen(false);
      setExpDesc('');
      setExpGross('');
      await load();
    } catch (err) {
      showToast('error', 'Expense Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitRecon = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await apiClient.submitDailyReconciliation({
        recon_date: reconDate,
        opening_cash: Number(openingCash || 0),
        actual_cash: Number(actualCash || 0),
        notes: reconNotes
      });
      showToast(
        res.variance === 0 ? 'success' : 'warning',
        'Shift Close Recorded',
        `Cash variance: ${formatInr(res.variance)}`
      );
      setReconOpen(false);
      setActualCash('');
      setReconNotes('');
      await load();
    } catch (err) {
      showToast('error', 'Reconciliation Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleExportLedgerCsv = () => {
    if (ledger.length === 0) {
      showToast('warning', 'Nothing to Export');
      return;
    }
    downloadCsvFile(
      `CK360_GST_Ledger_${fromDate}_to_${toDate}.csv`,
      [
        'Entry ID',
        'Date',
        'Type',
        'Category',
        'Description',
        'Payment Mode',
        'Net Taxable',
        'GST Tax',
        'Gross Amount',
        'Party GSTIN',
        'Status'
      ],
      ledger.map((l) => [
        l.entry_id,
        l.entry_date,
        l.type,
        l.category,
        l.description,
        l.payment_mode,
        l.net_amount,
        l.tax_amount,
        l.gross_amount,
        l.gstin_party,
        l.approval_status
      ])
    );
  };

  return (
    <AppShellLayout
      title="Finance, Billing & GST Accounting"
      subtitle="P&L statements, GSTR-1/3B summaries, expenses & daily shift close"
      actions={
        <div className="flex flex-wrap gap-2">
          {canViewLedger && (
            <Button
              size="sm"
              variant="outline"
              onClick={handleExportLedgerCsv}
              icon={<Download className="w-4 h-4" />}
            >
              Export CSV
            </Button>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => setReconOpen(true)}
            icon={<Wallet className="w-4 h-4" />}
          >
            Shift Close
          </Button>
          <Button size="sm" onClick={() => setExpOpen(true)} icon={<Plus className="w-4 h-4" />}>
            Log Expense
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200/80">
          <div className="flex gap-2">
            {[
              { id: 'pnl' as const, label: 'P&L & GST Summary' },
              ...(canViewLedger ? [{ id: 'ledger' as const, label: `Ledger (${ledger.length})` }] : []),
              { id: 'recon' as const, label: `Shift Reconciliations (${recons.length})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border ${
                  tab === t.id
                    ? 'bg-brand-500 text-white border-brand-500'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="h-9 px-2.5 rounded-xl border border-slate-200"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="h-9 px-2.5 rounded-xl border border-slate-200"
            />
          </div>
        </div>

        {loading ? (
          <SkeletonBlock className="h-80" />
        ) : tab === 'pnl' && pnl ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <KpiStatCard
                label="Net Sales (ex-GST)"
                value={formatInr(pnl.pnl.netSalesExTax)}
                subtext={`Gross: ${formatInr(pnl.pnl.grossSales)}`}
                icon={<IndianRupee className="w-5 h-5" />}
                tone="brand"
              />
              <KpiStatCard
                label="Net Operating Profit"
                value={formatInr(pnl.pnl.netProfit)}
                subtext={`${pnl.pnl.netMarginPct}% margin`}
                icon={<TrendingUp className="w-5 h-5" />}
                tone={pnl.pnl.netProfit >= 0 ? 'green' : 'red'}
              />
              <KpiStatCard
                label="Net GST Payable"
                value={formatInr(pnl.gst.netGstPayable)}
                subtext={`Out: ${formatInr(pnl.gst.totalOutputGst)} • ITC: ${formatInr(pnl.gst.inputTaxCredit)}`}
                icon={<ReceiptIndianRupee className="w-5 h-5" />}
                tone="slate"
              />
              <KpiStatCard
                label="Supplier Payables"
                value={formatInr(pnl.totalPayables)}
                subtext="Outstanding vendor dues"
                icon={<Wallet className="w-5 h-5" />}
                tone={pnl.totalPayables > 0 ? 'amber' : 'green'}
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="space-y-3">
                <h2 className="text-base font-bold text-slate-900">
                  Profit &amp; Loss Statement ({pnl.period.fromDate} – {pnl.period.toDate})
                </h2>
                <div className="space-y-2 text-sm">
                  {[
                    { label: 'Gross Sales', val: formatInr(pnl.pnl.grossSales) },
                    { label: 'Less: Discounts & Loyalty', val: `-${formatInr(pnl.pnl.discounts)}` },
                    { label: 'Less: Output GST Collected', val: `-${formatInr(pnl.pnl.outputGst)}` },
                    { label: 'Net Revenue (Ex-Tax)', val: formatInr(pnl.pnl.netSalesExTax), bold: true },
                    { label: 'Less: Recipe COGS', val: `-${formatInr(pnl.pnl.cogs)}` },
                    { label: 'Gross Profit', val: formatInr(pnl.pnl.grossProfit), bold: true },
                    { label: 'Less: Inventory Wastage', val: `-${formatInr(pnl.pnl.wastageCost)}` },
                    { label: 'Less: Approved Operating Expenses', val: `-${formatInr(pnl.pnl.operatingExpenses)}` },
                    { label: 'Net Operating Profit', val: formatInr(pnl.pnl.netProfit), bold: true }
                  ].map((row) => (
                    <div
                      key={row.label}
                      className={`flex justify-between py-1.5 border-b border-slate-100 ${
                        row.bold ? 'font-bold text-slate-900' : 'text-slate-600'
                      }`}
                    >
                      <span>{row.label}</span>
                      <span className="tabular-nums">{row.val}</span>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="space-y-3">
                <h2 className="text-base font-bold text-slate-900">GST Tax Summary (India Ready)</h2>
                <div className="space-y-2 text-sm">
                  {[
                    { label: 'Taxable Turnover', val: formatInr(pnl.gst.taxableSales) },
                    { label: 'Output CGST (50%)', val: formatInr(pnl.gst.outputCgst) },
                    { label: 'Output SGST (50%)', val: formatInr(pnl.gst.outputSgst) },
                    { label: 'Total Output GST', val: formatInr(pnl.gst.totalOutputGst), bold: true },
                    { label: 'Input Tax Credit (Approved GRN/Exp)', val: `-${formatInr(pnl.gst.inputTaxCredit)}` },
                    { label: 'Net GST Liability', val: formatInr(pnl.gst.netGstPayable), bold: true }
                  ].map((row) => (
                    <div
                      key={row.label}
                      className={`flex justify-between py-1.5 border-b border-slate-100 ${
                        row.bold ? 'font-bold text-slate-900' : 'text-slate-600'
                      }`}
                    >
                      <span>{row.label}</span>
                      <span className="tabular-nums">{row.val}</span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        ) : tab === 'ledger' ? (
          <DataTable
            rows={ledger}
            searchText={(l) => `${l.type} ${l.category} ${l.description} ${l.gstin_party}`}
            columns={[
              { key: 'date', header: 'Date', render: (l) => l.entry_date },
              {
                key: 'type',
                header: 'Type',
                render: (l) => (
                  <Badge tone={l.type === 'SALE' ? 'green' : l.type === 'REFUND' ? 'red' : 'blue'}>
                    {l.type}
                  </Badge>
                )
              },
              {
                key: 'cat',
                header: 'Category & Desc',
                render: (l) => (
                  <div>
                    <p className="font-semibold text-slate-900">{l.category}</p>
                    <p className="text-xs text-slate-500">{l.description}</p>
                  </div>
                )
              },
              {
                key: 'amt',
                header: 'Gross (Tax)',
                align: 'right',
                render: (l) => (
                  <div>
                    <p className="font-bold">{formatInr(l.gross_amount)}</p>
                    <p className="text-[10px] text-slate-400">Tax: {formatInr(l.tax_amount)}</p>
                  </div>
                )
              },
              {
                key: 'status',
                header: 'Approval',
                render: (l) => (
                  <div className="flex items-center gap-1.5">
                    <Badge
                      tone={
                        l.approval_status === 'APPROVED'
                          ? 'green'
                          : l.approval_status === 'REJECTED'
                          ? 'red'
                          : 'amber'
                      }
                    >
                      {l.approval_status}
                    </Badge>
                    {isOwner && l.approval_status === 'PENDING' && (
                      <>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiClient.approveExpense(l.entry_id, true);
                            void load();
                          }}
                          className="p-1 rounded bg-emerald-50 text-emerald-700"
                          title="Approve"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await apiClient.approveExpense(l.entry_id, false);
                            void load();
                          }}
                          className="p-1 rounded bg-rose-50 text-rose-700"
                          title="Reject"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                )
              }
            ]}
          />
        ) : (
          <DataTable
            rows={recons}
            searchText={(r) => `${r.recon_date} ${r.notes}`}
            columns={[
              { key: 'date', header: 'Date', render: (r) => <strong>{r.recon_date}</strong> },
              { key: 'cash', header: 'Cash Sales', align: 'right', render: (r) => formatInr(r.cash_sales) },
              { key: 'upi', header: 'UPI Sales', align: 'right', render: (r) => formatInr(r.upi_sales) },
              { key: 'agg', header: 'Aggregator', align: 'right', render: (r) => formatInr(r.aggregator_sales) },
              { key: 'exp', header: 'Expected Cash', align: 'right', render: (r) => formatInr(r.expected_cash) },
              { key: 'act', header: 'Actual Count', align: 'right', render: (r) => formatInr(r.actual_cash) },
              {
                key: 'var',
                header: 'Variance',
                align: 'right',
                render: (r) => (
                  <Badge tone={Math.abs(r.variance) > 50 ? 'red' : 'green'}>
                    {formatInr(r.variance)}
                  </Badge>
                )
              }
            ]}
          />
        )}
      </div>

      {/* Expense Modal */}
      <Modal open={expOpen} onClose={() => setExpOpen(false)} title="Record Expense / Petty Cash">
        <form onSubmit={handleRecordExpense} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <SelectField
              label="Type"
              value={expType}
              onChange={(e) => setExpType(e.target.value as 'EXPENSE' | 'PETTY_CASH')}
              options={[
                { value: 'EXPENSE', label: 'Operating Expense' },
                { value: 'PETTY_CASH', label: 'Petty Cash' }
              ]}
            />
            <SelectField
              label="Payment Mode"
              value={expMode}
              onChange={(e) => setExpMode(e.target.value)}
              options={[
                { value: 'CASH', label: 'Cash Drawer' },
                { value: 'UPI', label: 'UPI' },
                { value: 'BANK', label: 'Bank Transfer' }
              ]}
            />
          </div>
          <InputField label="Category" required value={expCat} onChange={(e) => setExpCat(e.target.value)} />
          <InputField label="Description" required value={expDesc} onChange={(e) => setExpDesc(e.target.value)} />
          <div className="grid grid-cols-3 gap-2">
            <InputField label="Gross (INR)" type="number" step="0.01" required value={expGross} onChange={(e) => setExpGross(e.target.value)} />
            <InputField label="GST Included" type="number" step="0.01" value={expTax} onChange={(e) => setExpTax(e.target.value)} />
            <InputField label="Party GSTIN" value={expGstin} onChange={(e) => setExpGstin(e.target.value)} />
          </div>
          <Button type="submit" loading={busy} className="w-full">Save Financial Entry</Button>
        </form>
      </Modal>

      {/* Shift Reconciliation Modal */}
      <Modal open={reconOpen} onClose={() => setReconOpen(false)} title="Daily Shift Cash & Channel Close">
        <form onSubmit={handleSubmitRecon} className="space-y-3">
          <InputField label="Reconciliation Date" type="date" required value={reconDate} onChange={(e) => setReconDate(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Opening Cash Float" type="number" step="0.01" required value={openingCash} onChange={(e) => setOpeningCash(e.target.value)} />
            <InputField label="Actual Cash Counted" type="number" step="0.01" required value={actualCash} onChange={(e) => setActualCash(e.target.value)} />
          </div>
          <InputField label="Notes" value={reconNotes} onChange={(e) => setReconNotes(e.target.value)} />
          <Button type="submit" loading={busy} className="w-full">Submit Shift Close</Button>
        </form>
      </Modal>
    </AppShellLayout>
  );
};

// ============================================================================
// 2. WORKFORCE, SHIFTS, ATTENDANCE & PRODUCTIVITY (/app/workforce — Module 07)
// ============================================================================
export const WorkforceAndShiftsPage: React.FC = () => {
  const { hasRole, showToast } = useAuth();
  const isManager = hasRole(['OWNER', 'KITCHEN_MANAGER']);
  const canViewAll = hasRole(['OWNER', 'KITCHEN_MANAGER', 'ACCOUNTANT']);

  const [employees, setEmployees] = useState<EmployeeProfile[]>([]);
  const [shifts, setShifts] = useState<ShiftAttendance[]>([]);
  const [loading, setLoading] = useState(canViewAll);

  // Shift Modal
  const [shiftOpen, setShiftOpen] = useState(false);
  const [shiftEmpId, setShiftEmpId] = useState('');
  const [shiftDate, setShiftDate] = useState(new Date().toISOString().slice(0, 10));
  const [shiftStart, setShiftStart] = useState('10:00');
  const [shiftEnd, setShiftEnd] = useState('18:00');
  const [shiftTask, setShiftTask] = useState('');

  // Leave Modal
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaveDate, setLeaveDate] = useState(new Date().toISOString().slice(0, 10));
  const [leaveReason, setLeaveReason] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!canViewAll) return;
    setLoading(true);
    try {
      const res = await apiClient.listWorkforce();
      setEmployees(res.employees);
      setShifts(res.shifts);
      if (res.employees.length > 0 && !shiftEmpId) {
        setShiftEmpId(res.employees[0].emp_id);
      }
    } catch (err) {
      showToast('error', 'Workforce Load Failed', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [canViewAll, shiftEmpId, showToast]);

  useEffect(() => {
    void load();
  }, [load]);

  const handlePunch = async (mode: 'CHECK_IN' | 'CHECK_OUT') => {
    setBusy(true);
    try {
      await apiClient.punchAttendance(mode);
      showToast('success', mode === 'CHECK_IN' ? 'Checked In!' : 'Checked Out!');
      await load();
    } catch (err) {
      showToast('error', 'Attendance Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const handleScheduleShift = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await apiClient.scheduleShift({
        emp_id: shiftEmpId,
        shift_date: shiftDate,
        start_time: shiftStart,
        end_time: shiftEnd,
        syncCalendar: true,
        tasks: shiftTask ? [{ title: shiftTask, done: false }] : []
      });
      showToast('success', 'Shift Scheduled & Calendar Synced');
      setShiftOpen(false);
      setShiftTask('');
      await load();
    } catch (err) {
      showToast('error', 'Schedule Failed', (err as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShellLayout
      title="Workforce, Shifts & Attendance"
      subtitle="Punch attendance, schedule shifts with Google Calendar, leaves & productivity"
      actions={
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="kitchen"
            loading={busy}
            onClick={() => handlePunch('CHECK_IN')}
            icon={<LogIn className="w-4 h-4" />}
          >
            Check In
          </Button>
          <Button
            size="sm"
            variant="outline"
            loading={busy}
            onClick={() => handlePunch('CHECK_OUT')}
            icon={<LogOut className="w-4 h-4" />}
          >
            Check Out
          </Button>
          <Button size="sm" variant="outline" onClick={() => setLeaveOpen(true)}>
            Request Leave
          </Button>
          {isManager && (
            <Button
              size="sm"
              onClick={() => setShiftOpen(true)}
              icon={<Calendar className="w-4 h-4" />}
            >
              Schedule Shift
            </Button>
          )}
        </div>
      }
    >
      {!canViewAll ? (
        <Card className="text-center py-10 space-y-2">
          <Clock className="w-8 h-8 text-brand-500 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Self-Service Attendance Ready</h2>
          <p className="text-xs text-slate-500">
            Use the Check In, Check Out, and Request Leave buttons above to log your shift activity.
          </p>
        </Card>
      ) : loading ? (
        <SkeletonBlock className="h-72" />
      ) : (
        <div className="space-y-6">
          <Card className="space-y-3">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-4 h-4 text-brand-500" /> Staff Roster &amp; Productivity
            </h2>
            <DataTable
              rows={employees}
              searchText={(e) => `${e.name} ${e.job_title} ${e.role}`}
              columns={[
                {
                  key: 'name',
                  header: 'Employee',
                  render: (e) => (
                    <div>
                      <p className="font-bold text-slate-900">{e.name}</p>
                      <p className="text-[11px] text-slate-400">
                        {e.job_title} • {e.role}
                      </p>
                    </div>
                  )
                },
                {
                  key: 'salary',
                  header: 'Monthly Base',
                  align: 'right',
                  render: (e) => formatInr(e.monthly_salary)
                },
                {
                  key: 'kots',
                  header: 'KOTs Done',
                  align: 'right',
                  render: (e) => e.kots_completed
                },
                {
                  key: 'deliv',
                  header: 'Deliveries',
                  align: 'right',
                  render: (e) => e.deliveries_completed
                },
                {
                  key: 'status',
                  header: 'Status',
                  render: (e) => <Badge tone="green">{e.status}</Badge>
                }
              ]}
            />
          </Card>

          <Card className="space-y-3">
            <h2 className="text-base font-bold text-slate-900">
              Shift Schedule, Attendance &amp; Leaves
            </h2>
            <DataTable
              rows={shifts}
              searchText={(s) => `${s.emp_name} ${s.shift_date} ${s.leave_status}`}
              columns={[
                { key: 'date', header: 'Date', render: (s) => s.shift_date },
                { key: 'emp', header: 'Staff', render: (s) => <strong>{s.emp_name}</strong> },
                {
                  key: 'win',
                  header: 'Shift Window',
                  render: (s) => `${s.start_time} – ${s.end_time}`
                },
                {
                  key: 'att',
                  header: 'Attendance',
                  render: (s) => (
                    <span className="text-xs text-slate-600">
                      {s.check_in_at ? `In: ${formatDateTime(s.check_in_at)}` : 'Not punched'}
                      {s.check_out_at ? ` • Out: ${formatDateTime(s.check_out_at)}` : ''}
                    </span>
                  )
                },
                {
                  key: 'leave',
                  header: 'Leave',
                  render: (s) => (
                    <div className="flex items-center gap-1.5">
                      <Badge
                        tone={
                          s.leave_status === 'APPROVED'
                            ? 'green'
                            : s.leave_status === 'REQUESTED'
                            ? 'amber'
                            : 'neutral'
                        }
                      >
                        {s.leave_status}
                      </Badge>
                      {isManager && s.leave_status === 'REQUESTED' && (
                        <>
                          <Button
                            size="sm"
                            variant="kitchen"
                            onClick={async () => {
                              await apiClient.handleLeave({ action: 'APPROVE', shift_id: s.shift_id });
                              void load();
                            }}
                          >
                            Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await apiClient.handleLeave({ action: 'REJECT', shift_id: s.shift_id });
                              void load();
                            }}
                          >
                            Reject
                          </Button>
                        </>
                      )}
                    </div>
                  )
                }
              ]}
            />
          </Card>
        </div>
      )}

      {/* Schedule Shift Modal */}
      <Modal open={shiftOpen} onClose={() => setShiftOpen(false)} title="Schedule Staff Shift">
        <form onSubmit={handleScheduleShift} className="space-y-3">
          <SelectField
            label="Employee"
            value={shiftEmpId}
            onChange={(e) => setShiftEmpId(e.target.value)}
            options={employees.map((e) => ({ value: e.emp_id, label: `${e.name} (${e.job_title})` }))}
          />
          <InputField label="Shift Date" type="date" required value={shiftDate} onChange={(e) => setShiftDate(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <InputField label="Start Time" type="time" required value={shiftStart} onChange={(e) => setShiftStart(e.target.value)} />
            <InputField label="End Time" type="time" required value={shiftEnd} onChange={(e) => setShiftEnd(e.target.value)} />
          </div>
          <InputField label="Assigned Task (optional)" placeholder="e.g. Prep station + closing sanitize" value={shiftTask} onChange={(e) => setShiftTask(e.target.value)} />
          <Button type="submit" loading={busy} className="w-full">Save Shift &amp; Sync Calendar</Button>
        </form>
      </Modal>

      {/* Request Leave Modal */}
      <Modal open={leaveOpen} onClose={() => setLeaveOpen(false)} title="Request Leave">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await apiClient.handleLeave({
                action: 'REQUEST',
                shift_date: leaveDate,
                reason: leaveReason
              });
              showToast('success', 'Leave Request Sent');
              setLeaveOpen(false);
              await load();
            } catch (err) {
              showToast('error', 'Failed', (err as Error).message);
            } finally {
              setBusy(false);
            }
          }}
          className="space-y-3"
        >
          <InputField label="Leave Date" type="date" required value={leaveDate} onChange={(e) => setLeaveDate(e.target.value)} />
          <InputField label="Reason" required value={leaveReason} onChange={(e) => setLeaveReason(e.target.value)} />
          <Button type="submit" loading={busy} className="w-full">Submit Leave Request</Button>
        </form>
      </Modal>
    </AppShellLayout>
  );
};
