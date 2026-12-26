import { useState } from 'react';
import { CheckCircle2, Info, Pencil, Sparkles, Trash2 } from 'lucide-react';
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
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatPhp, parsePesoInput } from '@/lib/currency';
import type { Paycheck } from '@/types/finance';

interface SalarySectionProps {
  paychecks: Paycheck[];
  onSavePaycheck: (paycheck: Omit<Paycheck, 'id'>) => Promise<void>;
  onUpdatePaycheck: (
    id: string,
    partial: Partial<Omit<Paycheck, 'id'>>,
  ) => Promise<void>;
  onDeletePaycheck: (id: string) => Promise<void>;
}

function getCurrentPeriodLabel(
  date = new Date(),
  schedule: 'semi_monthly' | 'monthly' = 'semi_monthly',
): string {
  const year = date.getFullYear();
  const month = date.toLocaleString('en-US', { month: 'short' });
  const lastDay = new Date(year, date.getMonth() + 1, 0).getDate();
  if (schedule === 'monthly') {
    return `${month} 1 – ${month} ${lastDay}, ${year}`;
  }
  const day = date.getDate();
  if (day <= 15) {
    return `${month} 1 – ${month} 15, ${year}`;
  }
  return `${month} 16 – ${month} ${lastDay}, ${year}`;
}

