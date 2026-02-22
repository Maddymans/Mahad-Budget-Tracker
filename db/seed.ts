import { db } from './client';
import { categories, settings } from './schema';

const DEFAULT_CATEGORIES = [
  { name: 'Salary', icon: '💼', type: 'income' as const, isDefault: true },
  { name: 'Freelance', icon: '💻', type: 'income' as const, isDefault: true },
  { name: 'Other Income', icon: '💰', type: 'income' as const, isDefault: true },
  { name: 'Housing', icon: '🏠', type: 'expense' as const, isDefault: true },
  { name: 'Food', icon: '🍔', type: 'expense' as const, isDefault: true },
  { name: 'Transport', icon: '🚗', type: 'expense' as const, isDefault: true },
  { name: 'Utilities', icon: '⚡', type: 'expense' as const, isDefault: true },
  { name: 'Health', icon: '🏥', type: 'expense' as const, isDefault: true },
  { name: 'Entertainment', icon: '🎬', type: 'expense' as const, isDefault: true },
  { name: 'Shopping', icon: '🛍️', type: 'expense' as const, isDefault: true },
  { name: 'Personal', icon: '👤', type: 'expense' as const, isDefault: true },
  { name: 'Other', icon: '📦', type: 'expense' as const, isDefault: true },
];

export async function seedDatabase() {
  const existingSetting = await db.query.settings.findFirst({
    where: (s, { eq }) => eq(s.key, 'seeded'),
  });

  if (existingSetting?.value === 'true') return;

  await db.insert(categories).values(DEFAULT_CATEGORIES);
  await db.insert(settings).values({ key: 'seeded', value: 'true' });
}
