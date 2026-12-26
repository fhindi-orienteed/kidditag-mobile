import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  AppState,
  AppStateStatus,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { PrimaryButton } from './UI';
import { ThemeColors } from '../theme';

export const BIOMETRIC_STORAGE_KEY = 'kidditag_biometric_enabled';
export const APP_PIN_STORAGE_KEY = 'kidditag_app_pin';

interface AppLockOverlayProps {
  ready: boolean;
}

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

export function AppLockOverlay({ ready }: AppLockOverlayProps) {
  const { token, logout } = useAuth();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [locked, setLocked] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [savedPin, setSavedPin] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [authenticating, setAuthenticating] = useState(false);

  const appStateRef = useRef<AppStateStatus>((AppState.currentState as AppStateStatus) || 'active');
  const hasPromptedRef = useRef(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const triggerShake = useCallback(() => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  }, [shakeAnim]);

  const runBiometricPrompt = useCallback(async () => {
    if (authenticating) return;
    setError(null);
    setAuthenticating(true);
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      if (!hasHardware || !isEnrolled) {
        setError('Biometric authentication is not available on this device.');
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock KiddiTag',
        cancelLabel: t('cancel'),
        fallbackLabel: 'Use Passcode',
        disableDeviceFallback: false,
      });

      if (result.success) {
        setLocked(false);
        setPinInput('');
        setError(null);
      } else if (result.error !== 'user_cancel' && result.error !== 'system_cancel') {
        setError('Authentication failed. Please try again.');
      }
    } catch {
      setError('Unable to verify biometrics.');
    } finally {
      setAuthenticating(false);
    }
  }, [authenticating, t]);

  const checkLockRequired = useCallback(async () => {
    if (!token) {
      setLocked(false);
      return;
    }
    try {
      const [bio, pin] = await Promise.all([
        SecureStore.getItemAsync(BIOMETRIC_STORAGE_KEY),
        SecureStore.getItemAsync(APP_PIN_STORAGE_KEY),
      ]);
      const isBio = bio === 'true';
      setBiometricEnabled(isBio);
      setSavedPin(pin || null);

      if (isBio || pin) {
        setLocked(true);
        setPinInput('');
        setError(null);
        hasPromptedRef.current = false;
      } else {
        setLocked(false);
      }
    } catch {
      setLocked(false);
    }
  }, [token]);

  // Check on initial launch / login state change
  useEffect(() => {
    if (!ready) return;
    checkLockRequired();
  }, [ready, token, checkLockRequired]);

  // Re-lock whenever the app returns from background to active
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      const prev = appStateRef.current;
      appStateRef.current = nextState;
      if (prev === 'background' && nextState === 'active' && token) {
        checkLockRequired();
      }
    });
    return () => sub.remove();
  }, [token, checkLockRequired]);

  // Auto-trigger biometric prompt once locked and splash screen is ready
  useEffect(() => {
    if (ready && locked && biometricEnabled && !hasPromptedRef.current) {
      hasPromptedRef.current = true;
      const timer = setTimeout(() => {
        runBiometricPrompt();
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [ready, locked, biometricEnabled, runBiometricPrompt]);

  const handleDigitPress = (digit: string) => {
    if (!savedPin || pinInput.length >= 4) return;
    const next = pinInput + digit;
    setPinInput(next);
    setError(null);

    if (next.length === 4) {
      if (next === savedPin) {
        setTimeout(() => {
          setLocked(false);
          setPinInput('');
          setError(null);
        }, 120);
      } else {
        triggerShake();
        setError('Incorrect PIN. Please try again.');
        setTimeout(() => {
          setPinInput('');
        }, 380);
      }
    }
  };

  const handleBackspace = () => {
    if (pinInput.length === 0) return;
    setPinInput((prev) => prev.slice(0, -1));
    setError(null);
  };

  if (!locked || !token) return null;

  return (
    <View style={styles.overlay}>
      <SafeAreaView style={styles.safe}>
        <View style={styles.headerBlock}>
          <Image
            source={require('../../assets/splash-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>
            {savedPin ? 'Enter PIN' : 'App Locked'}
          </Text>
          <Text style={styles.subtitle}>
            {savedPin
              ? 'Enter your 4-digit PIN to unlock KiddiTag'
              : 'Authenticate with Face ID or Fingerprint to continue'}
          </Text>
        </View>

        {savedPin ? (
          <View style={styles.keypadSection}>
            {/* 4 PIN Dots */}
            <Animated.View
              style={[
                styles.dotsRow,
                { transform: [{ translateX: shakeAnim }] },
              ]}
            >
              {[0, 1, 2, 3].map((idx) => {
                const filled = idx < pinInput.length;
                return (
                  <View
                    key={idx}
                    style={[
                      styles.pinDot,
                      filled && styles.pinDotFilled,
                      error ? styles.pinDotError : null,
                    ]}
                  />
                );
              })}
            </Animated.View>

            <View style={styles.errorSlot}>
              {error ? <Text style={styles.errorText}>{error}</Text> : null}
            </View>

            {/* Numeric Keypad */}
            <View style={styles.keypad}>
              {KEYPAD_ROWS.map((row, rIdx) => (
                <View key={rIdx} style={styles.keypadRow}>
                  {row.map((digit) => (
                    <TouchableOpacity
                      key={digit}
                      activeOpacity={0.65}
                      onPress={() => handleDigitPress(digit)}
                      style={styles.keyBtn}
                    >
                      <Text style={styles.keyText}>{digit}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ))}

              {/* Bottom Row: Biometric (optional) | 0 | Backspace */}
              <View style={styles.keypadRow}>
                {biometricEnabled ? (
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={runBiometricPrompt}
                    style={[styles.keyBtn, styles.keyActionBtn]}
                    accessibilityLabel="Unlock with Biometrics"
                  >
                    <Ionicons name="finger-print-outline" size={28} color={colors.primary} />
                  </TouchableOpacity>
                ) : (
                  <View style={styles.keyPlaceholder} />
                )}

                <TouchableOpacity
                  activeOpacity={0.65}
                  onPress={() => handleDigitPress('0')}
                  style={styles.keyBtn}
                >
                  <Text style={styles.keyText}>0</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleBackspace}
                  style={[styles.keyBtn, styles.keyActionBtn]}
                  accessibilityLabel="Delete digit"
                >
                  <Ionicons name="backspace-outline" size={26} color={colors.text} />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        ) : (
          <View style={styles.bioOnlySection}>
            <View style={styles.lockIcon}>
              <Ionicons name="finger-print-outline" size={38} color={colors.primary} />
            </View>
            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            <PrimaryButton
              title="Unlock with Biometrics"
              onPress={runBiometricPrompt}
              loading={authenticating}
              style={{ width: '100%', maxWidth: 280, marginTop: 12 }}
            />
          </View>
        )}

        <TouchableOpacity
          onPress={async () => {
            setLocked(false);
            await logout();
          }}
          style={styles.signOutLink}
        >
          <Text style={styles.signOutText}>{t('signOut')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  overlay: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.bg,
    zIndex: 9998,
  },
  safe: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  headerBlock: {
    alignItems: 'center' as const,
    marginVertical: 20,
  },
  logo: {
    width: 170,
    height: 90,
    marginBottom: 14,
  },
  title: {
    fontSize: 22,
    fontWeight: '800' as const,
    color: colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center' as const,
  },
  keypadSection: {
    width: '100%' as const,
    alignItems: 'center' as const,
  },
  dotsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 18,
    marginBottom: 10,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.surface,
  },
  pinDotFilled: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  pinDotError: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  errorSlot: {
    height: 22,
    justifyContent: 'center' as const,
    marginBottom: 14,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600' as const,
    textAlign: 'center' as const,
  },
  keypad: {
    gap: 14,
  },
  keypadRow: {
    flexDirection: 'row' as const,
    justifyContent: 'center' as const,
    gap: 24,
  },
  keyBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    shadowColor: '#000000',
    shadowOpacity: 0.06,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  keyActionBtn: {
    backgroundColor: 'transparent',
    borderColor: 'transparent',
    shadowOpacity: 0,
    elevation: 0,
  },
  keyPlaceholder: {
    width: 72,
    height: 72,
  },
  keyText: {
    fontSize: 26,
    fontWeight: '700' as const,
    color: colors.text,
  },
  bioOnlySection: {
    width: '100%' as const,
    alignItems: 'center' as const,
  },
  lockIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 14,
  },
  signOutLink: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.danger,
  },
});
