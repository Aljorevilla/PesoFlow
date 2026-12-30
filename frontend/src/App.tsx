import { useState } from 'react';
import { LoginPage } from '@/components/auth/LoginPage';
import { VerifyEmailPage } from '@/components/auth/VerifyEmailPage';
import { BillsSection } from '@/components/bills/BillsSection';
import { CutoffBudgetsSection } from '@/components/budgets/CutoffBudgetsSection';
import { OverviewSection } from '@/components/dashboard/OverviewSection';
import { AppShell, type NavSection } from '@/components/layout/AppShell';
import { SalarySection } from '@/components/salary/SalarySection';
import { useAuth } from '@/context/AuthContext';
import { useBills } from '@/hooks/useBills';
import { useBudgets } from '@/hooks/useBudgets';
import { usePaychecks } from '@/hooks/usePaychecks';

export function App() {
  const { user, loading } = useAuth();
  const verifiedUserId = user?.emailVerified ? user.id : undefined;
  const budgets = useBudgets(verifiedUserId);
  const { paychecks, savePaycheck, updatePaycheck, deletePaycheck } =
    usePaychecks(verifiedUserId);
  const { bills, saveBill, deleteBill, setBillStatus } = useBills(verifiedUserId);
  const [activeSection, setActiveSection] = useState<NavSection>('overview');

  if (loading) {
    return (
      <div className="min-h-screen bg-muted/40 flex items-center justify-center text-sm text-muted-foreground">
        Loading PesoFlow...
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  if (!user.emailVerified) {
    return <VerifyEmailPage />;
  }

  return (
    <AppShell activeSection={activeSection} onSelectSection={setActiveSection}>
      {activeSection === 'overview' && (
        <OverviewSection
          paychecks={paychecks}
          bills={bills}
          semiMonthlyData={budgets.data}
          onSetExpenseStatus={budgets.setExpenseStatus}
          onSetBillStatus={setBillStatus}
        />
      )}

      {activeSection === 'salary' && (
        <SalarySection
          paychecks={paychecks}
          onSavePaycheck={savePaycheck}
          onUpdatePaycheck={updatePaycheck}
          onDeletePaycheck={deletePaycheck}
        />
      )}

      {activeSection === 'budgets' && (
        <CutoffBudgetsSection
          data={budgets.data}
          paychecks={paychecks}
          bills={bills}
          onAddCategory={budgets.addCategory}
          onUpdateCategory={budgets.updateCategory}
          onDeleteCategory={budgets.deleteCategory}
          onAddExpense={budgets.addExpense}
          onUpdateExpense={budgets.updateExpense}
          onDeleteExpense={budgets.deleteExpense}
          onAddIncome={budgets.addIncome}
          onUpdateIncome={budgets.updateIncome}
          onDeleteIncome={budgets.deleteIncome}
          onCleanupUnlinked={budgets.cleanupUnlinkedExpenses}
          onSetExpenseStatus={budgets.setExpenseStatus}
          onSetBillStatus={setBillStatus}
          onMarkPaycheckReceived={(id) => updatePaycheck(id, { isForecast: false })}
          onUpdatePaycheck={updatePaycheck}
        />
      )}

      {activeSection === 'bills' && (
        <BillsSection
          bills={bills}
          paychecks={paychecks}
          semiMonthlyData={budgets.data}
          onSaveBill={saveBill}
          onDeleteBill={deleteBill}
          onDeleteBudgetExpense={budgets.deleteExpense}
          onSetBillStatus={setBillStatus}
        />
      )}
    </AppShell>
  );
}

export default App;
