import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { transactions, categories } from '@/db/schema';
import { eq, desc, and, gte, lte, like, SQL } from 'drizzle-orm';
import { getMonthRange } from '@/utils/date';

export function useTransactionsByMonth(month: string) {
  const { start, end } = getMonthRange(month);
  return useLiveQuery(
    db
      .select({
        id: transactions.id,
        amount: transactions.amount,
        type: transactions.type,
        categoryId: transactions.categoryId,
        note: transactions.note,
        date: transactions.date,
        isRecurringInstance: transactions.isRecurringInstance,
        recurringId: transactions.recurringId,
        createdAt: transactions.createdAt,
        category: categories,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(gte(transactions.date, start), lte(transactions.date, end)))
      .orderBy(desc(transactions.date))
  );
}

export function useAllTransactions(opts?: {
  search?: string;
  categoryId?: number;
  startDate?: string;
  endDate?: string;
}) {
  const conditions: SQL[] = [];

  if (opts?.startDate) conditions.push(gte(transactions.date, opts.startDate));
  if (opts?.endDate) conditions.push(lte(transactions.date, opts.endDate));
  if (opts?.categoryId) conditions.push(eq(transactions.categoryId, opts.categoryId));
  if (opts?.search) {
    conditions.push(like(transactions.note, `%${opts.search}%`));
  }

  return useLiveQuery(
    db
      .select({
        id: transactions.id,
        amount: transactions.amount,
        type: transactions.type,
        categoryId: transactions.categoryId,
        note: transactions.note,
        date: transactions.date,
        isRecurringInstance: transactions.isRecurringInstance,
        recurringId: transactions.recurringId,
        createdAt: transactions.createdAt,
        category: categories,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(transactions.date))
  );
}

export function useMonthlySummary(month: string) {
  const { data } = useTransactionsByMonth(month);

  let totalIncome = 0;
  let totalExpense = 0;

  for (const tx of data ?? []) {
    if (tx.type === 'income') totalIncome += tx.amount;
    else totalExpense += tx.amount;
  }

  return {
    income: totalIncome,
    expense: totalExpense,
    balance: totalIncome - totalExpense,
  };
}
