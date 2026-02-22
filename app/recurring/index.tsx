import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, Radius } from '@/constants/theme';
import { Card } from '@/components/Card';
import { useRecurringEntries } from '@/hooks/useRecurring';
import { db } from '@/db/client';
import { recurringEntries } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { formatCurrency, formatDate } from '@/utils/date';

const FREQ_LABELS: Record<string, string> = {
  weekly: 'Weekly',
  biweekly: 'Every 2 Weeks',
  monthly: 'Monthly',
  annual: 'Annual',
};

export default function RecurringScreen() {
  const { data: entries } = useRecurringEntries();

  async function toggleActive(id: number, current: boolean) {
    await db
      .update(recurringEntries)
      .set({ isActive: !current })
      .where(eq(recurringEntries.id, id));
  }

  function confirmDelete(id: number) {
    Alert.alert('Delete Recurring Entry', 'This will not delete past transactions.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => db.delete(recurringEntries).where(eq(recurringEntries.id, id)),
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={16}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Recurring</Text>
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => router.push('/recurring/new')}
          activeOpacity={0.8}
        >
          <Text style={styles.addBtnText}>+</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {(entries ?? []).length === 0 ? (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🔄</Text>
            <Text style={styles.emptyTitle}>No recurring entries</Text>
            <Text style={styles.emptyText}>Add fixed income or expenses that repeat automatically</Text>
            <TouchableOpacity
              style={styles.emptyBtn}
              onPress={() => router.push('/recurring/new')}
              activeOpacity={0.8}
            >
              <Text style={styles.emptyBtnText}>Add First Entry</Text>
            </TouchableOpacity>
          </View>
        ) : (
          (entries ?? []).map((entry) => (
            <Card key={entry.id} style={[styles.card, !entry.isActive && styles.cardInactive]}>
              <View style={styles.cardTop}>
                <Text style={styles.catIcon}>{entry.category?.icon ?? '📦'}</Text>
                <View style={styles.cardInfo}>
                  <View style={styles.cardTitleRow}>
                    <Text style={styles.catName}>{entry.category?.name ?? 'Unknown'}</Text>
                    <Text
                      style={[
                        styles.amount,
                        { color: entry.type === 'income' ? Colors.income : Colors.expense },
                      ]}
                    >
                      {entry.type === 'income' ? '+' : '-'}
                      {formatCurrency(entry.amount)}
                    </Text>
                  </View>
                  {entry.note ? <Text style={styles.note} numberOfLines={1}>{entry.note}</Text> : null}
                  <View style={styles.metaRow}>
                    <View style={styles.freqBadge}>
                      <Text style={styles.freqText}>{FREQ_LABELS[entry.frequency]}</Text>
                    </View>
                    <Text style={styles.nextDue}>Next: {formatDate(entry.nextDueDate)}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity
                  style={[styles.actionBtn, entry.isActive ? styles.pauseBtn : styles.resumeBtn]}
                  onPress={() => toggleActive(entry.id, entry.isActive)}
                >
                  <Text style={[styles.actionBtnText, entry.isActive ? styles.pauseText : styles.resumeText]}>
                    {entry.isActive ? 'Pause' : 'Resume'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionBtn}
                  onPress={() => router.push(`/recurring/${entry.id}`)}
                >
                  <Text style={styles.actionBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => confirmDelete(entry.id)}>
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </Card>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  back: { color: Colors.primary, fontSize: FontSize.md },
  title: { color: Colors.text, fontSize: FontSize.lg, fontWeight: '600' },
  addBtn: {
    width: 36, height: 36, borderRadius: Radius.full, backgroundColor: Colors.primary,
    alignItems: 'center', justifyContent: 'center',
  },
  addBtnText: { color: '#fff', fontSize: 22, lineHeight: 26, fontWeight: '600' },
  scroll: { flex: 1 },
  content: { padding: Spacing.md, gap: Spacing.sm, paddingBottom: Spacing.xl },
  empty: { paddingTop: Spacing.xl * 2, alignItems: 'center', gap: Spacing.md },
  emptyIcon: { fontSize: 48 },
  emptyTitle: { color: Colors.text, fontSize: FontSize.xl, fontWeight: '600' },
  emptyText: { color: Colors.textMuted, fontSize: FontSize.sm, textAlign: 'center', paddingHorizontal: Spacing.xl },
  emptyBtn: {
    backgroundColor: Colors.primary, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm + 2,
    borderRadius: Radius.md,
  },
  emptyBtnText: { color: '#fff', fontWeight: '600', fontSize: FontSize.md },
  card: { gap: Spacing.sm },
  cardInactive: { opacity: 0.5 },
  cardTop: { flexDirection: 'row', gap: Spacing.sm },
  catIcon: { fontSize: 28, marginTop: 2 },
  cardInfo: { flex: 1, gap: Spacing.xs },
  cardTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catName: { color: Colors.text, fontSize: FontSize.md, fontWeight: '600' },
  amount: { fontSize: FontSize.md, fontWeight: '700' },
  note: { color: Colors.textSecondary, fontSize: FontSize.sm },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  freqBadge: {
    backgroundColor: Colors.bgInput, borderRadius: Radius.sm, paddingHorizontal: Spacing.sm,
    paddingVertical: 2, borderWidth: 1, borderColor: Colors.border,
  },
  freqText: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '500' },
  nextDue: { color: Colors.textMuted, fontSize: FontSize.xs },
  cardActions: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'center' },
  actionBtn: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs,
    borderRadius: Radius.sm, backgroundColor: Colors.bgInput,
    borderWidth: 1, borderColor: Colors.border,
  },
  actionBtnText: { color: Colors.textSecondary, fontSize: FontSize.sm },
  pauseBtn: { borderColor: Colors.warning },
  pauseText: { color: Colors.warning },
  resumeBtn: { borderColor: Colors.success },
  resumeText: { color: Colors.success },
  deleteText: { color: Colors.danger, fontSize: FontSize.sm, paddingHorizontal: Spacing.sm },
});
