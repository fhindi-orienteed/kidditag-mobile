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
import { WEB_BASE_URL } from '../../src/services/api';
import { Badge, Card, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { APP_PIN_STORAGE_KEY } from '../settings/pin';
import { Colors, Radii } from '../../src/theme';

const BIOMETRIC_STORAGE_KEY = 'kidditag_biometric_enabled';
const DARK_MODE_STORAGE_KEY = 'kidditag_dark_mode';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, pushStatus, enablePushNotifications, logout } = useAuth();
  const { currentOption, lang, isRtl, t } = useLanguage();

  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [darkModeEnabled, setDarkModeEnabled] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(pushStatus === 'granted');
  const [hasPin, setHasPin] = useState(false);

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const [bio, dark, pin] = await Promise.all([
            SecureStore.getItemAsync(BIOMETRIC_STORAGE_KEY),
            SecureStore.getItemAsync(DARK_MODE_STORAGE_KEY),
            SecureStore.getItemAsync(APP_PIN_STORAGE_KEY),
          ]);
          setBiometricEnabled(bio === 'true');
          setDarkModeEnabled(dark === 'true');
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
    setDarkModeEnabled(next);
    try {
      await SecureStore.setItemAsync(DARK_MODE_STORAGE_KEY, String(next));
    } catch {
      // Ignore
    }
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
            <View style={[styles.menuIcon, { backgroundColor: Colors.primarySoft }]}>
              <Ionicons name="shield-checkmark-outline" size={19} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('accountTitle')}</Text>
              <Text style={styles.menuSub}>{t('accountSub')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/settings/profile')}
            style={styles.menuRow}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.blueSoft }]}>
              <Ionicons name="person-outline" size={19} color={Colors.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('personalInfo')}</Text>
              <Text style={styles.menuSub}>{t('personalInfoSub')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={Colors.textLight} />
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
            <View style={[styles.menuIcon, { backgroundColor: Colors.amberSoft }]}>
              <Ionicons name="key-outline" size={19} color={Colors.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('changePasswordTitle')}</Text>
              <Text style={styles.menuSub}>{t('changePasswordSub')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <View style={[styles.menuRow, styles.menuBorder]}>
            <View style={[styles.menuIcon, { backgroundColor: Colors.greenSoft }]}>
              <Ionicons name="finger-print-outline" size={19} color={Colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('manageBiometricTitle')}</Text>
              <Text style={styles.menuSub}>{t('manageBiometricSub')}</Text>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={toggleBiometric}
              trackColor={{ true: Colors.primary, false: Colors.border }}
            />
          </View>

          <View style={styles.menuRow}>
            <View style={[styles.menuIcon, { backgroundColor: Colors.primarySoft }]}>
              <Ionicons name="keypad-outline" size={19} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('setPinTitle')}</Text>
              <Text style={styles.menuSub}>{t('setPinSub')}</Text>
            </View>
            <Switch
              value={hasPin}
              onValueChange={togglePin}
              trackColor={{ true: Colors.primary, false: Colors.border }}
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
            <View style={[styles.menuIcon, { backgroundColor: Colors.blueSoft }]}>
              <Ionicons name="globe-outline" size={19} color={Colors.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('languageTitle')}</Text>
              <Text style={styles.menuSub}>{currentOption.label}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <View style={[styles.menuRow, styles.menuBorder]}>
            <View style={[styles.menuIcon, { backgroundColor: Colors.greenSoft }]}>
              <Ionicons name="notifications-outline" size={19} color={Colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('notificationsTitle')}</Text>
              <Text style={styles.menuSub} numberOfLines={1}>{t('pushNotificationsSub')}</Text>
            </View>
            <Switch
              value={notificationsEnabled || pushStatus === 'granted'}
              onValueChange={toggleNotifications}
              trackColor={{ true: Colors.primary, false: Colors.border }}
            />
          </View>

          <View style={styles.menuRow}>
            <View style={[styles.menuIcon, { backgroundColor: Colors.surfaceSubtle }]}>
              <Ionicons name="moon-outline" size={19} color={Colors.text} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('darkModeTitle')}</Text>
              <Text style={styles.menuSub}>{t('darkModeSub')}</Text>
            </View>
            <Switch
              value={darkModeEnabled}
              onValueChange={toggleDarkMode}
              trackColor={{ true: Colors.primary, false: Colors.border }}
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
            <View style={[styles.menuIcon, { backgroundColor: Colors.greenSoft }]}>
              <Ionicons name="chatbubble-ellipses-outline" size={19} color={Colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('contactUsTitle')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => openWebPage('/about')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.primarySoft }]}>
              <Ionicons name="information-circle-outline" size={19} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('aboutUsTitle')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/settings/about-app')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.blueSoft }]}>
              <Ionicons name="phone-portrait-outline" size={19} color={Colors.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('aboutAppTitle')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => openWebPage('/terms')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.amberSoft }]}>
              <Ionicons name="document-text-outline" size={19} color={Colors.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('termsTitle')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => openWebPage('/privacy')}
            style={styles.menuRow}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.pinkSoft }]}>
              <Ionicons name="lock-closed-outline" size={19} color={Colors.pink} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>{t('privacyPolicyTitle')}</Text>
            </View>
            <Ionicons name={chevronName} size={18} color={Colors.textLight} />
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

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  menuCard: {
    padding: 0,
    overflow: 'hidden',
    marginBottom: 20,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  menuBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  menuSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
