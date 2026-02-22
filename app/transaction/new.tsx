import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { db } from '@/db/client';
import { transactions } from '@/db/schema';
import { useCategories } from '@/hooks/useCategories';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Colors, Spacing, FontSize, Radius } from '@/constants/theme';
import { today } from '@/utils/date';

export default function NewTransactionScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const [type, setType] = useState<'income' | 'expense'>(
    params.type === 'income' ? 'income' : 'expense'
  );
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(today());
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: incomeCategories } = useCategories('income');
  const { data: expenseCategories } = useCategories('expense');
  const cats = type === 'income' ? (incomeCategories ?? []) : (expenseCategories ?? []);

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      errs.amount = 'Enter a valid amount';
    }
    if (!categoryId) errs.category = 'Select a category';
    if (!date.match(/^\d{4}-\d{2}-\d{2}$/)) errs.date = 'Use YYYY-MM-DD format';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;
    setLoading(true);
    try {
      await db.insert(transactions).values({
        amount: parseFloat(amount),
        type,
        categoryId: categoryId!,
        note: note.trim() || null,
        date,
        isRecurringInstance: false,
      });
      router.back();
    } catch (e) {
      Alert.alert('Error', 'Could not save transaction.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={16}>
            <Text style={styles.cancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>New Transaction</Text>
          <View style={{ width: 60 }} />
        </View>

        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {/* Type Toggle */}
          <View style={styles.typeRow}>
            <TouchableOpacity
              style={[styles.typeBtn, type === 'expense' && styles.typeBtnActive, type === 'expense' && { backgroundColor: Colors.expense }]}
              onPress={() => { setType('expense'); setCategoryId(null); }}
              activeOpacity={0.8}
            >
              <Text style={[styles.typeBtnText, type === 'expense' && styles.typeBtnTextActive]}>
                Expense
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typeBtn, type === 'income' && styles.typeBtnActive, type === 'income' && { backgroundColor: Colors.income }]}
              onPress={() => { setType('income'); setCategoryId(null); }}
              activeOpacity={0.8}
            >
              <Text style={[styles.typeBtnText, type === 'income' && styles.typeBtnTextActive]}>
                Income
              </Text>
            </TouchableOpacity>
          </View>

          {/* Amount */}
          <Input
            label="Amount"
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
            placeholder="0.00"
            error={errors.amount}
          />

          {/* Date */}
          <Input
            label="Date (YYYY-MM-DD)"
            value={date}
            onChangeText={setDate}
            placeholder="2024-01-15"
            error={errors.date}
          />

          {/* Category */}
          <View>
            <Text style={styles.fieldLabel}>Category</Text>
            {errors.category ? <Text style={styles.fieldError}>{errors.category}</Text> : null}
            <View style={styles.categoryGrid}>
              {cats.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.catChip,
                    categoryId === cat.id && styles.catChipActive,
                  ]}
                  onPress={() => setCategoryId(cat.id)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.catIcon}>{cat.icon}</Text>
                  <Text
                    style={[styles.catName, categoryId === cat.id && styles.catNameActive]}
                    numberOfLines={1}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* Note */}
          <Input
            label="Note (optional)"
            value={note}
            onChangeText={setNote}
            placeholder="What was this for?"
            multiline
            numberOfLines={3}
            style={styles.noteInput}
          />

          <Button label="Save Transaction" onPress={handleSave} loading={loading} fullWidth />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  cancel: { color: Colors.primary, fontSize: FontSize.md },
  title: { color: Colors.text, fontSize: FontSize.lg, fontWeight: '600' },
  scroll: { flex: 1 },
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: Spacing.xl },
  typeRow: { flexDirection: 'row', gap: Spacing.sm },
  typeBtn: {
    flex: 1,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.bgCard,
    minHeight: 44,
    justifyContent: 'center',
  },
  typeBtnActive: { borderColor: 'transparent' },
  typeBtnText: { color: Colors.textSecondary, fontWeight: '600', fontSize: FontSize.md },
  typeBtnTextActive: { color: '#fff' },
  fieldLabel: {
    color: Colors.textSecondary,
    fontSize: FontSize.sm,
    fontWeight: '500',
    marginBottom: Spacing.xs,
  },
  fieldError: { color: Colors.danger, fontSize: FontSize.xs, marginBottom: Spacing.xs },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  catChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  catIcon: { fontSize: 16 },
  catName: { color: Colors.textSecondary, fontSize: FontSize.sm },
  catNameActive: { color: Colors.primaryDark, fontWeight: '600' },
  noteInput: { minHeight: 80, textAlignVertical: 'top', paddingTop: Spacing.sm },
});
