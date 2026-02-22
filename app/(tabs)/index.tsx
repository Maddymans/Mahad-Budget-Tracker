import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
} from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, Radius } from '@/constants/theme';
import { Card } from '@/components/Card';
import { TransactionItem } from '@/components/TransactionItem';
import { useMonthlySummary, useTransactionsByMonth } from '@/hooks/useTransactions';
import { formatCurrency, formatMonth, currentMonth } from '@/utils/date';

export default function DashboardScreen() {
  const month = currentMonth();
  const summary = useMonthlySummary(month);
  const { data: recentTxs } = useTransactionsByMonth(month);

  const recent = (recentTxs ?? []).slice(0, 5);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Budget Tracker</Text>
            <Text style={styles.month}>{formatMonth(month)}</Text>
          </View>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => router.push('/recurring')}
              activeOpacity={0.7}
            >
              <Text style={styles.iconBtnText}>🔄</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.iconBtn}
              onPress={() => router.push('/settings')}
              activeOpacity={0.7}
            >
              <Text style={styles.iconBtnText}>⚙️</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Balance Card */}
        <Card style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Net Balance</Text>
          <Text
            style={[
              styles.balanceAmount,
              { color: summary.balance >= 0 ? Colors.income : Colors.expense },
            ]}
          >
            {formatCurrency(summary.balance)}
          </Text>
          <View style={styles.balanceRow}>
            <View style={styles.balanceCol}>
              <Text style={styles.balanceSubLabel}>Income</Text>
              <Text style={[styles.balanceSub, { color: Colors.income }]}>
                +{formatCurrency(summary.income)}
              </Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.balanceCol}>
              <Text style={styles.balanceSubLabel}>Expenses</Text>
              <Text style={[styles.balanceSub, { color: Colors.expense }]}>
                -{formatCurrency(summary.expense)}
              </Text>
            </View>
          </View>
        </Card>

        {/* Quick Add */}
        <View style={styles.quickAddRow}>
          <TouchableOpacity
            style={[styles.quickBtn, { backgroundColor: Colors.expense }]}
            onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'expense' } })}
            activeOpacity={0.8}
          >
            <Text style={styles.quickBtnIcon}>−</Text>
            <Text style={styles.quickBtnLabel}>Add Expense</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.quickBtn, { backgroundColor: Colors.income }]}
            onPress={() => router.push({ pathname: '/transaction/new', params: { type: 'income' } })}
            activeOpacity={0.8}
          >
            <Text style={styles.quickBtnIcon}>+</Text>
            <Text style={styles.quickBtnLabel}>Add Income</Text>
          </TouchableOpacity>
        </View>

        {/* Recent Transactions */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent</Text>
            <TouchableOpacity onPress={() => router.push('/transactions')} activeOpacity={0.7}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>
          <Card padding={0}>
            {recent.length === 0 ? (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>📭</Text>
                <Text style={styles.emptyText}>No transactions this month</Text>
              </View>
            ) : (
              recent.map((tx, i) => (
                <View key={tx.id}>
                  {i > 0 && <View style={styles.separator} />}
                  <TransactionItem
                    transaction={{ ...tx, category: tx.category ?? null }}
                    onPress={() => router.push(`/transaction/${tx.id}`)}
                  />
                </View>
              ))
            )}
          </Card>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flex: 1 },
  content: { padding: Spacing.md, paddingBottom: Spacing.xl, gap: Spacing.md },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Spacing.sm,
  },
  greeting: { color: Colors.text, fontSize: FontSize['2xl'], fontWeight: '700' },
  month: { color: Colors.textSecondary, fontSize: FontSize.sm, marginTop: 2 },
  headerActions: { flexDirection: 'row', gap: Spacing.sm },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  iconBtnText: { fontSize: 18 },
  balanceCard: { alignItems: 'center', gap: Spacing.sm },
  balanceLabel: { color: Colors.textSecondary, fontSize: FontSize.sm },
  balanceAmount: { fontSize: FontSize['3xl'], fontWeight: '700' },
  balanceRow: {
    flexDirection: 'row',
    width: '100%',
    marginTop: Spacing.xs,
    paddingTop: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  balanceCol: { flex: 1, alignItems: 'center', gap: 4 },
  balanceSubLabel: { color: Colors.textMuted, fontSize: FontSize.xs },
  balanceSub: { fontSize: FontSize.md, fontWeight: '600' },
  divider: { width: 1, backgroundColor: Colors.border },
  quickAddRow: { flexDirection: 'row', gap: Spacing.sm },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    padding: Spacing.md,
    borderRadius: Radius.md,
    minHeight: 52,
  },
  quickBtnIcon: { color: '#fff', fontSize: FontSize.xl, fontWeight: '700' },
  quickBtnLabel: { color: '#fff', fontSize: FontSize.md, fontWeight: '600' },
  section: { gap: Spacing.sm },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: { color: Colors.text, fontSize: FontSize.lg, fontWeight: '600' },
  seeAll: { color: Colors.primary, fontSize: FontSize.sm, fontWeight: '500' },
  empty: { padding: Spacing.xl, alignItems: 'center', gap: Spacing.sm },
  emptyIcon: { fontSize: 32 },
  emptyText: { color: Colors.textMuted, fontSize: FontSize.sm },
  separator: { height: 1, backgroundColor: Colors.divider, marginHorizontal: Spacing.md },
});
