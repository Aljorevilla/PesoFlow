import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Pencil,
  Plus,
  Repeat,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { isBillActiveInCutoff } from '@/lib/bills';
import { formatPhp, parsePesoInput } from '@/lib/currency';
import { isExpenseActiveInCutoff } from '@/lib/expenses';
import type { BillItem } from '@/types/bills';
import type {
  CustomExpenseItem,
  CustomIncomeItem,
  ExpenseCutoffTarget,
  SemiMonthlyBudgetData,
} from '@/types/budgeting';
import type { Paycheck } from '@/types/finance';
import {
  getStatusBadgeClass,
  getStatusLabel,
  PAYMENT_STATUS_OPTIONS,
  resolveBillDisplayStatus,
  resolveItemStatus,
  type PaymentStatus,
} from '@/types/status';

interface CutoffBudgetsSectionProps {
  data: SemiMonthlyBudgetData;
  paychecks: Paycheck[];
  bills: BillItem[];
  onAddCategory: (name: string) => void;
  onUpdateCategory: (id: string, name: string) => void;
  onDeleteCategory: (id: string) => void;
  onAddExpense: (expense: Omit<CustomExpenseItem, 'id'>) => void;
  onUpdateExpense: (id: string, partial: Partial<Omit<CustomExpenseItem, 'id'>>) => void;
  onDeleteExpense: (id: string) => void;
  onAddIncome: (income: Omit<CustomIncomeItem, 'id'>) => void;
  onUpdateIncome: (id: string, partial: Partial<Omit<CustomIncomeItem, 'id'>>) => void;
  onDeleteIncome: (id: string) => void;
  onCleanupUnlinked: () => void;
  onSetExpenseStatus: (expenseId: string, status: PaymentStatus, periodKey: string) => void;
  onSetBillStatus: (bill: BillItem, status: PaymentStatus, monthKey: string) => Promise<void>;
  onMarkPaycheckReceived: (paycheckId: string) => Promise<void>;
  onUpdatePaycheck: (
    id: string,
    partial: Partial<Omit<Paycheck, 'id'>>,
  ) => Promise<void>;
}

const CUTOFF_LABELS: Record<ExpenseCutoffTarget, string> = {
  both: 'Every Cutoff',
  first_half: '1st – 15th',
  second_half: '16th – 30th',
};

