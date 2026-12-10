export type SalaryScheduleType = '15th_cutoff' | 'monthly';
export type BudgetModeType = 'needs_wants_savings' | 'custom';

export interface AuthUser {
  id: string;
  username: string;
  displayName: string;
  photoUrl?: string | null;
  emailVerified: boolean;
}

export interface CutoffBudgetPreference {
  needsPercent: number;
  wantsPercent: number;
  savingsPercent: number;
}

export interface UserSettings {
  userId: string;
  hasCompletedOnboarding: boolean;
  salarySchedule: SalaryScheduleType;
  expectedNetPerCutoffCentavos: number;
  activeCutoff: 'first_half' | 'second_half';
  budgetMode: BudgetModeType;
  budgetPreference: CutoffBudgetPreference;
}

export function createDefaultUserSettings(userId: string): UserSettings {
  return {
    userId,
    hasCompletedOnboarding: false,
    salarySchedule: '15th_cutoff',
    expectedNetPerCutoffCentavos: 2_953_750, // ₱29,537.50
    activeCutoff: 'second_half',
    budgetMode: 'needs_wants_savings',
    budgetPreference: {
      needsPercent: 50,
      wantsPercent: 30,
      savingsPercent: 20,
    },
  };
}
