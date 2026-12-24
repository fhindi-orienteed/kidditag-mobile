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
import { Colors, Radii } from '../theme';

const FLAG_MAP: Record<SupportedLang, string> = {
  en: '🇬🇧',
  es: '🇪🇸',
  fr: '🇫🇷',
  ar: '🇸🇦',
  he: '🇮🇱',
};

export function LanguageSwitcher() {
  const { currentOption, setLanguage, t } = useLanguage();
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
          color={open ? Colors.primary : Colors.textMuted}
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
                    <Ionicons name="checkmark" size={18} color={Colors.primary} />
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

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  triggerOpen: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  flag: {
    fontSize: 15,
  },
  shortLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.text,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 13, 58, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  menuCard: {
    width: '100%',
    maxWidth: 300,
    backgroundColor: Colors.surface,
    borderRadius: Radii.xl,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    shadowColor: '#140d3a',
    shadowOpacity: 0.16,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 8,
  },
  menuTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: Radii.md,
  },
  optionRowActive: {
    backgroundColor: Colors.primarySoft,
  },
  optionMain: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  optionFlag: {
    fontSize: 18,
  },
  optionLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: Colors.text,
  },
  optionLabelActive: {
    color: Colors.primary,
    fontWeight: '700',
  },
});
