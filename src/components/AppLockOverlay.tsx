import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  AppStateStatus,
  Image,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { PrimaryButton } from './UI';
import { Colors, Radii } from '../theme';

export const BIOMETRIC_STORAGE_KEY = 'kidditag_biometric_enabled';
export const APP_PIN_STORAGE_KEY = 'kidditag_app_pin';

interface AppLockOverlayProps {
  ready: boolean;
}

export function AppLockOverlay({ ready }: AppLockOverlayProps) {
  const { token, logout } = useAuth();
  const { t } = useLanguage();

  const [locked, setLocked] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [savedPin, setSavedPin] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [authenticating, setAuthenticating] = useState(false);

  const appStateRef = useRef<AppStateStatus>((AppState.currentState as AppStateStatus) || 'active');
  const hasPromptedRef = useRef(false);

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

  const handlePinChange = (val: string) => {
    const digits = val.replace(/[^0-9]/g, '').slice(0, 4);
    setPinInput(digits);
    setError(null);

    if (digits.length === 4 && savedPin) {
      if (digits === savedPin) {
        setLocked(false);
        setPinInput('');
        setError(null);
      } else {
        setError('Incorrect PIN. Please try again.');
        setPinInput('');
      }
    }
  };

  if (!locked || !token) return null;

  return (
    <View style={styles.overlay}>
      <View style={styles.card}>
        <Image
          source={require('../../assets/splash-logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={styles.lockIcon}>
          <Ionicons
            name={biometricEnabled ? 'finger-print-outline' : 'lock-closed-outline'}
            size={34}
            color={Colors.primary}
          />
        </View>

        <Text style={styles.title}>App Locked</Text>
        <Text style={styles.subtitle}>
          {biometricEnabled
            ? 'Authenticate with Face ID or Fingerprint to continue.'
            : 'Enter your 4-digit PIN to unlock KiddiTag.'}
        </Text>

        {savedPin ? (
          <View style={styles.pinWrap}>
            <TextInput
              value={pinInput}
              onChangeText={handlePinChange}
              keyboardType="number-pad"
              secureTextEntry
              maxLength={4}
              placeholder="••••"
              placeholderTextColor={Colors.textLight}
              style={styles.pinInput}
            />
          </View>
        ) : null}

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        {biometricEnabled ? (
          <PrimaryButton
            title="Unlock with Biometrics"
            onPress={runBiometricPrompt}
            loading={authenticating}
            style={{ width: '100%', marginTop: 8 }}
          />
        ) : null}

        <TouchableOpacity
          onPress={async () => {
            setLocked(false);
            await logout();
          }}
          style={styles.signOutLink}
        >
          <Text style={styles.signOutText}>{t('signOut')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    zIndex: 9998,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
  },
  logo: {
    width: 190,
    height: 100,
    marginBottom: 20,
  },
  lockIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: Colors.text,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  pinWrap: {
    width: '100%',
    marginBottom: 12,
  },
  pinInput: {
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radii.md,
    paddingVertical: 14,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: 12,
    textAlign: 'center',
    color: Colors.text,
  },
  errorText: {
    color: Colors.danger,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
    textAlign: 'center',
  },
  signOutLink: {
    marginTop: 22,
    padding: 8,
  },
  signOutText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.danger,
  },
});
