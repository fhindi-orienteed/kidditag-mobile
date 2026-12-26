import React, { useRef, useState } from 'react';
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { ThemeColors } from '../../src/theme';

export const APP_PIN_STORAGE_KEY = 'kidditag_app_pin';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

export default function SetPinScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [step, setStep] = useState<1 | 2>(1);
  const [firstPin, setFirstPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState<string | null>(null);

  const shakeAnim = useRef(new Animated.Value(0)).current;

  const currentPin = step === 1 ? firstPin : confirmPin;

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -8, duration: 55, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 55, useNativeDriver: true }),
    ]).start();
  };

  const handleDigitPress = async (digit: string) => {
    if (currentPin.length >= 4) return;
    setError(null);

    if (step === 1) {
      const next = firstPin + digit;
      setFirstPin(next);
      if (next.length === 4) {
        setTimeout(() => {
          setStep(2);
        }, 160);
      }
      return;
    }

    const nextConfirm = confirmPin + digit;
    setConfirmPin(nextConfirm);

    if (nextConfirm.length === 4) {
      if (nextConfirm === firstPin) {
        try {
          await SecureStore.setItemAsync(APP_PIN_STORAGE_KEY, firstPin);
          setTimeout(() => {
            router.back();
          }, 140);
        } catch {
          setError('Could not save PIN. Please try again.');
          setConfirmPin('');
        }
      } else {
        triggerShake();
        setError(t('errPasswordMismatch'));
        setTimeout(() => {
          setConfirmPin('');
        }, 380);
      }
    }
  };

  const handleBackspace = () => {
    setError(null);
    if (step === 1) {
      setFirstPin((prev) => prev.slice(0, -1));
    } else if (confirmPin.length > 0) {
      setConfirmPin((prev) => prev.slice(0, -1));
    }
  };

  const handleResetToStep1 = () => {
    setStep(1);
    setFirstPin('');
    setConfirmPin('');
    setError(null);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('setPinTitle')}
        subtitle={`${step} / 2`}
        showBack
      />

      <View style={styles.body}>
        {/* Top Icon & Step Title */}
        <View style={styles.topBlock}>
          <View style={styles.iconCircle}>
            <Ionicons
              name={step === 1 ? 'keypad-outline' : 'checkmark-done-outline'}
              size={32}
              color={colors.primary}
            />
          </View>
          <Text style={styles.title}>
            {step === 1 ? t('enterPinLabel') : t('confirmPinLabel')}
          </Text>

          {/* Step Indicators */}
          <View style={styles.stepBar}>
            <View style={[styles.stepPill, styles.stepPillActive]} />
            <View style={[styles.stepPill, step === 2 && styles.stepPillActive]} />
          </View>
        </View>

        {/* 4 PIN Dots + Error Slot */}
        <View style={styles.dotsSection}>
          <Animated.View
            style={[
              styles.dotsRow,
              { transform: [{ translateX: shakeAnim }] },
            ]}
          >
            {[0, 1, 2, 3].map((idx) => {
              const filled = idx < currentPin.length;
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

          <View style={styles.keypadRow}>
            {step === 2 ? (
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleResetToStep1}
                style={[styles.keyBtn, styles.keyActionBtn]}
                accessibilityLabel="Back to step 1"
              >
                <Ionicons name="refresh-outline" size={24} color={colors.textMuted} />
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
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  body: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  topBlock: {
    alignItems: 'center' as const,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800' as const,
    color: colors.text,
    textAlign: 'center' as const,
  },
  stepBar: {
    flexDirection: 'row' as const,
    gap: 8,
    marginVertical: 25,
  },
  stepPill: {
    width: 28,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.primaryBorder,
  },
  stepPillActive: {
    backgroundColor: colors.primary,
  },
  dotsSection: {
    alignItems: 'center' as const,
  },
  dotsRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 18,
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
    marginTop: 10,
    justifyContent: 'center' as const,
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
});
