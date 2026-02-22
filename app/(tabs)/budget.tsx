import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { Colors, Spacing, FontSize, Radius } from '@/constants/theme';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import { useBudgetWithSpending } from '@/hooks/useBudget';
import { useCategories } from '@/hooks/useCategories';
import { db } from '@/db/client';
import { budgetLimits } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import { formatCurrency, formatMonth, currentMonth } from '@/utils/date';

function ProgressBar({ percentage }: { percentage: number }) {
  const color =
    percentage >= 90 ? Colors.danger : percentage >= 70 ? Colors.warning : Colors.success;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width: `${Math.min(percentage, 100)}%`, backgroundColor: color }]} />
    </View>
  );
}

export default function BudgetScreen() {
  const month = currentMonth();
  const budgets = useBudgetWithSpending(month);
  const { data: expenseCats } = useCategories('expense');

  const [modalVisible, setModalVisible] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState<number | null>(null);
  const [limitInput, setLimitInput] = useState('');
  const [saving, setSaving] = useState(false);

  const setBudgetIds = new Set(budgets.map((b) => b.categoryId));
  const unbudgetedCats = (expenseCats ?? []).filter((c) => !setBudgetIds.has(c.id));

  function openSetModal(catId: number, currentLimit?: number) {
    setSelectedCatId(catId);
    setLimitInput(currentLimit ? String(currentLimit) : '');
    setModalVisible(true);
  }

  async function handleSave() {
    if (!selectedCatId || !limitInput || isNaN(parseFloat(limitInput))) return;
    setSaving(true);
    try {
      const existing = budgets.find((b) => b.categoryId === selectedCatId);
      if (existing) {
        await db
          .update(budgetLimits)
          .set({ limitAmount: parseFloat(limitInput) })
          .where(eq(budgetLimits.id, existing.id));
      } else {
        await db.insert(budgetLimits).values({
          categoryId: selectedCatId,
          month,
          limitAmount: parseFloat(limitInput),
        });
      }
      setModalVisible(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: number) {
    Alert.alert('Remove Budget', 'Remove this budget limit?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => db.delete(budgetLimits).where(eq(budgetLimits.id, id)),
      },
    ]);
  }

  const selectedCat =
    selectedCatId !== null
      ? [...(expenseCats ?? [])].find((c) => c.id === selectedCatId)
      : null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Budget</Text>
          <Text style={styles.subtitle}>{formatMonth(month)}</Text>
        </View>

        {/* Active Budgets */}
        {budgets.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Active Limits</Text>
            {budgets.map((b) => (
              <Card key={b.id} style={styles.budgetCard}>
                <View style={styles.budgetRow}>
                  <Text style={styles.catIcon}>{b.category?.icon ?? '📦'}</Text>
                  <View style={styles.budgetInfo}>
                    <View style={styles.budgetNameRow}>
                      <Text style={styles.catName}>{b.category?.name ?? 'Unknown'}</Text>
                      <Text
                        style={[
                          styles.percentage,
                          {
                            color:
                              b.percentage >= 90
                                ? Colors.danger
                                : b.percentage >= 70
                                  ? Colors.warning
                                  : Colors.textSecondary,
                          },
                        ]}
                      >
                        {Math.round(b.percentage)}%
                      </Text>
                    </View>
                    <ProgressBar percentage={b.percentage} />
                    <View style={styles.budgetAmounts}>
                      <Text style={styles.spent}>{formatCurrency(b.spent)} spent</Text>
                      <Text style={styles.limit}>of {formatCurrency(b.limitAmount)}</Text>
                    </View>
                  </View>
                </View>
                <View style={styles.budgetActions}>
                  <TouchableOpacity
                    onPress={() => openSetModal(b.categoryId, b.limitAmount)}
                    style={styles.editBtn}
                  >
                    <Text style={styles.editBtnText}>Edit</Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDelete(b.id)} style={styles.removeBtn}>
                    <Text style={styles.removeBtnText}>Remove</Text>
                  </TouchableOpacity>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* Add budgets for remaining categories */}
        {unbudgetedCats.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Set Budget Limits</Text>
            <Card padding={0}>
              {unbudgetedCats.map((cat, i) => (
                <View key={cat.id}>
                  {i > 0 && <View style={styles.separator} />}
                  <TouchableOpacity
                    style={styles.unbudgetedRow}
                    onPress={() => openSetModal(cat.id)}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.catIcon}>{cat.icon}</Text>
                    <Text style={styles.unbudgetedName}>{cat.name}</Text>
                    <Text style={styles.addBudgetText}>Set limit →</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </Card>
          </View>
        )}

        {budgets.length === 0 && unbudgetedCats.length === 0 && (
          <View style={styles.empty}>
            <Text style={styles.emptyIcon}>🎯</Text>
            <Text style={styles.emptyText}>No expense categories found</Text>
          </View>
        )}
      </ScrollView>

      {/* Set Limit Modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>
              {selectedCat?.icon} Set Budget for {selectedCat?.name}
            </Text>
            <Text style={styles.modalSubtitle}>{formatMonth(month)}</Text>
            <TextInput
              style={styles.modalInput}
              value={limitInput}
              onChangeText={setLimitInput}
              keyboardType="decimal-pad"
              placeholder="Monthly limit (e.g. 500)"
              placeholderTextColor={Colors.textMuted}
              selectionColor={Colors.primary}
              autoFocus
            />
            <View style={styles.modalActions}>
              <Button label="Cancel" variant="secondary" onPress={() => setModalVisible(false)} style={{ flex: 1 }} />
              <Button label="Save" onPress={handleSave} loading={saving} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flex: 1 },
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: Spacing.xl },
  header: { paddingTop: Spacing.sm },
  title: { color: Colors.text, fontSize: FontSize['2xl'], fontWeight: '700' },
  subtitle: { color: Colors.textSecondary, fontSize: FontSize.sm, marginTop: 2 },
  section: { gap: Spacing.sm },
  sectionTitle: { color: Colors.textSecondary, fontSize: FontSize.sm, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },
  budgetCard: { gap: Spacing.sm },
  budgetRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  catIcon: { fontSize: 24 },
  budgetInfo: { flex: 1, gap: Spacing.xs },
  budgetNameRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  catName: { color: Colors.text, fontSize: FontSize.md, fontWeight: '600' },
  percentage: { fontSize: FontSize.sm, fontWeight: '600' },
  progressTrack: { height: 8, backgroundColor: Colors.bgInput, borderRadius: Radius.full, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: Radius.full },
  budgetAmounts: { flexDirection: 'row', justifyContent: 'space-between' },
  spent: { color: Colors.textSecondary, fontSize: FontSize.sm },
  limit: { color: Colors.textMuted, fontSize: FontSize.sm },
  budgetActions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.xs },
  editBtn: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radius.sm, backgroundColor: Colors.bgInput, borderWidth: 1, borderColor: Colors.border },
  editBtnText: { color: Colors.textSecondary, fontSize: FontSize.sm },
  removeBtn: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs, borderRadius: Radius.sm },
  removeBtnText: { color: Colors.danger, fontSize: FontSize.sm },
  separator: { height: 1, backgroundColor: Colors.divider, marginHorizontal: Spacing.md },
  unbudgetedRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, padding: Spacing.md },
  unbudgetedName: { flex: 1, color: Colors.text, fontSize: FontSize.md },
  addBudgetText: { color: Colors.primary, fontSize: FontSize.sm, fontWeight: '500' },
  empty: { padding: Spacing.xl * 2, alignItems: 'center', gap: Spacing.sm },
  emptyIcon: { fontSize: 40 },
  emptyText: { color: Colors.textMuted, fontSize: FontSize.sm },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: Colors.bgCard, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl,
    padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xl + Spacing.lg,
    borderWidth: 1, borderColor: Colors.border,
  },
  modalTitle: { color: Colors.text, fontSize: FontSize.xl, fontWeight: '700' },
  modalSubtitle: { color: Colors.textSecondary, fontSize: FontSize.sm, marginTop: -Spacing.sm },
  modalInput: {
    backgroundColor: Colors.bgInput, borderRadius: Radius.md, borderWidth: 1,
    borderColor: Colors.border, color: Colors.text, fontSize: FontSize.xl,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm + 4, minHeight: 56,
  },
  modalActions: { flexDirection: 'row', gap: Spacing.sm },
});
