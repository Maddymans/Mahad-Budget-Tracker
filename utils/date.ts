import { format, addDays, addWeeks, addMonths, addYears, parseISO } from 'date-fns';

export function today(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function currentMonth(): string {
  return format(new Date(), 'yyyy-MM');
}

export function formatDate(dateStr: string): string {
  return format(parseISO(dateStr), 'MMM d, yyyy');
}

export function formatMonth(monthStr: string): string {
  return format(parseISO(monthStr + '-01'), 'MMMM yyyy');
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function advanceByFrequency(
  dateStr: string,
  frequency: 'weekly' | 'biweekly' | 'monthly' | 'annual'
): string {
  const date = parseISO(dateStr);
  let next: Date;
  switch (frequency) {
    case 'weekly':
      next = addWeeks(date, 1);
      break;
    case 'biweekly':
      next = addWeeks(date, 2);
      break;
    case 'monthly':
      next = addMonths(date, 1);
      break;
    case 'annual':
      next = addYears(date, 1);
      break;
  }
  return format(next, 'yyyy-MM-dd');
}

export function getMonthRange(month: string): { start: string; end: string } {
  const date = parseISO(month + '-01');
  const start = format(date, 'yyyy-MM-01');
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const end = format(date, `yyyy-MM-${String(lastDay).padStart(2, '0')}`);
  return { start, end };
}

export function getLast6Months(): string[] {
  const months: string[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push(format(d, 'yyyy-MM'));
  }
  return months;
}
