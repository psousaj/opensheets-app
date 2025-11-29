import { fetchDashboardAccounts } from "./accounts";
import { fetchDashboardBoletos } from "./boletos";
import { fetchExpensesByCategory } from "./categories/expenses-by-category";
import { fetchIncomeByCategory } from "./categories/income-by-category";
import { fetchInstallmentExpenses } from "./expenses/installment-expenses";
import { fetchRecurringExpenses } from "./expenses/recurring-expenses";
import { fetchTopExpenses } from "./expenses/top-expenses";
import { fetchIncomeExpenseBalance } from "./income-expense-balance";
import { fetchDashboardInvoices } from "./invoices";
import { fetchDashboardCardMetrics } from "./metrics";
import { fetchDashboardNotifications } from "./notifications";
import { fetchPaymentConditions } from "./payments/payment-conditions";
import { fetchPaymentMethods } from "./payments/payment-methods";
import { fetchPaymentStatus } from "./payments/payment-status";
import { fetchPurchasesByCategory } from "./purchases-by-category";
import { fetchRecentTransactions } from "./recent-transactions";
import { fetchTopEstablishments } from "./top-establishments";

export async function fetchDashboardData(
  userId: string,
  period: string,
  userGroupIds?: string[]
) {
  const [
    metrics,
    accountsSnapshot,
    invoicesSnapshot,
    boletosSnapshot,
    notificationsSnapshot,
    paymentStatusData,
    incomeExpenseBalanceData,
    recentTransactionsData,
    paymentConditionsData,
    paymentMethodsData,
    recurringExpensesData,
    installmentExpensesData,
    topEstablishmentsData,
    topExpensesAll,
    topExpensesCardOnly,
    purchasesByCategoryData,
    incomeByCategoryData,
    expensesByCategoryData,
  ] = await Promise.all([
    fetchDashboardCardMetrics(userId, period, userGroupIds),
    fetchDashboardAccounts(userId),
    fetchDashboardInvoices(userId, period, userGroupIds),
    fetchDashboardBoletos(userId, period, userGroupIds),
    fetchDashboardNotifications(userId, period, userGroupIds),
    fetchPaymentStatus(userId, period, userGroupIds),
    fetchIncomeExpenseBalance(userId, period, userGroupIds),
    fetchRecentTransactions(userId, period, userGroupIds),
    fetchPaymentConditions(userId, period, userGroupIds),
    fetchPaymentMethods(userId, period, userGroupIds),
    fetchRecurringExpenses(userId, period, userGroupIds),
    fetchInstallmentExpenses(userId, period, userGroupIds),
    fetchTopEstablishments(userId, period, userGroupIds),
    fetchTopExpenses(userId, period, false, userGroupIds),
    fetchTopExpenses(userId, period, true, userGroupIds),
    fetchPurchasesByCategory(userId, period, userGroupIds),
    fetchIncomeByCategory(userId, period, userGroupIds),
    fetchExpensesByCategory(userId, period, userGroupIds),
  ]);

  return {
    metrics,
    accountsSnapshot,
    invoicesSnapshot,
    boletosSnapshot,
    notificationsSnapshot,
    paymentStatusData,
    incomeExpenseBalanceData,
    recentTransactionsData,
    paymentConditionsData,
    paymentMethodsData,
    recurringExpensesData,
    installmentExpensesData,
    topEstablishmentsData,
    topExpensesAll,
    topExpensesCardOnly,
    purchasesByCategoryData,
    incomeByCategoryData,
    expensesByCategoryData,
  };
}

export type DashboardData = Awaited<ReturnType<typeof fetchDashboardData>>;
