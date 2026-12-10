import type { BillItem } from '@/types/bills';

/**
 * Returns true if a bill should appear on the given calendar date (YYYY-MM-DD).
 */
export function isBillActiveOnDate(bill: BillItem, dateKey: string): boolean {
  if (!bill.isRecurring) {
    return bill.dueDate === dateKey;
  }

  const billDay = Number.parseInt(bill.dueDate.split('-')[2] ?? '0', 10);
  const targetDay = Number.parseInt(dateKey.split('-')[2] ?? '0', 10);
  if (billDay !== targetDay) return false;

  if (dateKey < bill.dueDate) return false;
  if (bill.endDate && dateKey > bill.endDate) return false;

  return true;
}

/**
 * Returns true if a bill falls within the given paycheck's cutoff period.
 */
export function isBillActiveInCutoff(
  bill: BillItem,
  payDate: string,
  cutoff: 'first_half' | 'second_half',
): boolean {
  const [pYear, pMonth] = payDate.split('-');
  const [bYear, bMonth, bDayStr] = bill.dueDate.split('-');
  const bDay = Number.parseInt(bDayStr ?? '0', 10);

  const inCutoffHalf = cutoff === 'first_half' ? bDay <= 15 : bDay >= 16;
  if (!inCutoffHalf) return false;

  if (!bill.isRecurring) {
    return bYear === pYear && bMonth === pMonth;
  }

  const occurrenceDate = `${pYear}-${pMonth}-${String(bDay).padStart(2, '0')}`;
  if (occurrenceDate < bill.dueDate) return false;
  if (bill.endDate && occurrenceDate > bill.endDate) return false;

  return true;
}