export function SalarySection({
  paychecks,
  onSavePaycheck,
  onUpdatePaycheck,
  onDeletePaycheck,
}: SalarySectionProps) {
  const [recordType, setRecordType] = useState<'actual' | 'forecast'>('actual');
  const [salaryMode, setSalaryMode] = useState<'gross' | 'net'>('gross');
  const [paySchedule, setPaySchedule] = useState<'semi_monthly' | 'monthly'>('semi_monthly');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [periodLabel, setPeriodLabel] = useState(() =>
    getCurrentPeriodLabel(new Date(), 'semi_monthly'),
  );
  const [grossInput, setGrossInput] = useState('');
  const [taxInput, setTaxInput] = useState('');
  const [sssInput, setSssInput] = useState('');
  const [philHealthInput, setPhilHealthInput] = useState('');
  const [pagIbigInput, setPagIbigInput] = useState('');
  const [saving, setSaving] = useState(false);

  // Confirm Forecast -> Actual Dialog
  const [confirmingPaycheck, setConfirmingPaycheck] = useState<Paycheck | null>(null);
  const [confirmNetInput, setConfirmNetInput] = useState('');
  const [confirming, setConfirming] = useState(false);

  // Edit Forecast Dialog
  const [editingForecast, setEditingForecast] = useState<Paycheck | null>(null);
  const [editMode, setEditMode] = useState<'gross' | 'net'>('gross');
  const [editPayDate, setEditPayDate] = useState('');
  const [editPeriodLabel, setEditPeriodLabel] = useState('');
  const [editGrossInput, setEditGrossInput] = useState('');
  const [editTaxInput, setEditTaxInput] = useState('');
  const [editSssInput, setEditSssInput] = useState('');
  const [editPhilHealthInput, setEditPhilHealthInput] = useState('');
  const [editPagIbigInput, setEditPagIbigInput] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const grossCentavos = parsePesoInput(grossInput);
  const taxCentavos = salaryMode === 'net' ? 0 : parsePesoInput(taxInput);
  const sssCentavos = salaryMode === 'net' ? 0 : parsePesoInput(sssInput);
  const philHealthCentavos = salaryMode === 'net' ? 0 : parsePesoInput(philHealthInput);
  const pagIbigCentavos = salaryMode === 'net' ? 0 : parsePesoInput(pagIbigInput);

  const totalDeductionsCentavos =
    taxCentavos + sssCentavos + philHealthCentavos + pagIbigCentavos;
  const netCentavos = Math.max(0, grossCentavos - totalDeductionsCentavos);

  const handleScheduleChange = (nextSchedule: 'semi_monthly' | 'monthly') => {
    setPaySchedule(nextSchedule);
    const parsed = payDate ? new Date(`${payDate}T00:00:00`) : new Date();
    if (!Number.isNaN(parsed.getTime())) {
      setPeriodLabel(getCurrentPeriodLabel(parsed, nextSchedule));
    }
  };

  const handlePayDateChange = (nextDate: string) => {
    setPayDate(nextDate);
    if (nextDate) {
      const parsed = new Date(`${nextDate}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        setPeriodLabel(getCurrentPeriodLabel(parsed, paySchedule));
      }
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!periodLabel.trim() || grossCentavos <= 0) return;
    setSaving(true);
    try {
      await onSavePaycheck({
        payDate,
        periodLabel: periodLabel.trim(),
        grossCentavos,
        deductions: {
          taxCentavos,
          sssCentavos,
          philHealthCentavos,
          pagIbigCentavos,
        },
        netCentavos,
        isForecast: recordType === 'forecast',
      });
    } finally {
      setSaving(false);
    }
  };

  const openConfirmDialog = (paycheck: Paycheck) => {
    setConfirmingPaycheck(paycheck);
    setConfirmNetInput((paycheck.netCentavos / 100).toFixed(2));
  };

  const openEditForecast = (paycheck: Paycheck) => {
    const hasDeductions =
      paycheck.deductions.taxCentavos +
        paycheck.deductions.sssCentavos +
        paycheck.deductions.philHealthCentavos +
        paycheck.deductions.pagIbigCentavos >
      0;
    setEditingForecast(paycheck);
    setEditMode(hasDeductions ? 'gross' : 'net');
    setEditPayDate(paycheck.payDate);
    setEditPeriodLabel(paycheck.periodLabel);
    setEditGrossInput(
      ((hasDeductions ? paycheck.grossCentavos : paycheck.netCentavos) / 100).toFixed(2),
    );
    setEditTaxInput(
      paycheck.deductions.taxCentavos > 0
        ? (paycheck.deductions.taxCentavos / 100).toFixed(2)
        : '',
    );
    setEditSssInput(
      paycheck.deductions.sssCentavos > 0
        ? (paycheck.deductions.sssCentavos / 100).toFixed(2)
        : '',
    );
    setEditPhilHealthInput(
      paycheck.deductions.philHealthCentavos > 0
        ? (paycheck.deductions.philHealthCentavos / 100).toFixed(2)
        : '',
    );
    setEditPagIbigInput(
      paycheck.deductions.pagIbigCentavos > 0
        ? (paycheck.deductions.pagIbigCentavos / 100).toFixed(2)
        : '',
    );
  };

  const handleEditPayDateChange = (nextDate: string) => {
    setEditPayDate(nextDate);
    if (nextDate) {
      const parsed = new Date(`${nextDate}T00:00:00`);
      if (!Number.isNaN(parsed.getTime())) {
        setEditPeriodLabel(getCurrentPeriodLabel(parsed, paySchedule));
      }
    }
  };

  const editGrossCentavos = parsePesoInput(editGrossInput);
  const editTaxCentavos = editMode === 'net' ? 0 : parsePesoInput(editTaxInput);
  const editSssCentavos = editMode === 'net' ? 0 : parsePesoInput(editSssInput);
  const editPhilHealthCentavos = editMode === 'net' ? 0 : parsePesoInput(editPhilHealthInput);
  const editPagIbigCentavos = editMode === 'net' ? 0 : parsePesoInput(editPagIbigInput);
  const editTotalDeductions =
    editTaxCentavos + editSssCentavos + editPhilHealthCentavos + editPagIbigCentavos;
  const editNetCentavos = Math.max(0, editGrossCentavos - editTotalDeductions);

  const handleSaveEditForecast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingForecast || !editPeriodLabel.trim() || editGrossCentavos <= 0) return;

    setSavingEdit(true);
    try {
      await onUpdatePaycheck(editingForecast.id, {
        payDate: editPayDate,
        periodLabel: editPeriodLabel.trim(),
        grossCentavos: editGrossCentavos,
        deductions: {
          taxCentavos: editTaxCentavos,
          sssCentavos: editSssCentavos,
          philHealthCentavos: editPhilHealthCentavos,
          pagIbigCentavos: editPagIbigCentavos,
        },
        netCentavos: editNetCentavos,
        isForecast: true,
      });
      setEditingForecast(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmActual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmingPaycheck) return;
    const newNet = parsePesoInput(confirmNetInput);
    if (newNet <= 0) return;

    setConfirming(true);
    try {
      const totalDed =
        confirmingPaycheck.deductions.taxCentavos +
        confirmingPaycheck.deductions.sssCentavos +
        confirmingPaycheck.deductions.philHealthCentavos +
        confirmingPaycheck.deductions.pagIbigCentavos;
      await onUpdatePaycheck(confirmingPaycheck.id, {
        isForecast: false,
        netCentavos: newNet,
        grossCentavos: newNet + totalDed,
      });
      setConfirmingPaycheck(null);
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Interactive Salary Calculator */}
      <Card className="lg:col-span-2 min-w-0">
        <CardHeader>
          <CardTitle>Paycheck Calculator</CardTitle>
          <CardDescription>
            Log an actual paycheck or create a forecast to plan future cutoffs
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Record Type</Label>
              <Tabs
                value={recordType}
                onValueChange={(v) => setRecordType(v as 'actual' | 'forecast')}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="actual">Actual Paycheck</TabsTrigger>
                  <TabsTrigger value="forecast" className="gap-1.5">
                    <Sparkles className="h-3.5 w-3.5" />
                    Forecast
                  </TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="space-y-1.5">
              <Label>Paycheck Type</Label>
              <Tabs
                value={salaryMode}
                onValueChange={(v) => setSalaryMode(v as 'gross' | 'net')}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="gross">Gross Salary</TabsTrigger>
                  <TabsTrigger value="net">Net Salary</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="space-y-1.5">
              <Label>Pay Schedule</Label>
              <Tabs
                value={paySchedule}
                onValueChange={(v) => handleScheduleChange(v as 'semi_monthly' | 'monthly')}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="semi_monthly">Semi-Monthly</TabsTrigger>
                  <TabsTrigger value="monthly">Monthly</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pay-date">Pay Date</Label>
                <Input
                  id="pay-date"
                  type="date"
                  value={payDate}
                  onChange={(e) => handlePayDateChange(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5">
                  <Label htmlFor="period-label">Period</Label>
                  <span
                    className="relative group inline-flex items-center text-muted-foreground hover:text-foreground cursor-help"
                    tabIndex={0}
                    aria-label="Period is the title for this paycheck cutoff and automatically generates when you select a Pay Date."
                  >
                    <Info className="h-3.5 w-3.5" />
                    <span className="pointer-events-none absolute bottom-full right-0 mb-2 w-56 rounded-md border bg-popover px-2.5 py-1.5 text-[11px] font-normal text-popover-foreground shadow-md opacity-0 transition-opacity group-hover:opacity-100 group-focus:opacity-100 z-50">
                      Title for this paycheck period. Automatically generated when you select a Pay Date, and still editable.
                    </span>
                  </span>
                </div>
                <Input
                  id="period-label"
                  placeholder="Nov 16 – Nov 30, 2026"
                  value={periodLabel}
                  onChange={(e) => setPeriodLabel(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="gross-pay">
                {salaryMode === 'net' ? 'Net Pay (PHP)' : 'Gross Pay (PHP)'}
              </Label>
              <Input
                id="gross-pay"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                value={grossInput}
                onChange={(e) => setGrossInput(e.target.value)}
                required
              />
            </div>

            {salaryMode === 'gross' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="tax">Withholding Tax</Label>
                  <Input
                    id="tax"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={taxInput}
                    onChange={(e) => setTaxInput(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="sss">SSS</Label>
                  <Input
                    id="sss"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={sssInput}
                    onChange={(e) => setSssInput(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="philhealth">PhilHealth</Label>
                  <Input
                    id="philhealth"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={philHealthInput}
                    onChange={(e) => setPhilHealthInput(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="pagibig">Pag-IBIG</Label>
                  <Input
                    id="pagibig"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={pagIbigInput}
                    onChange={(e) => setPagIbigInput(e.target.value)}
                  />
                </div>
              </div>
            )}

            <Separator />

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Total Deductions</span>
                <span>−{formatPhp(totalDeductionsCentavos)}</span>
              </div>
              <div className="flex justify-between text-base font-bold">
                <span>Estimated Net Pay</span>
                <span className="text-emerald-600">{formatPhp(netCentavos)}</span>
              </div>
            </div>

            <Button
              type="submit"
              className={
                recordType === 'forecast'
                  ? 'w-full bg-violet-600 hover:bg-violet-700 text-white'
                  : 'w-full'
              }
              disabled={saving || grossCentavos <= 0}
            >
              {saving
                ? 'Saving...'
                : recordType === 'forecast'
                  ? 'Save Forecast Paycheck'
                  : 'Save Paycheck'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Paycheck History */}
      <Card className="lg:col-span-3 min-w-0">
        <CardHeader>
          <CardTitle>Paycheck History</CardTitle>
          <CardDescription>Actual and forecasted salary cutoffs</CardDescription>
        </CardHeader>
        <CardContent>
          {/* Mobile Cards (< md) */}
          <div className="md:hidden space-y-2.5">
            {paychecks.length === 0 ? (
              <p className="text-center text-muted-foreground py-6 text-xs">
                No saved paychecks yet. Fill out the calculator and click &ldquo;Save Paycheck&rdquo;.
              </p>
            ) : (
              paychecks.map((p) => {
                const deductions =
                  p.deductions.taxCentavos +
                  p.deductions.sssCentavos +
                  p.deductions.philHealthCentavos +
                  p.deductions.pagIbigCentavos;
                return (
                  <div
                    key={`m-pay-${p.id}`}
                    className={`rounded-lg border p-3 space-y-2 text-sm ${
                      p.isForecast ? 'bg-violet-500/5 border-dashed border-violet-400/70' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-medium">{p.periodLabel}</span>
                          {p.isForecast && (
                            <Badge className="bg-violet-500/15 text-violet-700 border-violet-500/30 text-[10px]">
                              Forecast
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{p.payDate}</p>
                      </div>
                      <span
                        className={`font-semibold shrink-0 tabular-nums ${
                          p.isForecast ? 'text-violet-700' : 'text-emerald-600'
                        }`}
                      >
                        {formatPhp(p.netCentavos)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground pt-1 border-t">
                      <span>
                        Gross {formatPhp(p.grossCentavos)} • Ded −{formatPhp(deductions)}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {p.isForecast && (
                          <>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7"
                              aria-label={`Edit ${p.periodLabel}`}
                              onClick={() => openEditForecast(p)}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              className="h-7 text-xs gap-1 text-emerald-700 border-emerald-500/40"
                              onClick={() => openConfirmDialog(p)}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Received
                            </Button>
                          </>
                        )}
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive hover:text-destructive"
                          onClick={() => void onDeletePaycheck(p.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Period</TableHead>
                <TableHead className="text-right">Gross</TableHead>
                <TableHead className="text-right">Deductions</TableHead>
                <TableHead className="text-right">Net Pay</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {paychecks.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                    No saved paychecks yet. Fill out the calculator and click &ldquo;Save Paycheck&rdquo;.
                  </TableCell>
                </TableRow>
              ) : (
                paychecks.map((p) => {
                  const deductions =
                    p.deductions.taxCentavos +
                    p.deductions.sssCentavos +
                    p.deductions.philHealthCentavos +
                    p.deductions.pagIbigCentavos;
                  return (
                    <TableRow
                      key={p.id}
                      className={p.isForecast ? 'bg-violet-500/5' : undefined}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium">{p.periodLabel}</span>
                          {p.isForecast && (
                            <Badge className="bg-violet-500/15 text-violet-700 border-violet-500/30 text-[10px]">
                              Forecast
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">{p.payDate}</div>
                      </TableCell>
                      <TableCell className="text-right font-money">{formatPhp(p.grossCentavos)}</TableCell>
                      <TableCell className="text-right text-muted-foreground font-money">
                        −{formatPhp(deductions)}
                      </TableCell>
                      <TableCell
                        className={`text-right font-semibold font-money ${
                          p.isForecast ? 'text-violet-700' : 'text-emerald-600'
                        }`}
                      >
                        {formatPhp(p.netCentavos)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end items-center gap-1">
                          {p.isForecast && (
                            <>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7"
                                aria-label={`Edit ${p.periodLabel}`}
                                onClick={() => openEditForecast(p)}
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="h-7 text-xs gap-1 text-emerald-700 border-emerald-500/40 hover:bg-emerald-500/10"
                                onClick={() => openConfirmDialog(p)}
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Received
                              </Button>
                            </>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            aria-label={`Delete ${p.periodLabel}`}
                            onClick={() => void onDeletePaycheck(p.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
          </div>
        </CardContent>
      </Card>

      {/* Confirm Forecast -> Actual Dialog */}
      <Dialog
        open={confirmingPaycheck !== null}
        onOpenChange={(open) => {
          if (!open) setConfirmingPaycheck(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Mark Paycheck as Received</DialogTitle>
            <DialogDescription>
              Convert <strong>{confirmingPaycheck?.periodLabel}</strong> from Forecast to an
              Actual paycheck. You can adjust the final received Net Pay below.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmActual} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="confirm-net-pay">Actual Net Pay Received (PHP)</Label>
              <Input
                id="confirm-net-pay"
                type="number"
                min="0.01"
                step="0.01"
                value={confirmNetInput}
                onChange={(e) => setConfirmNetInput(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmingPaycheck(null)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={confirming}>
                {confirming ? 'Updating...' : 'Confirm Actual Paycheck'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Forecast Paycheck Dialog */}
      <Dialog
        open={editingForecast !== null}
        onOpenChange={(open) => {
          if (!open) setEditingForecast(null);
        }}
      >
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Forecast Paycheck</DialogTitle>
            <DialogDescription>
              Update your forecasted paycheck details. All linked budget expenses stay intact.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEditForecast} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Paycheck Type</Label>
              <Tabs
                value={editMode}
                onValueChange={(v) => setEditMode(v as 'gross' | 'net')}
              >
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="gross">Gross Salary</TabsTrigger>
                  <TabsTrigger value="net">Net Salary</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="edit-pay-date">Pay Date</Label>
                <Input
                  id="edit-pay-date"
                  type="date"
                  value={editPayDate}
                  onChange={(e) => handleEditPayDateChange(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-period-label">Period</Label>
                <Input
                  id="edit-period-label"
                  value={editPeriodLabel}
                  onChange={(e) => setEditPeriodLabel(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="edit-gross-pay">
                {editMode === 'net' ? 'Net Pay (PHP)' : 'Gross Pay (PHP)'}
              </Label>
              <Input
                id="edit-gross-pay"
                type="number"
                min="0.01"
                step="0.01"
                placeholder="0.00"
                value={editGrossInput}
                onChange={(e) => setEditGrossInput(e.target.value)}
                required
              />
            </div>

            {editMode === 'gross' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="edit-tax">Withholding Tax</Label>
                  <Input
                    id="edit-tax"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={editTaxInput}
                    onChange={(e) => setEditTaxInput(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-sss">SSS</Label>
                  <Input
                    id="edit-sss"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={editSssInput}
                    onChange={(e) => setEditSssInput(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-philhealth">PhilHealth</Label>
                  <Input
                    id="edit-philhealth"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={editPhilHealthInput}
                    onChange={(e) => setEditPhilHealthInput(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="edit-pagibig">Pag-IBIG</Label>
                  <Input
                    id="edit-pagibig"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    value={editPagIbigInput}
                    onChange={(e) => setEditPagIbigInput(e.target.value)}
                  />
                </div>
              </div>
            )}

            <Separator />

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Total Deductions</span>
                <span>−{formatPhp(editTotalDeductions)}</span>
              </div>
              <div className="flex justify-between text-base font-bold">
                <span>Estimated Net Pay</span>
                <span className="text-violet-700">{formatPhp(editNetCentavos)}</span>
              </div>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setEditingForecast(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                className="bg-violet-600 hover:bg-violet-700 text-white"
                disabled={savingEdit || editGrossCentavos <= 0}
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
