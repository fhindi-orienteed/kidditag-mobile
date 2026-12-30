import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { Radii, ThemeColors } from '../theme';

interface DatePickerFieldProps {
  label: string;
  value: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  placeholder?: string;
  maximumDate?: Date;
  minimumDate?: Date;
}

function parseIsoDate(val: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
    const [y, m, d] = val.split('-').map(Number);
    const parsed = new Date(y, m - 1, d);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  // Sensible default for a child's birthday (~5 years ago)
  const fallback = new Date();
  fallback.setFullYear(fallback.getFullYear() - 5);
  return fallback;
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function DatePickerField({
  label,
  value,
  onChange,
  placeholder = 'YYYY-MM-DD',
  maximumDate = new Date(),
  minimumDate = new Date(1990, 0, 1),
}: DatePickerFieldProps) {
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [open, setOpen] = useState(false);
  const [iosDraftDate, setIosDraftDate] = useState<Date>(() => parseIsoDate(value));

  const currentDate = useMemo(() => parseIsoDate(value), [value]);

  const handleOpen = () => {
    setIosDraftDate(parseIsoDate(value));
    setOpen(true);
  };

  const handleAndroidChange = (event: DateTimePickerEvent, selected?: Date) => {
    setOpen(false);
    if (event.type === 'set' && selected) {
      onChange(formatIsoDate(selected));
    }
  };

  const handleIosChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (selected) {
      setIosDraftDate(selected);
    }
  };

  const handleIosConfirm = () => {
    onChange(formatIsoDate(iosDraftDate));
    setOpen(false);
  };

  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TouchableOpacity
        activeOpacity={0.75}
        onPress={handleOpen}
        style={styles.trigger}
      >
        <Text style={[styles.valueText, !value && styles.placeholderText]}>
          {value || placeholder}
        </Text>
        <Ionicons name="calendar-outline" size={20} color={colors.primary} />
      </TouchableOpacity>

      {Platform.OS === 'android' && open ? (
        <DateTimePicker
          value={currentDate}
          mode="date"
          display="default"
          maximumDate={maximumDate}
          minimumDate={minimumDate}
          onChange={handleAndroidChange}
        />
      ) : null}

      {Platform.OS === 'ios' ? (
        <Modal
          visible={open}
          transparent
          animationType="slide"
          onRequestClose={() => setOpen(false)}
        >
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
            <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
              <View style={styles.sheetHeader}>
                <TouchableOpacity onPress={() => setOpen(false)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
                <Text style={styles.sheetTitle}>{label.replace(/\s*\*\s*$/, '')}</Text>
                <TouchableOpacity onPress={handleIosConfirm}>
                  <Text style={styles.doneText}>Done</Text>
                </TouchableOpacity>
              </View>
              <DateTimePicker
                value={iosDraftDate}
                mode="date"
                display="spinner"
                themeVariant={isDark ? 'dark' : 'light'}
                maximumDate={maximumDate}
                minimumDate={minimumDate}
                onChange={handleIosChange}
                style={{ width: '100%' }}
              />
            </Pressable>
          </Pressable>
        </Modal>
      ) : null}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  fieldWrap: {
    marginBottom: 14,
  },
  label: {
    fontSize: 13,
    fontWeight: '600' as const,
    color: colors.text,
    marginBottom: 6,
  },
  trigger: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  valueText: {
    fontSize: 15,
    color: colors.text,
  },
  placeholderText: {
    color: colors.textLight,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 6, 28, 0.45)',
    justifyContent: 'flex-end' as const,
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingBottom: 24,
  },
  sheetHeader: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  sheetTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: colors.text,
  },
  cancelText: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.textMuted,
  },
  doneText: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: colors.primary,
  },
});
