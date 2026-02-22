import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { budgetLimits, categories, transactions } from '@/db/schema';
import { eq, and, gte, lte, sum } from 'drizzle-orm';
import { getMonthRange } from '@/utils/date';

export function useBudgetWithSpending(month: string) {
  const { start, end } = getMonthRange(month);

  const { data: limits } = useLiveQuery(
    db
      .select({
        id: budgetLimits.id,
        categoryId: budgetLimits.categoryId,
        month: budgetLimits.month,
        limitAmount: budgetLimits.limitAmount,
        category: categories,
      })
      .from(budgetLimits)
      .leftJoin(categories, eq(budgetLimits.categoryId, categories.id))
      .where(eq(budgetLimits.month, month))
  );

  const { data: spending } = useLiveQuery(
    db
      .select({
        categoryId: transactions.categoryId,
        total: sum(transactions.amount),
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.type, 'expense'),
          gte(transactions.date, start),
          lte(transactions.date, end)
        )
      )
      .groupBy(transactions.categoryId)
  );

  const spendingMap = Object.fromEntries(
    (spending ?? []).map((s) => [s.categoryId, parseFloat(String(s.total ?? 0))])
  );

  return (limits ?? []).map((limit) => ({
    ...limit,
    spent: spendingMap[limit.categoryId] ?? 0,
    percentage: Math.min(
      ((spendingMap[limit.categoryId] ?? 0) / limit.limitAmount) * 100,
      100
    ),
  }));
}
