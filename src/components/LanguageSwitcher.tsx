import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  MOBILE_LANGUAGES,
  type SupportedLang,
  useLanguage,
} from '../context/LanguageContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { Radii, ThemeColors } from '../theme';

const FLAG_MAP: Record<SupportedLang, string> = {
  en: '🇬🇧',
  es: '🇪🇸',
  fr: '🇫🇷',
  ar: '🇸🇦',
  he: '🇮🇱',
};

export function LanguageSwitcher() {
  const { currentOption, setLanguage, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [open, setOpen] = useState(false);

  const handleSelect = async (code: SupportedLang) => {
    await setLanguage(code);
    setOpen(false);
  };

  return (
    <>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setOpen(true)}
        style={[styles.trigger, open && styles.triggerOpen]}
        accessibilityLabel={t('selectLanguage')}
      >
        <Text style={styles.flag}>{FLAG_MAP[currentOption.code]}</Text>
        <Text style={styles.shortLabel}>{currentOption.shortLabel}</Text>
        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={14}
          color={open ? colors.primary : colors.textMuted}
        />
      </TouchableOpacity>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={styles.menuCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.menuTitle}>{t('selectLanguage')}</Text>
            {MOBILE_LANGUAGES.map((item) => {
              const active = item.code === currentOption.code;
              return (
                <TouchableOpacity
                  key={item.code}
                  activeOpacity={0.75}
                  onPress={() => handleSelect(item.code)}
                  style={[styles.optionRow, active && styles.optionRowActive]}
                >
                  <View style={styles.optionMain}>
                    <Text style={styles.optionFlag}>{FLAG_MAP[item.code]}</Text>
                    <Text style={[styles.optionLabel, active && styles.optionLabelActive]}>
                      {item.label}
                    </Text>
                  </View>
                  {active ? (
                    <Ionicons name="checkmark" size={18} color={colors.primary} />
                  ) : null}
                </TouchableOpacity>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

const createStyles = (colors: ThemeColors) => ({
  trigger: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  triggerOpen: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  flag: {
    fontSize: 15,
  },
  shortLabel: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.text,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 6, 28, 0.55)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: 24,
  },
  menuCard: {
    width: '100%' as const,
    maxWidth: 300,
    backgroundColor: colors.surface,
    borderRadius: Radii.xl,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    shadowColor: '#000000',
    shadowOpacity: 0.2,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  menuTitle: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  optionRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  optionRowActive: {
    backgroundColor: colors.primarySoft,
  },
  optionMain: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
  },
  optionFlag: {
    fontSize: 18,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '600' as const,
    color: colors.text,
  },
  optionLabelActive: {
    color: colors.primary,
    fontWeight: '700' as const,
  },
});
