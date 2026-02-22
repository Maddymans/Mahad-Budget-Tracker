import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { db } from '@/db/client';
import { transactions, categories } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { format } from 'date-fns';

export async function exportTransactionsCSV(): Promise<void> {
  const rows = await db
    .select({
      id: transactions.id,
      date: transactions.date,
      type: transactions.type,
      amount: transactions.amount,
      category: categories.name,
      note: transactions.note,
      isRecurring: transactions.isRecurringInstance,
    })
    .from(transactions)
    .leftJoin(categories, eq(transactions.categoryId, categories.id))
    .orderBy(transactions.date);

  const header = ['ID', 'Date', 'Type', 'Amount', 'Category', 'Note', 'Recurring'];
  const csvLines = [
    header.join(','),
    ...rows.map((r) =>
      [
        r.id,
        r.date,
        r.type,
        r.amount.toFixed(2),
        `"${(r.category ?? '').replace(/"/g, '""')}"`,
        `"${(r.note ?? '').replace(/"/g, '""')}"`,
        r.isRecurring ? 'Yes' : 'No',
      ].join(',')
    ),
  ];

  const csvContent = csvLines.join('\n');
  const fileName = `transactions_${format(new Date(), 'yyyyMMdd_HHmm')}.csv`;
  const fileUri = FileSystem.documentDirectory + fileName;

  await FileSystem.writeAsStringAsync(fileUri, csvContent, {
    encoding: FileSystem.EncodingType.UTF8,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(fileUri, {
      mimeType: 'text/csv',
      dialogTitle: 'Export Transactions',
    });
  }
}
