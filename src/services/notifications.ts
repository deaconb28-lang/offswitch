import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { reminderTriggers } from '../domain/scheduling';
import type { Routine } from '../domain/routine';
import { programById } from '../domain/programs';

const PREFIX = 'offswitch.reminder.';

export type ReminderPermission = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function reminderPermission(): Promise<ReminderPermission> {
  if (Platform.OS === 'web') return 'unsupported';
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function requestReminderPermission(): Promise<ReminderPermission> {
  if (Platform.OS === 'web') return 'unsupported';
  const { status } = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true } });
  return status;
}

export async function cancelReminders(): Promise<void> {
  if (Platform.OS === 'web') return;
  const existing = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(existing.filter((n) => n.identifier.startsWith(PREFIX)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

/** Replaces OffSwitch's weekly reminders to match the routine. Returns how many are scheduled. */
export async function syncReminders(routine: Routine): Promise<number> {
  if (Platform.OS === 'web') return 0;
  await cancelReminders();
  if ((await reminderPermission()) !== 'granted') return 0;
  const triggers = reminderTriggers(routine);
  const session = programById(routine.sessionId);
  await Promise.all(
    triggers.map((t) =>
      Notifications.scheduleNotificationAsync({
        identifier: `${PREFIX}${t.weekday}`,
        content: { title: `Your rescue starts in ${routine.reminderMinutes} minutes`, body: `Unwind with ${session.title} first, or just put the phone down.`, sound: false },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: t.weekday, hour: t.hour, minute: t.minute },
      }),
    ),
  );
  return triggers.length;
}

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});
