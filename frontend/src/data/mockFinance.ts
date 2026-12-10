import type {
  BudgetCategory,
  CashflowEntry,
  Paycheck,
  RecurringBill,
} from '@/types/finance';

export const INITIAL_PAYCHECKS: Paycheck[] = [
  {
    id: 'pay-2026-11-15',
    payDate: '2026-11-15',
    periodLabel: 'Nov 1 – Nov 15, 2026',
    grossCentavos: 3_500_000,
    deductions: {
      taxCentavos: 425_000,
      sssCentavos: 67_500,
      philHealthCentavos: 43_750,
      pagIbigCentavos: 10_000,
    },
    netCentavos: 2_953_750,
  },
  {
    id: 'pay-2026-10-30',
    payDate: '2026-10-30',
    periodLabel: 'Oct 16 – Oct 30, 2026',
    grossCentavos: 3_500_000,
    deductions: {
      taxCentavos: 425_000,
      sssCentavos: 67_500,
      philHealthCentavos: 43_750,
      pagIbigCentavos: 10_000,
    },
    netCentavos: 2_953_750,
  },
];

export const INITIAL_BUDGETS: BudgetCategory[] = [
  {
    id: 'bud-housing',
    name: 'Housing & Utilities',
    bucket: 'Needs',
    allocatedCentavos: 1_800_000,
    spentCentavos: 1_620_000,
  },
  {
    id: 'bud-groceries',
    name: 'Groceries & Dining',
    bucket: 'Needs',
    allocatedCentavos: 1_200_000,
    spentCentavos: 845_000,
  },
  {
    id: 'bud-transport',
    name: 'Transport & Fuel',
    bucket: 'Needs',
    allocatedCentavos: 500_000,
    spentCentavos: 310_000,
  },
  {
    id: 'bud-lifestyle',
    name: 'Lifestyle & Subscriptions',
    bucket: 'Wants',
    allocatedCentavos: 700_000,
    spentCentavos: 590_000,
  },
  {
    id: 'bud-emergency',
    name: 'Emergency Fund & Savings',
    bucket: 'Savings',
    allocatedCentavos: 1_500_000,
    spentCentavos: 1_500_000,
  },
];

export const INITIAL_CASHFLOW: CashflowEntry[] = [
  {
    id: 'tx-1',
    date: '2026-11-15',
    description: 'Semi-Monthly Salary (Net)',
    category: 'Salary',
    type: 'inflow',
    amountCentavos: 2_953_750,
  },
  {
    id: 'tx-2',
    date: '2026-11-16',
    description: 'Condo Rent & Association Dues',
    category: 'Housing & Utilities',
    type: 'outflow',
    amountCentavos: 1_350_000,
  },
  {
    id: 'tx-3',
    date: '2026-11-17',
    description: 'Meralco Electricity Bill',
    category: 'Housing & Utilities',
    type: 'outflow',
    amountCentavos: 270_000,
  },
  {
    id: 'tx-4',
    date: '2026-11-18',
    description: 'Weekly Groceries',
    category: 'Groceries & Dining',
    type: 'outflow',
    amountCentavos: 415_000,
  },
  {
    id: 'tx-5',
    date: '2026-11-18',
    description: 'Emergency Fund Transfer',
    category: 'Emergency Fund & Savings',
    type: 'outflow',
    amountCentavos: 750_000,
  },
  {
    id: 'tx-6',
    date: '2026-11-19',
    description: 'Freelance UI Consultation',
    category: 'Side Income',
    type: 'inflow',
    amountCentavos: 650_000,
  },
];

export const INITIAL_RECURRING_BILLS: RecurringBill[] = [
  {
    id: 'bill-1',
    name: 'Fiber Internet',
    dueDay: 22,
    amountCentavos: 169_900,
    category: 'Housing & Utilities',
    autoPay: true,
  },
  {
    id: 'bill-2',
    name: 'Mobile Postpaid Plan',
    dueDay: 25,
    amountCentavos: 99_900,
    category: 'Lifestyle & Subscriptions',
    autoPay: false,
  },
  {
    id: 'bill-3',
    name: 'Health Insurance',
    dueDay: 28,
    amountCentavos: 250_000,
    category: 'Needs',
    autoPay: true,
  },
];
