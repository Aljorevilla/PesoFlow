import { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Repeat,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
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
import { isBillActiveOnDate } from '@/lib/bills';
import { formatPhp, parsePesoInput } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { BillItem } from '@/types/bills';
import type { SemiMonthlyBudgetData } from '@/types/budgeting';
import type { Paycheck } from '@/types/finance';
import {
  getStatusBadgeClass,
  getStatusLabel,
  PAYMENT_STATUS_OPTIONS,
  resolveBillDisplayStatus,
  resolveItemStatus,
  type PaymentStatus,
} from '@/types/status';

interface BillsSectionProps {
  bills: BillItem[];
  paychecks: Paycheck[];
  semiMonthlyData: SemiMonthlyBudgetData;
  onSaveBill: (bill: Omit<BillItem, 'id'>, existingId?: string) => Promise<void>;
  onDeleteBill: (id: string) => Promise<void>;
  onDeleteBudgetExpense: (id: string) => void;
  onSetBillStatus: (bill: BillItem, status: PaymentStatus, monthKey: string) => Promise<void>;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function formatDateKey(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export function BillsSection({
  bills,
  paychecks,
  semiMonthlyData,
  onSaveBill,
  onDeleteBill,
  onDeleteBudgetExpense,
  onSetBillStatus,
}: BillsSectionProps) {
  const [todayDate] = useState(() => new Date());
  const todayKey = formatDateKey(
    todayDate.getFullYear(),
    todayDate.getMonth(),
    todayDate.getDate(),
  );

  const [viewYear, setViewYear] = useState(() => todayDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(() => todayDate.getMonth());

  // Add/Edit Bill Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [sourceExpenseId, setSourceExpenseId] = useState<string | undefined>(undefined);
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDate, setBillDueDate] = useState(todayKey);
  const [billEndDate, setBillEndDate] = useState('');
  const [billRecurring, setBillRecurring] = useState(false);
  const [billStatus, setBillStatus] = useState<PaymentStatus>('pending');
  const [saving, setSaving] = useState(false);

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleString('en-US', {
    month: 'long',
    year: 'numeric',
  });
  const viewMonthKey = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;

  // Bills category expenses from Budgets tab
  const billsCategoryIds = new Set(
    semiMonthlyData.categories
      .filter((c) => c.name.trim().toLowerCase() === 'bills')
      .map((c) => c.id),
  );
  const budgetBillsExpenses = semiMonthlyData.expenses.filter((e) =>
    billsCategoryIds.has(e.categoryId),
  );

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(todayDate.getFullYear());
    setViewMonth(todayDate.getMonth());
  };

  const openAddForDate = (dateKey: string) => {
    setEditingId(undefined);
    setSourceExpenseId(undefined);
    setBillName('');
    setBillAmount('');
    setBillDueDate(dateKey);
    setBillEndDate('');
    setBillRecurring(false);
    setBillStatus('pending');
    setDialogOpen(true);
  };

  const openScheduleFromExpense = (
    expenseId: string,
    name: string,
    amountCentavos: number,
    paycheckId?: string,
  ) => {
    const matchedPaycheck = paychecks.find((p) => p.id === paycheckId);
    setEditingId(undefined);
    setSourceExpenseId(expenseId);
    setBillName(name);
    setBillAmount((amountCentavos / 100).toFixed(2));
    setBillDueDate(matchedPaycheck?.payDate ?? todayKey);
    setBillEndDate('');
    setBillRecurring(false);
    setBillStatus('pending');
    setDialogOpen(true);
  };

  const openEditBill = (bill: BillItem) => {
    const targetMonthKey = bill.isRecurring ? viewMonthKey : bill.dueDate.slice(0, 7);
    setEditingId(bill.id);
    setSourceExpenseId(undefined);
    setBillName(bill.name);
    setBillAmount((bill.amountCentavos / 100).toFixed(2));
    setBillDueDate(bill.dueDate);
    setBillEndDate(bill.endDate ?? '');
    setBillRecurring(bill.isRecurring);
    setBillStatus(resolveItemStatus(bill, targetMonthKey));
    setDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amountCentavos = parsePesoInput(billAmount);
    if (!billName.trim() || amountCentavos <= 0 || !billDueDate) return;
    if (billRecurring && billEndDate && billEndDate < billDueDate) return;
    setSaving(true);
    try {
      const existingBill = editingId ? bills.find((b) => b.id === editingId) : undefined;
      const payload: Omit<BillItem, 'id'> = {
        name: billName.trim(),
        amountCentavos,
        dueDate: billDueDate,
        isRecurring: billRecurring,
        ...(billRecurring && billEndDate ? { endDate: billEndDate } : {}),
        ...(billRecurring
          ? {
              statusByPeriod: {
                ...(existingBill?.statusByPeriod ?? {}),
                [viewMonthKey]: billStatus,
              },
            }
          : { status: billStatus }),
      };
      await onSaveBill(payload, editingId);
      if (sourceExpenseId) {
        onDeleteBudgetExpense(sourceExpenseId);
        setSourceExpenseId(undefined);
      }
      setDialogOpen(false);
    } finally {
      setSaving(false);
    }
  };

  const getBudgetBillsForDay = (day: number) => {
    const dateKey = formatDateKey(viewYear, viewMonth, day);
    return budgetBillsExpenses.filter((exp) => {
      const matchedPaycheck = paychecks.find((p) => p.id === exp.paycheckId);
      const expDate = matchedPaycheck?.payDate ?? todayKey;
      return expDate === dateKey;
    });
  };

  const getBillsForDay = (day: number) => {
    const dateKey = formatDateKey(viewYear, viewMonth, day);
    return bills.filter((b) => isBillActiveOnDate(b, dateKey));
  };

  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstDayOfMonth }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-4 items-start">
      {/* Left: Big Calendar Card */}
      <Card className="lg:col-span-3 min-w-0">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <CardTitle className="text-lg">{monthLabel}</CardTitle>
            <CardDescription>
              Click any date to schedule a bill or set a recurring monthly due date
            </CardDescription>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <Button variant="outline" size="icon" onClick={goPrevMonth} aria-label="Previous month">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" onClick={goToday}>
              Today
            </Button>
            <Button variant="outline" size="icon" onClick={goNextMonth} aria-label="Next month">
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button size="sm" className="gap-1.5 ml-1" onClick={() => openAddForDate(todayKey)}>
              <Plus className="h-4 w-4" />
              Add Bill
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1 mb-1">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-xs font-semibold text-muted-foreground py-2"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Calendar Grid */}
          <div className="grid grid-cols-7 gap-1">
            {calendarCells.map((day, idx) => {
              if (day === null) {
                return (
                  <div
                    key={`empty-${idx}`}
                    className="min-h-[60px] sm:min-h-[132px] rounded-lg bg-muted/25"
                  />
                );
              }

              const dateKey = formatDateKey(viewYear, viewMonth, day);
              const isToday = dateKey === todayKey;
              const dayBills = getBillsForDay(day);
              const dayBudgetBills = getBudgetBillsForDay(day);

              return (
                <div
                  key={dateKey}
                  onClick={() => openAddForDate(dateKey)}
                  className={cn(
                    'min-h-[60px] sm:min-h-[132px] rounded-lg border p-1 sm:p-2 cursor-pointer transition-colors hover:bg-muted/40 flex flex-col gap-1',
                    isToday && 'border-primary bg-primary/5 ring-1 ring-primary/30',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        'text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full',
                        isToday ? 'bg-primary text-primary-foreground' : 'text-foreground',
                      )}
                    >
                      {day}
                    </span>
                    {dayBudgetBills.map((exp) => (
                      <button
                        key={`${dateKey}-exp-${exp.id}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openScheduleFromExpense(
                            exp.id,
                            exp.name,
                            exp.amountCentavos,
                            exp.paycheckId,
                          );
                        }}
                        className="w-full text-left rounded px-1.5 py-1 text-xs font-medium bg-rose-500/15 text-rose-700 hover:bg-rose-500/25 whitespace-normal break-words leading-tight"
                        title={`${exp.name} (Bills Category) — ${formatPhp(exp.amountCentavos)}`}
                      >
                        <span>{exp.name}</span>
                      </button>
                    ))}
                  </div>

                  {/* Mobile compact dots (< sm) */}
                  {(dayBills.length > 0 || dayBudgetBills.length > 0) && (
                    <div className="flex sm:hidden flex-wrap gap-1 mt-auto">
                      {dayBills.map((b) => {
                        const displayStatus = resolveBillDisplayStatus(b, dateKey, todayKey);
                        const dotColor =
                          displayStatus === 'paid'
                            ? 'bg-emerald-500'
                            : displayStatus === 'overdue'
                              ? 'bg-rose-500'
                              : displayStatus === 'partial'
                                ? 'bg-violet-500'
                                : 'bg-amber-500';
                        return (
                          <span
                            key={`dot-${dateKey}-${b.id}`}
                            className={`h-2 w-2 rounded-full ${dotColor}`}
                            title={`${b.name} (${getStatusLabel(displayStatus)})`}
                          />
                        );
                      })}
                      {dayBudgetBills.map((exp) => (
                        <span
                          key={`dot-${dateKey}-exp-${exp.id}`}
                          className="h-2 w-2 rounded-full bg-rose-400"
                          title={exp.name}
                        />
                      ))}
                    </div>
                  )}

                  {/* Desktop/Tablet pills (>= sm) */}
                  <div className="hidden sm:block space-y-1 overflow-y-auto max-h-[84px]">
                    {dayBills.map((b) => {
                      const displayStatus = resolveBillDisplayStatus(b, dateKey, todayKey);
                      return (
                        <button
                          key={`${dateKey}-${b.id}`}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEditBill(b);
                          }}
                          className={cn(
                            'w-full text-left rounded px-1.5 py-1 text-xs font-medium border whitespace-normal break-words leading-tight flex items-start gap-1',
                            getStatusBadgeClass(displayStatus),
                          )}
                          title={`${b.name} (${getStatusLabel(displayStatus)}) — ${formatPhp(b.amountCentavos)}`}
                        >
                          {b.isRecurring && <Repeat className="h-3 w-3 shrink-0 mt-0.5" />}
                          <span className={displayStatus === 'paid' ? 'line-through' : ''}>
                            {b.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Right Sidebar: Bills Category Expenses & Scheduled Bills */}
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Bills Category Expenses</CardTitle>
            <CardDescription>
              Expenses tagged under the &ldquo;Bills&rdquo; category in Budgets
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {budgetBillsExpenses.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No expenses under the &ldquo;Bills&rdquo; category yet.
              </p>
            ) : (
              budgetBillsExpenses.map((exp) => (
                <div
                  key={exp.id}
                  className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
                >
                  <span className="font-medium truncate">{exp.name}</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-semibold text-rose-600">
                      {formatPhp(exp.amountCentavos)}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() =>
                        openScheduleFromExpense(
                          exp.id,
                          exp.name,
                          exp.amountCentavos,
                          exp.paycheckId,
                        )
                      }
                    >
                      Schedule
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Scheduled &amp; Recurring Bills</CardTitle>
            <CardDescription>All bills tracked on your calendar</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {bills.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No bills scheduled yet. Click any date on the calendar to add one.
              </p>
            ) : (
              bills.map((bill) => {
                const targetMonthKey = bill.isRecurring
                  ? viewMonthKey
                  : bill.dueDate.slice(0, 7);
                const billDay = bill.dueDate.split('-')[2] ?? '01';
                const occurrenceDate = bill.isRecurring
                  ? `${viewMonthKey}-${billDay}`
                  : bill.dueDate;
                const rawStatus = resolveItemStatus(bill, targetMonthKey);
                const displayStatus = resolveBillDisplayStatus(
                  bill,
                  occurrenceDate,
                  todayKey,
                );
                return (
                  <div
                    key={bill.id}
                    className="rounded-lg border bg-card px-3.5 py-3 text-sm space-y-2 transition-colors hover:bg-muted/30"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span
                          className={cn(
                            'font-medium leading-snug break-words',
                            rawStatus === 'paid' && 'line-through text-muted-foreground',
                          )}
                        >
                          {bill.name}
                        </span>
                        {bill.isRecurring && (
                          <Badge variant="secondary" className="text-[10px] gap-1 shrink-0">
                            <Repeat className="h-2.5 w-2.5" />
                            Monthly
                          </Badge>
                        )}
                      </div>
                      <span className="font-semibold shrink-0 font-money">
                        {formatPhp(bill.amountCentavos)}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground font-money truncate">
                      {bill.isRecurring
                        ? bill.endDate
                          ? `${bill.dueDate} → ${bill.endDate}`
                          : `Starts: ${bill.dueDate}`
                        : `Due: ${bill.dueDate}`}
                    </p>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-border/60">
                      <Select
                        value={rawStatus}
                        onValueChange={(v) => {
                          if (v) {
                            void onSetBillStatus(
                              bill,
                              v as PaymentStatus,
                              targetMonthKey,
                            );
                          }
                        }}
                      >
                        <SelectTrigger
                          className={`h-7 w-[104px] text-xs font-medium border ${getStatusBadgeClass(displayStatus)}`}
                        >
                          <SelectValue>{getStatusLabel(displayStatus)}</SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {PAYMENT_STATUS_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <div className="flex items-center gap-0.5 shrink-0">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7"
                          aria-label={`Edit ${bill.name}`}
                          onClick={() => openEditBill(bill)}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          aria-label={`Delete ${bill.name}`}
                          onClick={() => void onDeleteBill(bill.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add / Edit Bill Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Bill' : 'Add Bill'}</DialogTitle>
            <DialogDescription>
              Schedule a bill on a specific date or set it to repeat every month.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="bill-name">Bill Name</Label>
              <Input
                id="bill-name"
                placeholder="e.g., Meralco, PLDT Fiber, Rent"
                value={billName}
                onChange={(e) => setBillName(e.target.value)}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bill-date">
                  {billRecurring ? 'Start Date' : 'Due Date'}
                </Label>
                <Input
                  id="bill-date"
                  type="date"
                  value={billDueDate}
                  onChange={(e) => setBillDueDate(e.target.value)}
                  required
                />
              </div>

              {billRecurring && (
                <div className="space-y-1.5">
                  <Label htmlFor="bill-end-date">End Date (Optional)</Label>
                  <Input
                    id="bill-end-date"
                    type="date"
                    min={billDueDate}
                    value={billEndDate}
                    onChange={(e) => setBillEndDate(e.target.value)}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="bill-amount">Amount (PHP)</Label>
                <Input
                  id="bill-amount"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="0.00"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Status {billRecurring ? `(${monthLabel})` : ''}</Label>
                <Select
                  value={billStatus}
                  onValueChange={(v) => {
                    if (v) setBillStatus(v as PaymentStatus);
                  }}
                >
                  <SelectTrigger className={`w-full font-medium border ${getStatusBadgeClass(billStatus)}`}>
                    <SelectValue>{getStatusLabel(billStatus)}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {PAYMENT_STATUS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <label className="flex items-center gap-2.5 rounded-lg border p-3 cursor-pointer hover:bg-muted/40">
              <input
                type="checkbox"
                checked={billRecurring}
                onChange={(e) => setBillRecurring(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <div>
                <p className="text-sm font-medium leading-none">Recurring Monthly Bill</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Automatically repeat on this day every month
                </p>
              </div>
            </label>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Save Bill'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
