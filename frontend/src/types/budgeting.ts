import type { PaymentStatus } from '@/types/status';

export type ExpenseCutoffTarget = 'first_half' | 'second_half' | 'both';

export interface ExpenseCategoryItem {
  id: string;
  name: string;
}

export interface CustomExpenseItem {
  id: string;
  name: string;
  categoryId: string;
  amountCentavos: number;
  paycheckId?: string;
  cutoff?: ExpenseCutoffTarget;
  isRecurring?: boolean;
  startDate?: string;
  endDate?: string;
  status?: PaymentStatus;
  statusByPeriod?: Record<string, PaymentStatus>;
}

export interface CustomIncomeItem {
  id: string;
  name: string;
  amountCentavos: number;
  paycheckId: string;
}

export interface SemiMonthlyBudgetData {
  semiMonthlyIncomeCentavos: number;
  categories: ExpenseCategoryItem[];
  expenses: CustomExpenseItem[];
  incomes?: CustomIncomeItem[];
}
