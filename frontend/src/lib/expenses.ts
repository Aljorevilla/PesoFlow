import type { CustomExpenseItem } from '@/types/budgeting';

/**
 * Returns true if a custom expense should appear in the given paycheck cutoff.
 */
export function isExpenseActiveInCutoff(
  expense: CustomExpenseItem,
  paycheckId: string,
  payDate: string,
): boolean {
  if (!expense.isRecurring) {
    return expense.paycheckId === paycheckId;
  }

  if (expense.startDate && payDate < expense.startDate) {
    return false;
  }
  if (expense.endDate && payDate > expense.endDate) {
    return false;
  }

  return true;
}
