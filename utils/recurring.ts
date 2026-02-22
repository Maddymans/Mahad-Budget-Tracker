import { db } from '@/db/client';
import { recurringEntries, transactions } from '@/db/schema';
import { lte, eq, and } from 'drizzle-orm';
import { today, advanceByFrequency } from './date';

export async function applyDueRecurringEntries(): Promise<void> {
  const todayStr = today();

  const due = await db.query.recurringEntries.findMany({
    where: and(
      eq(recurringEntries.isActive, true),
      lte(recurringEntries.nextDueDate, todayStr)
    ),
  });

  for (const entry of due) {
    let currentDue = entry.nextDueDate;

    while (currentDue <= todayStr) {
      await db.insert(transactions).values({
        amount: entry.amount,
        type: entry.type,
        categoryId: entry.categoryId,
        note: entry.note,
        date: currentDue,
        isRecurringInstance: true,
        recurringId: entry.id,
      });

      currentDue = advanceByFrequency(currentDue, entry.frequency);
    }

    await db
      .update(recurringEntries)
      .set({ nextDueDate: currentDue })
      .where(eq(recurringEntries.id, entry.id));
  }
}
