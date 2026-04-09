import React, { useState } from 'react';
import { Modal, Platform, Pressable, Switch, View } from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import { ThemedText } from '@/components/themed-text';

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function parseTimeToDate(hhmm: string | null): Date {
  const d = new Date();
  if (hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    d.setHours(h, m, 0, 0);
  } else {
    d.setHours(9, 0, 0, 0);
  }
  return d;
}

function dateToHhmm(d: Date): string {
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export interface ReminderPickerModalProps {
  visible: boolean;
  onClose: () => void;
  /** Called with (time, repeat?, day?). Pass time=null to clear. */
  onSave: (time: string | null, repeat?: boolean, day?: number | null) => Promise<void>;
  reminderTime: string | null;
  /** Show a repeat toggle (for todo items and day configs) */
  showRepeat?: boolean;
  initialRepeat?: boolean;
  /** Show a day picker: 'weekday' (0–6) or 'monthday' (1–31) */
  showDay?: 'weekday' | 'monthday';
  initialDay?: number | null;
}

export function ReminderPickerModal({
  visible,
  onClose,
  onSave,
  reminderTime,
  showRepeat = false,
  initialRepeat = false,
  showDay,
  initialDay = null,
}: ReminderPickerModalProps) {
  const [time, setTime] = useState<Date>(() => parseTimeToDate(reminderTime));
  const [repeat, setRepeat] = useState(initialRepeat);
  const [day, setDay] = useState<number | null>(initialDay ?? (showDay === 'weekday' ? 0 : showDay === 'monthday' ? 1 : null));
  const [saving, setSaving] = useState(false);
  // Android: need to tap to open the system time picker dialog
  const [showAndroidPicker, setShowAndroidPicker] = useState(false);

  const isIOS = Platform.OS === 'ios';

  async function handleSave() {
    setSaving(true);
    try {
      await onSave(
        dateToHhmm(time),
        showRepeat ? repeat : undefined,
        showDay ? day : undefined,
      );
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleClear() {
    setSaving(true);
    try {
      await onSave(null, undefined, undefined);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        className="flex-1 justify-end bg-black/50"
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close"
      >
        <Pressable onPress={(e) => e.stopPropagation()}>
          <View className="rounded-t-[20px] bg-white px-4 pb-10 pt-5 dark:bg-neutral-900">
            {/* Header */}
            <ThemedText
              type="subtitle"
              className="mb-4 text-center text-neutral-900 dark:text-white"
            >
              Set Reminder
            </ThemedText>

            {/* Time section */}
            <ThemedText className="mb-1 text-[13px] font-semibold uppercase tracking-wide opacity-50 text-neutral-700 dark:text-neutral-300">
              Time
            </ThemedText>

            {isIOS ? (
              <DateTimePicker
                value={time}
                mode="time"
                is24Hour={true}
                display="spinner"
                onChange={(_, date) => {
                  if (date) setTime(date);
                }}
                style={{ marginBottom: 8 }}
              />
            ) : (
              <>
                <Pressable
                  onPress={() => setShowAndroidPicker(true)}
                  className="mb-4 rounded-[12px] border border-black/10 bg-black/5 px-3 py-3 dark:border-white/10 dark:bg-white/10"
                >
                  <ThemedText className="text-center text-[20px] font-semibold text-neutral-900 dark:text-white">
                    {dateToHhmm(time)}
                  </ThemedText>
                </Pressable>
                {showAndroidPicker && (
                  <DateTimePicker
                    value={time}
                    mode="time"
                    is24Hour={true}
                    display="default"
                    onChange={(event, date) => {
                      setShowAndroidPicker(false);
                      if (event.type === 'set' && date) setTime(date);
                    }}
                  />
                )}
              </>
            )}

            {/* Weekday picker */}
            {showDay === 'weekday' && (
              <>
                <ThemedText className="mb-1 mt-2 text-[13px] font-semibold uppercase tracking-wide opacity-50 text-neutral-700 dark:text-neutral-300">
                  Day
                </ThemedText>
                <View className="mb-4 flex-row justify-between">
                  {DAY_LABELS.map((label, i) => (
                    <Pressable
                      key={label}
                      onPress={() => setDay(i)}
                      className={[
                        'flex-1 items-center rounded-full mx-0.5 py-2',
                        day === i
                          ? 'bg-indigo-600 dark:bg-indigo-500'
                          : 'bg-black/10 dark:bg-white/10',
                      ].join(' ')}
                    >
                      <ThemedText
                        className={[
                          'text-[12px] font-semibold',
                          day === i ? 'text-white' : 'text-neutral-900 dark:text-white',
                        ].join(' ')}
                      >
                        {label}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            {/* Month day picker */}
            {showDay === 'monthday' && (
              <>
                <ThemedText className="mb-1 mt-2 text-[13px] font-semibold uppercase tracking-wide opacity-50 text-neutral-700 dark:text-neutral-300">
                  Day of Month (1–31)
                </ThemedText>
                <View className="mb-4 flex-row flex-wrap gap-1">
                  {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                    <Pressable
                      key={d}
                      onPress={() => setDay(d)}
                      className={[
                        'items-center justify-center rounded-full h-9 w-9',
                        day === d
                          ? 'bg-indigo-600 dark:bg-indigo-500'
                          : 'bg-black/10 dark:bg-white/10',
                      ].join(' ')}
                    >
                      <ThemedText
                        className={[
                          'text-[13px] font-semibold',
                          day === d ? 'text-white' : 'text-neutral-900 dark:text-white',
                        ].join(' ')}
                      >
                        {d}
                      </ThemedText>
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            {/* Repeat toggle */}
            {showRepeat && (
              <View className="mb-4 flex-row items-center justify-between rounded-[12px] border border-black/10 bg-black/5 px-3 py-3 dark:border-white/10 dark:bg-white/10">
                <ThemedText className="text-[15px] text-neutral-900 dark:text-white">
                  Repeat
                </ThemedText>
                <Switch value={repeat} onValueChange={setRepeat} />
              </View>
            )}

            {/* Action buttons */}
            <View className="flex-row gap-2">
              {reminderTime ? (
                <Pressable
                  onPress={handleClear}
                  disabled={saving}
                  className="flex-1 items-center rounded-[12px] border border-red-500/30 bg-red-500/10 py-3"
                >
                  <ThemedText className="font-semibold text-red-600 dark:text-red-400">
                    Clear
                  </ThemedText>
                </Pressable>
              ) : null}
              <Pressable
                onPress={onClose}
                disabled={saving}
                className="flex-1 items-center rounded-[12px] border border-black/10 bg-black/5 py-3 dark:border-white/10 dark:bg-white/10"
              >
                <ThemedText className="font-semibold text-neutral-900 dark:text-white">
                  Cancel
                </ThemedText>
              </Pressable>
              <Pressable
                onPress={handleSave}
                disabled={saving || (showDay === 'weekday' && day == null) || (showDay === 'monthday' && day == null)}
                className="flex-1 items-center rounded-[12px] bg-indigo-600 py-3 dark:bg-indigo-500"
              >
                <ThemedText className="font-semibold text-white">
                  {saving ? 'Saving...' : 'Save'}
                </ThemedText>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
