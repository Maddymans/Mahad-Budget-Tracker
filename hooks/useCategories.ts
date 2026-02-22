import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db } from '@/db/client';
import { categories } from '@/db/schema';
import { eq } from 'drizzle-orm';

export function useCategories(type?: 'income' | 'expense') {
  return useLiveQuery(
    db
      .select()
      .from(categories)
      .where(type ? eq(categories.type, type) : undefined)
      .orderBy(categories.name)
  );
}
