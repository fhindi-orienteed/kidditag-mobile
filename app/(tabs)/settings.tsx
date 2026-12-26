import React, { useCallback, useState } from 'react';
import {
  Alert,
  Linking,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import { WEB_BASE_URL } from '../../src/services/api';
import { Card, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { APP_PIN_STORAGE_KEY } from '../settings/pin';
import { Radii, ThemeColors } from '../../src/theme';

const BIOMETRIC_STORAGE_KEY = 'kidditag_biometric_enabled';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, pushStatus, enablePushNotifications, logout } = useAuth();
  const { currentOption, lang, isRtl, t } = useLanguage();
  const { colors, isDark, setDarkMode } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(pushStatus === 'granted');
  const [hasPin, setHasPin] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const [bio, pin] = await Promise.all([
            SecureStore.getItemAsync(BIOMETRIC_STORAGE_KEY),
            SecureStore.getItemAsync(APP_PIN_STORAGE_KEY),
          ]);
          setBiometricEnabled(bio === 'true');
          setHasPin(Boolean(pin));
        } catch {
          // Ignore storage read errors
        }
      })();
    }, [])
  );

  const toggleBiometric = async (next: boolean) => {
    if (next) {
      try {
        const hasHardware = await LocalAuthentication.hasHardwareAsync();
        const isEnrolled = await LocalAuthentication.isEnrolledAsync();
        if (!hasHardware || !isEnrolled) {
          Alert.alert(
            t('manageBiometricTitle'),
            'Biometric authentication (Face ID / Fingerprint) is not set up on this device.'
          );
          return;
        }
        const auth = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Confirm biometrics to enable app lock',
          cancelLabel: t('cancel'),
        });
        if (!auth.success) {
          return;
        }
      } catch {
        Alert.alert(t('error'), 'Could not verify biometric hardware.');
        return;
      }
    }

    setBiometricEnabled(next);
    try {
      await SecureStore.setItemAsync(BIOMETRIC_STORAGE_KEY, String(next));
    } catch {
      // Ignore
    }
  };

  const toggleDarkMode = async (next: boolean) => {
    await setDarkMode(next);
  };

  const toggleNotifications = async (next: boolean) => {
    if (next) {
      const res = await enablePushNotifications();
      setNotificationsEnabled(res.ok);
      if (!res.ok) {
        Alert.alert(t('notificationsTitle'), res.message);
      }
    } else {
      setNotificationsEnabled(false);
    }
  };

  const togglePin = async (next: boolean) => {
    if (next) {
      router.push('/settings/pin');
    } else {
      setHasPin(false);
      try {
        await SecureStore.deleteItemAsync(APP_PIN_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
  };

  const openWebPage = (path: string) => {
    Linking.openURL(`${WEB_BASE_URL}/${lang}${path}`);
  };

  const handleLogout = () => {
    Alert.alert(t('signOut'), t('signOutConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('signOut'), style: 'destructive', onPress: () => logout() },
    ]);
  };

  const chevronName = isRtl ? 'chevron-back' : 'chevron-forward';

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('settingsTitle')}
        subtitle={user?.email || t('settingsSubtitle')}
        showBell
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        {/* 1. General */}
        <Text style={styles.sectionLabel}>{t('sectionGeneral')}</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/settings/account')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="shield-checkmark-outline" size={19} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('accountTitle')}</Text>
              <Text style={styles.menuSub}>{t('accountSub')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/settings/profile')}
            style={styles.menuRow}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.blueSoft }]}>
              <Ionicons name="person-outline" size={19} color={colors.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('personalInfo')}</Text>
              <Text style={styles.menuSub}>{t('personalInfoSub')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={colors.textLight} />
          </TouchableOpacity>
        </Card>

        {/* 2. Security */}
        <Text style={styles.sectionLabel}>{t('sectionSecurity')}</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/settings/change-password')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.amberSoft }]}>
              <Ionicons name="key-outline" size={19} color={colors.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('changePasswordTitle')}</Text>
              <Text style={styles.menuSub}>{t('changePasswordSub')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={colors.textLight} />
          </TouchableOpacity>

          <View style={[styles.menuRow, styles.menuBorder]}>
            <View style={[styles.menuIcon, { backgroundColor: colors.greenSoft }]}>
              <Ionicons name="finger-print-outline" size={19} color={colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('manageBiometricTitle')}</Text>
              <Text style={styles.menuSub}>{t('manageBiometricSub')}</Text>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={toggleBiometric}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>

          <View style={styles.menuRow}>
            <View style={[styles.menuIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="keypad-outline" size={19} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('setPinTitle')}</Text>
              <Text style={styles.menuSub}>{t('setPinSub')}</Text>
            </View>
            <Switch
              value={hasPin}
              onValueChange={togglePin}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
        </Card>

        {/* 3. Application Settings */}
        <Text style={styles.sectionLabel}>{t('sectionAppSettings')}</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/settings/language')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.blueSoft }]}>
              <Ionicons name="globe-outline" size={19} color={colors.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('languageTitle')}</Text>
              <Text style={styles.menuSub}>{currentOption.label}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={colors.textLight} />
          </TouchableOpacity>

          <View style={[styles.menuRow, styles.menuBorder]}>
            <View style={[styles.menuIcon, { backgroundColor: colors.greenSoft }]}>
              <Ionicons name="notifications-outline" size={19} color={colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('notificationsTitle')}</Text>
              <Text style={styles.menuSub} numberOfLines={1}>{t('pushNotificationsSub')}</Text>
            </View>
            <Switch
              value={notificationsEnabled || pushStatus === 'granted'}
              onValueChange={toggleNotifications}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>

          <View style={styles.menuRow}>
            <View style={[styles.menuIcon, { backgroundColor: colors.surfaceSubtle }]}>
              <Ionicons name={isDark ? 'moon' : 'moon-outline'} size={19} color={colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('darkModeTitle')}</Text>
              <Text style={styles.menuSub}>{t('darkModeSub')}</Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleDarkMode}
              trackColor={{ true: colors.primary, false: colors.border }}
            />
          </View>
        </Card>

        {/* 4. About & Support */}
        <Text style={styles.sectionLabel}>{t('sectionAboutSupport')}</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => openWebPage('/contact')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.greenSoft }]}>
              <Ionicons name="chatbubble-ellipses-outline" size={19} color={colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('contactUsTitle')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => openWebPage('/about')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="information-circle-outline" size={19} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('aboutUsTitle')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/settings/about-app')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.blueSoft }]}>
              <Ionicons name="phone-portrait-outline" size={19} color={colors.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('aboutAppTitle')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => openWebPage('/terms')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.amberSoft }]}>
              <Ionicons name="document-text-outline" size={19} color={colors.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('termsTitle')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => openWebPage('/privacy')}
            style={styles.menuRow}
          >
            <View style={[styles.menuIcon, { backgroundColor: colors.pinkSoft }]}>
              <Ionicons name="lock-closed-outline" size={19} color={colors.pink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('privacyPolicyTitle')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={colors.textLight} />
          </TouchableOpacity>
        </Card>

        {/* Sign Out */}
        <PrimaryButton
          title={t('signOut')}
          variant="danger"
          onPress={handleLogout}
          style={{ marginTop: 6 }}
        />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700' as const,
    color: colors.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  menuCard: {
    padding: 0,
    overflow: 'hidden' as const,
    marginBottom: 20,
  },
  menuRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  menuBorder: {
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: colors.text,
  },
  menuSub: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: 2,
  },
});
