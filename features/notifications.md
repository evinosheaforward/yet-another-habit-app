# Notifications / Alarms Feature Plan

## Context

Add scheduled local notifications to the app so users can set time-based reminders on:
- **Activities** (habits) — period-aware repeating (daily/weekly/monthly)
- **Weekly scheduled todo items** (todo-settings) — repeating weekly by default
- **Calendar scheduled todo items** (todo-settings) — one-time on the scheduled date
- **Ad-hoc todo items** (todo page) — one-time by default, repeating optional

**Repeating todo item behaviour (user-clarified):**
- On a **habit** todo item, "repeat" = persistent daily notification for that activity, independent of the todo item's lifecycle
- On a **task** todo item, "repeat" = daily, but cancelled when the item is removed

**Storage**: Reminder preferences stored in the backend DB and synced to device on launch.
Notifications are scheduled **locally** on-device (no push server needed). Web push is out of scope.

---

## New Dependencies

```
# mobile
expo-notifications
@react-native-community/datetimepicker
```

`expo-notifications` ships as part of the Expo ecosystem and works with the existing dev client build.
`datetimepicker` provides the native iOS/Android time picker UI.

---

## Data Model

### New DB columns (one migration: `20260324000001_add_reminder_fields.ts`)

| Table | Column | Type | Default |
|---|---|---|---|
| `activities` | `reminder_time` | TEXT nullable | null |
| `activities` | `reminder_day` | INTEGER nullable | null |
| `todo_day_configs` | `reminder_time` | TEXT nullable | null |
| `todo_day_configs` | `reminder_repeat` | INTEGER | 1 (true) |
| `todo_date_configs` | `reminder_time` | TEXT nullable | null |
| `todo_items` | `reminder_time` | TEXT nullable | null |
| `todo_items` | `reminder_repeat` | INTEGER | 0 (false) |

- `reminder_time` — 24h "HH:MM" string (e.g. `"08:00"`)
- `reminder_day` on `activities` — 0–6 (day of week) for weekly activities; 1–31 for monthly activities
- `reminder_repeat` — SQLite boolean (0/1)
- `todo_date_configs` has no `reminder_repeat` — always one-time (tied to a specific date)

### When `populateTodoItems()` runs (backend)
When creating a `todo_item` from a `todo_day_config`, copy the config's `reminder_time` to the item. Set item `reminder_repeat` based on whether the activity is a task (`activityTask`): habit → 1 (true, persists), task → 0 (false, tied to item).

---

## Shared Types (`libraries/shared-types/src/activities.ts`)

```typescript
interface Activity {
  // ...existing...
  reminderTime: string | null;   // "HH:MM"
  reminderDay: number | null;    // 0–6 weekly, 1–31 monthly, null for daily
}

interface TodoDayConfig {
  // ...existing...
  reminderTime: string | null;
  reminderRepeat: boolean;
}

interface TodoDateConfig {
  // ...existing...
  reminderTime: string | null;
}

interface TodoItem {
  // ...existing...
  reminderTime: string | null;
  reminderRepeat: boolean;
}
```

---

## Backend Changes

### Files to modify

**`applications/backend/src/db/activitiesModel.ts`**
- Include `reminder_time`, `reminder_day` in all SELECT queries
- Map to camelCase in result rows
- Accept `reminderTime` / `reminderDay` in `updateActivity()`
- `populateTodoForToday()`: propagate `reminder_time` from day config to new todo items, set `reminder_repeat` based on `activity_task`

**`applications/backend/src/db/todoItemsModel.ts`**
- Include `reminder_time`, `reminder_repeat` in SELECT queries
- Add `updateTodoItemReminder(id, userId, reminderTime, reminderRepeat)` function
- Accept `reminderTime` propagation in `populateTodoForToday()`

**`applications/backend/src/db/todoDayConfigsModel.ts`**
- Include `reminder_time`, `reminder_repeat` in SELECT queries
- Add `updateTodoDayConfig(id, userId, data)` function

**`applications/backend/src/db/todoDateConfigsModel.ts`**
- Include `reminder_time` in SELECT queries
- Add `updateTodoDateConfig(id, userId, data)` function

**`applications/backend/src/routes/todoItems.ts`**
- `PATCH /todo-items/:id/reminder` → `updateTodoItemReminder()`
- `PATCH /todo-day-configs/:id` → `updateTodoDayConfig()`
- `PATCH /todo-date-configs/:id` → `updateTodoDateConfig()`

**`applications/backend/src/routes/activities.ts`**
- `PATCH /activities/:id` already exists — add `reminderTime` / `reminderDay` to accepted fields

---

## Mobile Changes

### New files

**`applications/mobile/notifications/index.ts`** — core scheduling module

