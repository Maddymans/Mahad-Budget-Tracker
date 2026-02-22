import React, { useState, useEffect } from 'react';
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
import { recurringEntries } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { useCategories } from '@/hooks/useCategories';
import { Input } from '@/components/Input';
import { Button } from '@/components/Button';
import { Colors, Spacing, FontSize, Radius } from '@/constants/theme';

const FREQUENCIES = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Every 2 Weeks' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'annual', label: 'Annual' },
] as const;

export default function EditRecurringScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const entryId = parseInt(id ?? '0', 10);

  const [type, setType] = useState<'income' | 'expense'>('expense');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [startDate, setStartDate] = useState('');
  const [frequency, setFrequency] = useState<'weekly' | 'biweekly' | 'monthly' | 'annual'>('monthly');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: incomeCategories } = useCategories('income');
  const { data: expenseCategories } = useCategories('expense');
  const cats = type === 'income' ? (incomeCategories ?? []) : (expenseCategories ?? []);

  useEffect(() => {
    db.query.recurringEntries.findFirst({ where: eq(recurringEntries.id, entryId) }).then((e) => {
      if (e) {
        setType(e.type);
        setAmount(String(e.amount));
        setNote(e.note ?? '');
        setStartDate(e.startDate);
        setFrequency(e.frequency);
        setCategoryId(e.categoryId);
      }
    });
  }, [entryId]);

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) errs.amount = 'Enter a valid amount';
    if (!categoryId) errs.category = 'Select a category';
    if (!startDate.match(/^\d{4}-\d{2}-\d{2}$/)) errs.startDate = 'Use YYYY-MM-DD format';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleSave() {
    if (!validate()) return;
    setLoading(true);
    try {
      await db.update(recurringEntries).set({
        amount: parseFloat(amount),
        type,
        categoryId: categoryId!,
        note: note.trim() || null,
        frequency,
        startDate,
      }).where(eq(recurringEntries.id, entryId));
      router.back();
    } catch {
      Alert.alert('Error', 'Could not update entry.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} hitSlop={16}>
            <Text style={styles.cancel}>Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Edit Recurring</Text>
          <View style={{ width: 60 }} />
        </View>
        <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.typeRow}>
            {(['expense', 'income'] as const).map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.typeBtn, type === t && styles.typeBtnActive, type === t && { backgroundColor: t === 'expense' ? Colors.expense : Colors.income }]}
                onPress={() => { setType(t); setCategoryId(null); }}
                activeOpacity={0.8}
              >
                <Text style={[styles.typeBtnText, type === t && styles.typeBtnTextActive]}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <Input label="Amount" value={amount} onChangeText={setAmount} keyboardType="decimal-pad" placeholder="0.00" error={errors.amount} />
          <View>
            <Text style={styles.fieldLabel}>Frequency</Text>
            <View style={styles.freqGrid}>
              {FREQUENCIES.map((f) => (
                <TouchableOpacity
                  key={f.value}
                  style={[styles.freqChip, frequency === f.value && styles.freqChipActive]}
                  onPress={() => setFrequency(f.value)}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.freqText, frequency === f.value && styles.freqTextActive]}>{f.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <Input label="Start Date (YYYY-MM-DD)" value={startDate} onChangeText={setStartDate} placeholder="2024-01-01" error={errors.startDate} />
          <View>
            <Text style={styles.fieldLabel}>Category</Text>
            {errors.category ? <Text style={styles.fieldError}>{errors.category}</Text> : null}
            <View style={styles.categoryGrid}>
              {cats.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catChip, categoryId === cat.id && styles.catChipActive]}
                  onPress={() => setCategoryId(cat.id)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.catIcon}>{cat.icon}</Text>
                  <Text style={[styles.catName, categoryId === cat.id && styles.catNameActive]} numberOfLines={1}>{cat.name}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
          <Input label="Note (optional)" value={note} onChangeText={setNote} placeholder="Description..." multiline numberOfLines={2} style={styles.noteInput} />
          <Button label="Save Changes" onPress={handleSave} loading={loading} fullWidth />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border,
  },
  cancel: { color: Colors.primary, fontSize: FontSize.md },
  title: { color: Colors.text, fontSize: FontSize.lg, fontWeight: '600' },
  scroll: { flex: 1 },
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: Spacing.xl },
  typeRow: { flexDirection: 'row', gap: Spacing.sm },
  typeBtn: {
    flex: 1, padding: Spacing.sm, borderRadius: Radius.md, alignItems: 'center',
    borderWidth: 1, borderColor: Colors.border, backgroundColor: Colors.bgCard,
    minHeight: 44, justifyContent: 'center',
  },
  typeBtnActive: { borderColor: 'transparent' },
  typeBtnText: { color: Colors.textSecondary, fontWeight: '600', fontSize: FontSize.md },
  typeBtnTextActive: { color: '#fff' },
  fieldLabel: { color: Colors.textSecondary, fontSize: FontSize.sm, fontWeight: '500', marginBottom: Spacing.xs },
  fieldError: { color: Colors.danger, fontSize: FontSize.xs, marginBottom: Spacing.xs },
  freqGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  freqChip: {
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.full, backgroundColor: Colors.bgCard,
    borderWidth: 1, borderColor: Colors.border,
  },
  freqChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  freqText: { color: Colors.textSecondary, fontSize: FontSize.sm, fontWeight: '500' },
  freqTextActive: { color: '#fff' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  catChip: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: Spacing.sm + 2, paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.full, backgroundColor: Colors.bgCard,
    borderWidth: 1, borderColor: Colors.border,
  },
  catChipActive: { backgroundColor: Colors.primaryLight, borderColor: Colors.primary },
  catIcon: { fontSize: 16 },
  catName: { color: Colors.textSecondary, fontSize: FontSize.sm },
  catNameActive: { color: Colors.primaryDark, fontWeight: '600' },
  noteInput: { minHeight: 72, textAlignVertical: 'top', paddingTop: Spacing.sm },
});
