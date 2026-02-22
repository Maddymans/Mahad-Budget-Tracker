import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Dimensions,
} from 'react-native';
import { PieChart, BarChart } from 'react-native-gifted-charts';
import { Colors, Spacing, FontSize, Radius } from '@/constants/theme';
import { Card } from '@/components/Card';
import { useTransactionsByMonth } from '@/hooks/useTransactions';
import { formatCurrency, formatMonth, currentMonth, getLast6Months } from '@/utils/date';

const SCREEN_WIDTH = Dimensions.get('window').width;

const CHART_COLORS = [
  '#6366f1', '#22c55e', '#f59e0b', '#ef4444',
  '#06b6d4', '#8b5cf6', '#ec4899', '#14b8a6',
  '#f97316', '#84cc16', '#a855f7', '#3b82f6',
];

function MonthSelector({
  months,
  selected,
  onSelect,
}: {
  months: string[];
  selected: string;
  onSelect: (m: string) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.monthScroll}>
      {months.map((m) => (
        <TouchableOpacity
          key={m}
          style={[styles.monthChip, selected === m && styles.monthChipActive]}
          onPress={() => onSelect(m)}
          activeOpacity={0.7}
        >
          <Text style={[styles.monthChipText, selected === m && styles.monthChipTextActive]}>
            {formatMonth(m).split(' ')[0].slice(0, 3)} {formatMonth(m).split(' ')[1]}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

function CategoryDonut({ month }: { month: string }) {
  const { data: txs } = useTransactionsByMonth(month);

  const pieData = useMemo(() => {
    const catMap: Record<string, { name: string; icon: string; total: number }> = {};
    for (const tx of txs ?? []) {
      if (tx.type !== 'expense') continue;
      const key = String(tx.categoryId);
      if (!catMap[key]) {
        catMap[key] = { name: tx.category?.name ?? 'Other', icon: tx.category?.icon ?? '📦', total: 0 };
      }
      catMap[key].total += tx.amount;
    }
    return Object.values(catMap)
      .sort((a, b) => b.total - a.total)
      .map((c, i) => ({
        value: c.total,
        color: CHART_COLORS[i % CHART_COLORS.length],
        text: c.name,
        icon: c.icon,
      }));
  }, [txs]);

  const totalExpense = pieData.reduce((s, d) => s + d.value, 0);

  if (pieData.length === 0) {
    return (
      <View style={styles.chartEmpty}>
        <Text style={styles.chartEmptyIcon}>🍩</Text>
        <Text style={styles.chartEmptyText}>No expenses this month</Text>
      </View>
    );
  }

  return (
    <View style={styles.donutContainer}>
      <View style={styles.donutWrap}>
        <PieChart
          data={pieData}
          donut
          radius={90}
          innerRadius={58}
          centerLabelComponent={() => (
            <View style={styles.donutCenter}>
              <Text style={styles.donutCenterLabel}>Total</Text>
              <Text style={styles.donutCenterAmount}>{formatCurrency(totalExpense)}</Text>
            </View>
          )}
          showText={false}
        />
      </View>
      <View style={styles.legend}>
        {pieData.map((item, i) => (
          <View key={i} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: item.color }]} />
            <Text style={styles.legendIcon}>{item.icon}</Text>
            <Text style={styles.legendName} numberOfLines={1}>{item.text}</Text>
            <Text style={styles.legendAmount}>{formatCurrency(item.value)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

function MonthlyBarChart() {
  const months = getLast6Months();

  const { data: m0 } = useTransactionsByMonth(months[0]);
  const { data: m1 } = useTransactionsByMonth(months[1]);
  const { data: m2 } = useTransactionsByMonth(months[2]);
  const { data: m3 } = useTransactionsByMonth(months[3]);
  const { data: m4 } = useTransactionsByMonth(months[4]);
  const { data: m5 } = useTransactionsByMonth(months[5]);

  const allMonthTxs = [m0, m1, m2, m3, m4, m5];

  const monthData = months.map((m, i) => {
    const txs = allMonthTxs[i] ?? [];
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { month: m, income, expense };
  });

  const barData = monthData.flatMap((d, i) => [
    {
      value: d.income,
      frontColor: Colors.income,
      label: formatMonth(d.month).slice(0, 3),
      spacing: 2,
      labelTextStyle: { color: Colors.textMuted, fontSize: 10 },
    },
    {
      value: d.expense,
      frontColor: Colors.expense,
      spacing: i < monthData.length - 1 ? 12 : 0,
      labelTextStyle: { color: Colors.textMuted, fontSize: 10 },
    },
  ]);

  const maxVal = Math.max(...monthData.flatMap((d) => [d.income, d.expense]), 1);

  return (
    <View style={styles.barChartWrap}>
      <View style={styles.barLegendRow}>
        <View style={styles.barLegendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.income }]} />
          <Text style={styles.barLegendText}>Income</Text>
        </View>
        <View style={styles.barLegendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.expense }]} />
          <Text style={styles.barLegendText}>Expenses</Text>
        </View>
      </View>
      <BarChart
        data={barData}
        barWidth={20}
        noOfSections={4}
        maxValue={Math.ceil(maxVal / 100) * 100 + 100}
        yAxisColor={Colors.border}
        xAxisColor={Colors.border}
        yAxisTextStyle={{ color: Colors.textMuted, fontSize: 10 }}
        hideRules={false}
        rulesColor={Colors.border}
        rulesType="dashed"
        width={SCREEN_WIDTH - Spacing.md * 4 - 40}
        height={160}
        isAnimated
      />
    </View>
  );
}

export default function InsightsScreen() {
  const months = getLast6Months();
  const [selectedMonth, setSelectedMonth] = useState(currentMonth());

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.title}>Insights</Text>
        </View>

        {/* Expense Breakdown */}
        <Card>
          <Text style={styles.cardTitle}>Expense Breakdown</Text>
          <MonthSelector months={months} selected={selectedMonth} onSelect={setSelectedMonth} />
          <CategoryDonut month={selectedMonth} />
        </Card>

        {/* Month-over-Month */}
        <Card>
          <Text style={styles.cardTitle}>Last 6 Months</Text>
          <MonthlyBarChart />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flex: 1 },
  content: { padding: Spacing.md, gap: Spacing.md, paddingBottom: Spacing.xl },
  header: { paddingTop: Spacing.sm },
  title: { color: Colors.text, fontSize: FontSize['2xl'], fontWeight: '700' },
  cardTitle: { color: Colors.text, fontSize: FontSize.lg, fontWeight: '600', marginBottom: Spacing.sm },
  monthScroll: { gap: Spacing.sm, paddingVertical: Spacing.xs, marginBottom: Spacing.sm },
  monthChip: {
    paddingHorizontal: Spacing.sm + 2, paddingVertical: Spacing.xs + 2,
    borderRadius: Radius.full, backgroundColor: Colors.bgInput,
    borderWidth: 1, borderColor: Colors.border,
  },
  monthChipActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  monthChipText: { color: Colors.textSecondary, fontSize: FontSize.xs, fontWeight: '500' },
  monthChipTextActive: { color: '#fff' },
  donutContainer: { gap: Spacing.md },
  donutWrap: { alignItems: 'center' },
  donutCenter: { alignItems: 'center' },
  donutCenterLabel: { color: Colors.textMuted, fontSize: FontSize.xs },
  donutCenterAmount: { color: Colors.text, fontSize: FontSize.md, fontWeight: '700' },
  legend: { gap: Spacing.xs },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  legendDot: { width: 10, height: 10, borderRadius: Radius.full },
  legendIcon: { fontSize: 14 },
  legendName: { flex: 1, color: Colors.textSecondary, fontSize: FontSize.sm },
  legendAmount: { color: Colors.text, fontSize: FontSize.sm, fontWeight: '600' },
  chartEmpty: { paddingVertical: Spacing.xl, alignItems: 'center', gap: Spacing.sm },
  chartEmptyIcon: { fontSize: 36 },
  chartEmptyText: { color: Colors.textMuted, fontSize: FontSize.sm },
  barChartWrap: { gap: Spacing.sm },
  barLegendRow: { flexDirection: 'row', gap: Spacing.md },
  barLegendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  barLegendText: { color: Colors.textSecondary, fontSize: FontSize.sm },
});
