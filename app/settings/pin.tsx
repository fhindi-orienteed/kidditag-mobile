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
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Colors } from '../../src/theme';

export const APP_PIN_STORAGE_KEY = 'kidditag_app_pin';

const KEYPAD_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

export default function SetPinScreen() {
  const router = useRouter();
  const { t } = useLanguage();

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
              color={Colors.primary}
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
                <Ionicons name="refresh-outline" size={24} color={Colors.textMuted} />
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
              <Ionicons name="backspace-outline" size={26} color={Colors.text} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingBottom: 24,
  },
  topBlock: {
    alignItems: 'center',
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
  },
  stepBar: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: 25,
  },
  stepPill: {
    width: 28,
    height: 5,
    borderRadius: 3,
    backgroundColor: Colors.primaryBorder,
  },
  stepPillActive: {
    backgroundColor: Colors.primary,
  },
  dotsSection: {
    alignItems: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: Colors.primaryBorder,
    backgroundColor: Colors.surface,
  },
  pinDotFilled: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  pinDotError: {
    backgroundColor: Colors.danger,
    borderColor: Colors.danger,
  },
  errorSlot: {
    height: 22,
    marginTop: 10,
    justifyContent: 'center',
  },
  errorText: {
    color: Colors.danger,
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
  },
  keypad: {
    gap: 14,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 24,
  },
  keyBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#140d3a',
    shadowOpacity: 0.04,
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
    fontWeight: '700',
    color: Colors.text,
  },
});
