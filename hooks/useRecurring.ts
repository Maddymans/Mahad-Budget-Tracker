import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { recurringEntries, categories } from '@/db/schema';
import { eq } from 'drizzle-orm';

export function useRecurringEntries() {
  return useLiveQuery(
    db
      .select({
        id: recurringEntries.id,
        amount: recurringEntries.amount,
        type: recurringEntries.type,
        categoryId: recurringEntries.categoryId,
        note: recurringEntries.note,
        frequency: recurringEntries.frequency,
        startDate: recurringEntries.startDate,
        nextDueDate: recurringEntries.nextDueDate,
        isActive: recurringEntries.isActive,
        createdAt: recurringEntries.createdAt,
        category: categories,
      })
      .from(recurringEntries)
      .leftJoin(categories, eq(recurringEntries.categoryId, categories.id))
      .orderBy(recurringEntries.nextDueDate)
  );
}
