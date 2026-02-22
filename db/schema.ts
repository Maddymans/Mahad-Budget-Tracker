import { int, real, text, sqliteTable } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';

export const categories = sqliteTable('categories', {
  id: int('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  icon: text('icon').notNull().default('💰'),
  type: text('type', { enum: ['income', 'expense', 'both'] }).notNull().default('expense'),
  isDefault: int('is_default', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

export const transactions = sqliteTable('transactions', {
  id: int('id').primaryKey({ autoIncrement: true }),
  amount: real('amount').notNull(),
  type: text('type', { enum: ['income', 'expense'] }).notNull(),
  categoryId: int('category_id').notNull().references(() => categories.id),
  note: text('note'),
  date: text('date').notNull(),
  isRecurringInstance: int('is_recurring_instance', { mode: 'boolean' }).notNull().default(false),
  recurringId: int('recurring_id'),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

export const budgetLimits = sqliteTable('budget_limits', {
  id: int('id').primaryKey({ autoIncrement: true }),
  categoryId: int('category_id').notNull().references(() => categories.id),
  month: text('month').notNull(),
  limitAmount: real('limit_amount').notNull(),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

export const recurringEntries = sqliteTable('recurring_entries', {
  id: int('id').primaryKey({ autoIncrement: true }),
  amount: real('amount').notNull(),
  type: text('type', { enum: ['income', 'expense'] }).notNull(),
  categoryId: int('category_id').notNull().references(() => categories.id),
  note: text('note'),
  frequency: text('frequency', { enum: ['weekly', 'biweekly', 'monthly', 'annual'] }).notNull(),
  startDate: text('start_date').notNull(),
  nextDueDate: text('next_due_date').notNull(),
  isActive: int('is_active', { mode: 'boolean' }).notNull().default(true),
  createdAt: text('created_at').notNull().default(sql`(datetime('now'))`),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
});

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Transaction = typeof transactions.$inferSelect;
export type NewTransaction = typeof transactions.$inferInsert;
export type BudgetLimit = typeof budgetLimits.$inferSelect;
export type NewBudgetLimit = typeof budgetLimits.$inferInsert;
export type RecurringEntry = typeof recurringEntries.$inferSelect;
export type NewRecurringEntry = typeof recurringEntries.$inferInsert;
export type Setting = typeof settings.$inferSelect;