export function CutoffBudgetsSection({
  data,
  paychecks,
  bills,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onAddExpense,
  onUpdateExpense,
  onDeleteExpense,
  onAddIncome,
  onUpdateIncome,
  onDeleteIncome,
  onCleanupUnlinked,
  onSetExpenseStatus,
  onSetBillStatus,
  onMarkPaycheckReceived,
  onUpdatePaycheck,
}: CutoffBudgetsSectionProps) {
  const [todayKey] = useState(() => new Date().toISOString().slice(0, 10));
  // Settings Dialog (Categories)
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');

  // Add/Edit Expense Dialog
  const [expenseDialogOpen, setExpenseDialogOpen] = useState(false);
  const [editingExpenseId, setEditingExpenseId] = useState<string | null>(null);
  const [expName, setExpName] = useState('');
  const [expCategoryId, setExpCategoryId] = useState(data.categories[0]?.id ?? '');
  const [expAmount, setExpAmount] = useState('');
  const [expPaycheckId, setExpPaycheckId] = useState('');
  const [expRecurring, setExpRecurring] = useState(false);
  const [expStartDate, setExpStartDate] = useState('');
  const [expEndDate, setExpEndDate] = useState('');

  // Add/Edit Extra Income Dialog
  const [incomeDialogOpen, setIncomeDialogOpen] = useState(false);
  const [editingIncomeId, setEditingIncomeId] = useState<string | null>(null);
  const [incName, setIncName] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incPaycheckId, setIncPaycheckId] = useState('');

  // Edit Forecast Paycheck Dialog
  const [editingForecastPaycheck, setEditingForecastPaycheck] = useState<Paycheck | null>(null);
  const [forecastPeriodInput, setForecastPeriodInput] = useState('');
  const [forecastPayDateInput, setForecastPayDateInput] = useState('');
  const [forecastNetInput, setForecastNetInput] = useState('');
  const [savingForecast, setSavingForecast] = useState(false);

  const sortedPaychecks = [...paychecks].sort((a, b) =>
    b.payDate.localeCompare(a.payDate),
  );

  // Include any cutoff IDs that still have expenses or extra income even if their paycheck was deleted
  const extraPeriodIds = Array.from(
    new Set([
      ...data.expenses.map((e) => e.paycheckId).filter((id): id is string => Boolean(id)),
      ...(data.incomes ?? []).map((i) => i.paycheckId),
    ]),
  ).filter((id) => !sortedPaychecks.some((p) => p.id === id));

  const cutoffPeriods: Array<{
    id: string;
    periodLabel: string;
    payDate: string;
    netCentavos: number;
    hasPaycheck: boolean;
    isForecast: boolean;
  }> = [
    ...sortedPaychecks.map((p) => ({
      id: p.id,
      periodLabel: p.periodLabel,
      payDate: p.payDate,
      netCentavos: p.netCentavos,
      hasPaycheck: true,
      isForecast: Boolean(p.isForecast),
    })),
    ...extraPeriodIds.map((id) => ({
      id,
      periodLabel: 'Custom Cutoff Period',
      payDate: new Date().toISOString().slice(0, 10),
      netCentavos: 0,
      hasPaycheck: false,
      isForecast: false,
    })),
  ];

  const getCategoryName = (categoryId: string) =>
    data.categories.find((c) => c.id === categoryId)?.name ?? 'Uncategorized';

  const getPaycheckLabel = (paycheckId: string) => {
    const found = sortedPaychecks.find((p) => p.id === paycheckId);
    return found ? `${found.periodLabel} (${found.payDate})` : 'Select paycheck';
  };

  const getCutoffForPayDate = (payDate: string): 'first_half' | 'second_half' => {
    const day = Number.parseInt(payDate.split('-')[2] ?? '1', 10);
    return day <= 15 ? 'first_half' : 'second_half';
  };

  const getBillsForCutoff = (payDate: string, cutoff: 'first_half' | 'second_half') =>
    bills.filter((b) => isBillActiveInCutoff(b, payDate, cutoff));

  const openAddExpense = (defaultPaycheckId?: string) => {
    setEditingExpenseId(null);
    setExpName('');
    setExpCategoryId(data.categories[0]?.id ?? '');
    setExpAmount('');
    setExpPaycheckId(defaultPaycheckId ?? cutoffPeriods[0]?.id ?? '');
    setExpRecurring(false);
    setExpStartDate('');
    setExpEndDate('');
    setExpenseDialogOpen(true);
  };

  const openEditExpense = (expense: CustomExpenseItem) => {
    setEditingExpenseId(expense.id);
    setExpName(expense.name);
    setExpCategoryId(expense.categoryId || (data.categories[0]?.id ?? ''));
    setExpAmount((expense.amountCentavos / 100).toFixed(2));
    setExpPaycheckId(expense.paycheckId ?? cutoffPeriods[0]?.id ?? '');
    setExpRecurring(Boolean(expense.isRecurring));
    setExpStartDate(expense.startDate ?? '');
    setExpEndDate(expense.endDate ?? '');
    setExpenseDialogOpen(true);
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amountCentavos = parsePesoInput(expAmount);
    if (!expName.trim() || amountCentavos <= 0 || (!expRecurring && !expPaycheckId)) return;
    if (expRecurring && expStartDate && expEndDate && expEndDate < expStartDate) return;

    const payload: Omit<CustomExpenseItem, 'id'> = {
      name: expName.trim(),
      categoryId: expCategoryId,
      amountCentavos,
      paycheckId: expPaycheckId,
      isRecurring: expRecurring,
      ...(expRecurring && expStartDate ? { startDate: expStartDate } : {}),
      ...(expRecurring && expEndDate ? { endDate: expEndDate } : {}),
    };

    if (editingExpenseId) {
      onUpdateExpense(editingExpenseId, payload);
    } else {
      onAddExpense(payload);
    }
    setExpenseDialogOpen(false);
  };

  const openAddIncome = (defaultPaycheckId?: string) => {
    setEditingIncomeId(null);
    setIncName('');
    setIncAmount('');
    setIncPaycheckId(defaultPaycheckId ?? sortedPaychecks[0]?.id ?? '');
    setIncomeDialogOpen(true);
  };

  const openEditIncome = (income: CustomIncomeItem) => {
    setEditingIncomeId(income.id);
    setIncName(income.name);
    setIncAmount((income.amountCentavos / 100).toFixed(2));
    setIncPaycheckId(income.paycheckId);
    setIncomeDialogOpen(true);
  };

  const handleSaveExtraIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const amountCentavos = parsePesoInput(incAmount);
    if (!incName.trim() || amountCentavos <= 0 || !incPaycheckId) return;

    if (editingIncomeId) {
      onUpdateIncome(editingIncomeId, {
        name: incName.trim(),
        amountCentavos,
        paycheckId: incPaycheckId,
      });
    } else {
      onAddIncome({
        name: incName.trim(),
        amountCentavos,
        paycheckId: incPaycheckId,
      });
    }
    setIncomeDialogOpen(false);
  };

  const openEditForecastDialog = (paycheckId: string) => {
    const found = paychecks.find((p) => p.id === paycheckId);
    if (!found) return;
    setEditingForecastPaycheck(found);
    setForecastPeriodInput(found.periodLabel);
    setForecastPayDateInput(found.payDate);
    setForecastNetInput((found.netCentavos / 100).toFixed(2));
  };

  const handleSaveForecastEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForecastPaycheck) return;
    const nextNet = parsePesoInput(forecastNetInput);
    if (!forecastPeriodInput.trim() || !forecastPayDateInput || nextNet <= 0) return;

    setSavingForecast(true);
    try {
      const totalDed =
        editingForecastPaycheck.deductions.taxCentavos +
        editingForecastPaycheck.deductions.sssCentavos +
        editingForecastPaycheck.deductions.philHealthCentavos +
        editingForecastPaycheck.deductions.pagIbigCentavos;
      await onUpdatePaycheck(editingForecastPaycheck.id, {
        periodLabel: forecastPeriodInput.trim(),
        payDate: forecastPayDateInput,
        netCentavos: nextNet,
        grossCentavos: nextNet + totalDed,
        isForecast: true,
      });
      setEditingForecastPaycheck(null);
    } finally {
      setSavingForecast(false);
    }
  };

  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;
    onAddCategory(newCategoryName);
    setNewCategoryName('');
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">Semi-Monthly Cutoff Budgets</h2>
          <p className="text-xs text-muted-foreground">
            Each saved paycheck period with its expenses and category breakdown
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => setSettingsOpen(true)}
          >
            <SlidersHorizontal className="h-4 w-4" />
            Category Settings
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            disabled={cutoffPeriods.length === 0}
            onClick={() => openAddIncome(cutoffPeriods[0]?.id)}
          >
            <Plus className="h-4 w-4" />
            Add Income
          </Button>
          <Button
            size="sm"
            className="gap-1.5"
            disabled={cutoffPeriods.length === 0}
            onClick={() => openAddExpense(cutoffPeriods[0]?.id)}
          >
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      {/* Per-Cutoff Cards */}
      {cutoffPeriods.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No cutoff budgets yet. Save a paycheck in <strong>Salary &amp; Paychecks</strong> to
            generate your cutoff budgeting tables.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-6">
          {cutoffPeriods.map((p) => {
            const cutoff = getCutoffForPayDate(p.payDate);
            const cutoffExpenses = data.expenses.filter((e) =>
              isExpenseActiveInCutoff(e, p.id, p.payDate),
            );
            const cutoffBills = getBillsForCutoff(p.payDate, cutoff);
            const cutoffIncomes = (data.incomes ?? []).filter((i) => i.paycheckId === p.id);
            const extraIncomeTotal = cutoffIncomes.reduce(
              (acc, i) => acc + i.amountCentavos,
              0,
            );
            const totalIncome = p.netCentavos + extraIncomeTotal;
            const totalExpenses =
              cutoffExpenses.reduce((acc, e) => acc + e.amountCentavos, 0) +
              cutoffBills.reduce((acc, b) => acc + b.amountCentavos, 0);
            const monthKey = p.payDate.slice(0, 7);
            const paidTotal =
              cutoffExpenses
                .filter((e) => resolveItemStatus(e, p.id) === 'paid')
                .reduce((acc, e) => acc + e.amountCentavos, 0) +
              cutoffBills
                .filter((b) => resolveItemStatus(b, monthKey) === 'paid')
                .reduce((acc, b) => acc + b.amountCentavos, 0);
            const pendingTotal = totalExpenses - paidTotal;
            const difference = totalIncome - totalExpenses;
            const isGood = difference >= 0;

            return (
              <Card
                key={p.id}
                className={
                  p.isForecast
                    ? 'overflow-hidden border-dashed border-violet-400/70'
                    : 'overflow-hidden'
                }
              >
                <CardHeader
                  className={
                    p.isForecast
                      ? 'bg-violet-500/10 border-b py-3 px-4 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5'
                      : 'bg-slate-900/[0.035] border-b py-3 px-4 sm:px-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5'
                  }
                >
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <CardTitle className="text-sm sm:text-base uppercase tracking-wide">
                      {p.periodLabel}
                    </CardTitle>
                    <Badge variant="outline">{CUTOFF_LABELS[cutoff]}</Badge>
                    {p.isForecast && (
                      <Badge className="bg-violet-500/15 text-violet-700 border-violet-500/30">
                        Forecast
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs text-muted-foreground hidden sm:inline mr-1">
                      Pay Date: {p.payDate}
                    </span>
                    {p.isForecast && (
                      <>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1"
                          onClick={() => openEditForecastDialog(p.id)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit Forecast
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs gap-1 text-emerald-700 border-emerald-500/40 hover:bg-emerald-500/10"
                          onClick={() => void onMarkPaycheckReceived(p.id)}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Mark Received
                        </Button>
                      </>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1 text-emerald-600 hover:text-emerald-700"
                      onClick={() => openAddIncome(p.id)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Income
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs gap-1"
                      onClick={() => openAddExpense(p.id)}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Expense
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="p-0">
                  <div className="grid grid-cols-1 lg:grid-cols-3 divide-y lg:divide-y-0 lg:divide-x">
                    {/* Left: Extra Income & Expenses Table */}
                    <div className="lg:col-span-2 p-3 sm:p-4 space-y-4 min-w-0">
                      {cutoffIncomes.length > 0 && (
                        <div className="space-y-1.5">
                          <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                            Extra Income
                          </p>
                          <div className="space-y-1.5">
                            {cutoffIncomes.map((inc) => (
                              <div
                                key={inc.id}
                                className="flex items-center justify-between rounded-lg border bg-emerald-50/40 px-3 py-2 text-sm"
                              >
                                <span className="font-medium">{inc.name}</span>
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-emerald-600">
                                    +{formatPhp(inc.amountCentavos)}
                                  </span>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7"
                                    onClick={() => openEditIncome(inc)}
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-destructive hover:text-destructive"
                                    onClick={() => onDeleteIncome(inc.id)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Mobile Stacked Cards (< md) */}
                      <div className="md:hidden space-y-2.5">
                        {cutoffExpenses.length === 0 && cutoffBills.length === 0 ? (
                          <p className="text-center text-muted-foreground py-6 text-xs">
                            No expenses for this cutoff. Click &ldquo;Expense&rdquo; above.
                          </p>
                        ) : (
                          <>
                            {cutoffBills.map((bill) => {
                              const billDay = bill.dueDate.split('-')[2] ?? '01';
                              const occurrenceDate = bill.isRecurring
                                ? `${monthKey}-${billDay}`
                                : bill.dueDate;
                              const rawStatus = resolveItemStatus(bill, monthKey);
                              const displayStatus = resolveBillDisplayStatus(
                                bill,
                                occurrenceDate,
                                todayKey,
                              );
                              return (
                                <div
                                  key={`m-bill-${bill.id}`}
                                  className="rounded-lg border p-3 space-y-2 text-sm"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 space-y-1">
                                      <p
                                        className={`font-medium break-words ${
                                          rawStatus === 'paid'
                                            ? 'line-through text-muted-foreground'
                                            : ''
                                        }`}
                                      >
                                        {bill.name}
                                      </p>
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <Badge variant="secondary" className="text-[10px]">
                                          Bills
                                        </Badge>
                                        {bill.isRecurring && (
                                          <Badge variant="outline" className="text-[10px] gap-1">
                                            <Repeat className="h-2.5 w-2.5" />
                                            Recurring
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                    <span className="font-semibold shrink-0 tabular-nums">
                                      {formatPhp(bill.amountCentavos)}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-2 pt-1">
                                    <Select
                                      value={rawStatus}
                                      onValueChange={(v) => {
                                        if (v) {
                                          void onSetBillStatus(
                                            bill,
                                            v as PaymentStatus,
                                            monthKey,
                                          );
                                        }
                                      }}
                                    >
                                      <SelectTrigger
                                        className={`h-7 w-[104px] text-xs font-medium border ${getStatusBadgeClass(displayStatus)}`}
                                      >
                                        <SelectValue>
                                          {getStatusLabel(displayStatus)}
                                        </SelectValue>
                                      </SelectTrigger>
                                      <SelectContent>
                                        {PAYMENT_STATUS_OPTIONS.map((opt) => (
                                          <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    <span className="text-[11px] text-muted-foreground">
                                      Auto (Bills)
                                    </span>
                                  </div>
                                </div>
                              );
                            })}
                            {cutoffExpenses.map((exp) => {
                              const expStatus = resolveItemStatus(exp, p.id);
                              return (
                                <div
                                  key={`m-exp-${exp.id}`}
                                  className="rounded-lg border p-3 space-y-2 text-sm"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div className="min-w-0 space-y-1">
                                      <p
                                        className={`font-medium break-words ${
                                          expStatus === 'paid'
                                            ? 'line-through text-muted-foreground'
                                            : ''
                                        }`}
                                      >
                                        {exp.name}
                                      </p>
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <Badge variant="secondary" className="text-[10px]">
                                          {getCategoryName(exp.categoryId)}
                                        </Badge>
                                        {exp.isRecurring && (
                                          <Badge variant="outline" className="text-[10px] gap-1">
                                            <Repeat className="h-2.5 w-2.5" />
                                            Recurring
                                          </Badge>
                                        )}
                                      </div>
                                    </div>
                                    <span className="font-semibold shrink-0 tabular-nums">
                                      {formatPhp(exp.amountCentavos)}
                                    </span>
                                  </div>
                                  <div className="flex items-center justify-between gap-2 pt-1">
                                    <Select
                                      value={expStatus}
                                      onValueChange={(v) => {
                                        if (v) {
                                          onSetExpenseStatus(
                                            exp.id,
                                            v as PaymentStatus,
                                            p.id,
                                          );
                                        }
                                      }}
                                    >
                                      <SelectTrigger
                                        className={`h-7 w-[104px] text-xs font-medium border ${getStatusBadgeClass(expStatus)}`}
                                      >
                                        <SelectValue>
                                          {getStatusLabel(expStatus)}
                                        </SelectValue>
                                      </SelectTrigger>
                                      <SelectContent>
                                        {PAYMENT_STATUS_OPTIONS.map((opt) => (
                                          <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                    <div className="flex items-center gap-1">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7"
                                        onClick={() => openEditExpense(exp)}
                                      >
                                        <Pencil className="h-3.5 w-3.5" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-7 w-7 text-destructive hover:text-destructive"
                                        onClick={() => onDeleteExpense(exp.id)}
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </>
                        )}
                      </div>

                      {/* Desktop Table (>= md) */}
                      <div className="hidden md:block">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Expense</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead className="text-right w-20">Actions</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {cutoffExpenses.length === 0 && cutoffBills.length === 0 ? (
                            <TableRow>
                              <TableCell
                                colSpan={5}
                                className="text-center text-muted-foreground py-6 text-xs"
                              >
                                No expenses for this cutoff. Click &ldquo;Expense&rdquo; above.
                              </TableCell>
                            </TableRow>
                          ) : (
                            <>
                              {cutoffBills.map((bill) => {
                                const billDay = bill.dueDate.split('-')[2] ?? '01';
                                const occurrenceDate = bill.isRecurring
                                  ? `${monthKey}-${billDay}`
                                  : bill.dueDate;
                                const rawStatus = resolveItemStatus(bill, monthKey);
                                const displayStatus = resolveBillDisplayStatus(
                                  bill,
                                  occurrenceDate,
                                  todayKey,
                                );
                                return (
                                  <TableRow key={`bill-${bill.id}`}>
                                    <TableCell className="font-medium">
                                      <span className="inline-flex items-center gap-2 flex-wrap">
                                        <span
                                          className={
                                            rawStatus === 'paid'
                                              ? 'line-through text-muted-foreground'
                                              : ''
                                          }
                                        >
                                          {bill.name}
                                        </span>
                                        {!bill.isRecurring && (
                                          <span className="text-[11px] text-muted-foreground font-normal">
                                            (Due {bill.dueDate})
                                          </span>
                                        )}
                                        {bill.isRecurring && (
                                          <Badge variant="outline" className="text-[10px] gap-1">
                                            <Repeat className="h-2.5 w-2.5" />
                                            Recurring
                                          </Badge>
                                        )}
                                      </span>
                                    </TableCell>
                                    <TableCell>
                                      <Badge variant="secondary">Bills</Badge>
                                    </TableCell>
                                    <TableCell>
                                      <Select
                                        value={rawStatus}
                                        onValueChange={(v) => {
                                          if (v) {
                                            void onSetBillStatus(
                                              bill,
                                              v as PaymentStatus,
                                              monthKey,
                                            );
                                          }
                                        }}
                                      >
                                        <SelectTrigger
                                          className={`h-7 w-[104px] text-xs font-medium border ${getStatusBadgeClass(displayStatus)}`}
                                        >
                                          <SelectValue>
                                            {getStatusLabel(displayStatus)}
                                          </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent>
                                          {PAYMENT_STATUS_OPTIONS.map((opt) => (
                                            <SelectItem key={opt.value} value={opt.value}>
                                              {opt.label}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </TableCell>
                                    <TableCell className="text-right font-medium font-money">
                                      {formatPhp(bill.amountCentavos)}
                                    </TableCell>
                                    <TableCell className="text-right text-[11px] text-muted-foreground">
                                      Auto
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                              {cutoffExpenses.map((exp) => {
                                const expStatus = resolveItemStatus(exp, p.id);
                                return (
                                  <TableRow key={exp.id}>
                                    <TableCell className="font-medium">
                                      <span className="inline-flex items-center gap-2 flex-wrap">
                                        <span
                                          className={
                                            expStatus === 'paid'
                                              ? 'line-through text-muted-foreground'
                                              : ''
                                          }
                                        >
                                          {exp.name}
                                        </span>
                                        {exp.isRecurring && (
                                          <Badge variant="outline" className="text-[10px] gap-1">
                                            <Repeat className="h-2.5 w-2.5" />
                                            Recurring
                                          </Badge>
                                        )}
                                      </span>
                                    </TableCell>
                                    <TableCell>
                                      <Badge variant="secondary">
                                        {getCategoryName(exp.categoryId)}
                                      </Badge>
                                    </TableCell>
                                    <TableCell>
                                      <Select
                                        value={expStatus}
                                        onValueChange={(v) => {
                                          if (v) {
                                            onSetExpenseStatus(
                                              exp.id,
                                              v as PaymentStatus,
                                              p.id,
                                            );
                                          }
                                        }}
                                      >
                                        <SelectTrigger
                                          className={`h-7 w-[104px] text-xs font-medium border ${getStatusBadgeClass(expStatus)}`}
                                        >
                                          <SelectValue>
                                            {getStatusLabel(expStatus)}
                                          </SelectValue>
                                        </SelectTrigger>
                                        <SelectContent>
                                          {PAYMENT_STATUS_OPTIONS.map((opt) => (
                                            <SelectItem key={opt.value} value={opt.value}>
                                              {opt.label}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    </TableCell>
                                    <TableCell className="text-right font-medium font-money">
                                      {formatPhp(exp.amountCentavos)}
                                    </TableCell>
                                    <TableCell className="text-right">
                                      <div className="flex justify-end gap-1">
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-7 w-7"
                                          onClick={() => openEditExpense(exp)}
                                        >
                                          <Pencil className="h-3.5 w-3.5" />
                                        </Button>
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon"
                                          className="h-7 w-7 text-destructive hover:text-destructive"
                                          onClick={() => onDeleteExpense(exp.id)}
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                );
                              })}
                            </>
                          )}
                        </TableBody>
                      </Table>
                      </div>
                    </div>

                    {/* Right: Cutoff Summary & Category Breakdown */}
                    <div className="p-4 bg-muted/20 space-y-4 min-w-0">
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Income</span>
                          <span className="font-semibold text-emerald-600 font-money">
                            {formatPhp(totalIncome)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Expenses</span>
                          <span className="font-semibold text-rose-600 font-money">
                            {formatPhp(totalExpenses)}
                          </span>
                        </div>
                        <div className="flex justify-between text-xs text-muted-foreground font-money">
                          <span>Paid: {formatPhp(paidTotal)}</span>
                          <span>Unpaid: {formatPhp(pendingTotal)}</span>
                        </div>
                        <Separator />
                        <div className="flex items-center justify-between">
                          <span className="font-medium">Difference</span>
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-bold font-money ${
                                isGood ? 'text-emerald-600' : 'text-rose-600'
                              }`}
                            >
                              {formatPhp(difference)}
                            </span>
                            <Badge variant={isGood ? 'secondary' : 'destructive'}>
                              {isGood ? 'Good' : 'Over'}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <Separator />

                      <div className="space-y-2">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          By Category
                        </p>
                        {data.categories.map((cat) => {
                          const expenseTotal = cutoffExpenses
                            .filter((e) => e.categoryId === cat.id)
                            .reduce((acc, e) => acc + e.amountCentavos, 0);
                          const billsTotal =
                            cat.name.trim().toLowerCase() === 'bills'
                              ? cutoffBills.reduce((acc, b) => acc + b.amountCentavos, 0)
                              : 0;
                          const catTotal = expenseTotal + billsTotal;
                          const pct =
                            totalIncome > 0
                              ? ((catTotal / totalIncome) * 100).toFixed(1)
                              : '0.0';
                          return (
                            <div
                              key={cat.id}
                              className="flex items-center justify-between text-xs"
                            >
                              <span className="font-medium">{cat.name}</span>
                              <span className="text-muted-foreground">
                                {pct}% •{' '}
                                <strong className="text-foreground">
                                  {formatPhp(catTotal)}
                                </strong>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Category Settings Dialog */}
      <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Category Settings</DialogTitle>
            <DialogDescription>
              Add, rename, or remove your expense categories.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6">
            <div className="space-y-3">
              <Label>Expense Categories</Label>
              <form onSubmit={handleAddCategorySubmit} className="flex gap-2">
                <Input
                  placeholder="New category (e.g. Savings)"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                />
                <Button type="submit" size="icon" aria-label="Add category">
                  <Plus className="h-4 w-4" />
                </Button>
              </form>

              <div className="space-y-2">
                {data.categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2"
                  >
                    {editingCatId === cat.id ? (
                      <div className="flex items-center gap-1.5 flex-1">
                        <Input
                          value={editingCatName}
                          onChange={(e) => setEditingCatName(e.target.value)}
                          className="h-7 text-sm"
                          autoFocus
                        />
                        <Button
                          type="button"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          onClick={() => {
                            onUpdateCategory(cat.id, editingCatName);
                            setEditingCatId(null);
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 shrink-0"
                          onClick={() => setEditingCatId(null)}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <>
                        <span className="text-sm font-medium truncate">{cat.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setEditingCatName(cat.name);
                            }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => onDeleteCategory(cat.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter className="flex flex-wrap justify-between gap-2">
            {data.expenses.some((e) => !e.paycheckId) && (
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={onCleanupUnlinked}
              >
                Clean up unlinked expenses
              </Button>
            )}
            <Button variant="outline" onClick={() => setSettingsOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Expense Dialog */}
      <Dialog open={expenseDialogOpen} onOpenChange={setExpenseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingExpenseId ? 'Edit Expense' : 'Add Expense'}</DialogTitle>
            <DialogDescription>
              Set the expense name, category, paycheck period, and amount in PHP.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveExpense} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="exp-name">Expense Name</Label>
              <Input
                id="exp-name"
                placeholder="e.g., Tuition Fee, House Bills, Allowance"
                value={expName}
                onChange={(e) => setExpName(e.target.value)}
                required
              />
            </div>

            <div className={`grid grid-cols-1 ${expRecurring ? '' : 'sm:grid-cols-2'} gap-3`}>
              <div className="space-y-1.5 min-w-0">
                <Label>Category</Label>
                <Select
                  value={expCategoryId}
                  onValueChange={(v) => {
                    if (v) setExpCategoryId(v);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select category" className="truncate">
                      {expCategoryId ? getCategoryName(expCategoryId) : 'Select category'}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {data.categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {!expRecurring && (
                <div className="space-y-1.5 min-w-0">
                  <Label>Paycheck / Pay Date</Label>
                  <Select
                    value={expPaycheckId}
                    onValueChange={(v) => {
                      if (v) setExpPaycheckId(v);
                    }}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select paycheck" className="truncate">
                        {getPaycheckLabel(expPaycheckId)}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {sortedPaychecks.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.periodLabel} ({p.payDate})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="exp-amount">Amount (PHP)</Label>
              <Input
                id="exp-amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                required
              />
            </div>

            <label className="flex items-center gap-2.5 rounded-lg border p-3 cursor-pointer hover:bg-muted/40">
              <input
                type="checkbox"
                checked={expRecurring}
                onChange={(e) => setExpRecurring(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <div>
                <p className="text-sm font-medium leading-none">
                  Recurring Expense (Every Cutoff)
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Automatically include this expense in every paycheck cutoff
                </p>
              </div>
            </label>

            {expRecurring && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="exp-start-date">Start Date (Optional)</Label>
                  <Input
                    id="exp-start-date"
                    type="date"
                    value={expStartDate}
                    onChange={(e) => setExpStartDate(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="exp-end-date">End Date (Optional)</Label>
                  <Input
                    id="exp-end-date"
                    type="date"
                    min={expStartDate || undefined}
                    value={expEndDate}
                    onChange={(e) => setExpEndDate(e.target.value)}
                  />
                </div>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setExpenseDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editingExpenseId ? 'Save Changes' : 'Add Expense'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Extra Income Dialog */}
      <Dialog open={incomeDialogOpen} onOpenChange={setIncomeDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingIncomeId ? 'Edit Extra Income' : 'Add Extra Income'}</DialogTitle>
            <DialogDescription>
              Add part-time work, freelance, or bonus income to a specific cutoff.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveExtraIncome} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="inc-name">Income Source</Label>
              <Input
                id="inc-name"
                placeholder="e.g., Part-time, Freelance, Bonus"
                value={incName}
                onChange={(e) => setIncName(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label>Paycheck / Pay Date</Label>
              <Select
                value={incPaycheckId}
                onValueChange={(v) => {
                  if (v) setIncPaycheckId(v);
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select paycheck" className="truncate">
                    {getPaycheckLabel(incPaycheckId)}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {sortedPaychecks.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.periodLabel} ({p.payDate})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inc-amount">Amount (PHP)</Label>
              <Input
                id="inc-amount"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                value={incAmount}
                onChange={(e) => setIncAmount(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIncomeDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit">
                {editingIncomeId ? 'Save Changes' : 'Add Income'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Forecast Paycheck Dialog */}
      <Dialog
        open={editingForecastPaycheck !== null}
        onOpenChange={(open) => {
          if (!open) setEditingForecastPaycheck(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Forecast Paycheck</DialogTitle>
            <DialogDescription>
              Update your forecasted paycheck details. All linked expenses remain intact.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveForecastEdit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="budget-edit-pay-date">Pay Date</Label>
                <Input
                  id="budget-edit-pay-date"
                  type="date"
                  value={forecastPayDateInput}
                  onChange={(e) => setForecastPayDateInput(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="budget-edit-period">Period</Label>
                <Input
                  id="budget-edit-period"
                  value={forecastPeriodInput}
                  onChange={(e) => setForecastPeriodInput(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="budget-edit-net">Forecasted Net Pay (PHP)</Label>
              <Input
                id="budget-edit-net"
                type="number"
                min="0.01"
                step="0.01"
                value={forecastNetInput}
                onChange={(e) => setForecastNetInput(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingForecastPaycheck(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-violet-600 hover:bg-violet-700 text-white"
                disabled={savingForecast}
              >
                {savingForecast ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
