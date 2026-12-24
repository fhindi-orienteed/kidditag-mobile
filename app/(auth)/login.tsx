import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { Card, InputField, PrimaryButton } from '../../src/components/UI';
import { GoogleSignInButton } from '../../src/components/GoogleSignInButton';
import { LanguageSwitcher } from '../../src/components/LanguageSwitcher';
import { Colors } from '../../src/theme';

export default function LoginScreen() {
  const { login, verify2FA } = useAuth();
  const { t, isRtl } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  const handleVerify2FA = async () => {
    if (!tempToken || otpCode.trim().length < 6) {
      setError(t('errInvalidOtp'));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await verify2FA(tempToken, otpCode);
    } catch (err: any) {
      setError(err.message || 'Invalid verification code.');
    } finally {
      setLoading(false);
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
            <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          </View>

          <Card style={styles.card}>
            {tempToken ? (
              <>
                <Text style={[styles.title, textAlignStyle]}>{t('twoFactorTitle')}</Text>
                <Text style={[styles.subtitle, textAlignStyle]}>{t('twoFactorSubtitle')}</Text>

                <InputField
                  label={t('sixDigitCode')}
                  value={otpCode}
                  onChangeText={(val) => setOtpCode(val.replace(/[^0-9]/g, '').slice(0, 6))}
                  keyboardType="number-pad"
                  placeholder="000000"
                  maxLength={6}
                />

                {error ? <Text style={[styles.errorBanner, textAlignStyle]}>{error}</Text> : null}

                <PrimaryButton title={t('verifyAndSignIn')} onPress={handleVerify2FA} loading={loading} />

                <TouchableOpacity
                  onPress={() => {
                    setTempToken(null);
                    setOtpCode('');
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
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 4,
  },
  topBarRtl: {
    justifyContent: 'flex-start',
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  brandRow: {
    alignItems: 'center',
    marginBottom: 24,
  },
  logo: { width: 220, height: 64 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20, paddingTop: 10 },
  card: { padding: 22 },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: 6 },
  subtitle: { fontSize: 14, color: Colors.textMuted, marginBottom: 20, lineHeight: 20 },
  forgotRow: { alignItems: 'flex-end', marginTop: -6, marginBottom: 16 },
  errorBanner: {
    color: Colors.danger,
    backgroundColor: Colors.dangerSoft,
    padding: 10,
    borderRadius: 10,
    fontSize: 13,
    marginBottom: 14,
  },
  footerRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 18 },
  footerText: { fontSize: 14, color: Colors.textMuted },
  linkText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  backLink: { alignItems: 'center', marginTop: 16 },
});
