import React, { useEffect, useRef, useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useThemedStyles } from '../../src/context/ThemeContext';
import { InputField, PrimaryButton } from '../../src/components/UI';
import { GoogleSignInButton } from '../../src/components/GoogleSignInButton';
import { LanguageSwitcher } from '../../src/components/LanguageSwitcher';
import { ThemeColors } from '../../src/theme';

export default function LoginScreen() {
  const { login, verify2FA } = useAuth();
  const { t, isRtl } = useLanguage();
  const styles = useThemedStyles(createStyles);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [focusedOtpIdx, setFocusedOtpIdx] = useState<number>(0);
  const otpRefs = useRef<Array<React.ComponentRef<typeof TextInput> | null>>([]);
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otpCode = otpDigits.join('');

  useEffect(() => {
    if (tempToken) {
      setOtpDigits(['', '', '', '', '', '']);
      setFocusedOtpIdx(0);
      setTimeout(() => otpRefs.current[0]?.focus(), 120);
    }
  }, [tempToken]);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError(t('errMissingCreds'));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await login(email, password);
      if (res.requires2FA && res.tempToken) {
        setTempToken(res.tempToken);
      }
    } catch (err: any) {
      setError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (codeOverride?: string) => {
    const code = (codeOverride ?? otpCode).trim();
    if (!tempToken || code.length < 6) {
      setError(t('errInvalidOtp'));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await verify2FA(tempToken, code);
    } catch (err: any) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index: number, value: string) => {
    const cleaned = value.replace(/[^0-9]/g, '');
    setError(null);

    // Handle full/multi-digit paste or OTP autofill
    if (cleaned.length > 1) {
      const next = [...otpDigits];
      const chars = cleaned.slice(0, 6).split('');
      chars.forEach((ch, idx) => {
        next[idx] = ch;
      });
      setOtpDigits(next);
      const nextFocus = Math.min(chars.length, 5);
      otpRefs.current[nextFocus]?.focus();
      if (next.every((d) => d.length === 1)) {
        handleVerify2FA(next.join(''));
      }
      return;
    }

    const next = [...otpDigits];
    next[index] = cleaned;
    setOtpDigits(next);

    if (cleaned && index < 5) {
      otpRefs.current[index + 1]?.focus();
    } else if (cleaned && index === 5 && next.every((d) => d.length === 1)) {
      handleVerify2FA(next.join(''));
    }
  };

  const handleOtpKeyPress = (index: number, key: string) => {
    if (key === 'Backspace' && !otpDigits[index] && index > 0) {
      const next = [...otpDigits];
      next[index - 1] = '';
      setOtpDigits(next);
      otpRefs.current[index - 1]?.focus();
    }
  };

  const textAlignStyle = isRtl ? ({ textAlign: 'right' } as const) : ({ textAlign: 'left' } as const);

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <View style={[styles.topBar, isRtl && styles.topBarRtl]}>
          <LanguageSwitcher />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brandRow}>
            <Image source={require('../../assets/splash-logo.png')} style={styles.logo} resizeMode="contain" />
          </View>

          <View style={styles.form}>
            {tempToken ? (
              <>
                <Text style={[styles.title, textAlignStyle]}>{t('twoFactorTitle')}</Text>
                <Text style={[styles.subtitle, textAlignStyle]}>{t('twoFactorSubtitle')}</Text>

                <Text style={[styles.otpLabel, textAlignStyle]}>{t('sixDigitCode')}</Text>
                <View style={styles.otpRow}>
                  {otpDigits.map((digit, idx) => {
                    const isFocused = focusedOtpIdx === idx;
                    const isFilled = digit.length > 0;
                    return (
                      <TextInput
                        key={idx}
                        ref={(el) => {
                          otpRefs.current[idx] = el;
                        }}
                        value={digit}
                        onChangeText={(val) => handleOtpChange(idx, val)}
                        onKeyPress={({ nativeEvent }) => handleOtpKeyPress(idx, nativeEvent.key)}
                        onFocus={() => setFocusedOtpIdx(idx)}
                        keyboardType="number-pad"
                        textContentType="oneTimeCode"
                        autoComplete={idx === 0 ? 'one-time-code' : 'off'}
                        maxLength={6}
                        selectTextOnFocus
                        style={[
                          styles.otpBox,
                          isFilled && styles.otpBoxFilled,
                          isFocused && styles.otpBoxFocused,
                        ]}
                      />
                    );
                  })}
                </View>

                {error ? <Text style={[styles.errorBanner, textAlignStyle]}>{error}</Text> : null}

                <PrimaryButton
                  title={t('verifyAndSignIn')}
                  onPress={() => handleVerify2FA()}
                  loading={loading}
                />

                <TouchableOpacity
                  onPress={() => {
                    setTempToken(null);
                    setOtpDigits(['', '', '', '', '', '']);
                    setError(null);
                  }}
                  style={styles.backLink}
                >
                  <Text style={styles.linkText}>{t('backToSignIn')}</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={[styles.title, textAlignStyle]}>{t('welcomeBack')}</Text>
                <Text style={[styles.subtitle, textAlignStyle]}>{t('loginSubtitle')}</Text>

                <InputField
                  label={t('email')}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="username"
                  autoComplete="username"
                  importantForAutofill="yes"
                  placeholder={t('emailPlaceholder')}
                  style={textAlignStyle}
                />

                <InputField
                  label={t('password')}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  textContentType="password"
                  autoComplete="current-password"
                  importantForAutofill="yes"
                  placeholder={t('passwordPlaceholder')}
                  style={textAlignStyle}
                />

                <View style={[styles.forgotRow, isRtl && { alignItems: 'flex-start' }]}>
                  <Link href="/(auth)/forgot-password" asChild>
                    <TouchableOpacity>
                      <Text style={styles.linkText}>{t('forgotPassword')}</Text>
                    </TouchableOpacity>
                  </Link>
                </View>

                {error ? <Text style={[styles.errorBanner, textAlignStyle]}>{error}</Text> : null}

                <PrimaryButton title={t('signIn')} onPress={handleLogin} loading={loading} />

                <GoogleSignInButton
                  label={t('continueGoogle')}
                  onError={(msg) => setError(msg || null)}
                  onRequires2FA={(token) => setTempToken(token)}
                />

                <View style={[styles.footerRow, isRtl && styles.rowReverse]}>
                  <Text style={styles.footerText}>{t('noAccount')}</Text>
                  <Link href="/(auth)/register" asChild>
                    <TouchableOpacity>
                      <Text style={styles.linkText}>{t('createAccount')}</Text>
                    </TouchableOpacity>
                  </Link>
                </View>
              </>
            )}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const createStyles = (colors: ThemeColors) => ({
  safe: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'flex-end' as const,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 4,
  },
  topBarRtl: {
    justifyContent: 'flex-start' as const,
  },
  rowReverse: {
    flexDirection: 'row-reverse' as const,
  },
  brandRow: {
    alignItems: 'center' as const,
    marginBottom: 20,
  },
  logo: { width: 220, height: 120 },
  scroll: { flexGrow: 1, justifyContent: 'center' as const, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 32 },
  form: { width: '100%' as const },
  title: { fontSize: 22, fontWeight: '800' as const, color: colors.text, marginBottom: 6 },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 20, lineHeight: 20 },
  otpLabel: { fontSize: 13, fontWeight: '600' as const, color: colors.text, marginBottom: 10 },
  otpRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    gap: 8,
    marginBottom: 18,
    direction: 'ltr' as const,
  },
  otpBox: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    textAlign: 'center' as const,
    fontSize: 22,
    fontWeight: '800' as const,
    color: colors.text,
  },
  otpBoxFilled: {
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primarySoft,
  },
  otpBoxFocused: {
    borderColor: colors.primary,
  },
  forgotRow: { alignItems: 'flex-end' as const, marginTop: -6, marginBottom: 16 },
  errorBanner: {
    color: colors.danger,
    backgroundColor: colors.dangerSoft,
    padding: 10,
    borderRadius: 10,
    fontSize: 13,
    marginBottom: 14,
  },
  footerRow: { flexDirection: 'row' as const, justifyContent: 'center' as const, marginTop: 18 },
  footerText: { fontSize: 14, color: colors.textMuted },
  linkText: { fontSize: 14, fontWeight: '700' as const, color: colors.primary },
  backLink: { alignItems: 'center' as const, marginTop: 16 },
});
