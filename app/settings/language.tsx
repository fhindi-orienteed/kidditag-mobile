import React from 'react';
import {
  Alert,
  DevSettings,
  I18nManager,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  MOBILE_LANGUAGES,
  type MobileLanguageOption,
  type SupportedLang,
  useLanguage,
} from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Radii, ThemeColors } from '../../src/theme';

const LANGUAGE_META: Record<SupportedLang, { flag: string; englishName: string }> = {
  en: { flag: '🇬🇧', englishName: 'English' },
  es: { flag: '🇪🇸', englishName: 'Spanish' },
  fr: { flag: '🇫🇷', englishName: 'French' },
  ar: { flag: '🇸🇦', englishName: 'Arabic' },
  he: { flag: '🇮🇱', englishName: 'Hebrew' },
};

export default function SettingsLanguageScreen() {
  const router = useRouter();
  const { currentOption, setLanguage, t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const handleSelectLanguage = (item: MobileLanguageOption) => {
    if (item.code === currentOption.code) return;

    Alert.alert(
      t('changeLanguageTitle'),
      t('changeLanguageMsg').replace('{{lang}}', item.label),
      [
        { text: t('cancel'), style: 'cancel' },
        {
          text: t('reloadNow'),
          onPress: async () => {
            await setLanguage(item.code);
            const shouldBeRtl = item.dir === 'rtl';
            if (I18nManager.isRTL !== shouldBeRtl) {
              I18nManager.allowRTL(shouldBeRtl);
              I18nManager.forceRTL(shouldBeRtl);
            }
            if (typeof DevSettings?.reload === 'function') {
              DevSettings.reload();
            } else {
              router.replace('/(tabs)');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('selectLanguage')}
        subtitle={`${MOBILE_LANGUAGES.length} ${t('supportedLanguages')}`}
        showBack
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        {MOBILE_LANGUAGES.map((item, idx) => {
          const isSelected = item.code === currentOption.code;
          const meta = LANGUAGE_META[item.code];
          const isLast = idx === MOBILE_LANGUAGES.length - 1;

          return (
            <TouchableOpacity
              key={item.code}
              activeOpacity={0.75}
              onPress={() => handleSelectLanguage(item)}
              style={[
                styles.row,
                !isLast && styles.rowBorder,
                isSelected && styles.rowSelected,
              ]}
            >
              <View style={styles.flagWrap}>
                <Text style={styles.flag}>{meta.flag}</Text>
              </View>

              <View style={{ flex: 1 }}>
                <Text style={[styles.label, isSelected && styles.labelSelected]}>
                  {item.label}
                </Text>
                <Text style={styles.subLabel}>
                  {meta.englishName} · {item.code.toUpperCase()}
                </Text>
              </View>

              {isSelected ? (
                <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
              ) : (
                <View style={styles.radioEmpty} />
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: 8, paddingBottom: 40 },
  row: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 14,
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: 'transparent',
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  rowSelected: {
    backgroundColor: colors.primarySoft,
  },
  flagWrap: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  flag: {
    fontSize: 22,
  },
  label: {
    fontSize: 16,
    fontWeight: '700' as const,
    color: colors.text,
  },
  labelSelected: {
    color: colors.primary,
  },
  subLabel: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
  radioEmpty: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: colors.border,
  },
});
