export type CashflowType = 'inflow' | 'outflow';

export interface SalaryDeductions {
  taxCentavos: number;
  sssCentavos: number;
  philHealthCentavos: number;
  pagIbigCentavos: number;
}

export interface Paycheck {
  id: string;
  payDate: string;
  periodLabel: string;
  grossCentavos: number;
  deductions: SalaryDeductions;
  netCentavos: number;
  isForecast?: boolean;
}

export interface BudgetCategory {
  id: string;
  name: string;
  bucket: 'Needs' | 'Wants' | 'Savings';
  allocatedCentavos: number;
  spentCentavos: number;
}

export interface CashflowEntry {
  id: string;
  date: string;
  description: string;
  category: string;
  type: CashflowType;
  amountCentavos: number;
}

export interface RecurringBill {
  id: string;
  name: string;
  dueDay: number;
  amountCentavos: number;
  category: string;
  autoPay: boolean;
}
