import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type {
  Activity,
  TodoDayConfig,
  TodoDateConfig,
  TodoItem,
} from '@yet-another-habit-app/shared-types';

// Notification identifiers by type and entity ID
// activity:<id>, day-config:<id>, date-config:<id>, todo-item:<id>

const MANAGED_PREFIXES = ['activity:', 'day-config:', 'date-config:', 'todo-item:'];

function parseTime(hhmm: string): { hour: number; minute: number } {
  const [h, m] = hhmm.split(':').map(Number);
  return { hour: h, minute: m };
}

// expo-notifications weekday: 1=Sun, 2=Mon, ..., 7=Sat
function toExpoWeekday(dow: number): number {
  return dow + 1;
}

async function cancelById(id: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
}

export async function scheduleActivityReminder(activity: Activity): Promise<void> {
  const id = `activity:${activity.id}`;
  await cancelById(id);
  if (!activity.reminderTime) return;

  const { hour, minute } = parseTime(activity.reminderTime);

  if (activity.period === 'daily') {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: activity.title, body: 'Time to log your habit!' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
    });
  } else if (activity.period === 'weekly') {
    if (activity.reminderDay == null) return;
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: activity.title, body: 'Time to log your habit!' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: toExpoWeekday(activity.reminderDay),
        hour,
        minute,
      },
    });
  } else if (activity.period === 'monthly') {
    if (activity.reminderDay == null) return;
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: activity.title, body: 'Time to log your habit!' },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
        day: activity.reminderDay,
        hour,
        minute,
      },
    });
  }
}

export async function scheduleDayConfigReminder(config: TodoDayConfig): Promise<void> {
  const id = `day-config:${config.id}`;
  await cancelById(id);
  if (!config.reminderTime) return;

  const { hour, minute } = parseTime(config.reminderTime);

  if (config.reminderRepeat) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: config.activityTitle, body: "Don't forget your scheduled item!" },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: toExpoWeekday(config.dayOfWeek),
        hour,
        minute,
      },
    });
  } else {
    // One-shot: next occurrence of this day of week
    const now = new Date();
    const target = new Date();
    const currentDow = target.getDay();
    let daysUntil = (config.dayOfWeek - currentDow + 7) % 7;
    if (daysUntil === 0) {
      // Same day — check if time has already passed
      if (hour < now.getHours() || (hour === now.getHours() && minute <= now.getMinutes())) {
        daysUntil = 7;
      }
    }
    target.setDate(now.getDate() + daysUntil);
    target.setHours(hour, minute, 0, 0);
    if (target <= now) return;

    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: config.activityTitle, body: "Don't forget your scheduled item!" },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: target },
    });
  }
}

export async function scheduleDateConfigReminder(config: TodoDateConfig): Promise<void> {
  const id = `date-config:${config.id}`;
  await cancelById(id);
  if (!config.reminderTime) return;

  const { hour, minute } = parseTime(config.reminderTime);
  const [year, month, day] = config.scheduledDate.split('-').map(Number);
  const triggerDate = new Date(year, month - 1, day, hour, minute, 0, 0);

  if (triggerDate <= new Date()) return;

  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title: config.activityTitle, body: 'Scheduled item reminder!' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: triggerDate },
  });
}

export async function scheduleTodoItemReminder(item: TodoItem): Promise<void> {
  const id = `todo-item:${item.id}`;
  await cancelById(id);
  if (!item.reminderTime) return;

  const { hour, minute } = parseTime(item.reminderTime);

  if (item.reminderRepeat) {
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: item.activityTitle, body: "Don't forget your todo item!" },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour, minute },
    });
  } else {
    const now = new Date();
    const triggerDate = new Date();
    triggerDate.setHours(hour, minute, 0, 0);
    if (triggerDate <= now) return;

    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: item.activityTitle, body: "Don't forget your todo item!" },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: triggerDate },
    });
  }
}

export async function cancelReminder(identifier: string): Promise<void> {
  await cancelById(identifier);
}

export async function syncAllReminders(data: {
  activities: Activity[];
  dayConfigs: TodoDayConfig[];
  dateConfigs: TodoDateConfig[];
  todoItems: TodoItem[];
}): Promise<void> {
  if (Platform.OS === 'web') return;

  // Cancel all previously managed notifications
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const toCancel = scheduled.filter((n) =>
    MANAGED_PREFIXES.some((prefix) => n.identifier.startsWith(prefix)),
  );
  await Promise.all(toCancel.map((n) => cancelById(n.identifier)));

  // Reschedule all
  await Promise.all([
    ...data.activities.map(scheduleActivityReminder),
    ...data.dayConfigs.map(scheduleDayConfigReminder),
    ...data.dateConfigs.map(scheduleDateConfigReminder),
    ...data.todoItems.map(scheduleTodoItemReminder),
  ]);
}
