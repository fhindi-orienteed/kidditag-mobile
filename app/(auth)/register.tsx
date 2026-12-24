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
import { Link, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { Card, InputField, PrimaryButton } from '../../src/components/UI';
import { GoogleSignInButton } from '../../src/components/GoogleSignInButton';
import { LanguageSwitcher } from '../../src/components/LanguageSwitcher';
import { Colors } from '../../src/theme';

export default function RegisterScreen() {
  const { register } = useAuth();
  const { t, isRtl } = useLanguage();
  const router = useRouter();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleRegister = async () => {
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password) {
      setError(t('errFillAll'));
      return;
    }
    if (password.length < 6) {
      setError(t('errPasswordShort'));
      return;
    }
    if (password !== confirmPassword) {
      setError(t('errPasswordMismatch'));
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const res = await register({ firstName, lastName, email, password });
      setSuccessMsg(
        res.message ||
          'Account created! Please check your email to verify your account, then sign in.'
      );
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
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
            {successMsg ? (
              <View style={styles.successBox}>
                <Ionicons name="checkmark-circle-outline" size={64} color={Colors.green} />
                <Text style={styles.successTitle}>{t('accountCreated')}</Text>
                <Text style={styles.successText}>{successMsg}</Text>
                <PrimaryButton
                  title={t('goToSignIn')}
                  onPress={() => router.replace('/(auth)/login')}
                  style={{ width: '100%', marginTop: 18 }}
                />
              </View>
            ) : (
              <>
                <Text style={[styles.title, textAlignStyle]}>{t('registerTitle')}</Text>
                <Text style={[styles.subtitle, textAlignStyle]}>{t('registerSubtitle')}</Text>

                <View style={[styles.row, isRtl && styles.rowReverse]}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label={t('firstName')}
                      value={firstName}
                      onChangeText={setFirstName}
                      placeholder="Sarah"
                      style={textAlignStyle}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label={t('lastName')}
                      value={lastName}
                      onChangeText={setLastName}
                      placeholder="Sinclair"
                      style={textAlignStyle}
                    />
                  </View>
                </View>

                <InputField
                  label={t('email')}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  textContentType="emailAddress"
                  autoComplete="email"
                  importantForAutofill="yes"
                  placeholder={t('emailPlaceholder')}
                  style={textAlignStyle}
                />

                <InputField
                  label={t('password')}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  textContentType="newPassword"
                  autoComplete="new-password"
                  importantForAutofill="yes"
                  placeholder={t('passwordMinHint')}
                  style={textAlignStyle}
                />

                <InputField
                  label={t('confirmPassword')}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  textContentType="newPassword"
                  autoComplete="new-password"
                  importantForAutofill="yes"
                  placeholder={t('reenterPassword')}
                  style={textAlignStyle}
                />

                {error ? <Text style={[styles.errorBanner, textAlignStyle]}>{error}</Text> : null}

                <PrimaryButton title={t('createAccount')} onPress={handleRegister} loading={loading} />

                <GoogleSignInButton
                  label={t('signUpGoogle')}
                  onError={(msg) => setError(msg || null)}
                />

                <View style={[styles.footerRow, isRtl && styles.rowReverse]}>
                  <Text style={styles.footerText}>{t('alreadyHaveAccount')}</Text>
                  <Link href="/(auth)/login" asChild>
                    <TouchableOpacity>
                      <Text style={styles.linkText}>{t('signInLink')}</Text>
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
  topBarRtl: { justifyContent: 'flex-start' },
  rowReverse: { flexDirection: 'row-reverse' },
  brandRow: { alignItems: 'center', marginBottom: 22 },
  logo: { width: 220, height: 64 },
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20, paddingTop: 10 },
  card: { padding: 22 },
  row: { flexDirection: 'row', gap: 10 },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: 6 },
  subtitle: { fontSize: 14, color: Colors.textMuted, marginBottom: 18, lineHeight: 20 },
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
  successBox: { alignItems: 'center', paddingVertical: 16 },
  successTitle: { fontSize: 20, fontWeight: '800', color: Colors.text, marginTop: 12 },
  successText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
});
