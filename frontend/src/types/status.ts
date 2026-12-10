export type PaymentStatus = 'pending' | 'paid' | 'partial' | 'skipped';

export type DisplayPaymentStatus = PaymentStatus | 'overdue';

export const PAYMENT_STATUS_OPTIONS: { value: PaymentStatus; label: string }[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'partial', label: 'Partial' },
  { value: 'skipped', label: 'Skipped' },
];

export function getStatusLabel(status: DisplayPaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'Paid';
    case 'partial':
      return 'Partial';
    case 'skipped':
      return 'Skipped';
    case 'overdue':
      return 'Overdue';
    default:
      return 'Pending';
  }
}

export function getStatusBadgeClass(status: DisplayPaymentStatus): string {
  switch (status) {
    case 'paid':
      return 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30';
    case 'partial':
      return 'bg-violet-500/15 text-violet-700 border-violet-500/30';
    case 'skipped':
      return 'bg-muted text-muted-foreground border-border';
    case 'overdue':
      return 'bg-rose-500/15 text-rose-700 border-rose-500/30';
    default:
      return 'bg-amber-500/15 text-amber-700 border-amber-500/30';
  }
}

export function resolveItemStatus(
  item: { isRecurring?: boolean; status?: PaymentStatus; statusByPeriod?: Record<string, PaymentStatus> },
  periodKey: string,
): PaymentStatus {
  if (item.isRecurring) {
    return item.statusByPeriod?.[periodKey] ?? 'pending';
  }
  return item.status ?? 'pending';
}

export function resolveBillDisplayStatus(
  bill: { isRecurring: boolean; dueDate: string; status?: PaymentStatus; statusByPeriod?: Record<string, PaymentStatus> },
  occurrenceDate: string,
  todayKey: string,
): DisplayPaymentStatus {
  const monthKey = occurrenceDate.slice(0, 7);
  const raw = resolveItemStatus(bill, monthKey);
  if (raw === 'pending' && occurrenceDate < todayKey) {
    return 'overdue';
  }
  return raw;
}
