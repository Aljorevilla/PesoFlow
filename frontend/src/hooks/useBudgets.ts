import { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/lib/firebase';
import type {
  CustomExpenseItem,
  CustomIncomeItem,
  ExpenseCategoryItem,
  SemiMonthlyBudgetData,
} from '@/types/budgeting';
import type { PaymentStatus } from '@/types/status';

const STORAGE_PREFIX = 'pesoflow_semimonthly_';

const PRESET_CATEGORIES: ExpenseCategoryItem[] = [
  { id: 'cat-savings', name: 'Savings' },
  { id: 'cat-needs', name: 'Needs' },
  { id: 'cat-wants', name: 'Wants' },
];

function ensurePresetCategories(
  categories: ExpenseCategoryItem[],
): ExpenseCategoryItem[] {
  const existingNames = new Set(categories.map((c) => c.name.trim().toLowerCase()));
  const missing = PRESET_CATEGORIES.filter(
    (preset) => !existingNames.has(preset.name.toLowerCase()),
  );
  return missing.length > 0 ? [...categories, ...missing] : categories;
}

const DEFAULT_DATA: SemiMonthlyBudgetData = {
  semiMonthlyIncomeCentavos: 2_953_750, // ₱29,537.50
  categories: PRESET_CATEGORIES,
  expenses: [
    {
      id: 'exp-house-bills',
      name: 'House Bills',
      categoryId: 'cat-needs',
      amountCentavos: 850_000,
      cutoff: 'both',
    },
    {
      id: 'exp-tuition',
      name: 'Tuition Fee',
      categoryId: 'cat-needs',
      amountCentavos: 500_000,
      cutoff: 'first_half',
    },
    {
      id: 'exp-allowance',
      name: 'Allowance',
      categoryId: 'cat-wants',
      amountCentavos: 300_000,
      cutoff: 'both',
    },
  ],
};

function loadLocalData(userId: string): SemiMonthlyBudgetData {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userId}`);
    if (raw) {
      return JSON.parse(raw) as SemiMonthlyBudgetData;
    }
  } catch {
    // fallback to default
  }
  return DEFAULT_DATA;
}

export function useBudgets(userId: string | undefined) {
  const [data, setData] = useState<SemiMonthlyBudgetData>(() =>
    userId && !isFirebaseConfigured ? loadLocalData(userId) : DEFAULT_DATA,
  );

  useEffect(() => {
    if (!userId) return;

    if (isFirebaseConfigured && db) {
      const ref = doc(db, 'users', userId, 'budgeting', 'semiMonthly');
      const unsubscribe = onSnapshot(ref, (snap) => {
        if (snap.exists()) {
          const loaded = snap.data() as SemiMonthlyBudgetData;
          setData({
            ...loaded,
            categories: ensurePresetCategories(loaded.categories ?? []),
          });
        } else {
          void setDoc(ref, DEFAULT_DATA);
          setData(DEFAULT_DATA);
        }
      });
      return () => unsubscribe();
    }

    setData(loadLocalData(userId));
  }, [userId]);

  const persist = (updater: (prev: SemiMonthlyBudgetData) => SemiMonthlyBudgetData) => {
    setData((prev) => {
      const next = updater(prev);
      if (userId) {
        if (isFirebaseConfigured && db) {
          void setDoc(doc(db, 'users', userId, 'budgeting', 'semiMonthly'), next);
        } else {
          localStorage.setItem(`${STORAGE_PREFIX}${userId}`, JSON.stringify(next));
        }
      }
      return next;
    });
  };

  const setSemiMonthlyIncome = (amountCentavos: number) => {
    persist((prev) => ({
      ...prev,
      semiMonthlyIncomeCentavos: Math.max(0, amountCentavos),
    }));
  };

  const addCategory = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const newCat: ExpenseCategoryItem = {
      id: `cat-${Date.now()}`,
      name: trimmed,
    };
    persist((prev) => ({
      ...prev,
      categories: [...prev.categories, newCat],
    }));
  };

  const updateCategory = (id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    persist((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, name: trimmed } : c)),
    }));
  };

  const deleteCategory = (id: string) => {
    persist((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== id),
      expenses: prev.expenses.map((e) =>
        e.categoryId === id ? { ...e, categoryId: '' } : e,
      ),
    }));
  };

  const addExpense = (expense: Omit<CustomExpenseItem, 'id'>) => {
    const newExp: CustomExpenseItem = {
      ...expense,
      id: `exp-${Date.now()}`,
    };
    persist((prev) => ({
      ...prev,
      expenses: [newExp, ...prev.expenses],
    }));
  };

  const updateExpense = (id: string, partial: Partial<Omit<CustomExpenseItem, 'id'>>) => {
    persist((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => (e.id === id ? { ...e, ...partial } : e)),
    }));
  };

  const deleteExpense = (id: string) => {
    persist((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  };

  const addIncome = (income: Omit<CustomIncomeItem, 'id'>) => {
    const newInc: CustomIncomeItem = {
      ...income,
      id: `inc-${Date.now()}`,
    };
    persist((prev) => ({
      ...prev,
      incomes: [newInc, ...(prev.incomes ?? [])],
    }));
  };

  const updateIncome = (id: string, partial: Partial<Omit<CustomIncomeItem, 'id'>>) => {
    persist((prev) => ({
      ...prev,
      incomes: (prev.incomes ?? []).map((i) => (i.id === id ? { ...i, ...partial } : i)),
    }));
  };

  const deleteIncome = (id: string) => {
    persist((prev) => ({
      ...prev,
      incomes: (prev.incomes ?? []).filter((i) => i.id !== id),
    }));
  };

  const cleanupUnlinkedExpenses = () => {
    persist((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => Boolean(e.paycheckId) || Boolean(e.isRecurring)),
    }));
  };

  const setExpenseStatus = (
    expenseId: string,
    status: PaymentStatus,
    periodKey: string,
  ) => {
    persist((prev) => ({
      ...prev,
      expenses: prev.expenses.map((e) => {
        if (e.id !== expenseId) return e;
        if (e.isRecurring) {
          return {
            ...e,
            statusByPeriod: {
              ...(e.statusByPeriod ?? {}),
              [periodKey]: status,
            },
          };
        }
        return { ...e, status };
      }),
    }));
  };

  return {
    data,
    setSemiMonthlyIncome,
    addCategory,
    updateCategory,
    deleteCategory,
    addExpense,
    updateExpense,
    deleteExpense,
    addIncome,
    updateIncome,
    deleteIncome,
    cleanupUnlinkedExpenses,
    setExpenseStatus,
  };
}
