import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Switch,
  Alert,
  Modal,
  TextInput,
} from 'react-native';
import { router } from 'expo-router';
import { Colors, Spacing, FontSize, Radius } from '@/constants/theme';
import { Card } from '@/components/Card';
import { Button } from '@/components/Button';
import {
  requestNotificationPermission,
  scheduleReminder,
  cancelReminder,
  getReminderSettings,
} from '@/utils/notifications';
import { exportTransactionsCSV } from '@/utils/csv';

export default function SettingsScreen() {
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [reminderHour, setReminderHour] = useState(20);
  const [reminderMinute, setReminderMinute] = useState(0);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [hourInput, setHourInput] = useState('20');
  const [minuteInput, setMinuteInput] = useState('00');
  const [savingReminder, setSavingReminder] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    getReminderSettings().then((s) => {
      setReminderEnabled(s.enabled);
      setReminderHour(s.hour);
      setReminderMinute(s.minute);
      setHourInput(String(s.hour).padStart(2, '0'));
      setMinuteInput(String(s.minute).padStart(2, '0'));
    });
  }, []);

  async function handleToggleReminder(value: boolean) {
    if (value) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          'Permission Required',
          'Please enable notifications for this app in your device settings.'
        );
        return;
      }
      setShowTimePicker(true);
    } else {
      await cancelReminder();
      setReminderEnabled(false);
    }
  }

  async function handleSaveReminder() {
    const h = parseInt(hourInput, 10);
    const m = parseInt(minuteInput, 10);
    if (isNaN(h) || h < 0 || h > 23 || isNaN(m) || m < 0 || m > 59) {
      Alert.alert('Invalid Time', 'Enter a valid hour (0-23) and minute (0-59).');
      return;
    }
    setSavingReminder(true);
    try {
      await scheduleReminder(h, m);
      setReminderHour(h);
      setReminderMinute(m);
      setReminderEnabled(true);
      setShowTimePicker(false);
    } catch {
      Alert.alert('Error', 'Could not schedule reminder.');
    } finally {
      setSavingReminder(false);
    }
  }

  async function handleExportCSV() {
    setExporting(true);
    try {
      await exportTransactionsCSV();
    } catch {
      Alert.alert('Error', 'Could not export transactions.');
    } finally {
      setExporting(false);
    }
  }

  const reminderTime = `${String(reminderHour).padStart(2, '0')}:${String(reminderMinute).padStart(2, '0')}`;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} hitSlop={16}>
          <Text style={styles.back}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Settings</Text>
        <View style={{ width: 60 }} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Notifications */}
        <Text style={styles.sectionLabel}>Notifications</Text>
        <Card style={styles.settingCard}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Daily Reminder</Text>
              <Text style={styles.settingDesc}>
                {reminderEnabled
                  ? `Reminders at ${reminderTime} every day`
                  : 'Get a daily nudge to log your expenses'}
              </Text>
            </View>
            <Switch
              value={reminderEnabled}
              onValueChange={handleToggleReminder}
              trackColor={{ false: Colors.bgInput, true: Colors.primary }}
              thumbColor={Colors.text}
            />
          </View>
          {reminderEnabled && (
            <TouchableOpacity
              onPress={() => {
                setHourInput(String(reminderHour).padStart(2, '0'));
                setMinuteInput(String(reminderMinute).padStart(2, '0'));
                setShowTimePicker(true);
              }}
              style={styles.changeTimeBtn}
            >
              <Text style={styles.changeTimeText}>Change time ({reminderTime})</Text>
            </TouchableOpacity>
          )}
        </Card>

        {/* Data */}
        <Text style={styles.sectionLabel}>Data</Text>
        <Card style={styles.settingCard}>
          <View style={styles.settingRow}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Export Transactions</Text>
              <Text style={styles.settingDesc}>Download all transactions as a CSV file</Text>
            </View>
          </View>
          <Button
            label={exporting ? 'Exporting...' : 'Export CSV'}
            onPress={handleExportCSV}
            loading={exporting}
            variant="secondary"
          />
        </Card>

        {/* About */}
        <Text style={styles.sectionLabel}>About</Text>
        <Card style={styles.settingCard}>
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>App Name</Text>
            <Text style={styles.aboutValue}>Budget Tracker</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Version</Text>
            <Text style={styles.aboutValue}>1.0.0</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.aboutRow}>
            <Text style={styles.aboutLabel}>Storage</Text>
            <Text style={styles.aboutValue}>Local (Offline-First)</Text>
          </View>
        </Card>
      </ScrollView>

      {/* Time Picker Modal */}
      <Modal visible={showTimePicker} transparent animationType="slide" onRequestClose={() => setShowTimePicker(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Set Reminder Time</Text>
            <Text style={styles.modalDesc}>Enter the time you want to be reminded daily</Text>
            <View style={styles.timeInputRow}>
              <View style={styles.timeInputWrap}>
                <Text style={styles.timeInputLabel}>Hour (0-23)</Text>
                <TextInput
                  style={styles.timeInput}
                  value={hourInput}
                  onChangeText={setHourInput}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder="20"
                  placeholderTextColor={Colors.textMuted}
                  selectionColor={Colors.primary}
                />
              </View>
              <Text style={styles.timeSeparator}>:</Text>
              <View style={styles.timeInputWrap}>
                <Text style={styles.timeInputLabel}>Minute (0-59)</Text>
                <TextInput
                  style={styles.timeInput}
                  value={minuteInput}
                  onChangeText={setMinuteInput}
                  keyboardType="number-pad"
                  maxLength={2}
                  placeholder="00"
                  placeholderTextColor={Colors.textMuted}
                  selectionColor={Colors.primary}
                />
              </View>
            </View>
            <View style={styles.modalActions}>
              <Button label="Cancel" variant="secondary" onPress={() => setShowTimePicker(false)} style={{ flex: 1 }} />
              <Button label="Save" onPress={handleSaveReminder} loading={savingReminder} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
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
  scroll: { flex: 1 },
  content: { padding: Spacing.md, gap: Spacing.sm, paddingBottom: Spacing.xl },
  sectionLabel: {
    color: Colors.textMuted, fontSize: FontSize.xs, fontWeight: '600',
    textTransform: 'uppercase', letterSpacing: 0.8, marginTop: Spacing.sm,
    paddingHorizontal: Spacing.xs,
  },
  settingCard: { gap: Spacing.sm },
  settingRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  settingInfo: { flex: 1 },
  settingTitle: { color: Colors.text, fontSize: FontSize.md, fontWeight: '500' },
  settingDesc: { color: Colors.textMuted, fontSize: FontSize.sm, marginTop: 2 },
  changeTimeBtn: { alignSelf: 'flex-start' },
  changeTimeText: { color: Colors.primary, fontSize: FontSize.sm, fontWeight: '500' },
  separator: { height: 1, backgroundColor: Colors.border },
  aboutRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.xs },
  aboutLabel: { color: Colors.textSecondary, fontSize: FontSize.sm },
  aboutValue: { color: Colors.text, fontSize: FontSize.sm, fontWeight: '500' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  modalSheet: {
    backgroundColor: Colors.bgCard, borderTopLeftRadius: Radius.xl, borderTopRightRadius: Radius.xl,
    padding: Spacing.lg, gap: Spacing.md, paddingBottom: Spacing.xl + Spacing.lg,
    borderWidth: 1, borderColor: Colors.border,
  },
  modalTitle: { color: Colors.text, fontSize: FontSize.xl, fontWeight: '700' },
  modalDesc: { color: Colors.textSecondary, fontSize: FontSize.sm, marginTop: -Spacing.sm },
  timeInputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.sm },
  timeInputWrap: { flex: 1, gap: Spacing.xs },
  timeInputLabel: { color: Colors.textSecondary, fontSize: FontSize.sm },
  timeInput: {
    backgroundColor: Colors.bgInput, borderRadius: Radius.md, borderWidth: 1,
    borderColor: Colors.border, color: Colors.text, fontSize: FontSize['2xl'],
    fontWeight: '700', textAlign: 'center', paddingVertical: Spacing.sm + 2,
  },
  timeSeparator: { color: Colors.text, fontSize: FontSize['2xl'], fontWeight: '700', paddingBottom: Spacing.sm },
  modalActions: { flexDirection: 'row', gap: Spacing.sm },
});
