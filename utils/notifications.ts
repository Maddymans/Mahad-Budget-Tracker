import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { db } from '@/db/client';
import { settings } from '@/db/schema';
import { eq } from 'drizzle-orm';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
    shouldShowList: true,
  }),
});

const NOTIFICATION_ID_KEY = 'reminder_notification_id';
const REMINDER_ENABLED_KEY = 'reminder_enabled';
const REMINDER_HOUR_KEY = 'reminder_hour';
const REMINDER_MINUTE_KEY = 'reminder_minute';

export async function requestNotificationPermission(): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

export async function scheduleReminder(hour: number, minute: number): Promise<void> {
  await cancelReminder();

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Daily Reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }

  const id = await Notifications.scheduleNotificationAsync({
    content: {
      title: 'Budget Tracker',
      body: "Don't forget to log today's expenses!",
      ...(Platform.OS === 'android' ? { channelId: 'reminders' } : {}),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
  });

  await db
    .insert(settings)
    .values({ key: NOTIFICATION_ID_KEY, value: id })
    .onConflictDoUpdate({ target: settings.key, set: { value: id } });

  await db
    .insert(settings)
    .values({ key: REMINDER_ENABLED_KEY, value: 'true' })
    .onConflictDoUpdate({ target: settings.key, set: { value: 'true' } });

  await db
    .insert(settings)
    .values({ key: REMINDER_HOUR_KEY, value: String(hour) })
    .onConflictDoUpdate({ target: settings.key, set: { value: String(hour) } });

  await db
    .insert(settings)
    .values({ key: REMINDER_MINUTE_KEY, value: String(minute) })
    .onConflictDoUpdate({ target: settings.key, set: { value: String(minute) } });
}

export async function cancelReminder(): Promise<void> {
  const row = await db.query.settings.findFirst({
    where: eq(settings.key, NOTIFICATION_ID_KEY),
  });
  if (row?.value) {
    await Notifications.cancelScheduledNotificationAsync(row.value);
  }
  await db
    .insert(settings)
    .values({ key: REMINDER_ENABLED_KEY, value: 'false' })
    .onConflictDoUpdate({ target: settings.key, set: { value: 'false' } });
}

export async function getReminderSettings(): Promise<{
  enabled: boolean;
  hour: number;
  minute: number;
}> {
  const rows = await db.query.settings.findMany({
    where: (s, { inArray }) =>
      inArray(s.key, [REMINDER_ENABLED_KEY, REMINDER_HOUR_KEY, REMINDER_MINUTE_KEY]),
  });
  const map = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    enabled: map[REMINDER_ENABLED_KEY] === 'true',
    hour: parseInt(map[REMINDER_HOUR_KEY] ?? '20', 10),
    minute: parseInt(map[REMINDER_MINUTE_KEY] ?? '0', 10),
  };
}
