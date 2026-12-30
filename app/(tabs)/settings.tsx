import React, { useCallback, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import * as LocalAuthentication from 'expo-local-authentication';
import Constants from 'expo-constants';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import api, { WEB_BASE_URL } from '../../src/services/api';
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
  const appVersion = Constants.expoConfig?.version || '1.0.0';

  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(pushStatus === 'granted');
  const [hasPin, setHasPin] = useState(false);
  const [closeModalVisible, setCloseModalVisible] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState('');
  const [closingAccount, setClosingAccount] = useState(false);
  const [closeError, setCloseError] = useState('');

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

  const expectedEmail = (user?.email || '').trim().toLowerCase();
  const isCloseEmailMatch =
    expectedEmail.length > 0 && confirmEmail.trim().toLowerCase() === expectedEmail;

  const openCloseAccountModal = () => {
    setConfirmEmail('');
    setCloseError('');
    setCloseModalVisible(true);
  };

  const handleCloseAccount = async () => {
    if (!isCloseEmailMatch || closingAccount) return;
    setClosingAccount(true);
    setCloseError('');
    try {
      await api.delete('/account/current');
      setCloseModalVisible(false);
      await logout();
    } catch (err: any) {
      setCloseError(err?.message || t('closeAccountFailed'));
    } finally {
      setClosingAccount(false);
    }
  };

  const chevronName = isRtl ? 'chevron-back' : 'chevron-forward';

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('settingsTitle')}
        showBack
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

        {/* Close Account */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={openCloseAccountModal}
          style={styles.closeAccountBtn}
        >
          <Ionicons name="trash-outline" size={17} color={colors.danger} />
          <Text style={styles.closeAccountBtnText}>{t('closeAccountTitle')}</Text>
        </TouchableOpacity>

        <Text style={styles.versionText}>
          KiddiTag {t('appVersionLabel')} {appVersion}
        </Text>
      </ScrollView>

      {/* Close Account Confirmation Modal */}
      <Modal
        visible={closeModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!closingAccount) setCloseModalVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <Pressable
            style={styles.modalBackdrop}
            onPress={() => !closingAccount && setCloseModalVisible(false)}
          >
            <Pressable style={styles.modalCard} onPress={(e) => e.stopPropagation()}>
              <View style={styles.modalTopRow}>
                <View style={styles.dangerIconCircle}>
                  <Ionicons name="warning-outline" size={26} color={colors.danger} />
                </View>
                <TouchableOpacity
                  disabled={closingAccount}
                  onPress={() => setCloseModalVisible(false)}
                  style={styles.modalCloseBtn}
                >
                  <Ionicons name="close" size={20} color={colors.textMuted} />
                </TouchableOpacity>
              </View>

              <Text style={styles.modalTitle}>{t('closeAccountTitle')}</Text>
              <Text style={styles.modalWarning}>{t('closeAccountWarning')}</Text>

              <Text style={styles.modalPrompt}>{t('closeAccountTypePrompt')}</Text>
              {user?.email ? (
                <View style={styles.emailPill}>
                  <Text style={styles.emailPillText}>{user.email}</Text>
                </View>
              ) : null}

              <TextInput
                value={confirmEmail}
                onChangeText={(val) => {
                  setConfirmEmail(val);
                  if (closeError) setCloseError('');
                }}
                placeholder={user?.email || t('emailPlaceholder')}
                placeholderTextColor={colors.textLight}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                style={[styles.confirmInput, isRtl && { textAlign: 'right' }]}
              />

              {closeError ? <Text style={styles.modalError}>{closeError}</Text> : null}

              <View style={styles.modalActions}>
                <PrimaryButton
                  title={t('cancel')}
                  variant="secondary"
                  disabled={closingAccount}
                  onPress={() => setCloseModalVisible(false)}
                  style={{ flex: 1 }}
                />
                <PrimaryButton
                  title={t('closeAccountConfirmBtn')}
                  variant="danger"
                  loading={closingAccount}
                  disabled={!isCloseEmailMatch || closingAccount}
                  onPress={handleCloseAccount}
                  style={{ flex: 1.2 }}
                />
              </View>
            </Pressable>
          </Pressable>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 16 },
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
  closeAccountBtn: {
    marginTop: 12,
    height: 46,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerSoft,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 8,
  },
  closeAccountBtnText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.danger,
  },
  versionText: {
    marginTop: 18,
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textLight,
    textAlign: 'center' as const,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 6, 28, 0.55)',
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    padding: 20,
  },
  modalCard: {
    width: '100%' as const,
    maxWidth: 400,
    backgroundColor: colors.surface,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  modalTopRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 14,
  },
  dangerIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.dangerSoft,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  modalCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.bg,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  modalTitle: {
    fontSize: 19,
    fontWeight: '800' as const,
    color: colors.text,
    marginBottom: 8,
  },
  modalWarning: {
    fontSize: 13,
    color: colors.textBody,
    lineHeight: 19,
    marginBottom: 16,
  },
  modalPrompt: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.text,
    marginBottom: 6,
  },
  emailPill: {
    alignSelf: 'flex-start' as const,
    backgroundColor: colors.dangerSoft,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 12,
  },
  emailPillText: {
    fontSize: 13,
    fontWeight: '700' as const,
    color: colors.danger,
  },
  confirmInput: {
    backgroundColor: colors.bg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
    color: colors.text,
    marginBottom: 12,
  },
  modalError: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.danger,
    marginBottom: 12,
  },
  modalActions: {
    flexDirection: 'row' as const,
    gap: 10,
    marginTop: 4,
  },
});
