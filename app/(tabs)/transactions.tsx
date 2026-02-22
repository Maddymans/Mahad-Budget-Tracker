import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  TextInput,
} from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, Radius } from '@/constants/theme';
import { TransactionItem } from '@/components/TransactionItem';
import { Card } from '@/components/Card';
import { useAllTransactions } from '@/hooks/useTransactions';
import { useCategories } from '@/hooks/useCategories';
import { formatCurrency } from '@/utils/date';

const FILTERS = ['All', 'Income', 'Expense'] as const;

export default function TransactionsScreen() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Income' | 'Expense'>('All');
  const [categoryFilter, setCategoryFilter] = useState<number | null>(null);
  const [showCatFilter, setShowCatFilter] = useState(false);

  const { data: allTxs } = useAllTransactions();
  const { data: allCats } = useCategories();

  const filtered = useMemo(() => {
    return (allTxs ?? []).filter((tx) => {
      if (typeFilter !== 'All' && tx.type !== typeFilter.toLowerCase()) return false;
      if (categoryFilter && tx.categoryId !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        const matchNote = (tx.note ?? '').toLowerCase().includes(q);
        const matchCat = (tx.category?.name ?? '').toLowerCase().includes(q);
        if (!matchNote && !matchCat) return false;
      }
      return true;
    });
  }, [allTxs, typeFilter, categoryFilter, search]);

  const totalIncome = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpense = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Transactions</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/transaction/new')}
          activeOpacity={0.8}
        >
          <Text style={styles.addBtnText}>+</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {/* Search */}
        <View style={styles.searchRow}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search by note or category..."
            placeholderTextColor={Colors.textMuted}
            selectionColor={Colors.primary}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')} hitSlop={8}>
              <Text style={styles.clearSearch}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Type filter */}
        <View style={styles.filterRow}>
          {FILTERS.map((f) => (
            <TouchableOpacity
              key={f}
              style={[styles.filterChip, typeFilter === f && styles.filterChipActive]}
              onPress={() => setTypeFilter(f)}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterChipText, typeFilter === f && styles.filterChipTextActive]}>
                {f}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity
            style={[styles.filterChip, categoryFilter !== null && styles.filterChipActive]}
            onPress={() => setShowCatFilter((v) => !v)}
            activeOpacity={0.7}
          >
            <Text style={[styles.filterChipText, categoryFilter !== null && styles.filterChipTextActive]}>
              {categoryFilter ? (allCats ?? []).find((c) => c.id === categoryFilter)?.name ?? 'Category' : 'Category'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Category picker */}
        {showCatFilter && (
          <Card padding={Spacing.sm}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm }}>
              <TouchableOpacity
                style={[styles.catChip, categoryFilter === null && styles.catChipActive]}
                onPress={() => { setCategoryFilter(null); setShowCatFilter(false); }}
              >
                <Text style={[styles.catChipText, categoryFilter === null && styles.catChipTextActive]}>All</Text>
              </TouchableOpacity>
              {(allCats ?? []).map((c) => (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.catChip, categoryFilter === c.id && styles.catChipActive]}
                  onPress={() => { setCategoryFilter(c.id); setShowCatFilter(false); }}
                >
                  <Text style={styles.catIcon}>{c.icon}</Text>
                  <Text style={[styles.catChipText, categoryFilter === c.id && styles.catChipTextActive]}>{c.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Card>
        )}

        {/* Summary strip */}
        <View style={styles.summaryRow}>
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Income</Text>
            <Text style={[styles.summaryAmount, { color: Colors.income }]}>+{formatCurrency(totalIncome)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Expenses</Text>
            <Text style={[styles.summaryAmount, { color: Colors.expense }]}>-{formatCurrency(totalExpense)}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={styles.summaryItem}>
            <Text style={styles.summaryLabel}>Count</Text>
            <Text style={styles.summaryAmount}>{filtered.length}</Text>
          </View>
        </View>

        {/* List */}
        <Card padding={0}>
          {filtered.length === 0 ? (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📭</Text>
              <Text style={styles.emptyText}>No transactions found</Text>
            </View>
          ) : (
            filtered.map((tx, i) => (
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
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: Spacing.md, paddingTop: Spacing.md + 4,
  },
  title: { color: Colors.text, fontSize: FontSize['2xl'], fontWeight: '700' },
  addBtn: {
    width: 40, height: 40, borderRadius: Radius.full, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  addBtnText: { color: '#fff', fontSize: 24, lineHeight: 28, fontWeight: '600' },
  scroll: { flex: 1 },
  content: { padding: Spacing.md, gap: Spacing.sm, paddingBottom: Spacing.xl },
  searchRow: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm,
    backgroundColor: Colors.bgInput, borderRadius: Radius.md, paddingHorizontal: Spacing.sm,
    borderWidth: 1, borderColor: Colors.border,
  },
  searchIcon: { fontSize: 16 },
  searchInput: { flex: 1, color: Colors.text, fontSize: FontSize.md, paddingVertical: 11 },
  clearSearch: { color: Colors.textMuted, fontSize: 14, paddingHorizontal: 4 },
  filterRow: { flexDirection: 'row', gap: Spacing.sm, flexWrap: 'wrap' },
  filterChip: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.full, backgroundColor: Colors.bgCard,
    borderWidth: 1, borderColor: Colors.border,
  },
  filterChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  filterChipText: { color: Colors.textSecondary, fontSize: FontSize.sm, fontWeight: '500' },
  filterChipTextActive: { color: '#fff' },
  catChip: {
    flexDirection: 'row', alignItems: 'center', gap: 4,
    paddingHorizontal: Spacing.sm, paddingVertical: Spacing.xs,
    borderRadius: Radius.full, backgroundColor: Colors.bgInput,
    borderWidth: 1, borderColor: Colors.border,
  },
  catChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  catIcon: { fontSize: 14 },
  catChipText: { color: Colors.textSecondary, fontSize: FontSize.sm },
  catChipTextActive: { color: '#fff' },
  summaryRow: {
    flexDirection: 'row', backgroundColor: Colors.bgCard, borderRadius: Radius.md,
    borderWidth: 1, borderColor: Colors.border, padding: Spacing.sm,
  },
  summaryItem: { flex: 1, alignItems: 'center', gap: 2 },
  summaryDivider: { width: 1, backgroundColor: Colors.border },
  summaryLabel: { color: Colors.textMuted, fontSize: FontSize.xs },
  summaryAmount: { color: Colors.text, fontSize: FontSize.sm, fontWeight: '600' },
  empty: { padding: Spacing.xl, alignItems: 'center', gap: Spacing.sm },
  emptyIcon: { fontSize: 32 },
  emptyText: { color: Colors.textMuted, fontSize: FontSize.sm },
  separator: { height: 1, backgroundColor: Colors.divider, marginHorizontal: Spacing.md },
});
