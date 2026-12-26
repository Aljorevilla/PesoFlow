import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, CalendarClock } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { isBillActiveInCutoff } from '@/lib/bills';
import { computeUtilizationPercent, formatPhp } from '@/lib/currency';
import { isExpenseActiveInCutoff } from '@/lib/expenses';
import type { BillItem } from '@/types/bills';
import type { SemiMonthlyBudgetData } from '@/types/budgeting';
import type { Paycheck } from '@/types/finance';

interface OverviewSectionProps {
  paychecks: Paycheck[];
  bills: BillItem[];
  semiMonthlyData: SemiMonthlyBudgetData;
}

export function OverviewSection({
  paychecks,
  bills,
  semiMonthlyData,
}: OverviewSectionProps) {
  const [breakdownType, setBreakdownType] = useState<
    'income' | 'expenses' | 'latest' | null
  >(null);

  const [currentMonthPrefix] = useState(() => new Date().toISOString().slice(0, 7));

  const getCategoryName = (categoryId: string) =>
    semiMonthlyData.categories.find((c) => c.id === categoryId)?.name ?? 'Uncategorized';

  const actualPaychecks = paychecks.filter((p) => !p.isForecast);
  const forecastPaychecks = paychecks.filter((p) => p.isForecast);

  const totalPaycheckIncome = actualPaychecks.reduce((acc, p) => acc + p.netCentavos, 0);
  const totalForecastIncome = forecastPaychecks.reduce(
    (acc, p) => acc + p.netCentavos,
    0,
  );
  const totalExtraIncome = (semiMonthlyData.incomes ?? []).reduce(
    (acc, i) => acc + i.amountCentavos,
    0,
  );
  const totalNetIncome = totalPaycheckIncome + totalExtraIncome;
  const thisMonthPaychecks = paychecks.filter((p) =>
    p.payDate.startsWith(currentMonthPrefix),
  );

  // Build per-cutoff expense & bill entries for this month (matching CutoffBudgetsSection)
  const thisMonthExpenseEntries = thisMonthPaychecks.flatMap((p) => {
    const day = Number.parseInt(p.payDate.split('-')[2] ?? '1', 10);
    const cutoff = day <= 15 ? 'first_half' : 'second_half';

    const cutoffExpenses = semiMonthlyData.expenses
      .filter((e) => isExpenseActiveInCutoff(e, p.id, p.payDate))
      .map((e) => ({
        key: `${p.id}-exp-${e.id}`,
        name: e.name,
        categoryId: e.categoryId,
        categoryLabel: getCategoryName(e.categoryId),
        periodLabel: p.periodLabel,
        amountCentavos: e.amountCentavos,
        isBill: false,
      }));

    const cutoffBills = bills
      .filter((b) => isBillActiveInCutoff(b, p.payDate, cutoff))
      .map((b) => ({
        key: `${p.id}-bill-${b.id}`,
        name: b.name,
        categoryId: '',
        categoryLabel: 'Bills',
        periodLabel: p.periodLabel,
        amountCentavos: b.amountCentavos,
        isBill: true,
      }));

    return [...cutoffBills, ...cutoffExpenses];
  });

  const totalPlannedExpenses = thisMonthExpenseEntries.reduce(
    (acc, item) => acc + item.amountCentavos,
    0,
  );
  const totalExpenseCount = thisMonthExpenseEntries.length;
  const latestPaycheck = actualPaychecks[0];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card
          onClick={() => setBreakdownType('income')}
          className="cursor-pointer border-t-2 border-t-emerald-600 transition-all hover:shadow-md"
        >
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Total Net Income
            </CardTitle>
            <div className="h-7 w-7 rounded-md bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl sm:text-3xl font-bold text-emerald-600 font-money">
              {formatPhp(totalNetIncome)}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Across {actualPaychecks.length} actual paycheck
              {actualPaychecks.length === 1 ? '' : 's'}
              {totalForecastIncome > 0
                ? ` • +${formatPhp(totalForecastIncome)} forecasted`
                : ' • Click for details'}
            </p>
          </CardContent>
        </Card>

        <Card
          onClick={() => setBreakdownType('expenses')}
          className="cursor-pointer border-t-2 border-t-rose-500 transition-all hover:shadow-md"
        >
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Expenses This Month
            </CardTitle>
            <div className="h-7 w-7 rounded-md bg-rose-500/10 text-rose-600 flex items-center justify-center">
              <ArrowDownRight className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl sm:text-3xl font-bold text-rose-600 font-money">
              {formatPhp(totalPlannedExpenses)}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              Across {totalExpenseCount} expense{totalExpenseCount === 1 ? '' : 's'} &amp; bills • Click for details
            </p>
          </CardContent>
        </Card>

        <Card
          onClick={() => setBreakdownType('latest')}
          className="cursor-pointer border-t-2 border-t-primary transition-all hover:shadow-md"
        >
          <CardHeader className="pb-2 flex flex-row items-center justify-between space-y-0">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Latest Paycheck
            </CardTitle>
            <div className="h-7 w-7 rounded-md bg-primary/10 text-primary flex items-center justify-center">
              <CalendarClock className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl sm:text-3xl font-bold font-money">
              {latestPaycheck ? formatPhp(latestPaycheck.netCentavos) : '—'}
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">
              {latestPaycheck
                ? `${latestPaycheck.periodLabel} • Click for details`
                : 'No paychecks saved yet'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Category Breakdown & Recent Paychecks */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Expenses by Category</CardTitle>
            <CardDescription>
              {formatPhp(totalPlannedExpenses)} allocated across{' '}
              {semiMonthlyData.categories.length} categories
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {semiMonthlyData.categories.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No categories configured yet.
              </p>
            ) : (
              semiMonthlyData.categories.map((cat) => {
                const catTotal = thisMonthExpenseEntries
                  .filter((item) =>
                    item.isBill
                      ? cat.name.trim().toLowerCase() === 'bills'
                      : item.categoryId === cat.id,
                  )
                  .reduce((acc, item) => acc + item.amountCentavos, 0);
                const pct = computeUtilizationPercent(catTotal, totalNetIncome);
                return (
                  <div key={cat.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{cat.name}</span>
                      <span className="text-muted-foreground font-money text-xs sm:text-sm">
                        {formatPhp(catTotal)} ({pct}%)
                      </span>
                    </div>
                    <Progress value={pct} />
    </div>
                );
              })
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Paychecks</CardTitle>
            <CardDescription>Latest saved salary cutoffs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {paychecks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No saved paychecks yet. Add one in Salary &amp; Paychecks.
              </p>
            ) : (
              paychecks.slice(0, 4).map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-lg border p-3"
                >
                  <div>
                    <p className="text-sm font-medium">{p.periodLabel}</p>
                    <p className="text-xs text-muted-foreground">Pay Date: {p.payDate}</p>
    </div>
                  <div className="text-right space-y-1">
                    <p className="text-sm font-semibold text-emerald-600">
                      {formatPhp(p.netCentavos)}
                    </p>
                    <Badge variant="secondary" className="text-[10px]">
                      Net Pay
                    </Badge>
    </div>
    </div>
              ))
            )}
          </CardContent>
        </Card>
    </div>
      {/* Breakdown Dialog */}
      <Dialog
        open={breakdownType !== null}
        onOpenChange={(open) => {
          if (!open) setBreakdownType(null);
        }}
      >
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {breakdownType === 'income' && 'Total Net Income Breakdown'}
              {breakdownType === 'expenses' && 'Expenses This Month Breakdown'}
              {breakdownType === 'latest' && 'Latest Paycheck Breakdown'}
            </DialogTitle>
            <DialogDescription>
              {breakdownType === 'income' &&
                'All saved paychecks and extra income contributing to your total.'}
              {breakdownType === 'expenses' &&
                'All expenses and bills for the current month.'}
              {breakdownType === 'latest' &&
                (latestPaycheck
                  ? `${latestPaycheck.periodLabel} (${latestPaycheck.payDate})`
                  : 'No paycheck saved yet.')}
            </DialogDescription>
          </DialogHeader>

          {breakdownType === 'income' && (
            <div className="space-y-3 text-sm">
              {actualPaychecks.map((p) => (
                <div key={p.id} className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">{p.periodLabel}</p>
                    <p className="text-xs text-muted-foreground">Actual Paycheck • {p.payDate}</p>
                  </div>
                  <span className="font-semibold text-emerald-600">
                    +{formatPhp(p.netCentavos)}
                  </span>
                </div>
              ))}
              {(semiMonthlyData.incomes ?? []).map((inc) => (
                <div key={inc.id} className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">{inc.name}</p>
                    <p className="text-xs text-muted-foreground">Extra Income</p>
                  </div>
                  <span className="font-semibold text-emerald-600">
                    +{formatPhp(inc.amountCentavos)}
                  </span>
                </div>
              ))}
              <Separator />
              <div className="flex justify-between font-bold text-base">
                <span>Total Actual Net Income</span>
                <span className="text-emerald-600">{formatPhp(totalNetIncome)}</span>
              </div>
              {forecastPaychecks.length > 0 && (
                <>
                  <Separator />
                  <p className="text-xs font-semibold uppercase tracking-wider text-violet-700">
                    Forecasted (Not Yet Received)
                  </p>
                  {forecastPaychecks.map((p) => (
                    <div key={p.id} className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">{p.periodLabel}</p>
                        <p className="text-xs text-muted-foreground">Forecast • {p.payDate}</p>
                      </div>
                      <span className="font-semibold text-violet-700">
                        +{formatPhp(p.netCentavos)}
                      </span>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {breakdownType === 'expenses' && (
            <div className="space-y-3 text-sm">
              {totalExpenseCount === 0 ? (
                <p className="text-muted-foreground">No active expenses or bills this month.</p>
              ) : (
                thisMonthExpenseEntries.map((item) => (
                  <div key={item.key} className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">{item.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {item.categoryLabel} • {item.periodLabel}
                      </p>
                    </div>
                    <span className="font-semibold text-rose-600">
                      −{formatPhp(item.amountCentavos)}
                    </span>
                  </div>
                ))
              )}
              <Separator />
              <div className="flex justify-between font-bold text-base">
                <span>Total Expenses This Month</span>
                <span className="text-rose-600">{formatPhp(totalPlannedExpenses)}</span>
              </div>
            </div>
          )}

          {breakdownType === 'latest' && latestPaycheck && (
            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Gross Pay</span>
                <span className="font-medium">{formatPhp(latestPaycheck.grossCentavos)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Withholding Tax</span>
                <span>−{formatPhp(latestPaycheck.deductions.taxCentavos)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>SSS</span>
                <span>−{formatPhp(latestPaycheck.deductions.sssCentavos)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>PhilHealth</span>
                <span>−{formatPhp(latestPaycheck.deductions.philHealthCentavos)}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Pag-IBIG</span>
                <span>−{formatPhp(latestPaycheck.deductions.pagIbigCentavos)}</span>
              </div>
              <Separator />
              <div className="flex justify-between font-bold text-base">
                <span>Net Pay</span>
                <span className="text-emerald-600">
                  {formatPhp(latestPaycheck.netCentavos)}
                </span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setBreakdownType(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
