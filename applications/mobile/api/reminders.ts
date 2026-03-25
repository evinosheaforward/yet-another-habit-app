import type {
  Activity,
  TodoDayConfig,
  TodoDateConfig,
  TodoItem,
} from '@yet-another-habit-app/shared-types';
import { getAuthedContext, apiFetch } from '@/api/client';

export interface ReminderSyncData {
  activities: Activity[];
  dayConfigs: TodoDayConfig[];
  dateConfigs: TodoDateConfig[];
  todoItems: TodoItem[];
}

export async function getReminderSyncData(): Promise<ReminderSyncData> {
  const { token } = await getAuthedContext();
  return apiFetch<ReminderSyncData>('GET', '/reminders/sync', { token });
}

export async function updateDayConfigReminder(
  configId: string,
  reminderTime: string | null,
  reminderRepeat?: boolean,
): Promise<TodoDayConfig> {
  const { token } = await getAuthedContext();
  const json = await apiFetch<{ config: TodoDayConfig }>('PATCH', `/todo-day-configs/${configId}`, {
    token,
    body: { reminderTime, reminderRepeat },
  });
  return json.config;
}

export async function updateDateConfigReminder(
  configId: string,
  reminderTime: string | null,
): Promise<TodoDateConfig> {
  const { token } = await getAuthedContext();
  const json = await apiFetch<{ config: TodoDateConfig }>(
    'PATCH',
    `/todo-date-configs/${configId}`,
    { token, body: { reminderTime } },
  );
  return json.config;
}
