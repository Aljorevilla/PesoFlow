import type { PaymentStatus } from '@/types/status';

export interface BillItem {
  id: string;
  name: string;
  amountCentavos: number;
  dueDate: string; // YYYY-MM-DD (also serves as Start Date for recurring bills)
  isRecurring: boolean;
  endDate?: string; // YYYY-MM-DD (optional end date for recurring bills)
  status?: PaymentStatus;
  statusByPeriod?: Record<string, PaymentStatus>;
  isPaid?: boolean;
}