```typescript
// Notification identifier scheme (deterministic, avoids duplicates on re-sync)
// activity:${id}  |  day-config:${id}  |  date-config:${id}  |  todo-item:${id}

scheduleActivityReminder(activity: Activity): Promise<void>
  // Daily:   DailyTrigger  { hour, minute }
  // Weekly:  WeeklyTrigger { weekday: reminderDay+1, hour, minute }
  // Monthly: MonthlyTrigger { day: reminderDay, hour, minute }

scheduleDayConfigReminder(config: TodoDayConfig): Promise<void>
  // repeat=true:  WeeklyTrigger  { weekday: config.dayOfWeek+1, hour, minute }
  // repeat=false: DateTrigger    { date: nextOccurrenceOfDay(dayOfWeek, time) }

scheduleDateConfigReminder(config: TodoDateConfig): Promise<void>
  // DateTrigger { date: new Date(config.scheduledDate + 'T' + config.reminderTime) }

scheduleTodoItemReminder(item: TodoItem): Promise<void>
  // repeat=false: DateTrigger for today at reminderTime
  // repeat=true (habit): DailyTrigger (persists beyond item removal)
  // repeat=true (task):  DailyTrigger (cancelled on item removal)

cancelReminder(identifier: string): Promise<void>

syncAllReminders(
  activities: Activity[],
  dayConfigs: TodoDayConfig[],
  dateConfigs: TodoDateConfig[],
  todoItems: TodoItem[]
): Promise<void>
  // Cancels all app-managed notifications, then re-schedules all that have reminderTime set
```

**`applications/mobile/notifications/permissions.ts`**
```typescript
requestNotificationPermission(): Promise<boolean>
  // expo-notifications requestPermissionsAsync()
  // Returns true if granted
```

**`applications/mobile/components/reminder-picker.tsx`** — reusable UI component
```
Props:
  value: { time: string | null; day?: number | null; repeat?: boolean }
  period?: ActivityPeriod  // controls whether day selector appears
  showRepeat?: boolean      // show repeat toggle
  defaultRepeat?: boolean
  onChange: (value) => void
  onClear: () => void

Renders:
  - "Set Reminder" / current time display row
  - On press: modal with:
    - @react-native-community/datetimepicker (time mode)
    - Day picker (if weekly/monthly activity)
    - Repeat toggle (if showRepeat=true)
    - Clear / Confirm buttons
```

**`applications/mobile/api/reminders.ts`** — API calls for saving reminder prefs
```typescript
updateActivityReminder(activityId, reminderTime, reminderDay)
updateTodoDayConfigReminder(configId, reminderTime, reminderRepeat)
updateTodoDateConfigReminder(configId, reminderTime)
updateTodoItemReminder(todoItemId, reminderTime, reminderRepeat)
```

### Files to modify

**`applications/mobile/app/_layout.tsx`**
- On mount: call `requestNotificationPermission()`
- On mount: fetch activities + all configs + todo items, call `syncAllReminders()`
- Add `expo-notifications` notification received handler (foreground)

**`applications/mobile/app/activity/[id].tsx`**
- Add `<ReminderPicker>` in the settings section
- Shows period-appropriate picker (daily=time only, weekly=time+day, monthly=time+day-of-month)
- On change: call `updateActivityReminder()` API + `scheduleActivityReminder()`
- On clear: call API with null + `cancelReminder('activity:' + id)`

**`applications/mobile/app/todo-settings.tsx`**
- **Weekly tab**: each day config row gets a bell icon button
  - Opens `<ReminderPicker showRepeat defaultRepeat={true}>`
  - On change: `updateTodoDayConfigReminder()` + `scheduleDayConfigReminder()`
- **Calendar tab**: each date config row gets a bell icon button
  - Opens `<ReminderPicker>` (no repeat toggle)
  - On change: `updateTodoDateConfigReminder()` + `scheduleDateConfigReminder()`

**`applications/mobile/app/(tabs)/todo.tsx`**
- Each todo item row gets a bell icon (active/inactive state based on `reminderTime`)
- On press: opens `<ReminderPicker showRepeat defaultRepeat={false}>`
- On change: `updateTodoItemReminder()` + `scheduleTodoItemReminder()`
- In `handleComplete()` / `handleRemove()`:
  - If `item.reminderRepeat && !item.activityTask` → do NOT cancel (habit, persists)
  - Otherwise → `cancelReminder('todo-item:' + item.id)`

---

## app.config.ts additions

```typescript
// Android requires explicit permission for exact alarms (Android 12+)
android: {
  permissions: ['SCHEDULE_EXACT_ALARM'],
  // ...existing
}
// iOS: no extra config needed — expo-notifications handles entitlements
```

---

## Notification sync strategy

On every app start, `syncAllReminders()`:
1. Cancels all notifications whose identifiers start with a known prefix (`activity:`, `day-config:`, etc.)
2. Re-schedules from current server data

This keeps things in sync after data changes on another device or after reinstall. The cost is minimal (all local operations, no network needed for the scheduling itself).

---

## Out of scope

- Web push notifications (requires service worker, VAPID keys, separate infra)
- Notification grouping / batching same-time alerts into one
- Custom notification sounds
- "Missed habit" / streak-break notifications

---

## Verification

1. `npm run build` — typecheck all workspaces
2. `npm --workspace applications/backend run migrate` — run migration
3. On a dev build (Android or iOS), set a reminder 1–2 minutes ahead and verify it fires
4. Verify notification is cancelled when todo item is removed (for task/one-time)
5. Verify notification persists after removing a habit todo item (for habit/repeating)
6. Test `syncAllReminders()` by killing and reopening the app — notification should still be scheduled
