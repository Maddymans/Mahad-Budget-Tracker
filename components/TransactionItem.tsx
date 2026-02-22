import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Colors, Spacing, Radius, FontSize } from '@/constants/theme';
import { formatCurrency, formatDate } from '@/utils/date';
import type { Transaction, Category } from '@/db/schema';

interface Props {
  transaction: Transaction & { category: Category | null };
  onPress?: () => void;
}

export function TransactionItem({ transaction, onPress }: Props) {
  const isIncome = transaction.type === 'income';
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.7} style={styles.row}>
      <View style={styles.iconWrap}>
        <Text style={styles.icon}>{transaction.category?.icon ?? '📦'}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.category}>{transaction.category?.name ?? 'Unknown'}</Text>
        {transaction.note ? (
          <Text style={styles.note} numberOfLines={1}>
            {transaction.note}
          </Text>
        ) : null}
        <Text style={styles.date}>{formatDate(transaction.date)}</Text>
      </View>
      <Text style={[styles.amount, { color: isIncome ? Colors.income : Colors.expense }]}>
        {isIncome ? '+' : '-'}
        {formatCurrency(transaction.amount)}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgInput,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 20,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  category: {
    color: Colors.text,
    fontSize: FontSize.md,
    fontWeight: '500',
  },
  note: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
  },
  date: {
    color: Colors.textMuted,
    fontSize: FontSize.xs,
  },
  amount: {
    fontSize: FontSize.md,
    fontWeight: '600',
  },
});
