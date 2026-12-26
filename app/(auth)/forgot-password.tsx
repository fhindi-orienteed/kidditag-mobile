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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import api from '../../src/services/api';
import { useLanguage } from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import { InputField, PrimaryButton } from '../../src/components/UI';
import { LanguageSwitcher } from '../../src/components/LanguageSwitcher';
import { ThemeColors } from '../../src/theme';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { t, isRtl } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError(t('errEnterEmail'));
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await api.post('/auth/forgot-password', { email: email.trim().toLowerCase() });
      setSent(true);
    } catch (err: any) {
      setError(err.message || 'Failed to send reset link.');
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
            <Image source={require('../../assets/splash-logo.png')} style={styles.logo} resizeMode="contain" />
          </View>

          <View style={styles.form}>
            {sent ? (
              <View style={styles.successBox}>
                <Ionicons name="checkmark-circle-outline" size={64} color={colors.green} />
                <Text style={styles.successTitle}>{t('recoverySent')}</Text>
                <Text style={styles.successText}>
                  If an account exists for {email}, you will receive password reset instructions shortly.
                </Text>
                <PrimaryButton
                  title={t('returnToSignIn')}
                  onPress={() => router.replace('/(auth)/login')}
                  style={{ width: '100%', marginTop: 18 }}
                />
              </View>
            ) : (
              <>
                <Text style={[styles.title, textAlignStyle]}>{t('resetTitle')}</Text>
                <Text style={[styles.subtitle, textAlignStyle]}>{t('resetSubtitle')}</Text>

                <InputField
                  label={t('email')}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder={t('emailPlaceholder')}
                  style={textAlignStyle}
                />

                {error ? <Text style={[styles.errorBanner, textAlignStyle]}>{error}</Text> : null}

                <PrimaryButton title={t('sendResetLink')} onPress={handleSubmit} loading={loading} />

                <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
                  <Text style={styles.linkText}>{t('backToSignIn')}</Text>
                </TouchableOpacity>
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
  topBarRtl: { justifyContent: 'flex-start' as const },
  rowReverse: { flexDirection: 'row-reverse' as const },
  brandRow: { alignItems: 'center' as const, marginBottom: 20 },
  logo: { width: 220, height: 120 },
  scroll: { flexGrow: 1, justifyContent: 'center' as const, paddingHorizontal: 24, paddingTop: 10, paddingBottom: 32 },
  form: { width: '100%' as const },
  title: { fontSize: 22, fontWeight: '800' as const, color: colors.text, marginBottom: 6 },
  subtitle: { fontSize: 14, color: colors.textMuted, marginBottom: 20, lineHeight: 20 },
  errorBanner: {
    color: colors.danger,
    backgroundColor: colors.dangerSoft,
    padding: 10,
    borderRadius: 10,
    fontSize: 13,
    marginBottom: 14,
  },
  backLink: { alignItems: 'center' as const, marginTop: 16 },
  linkText: { fontSize: 14, fontWeight: '700' as const, color: colors.primary },
  successBox: { alignItems: 'center' as const, paddingVertical: 16 },
  successTitle: { fontSize: 20, fontWeight: '800' as const, color: colors.text, marginTop: 12 },
  successText: { fontSize: 14, color: colors.textMuted, textAlign: 'center' as const, marginTop: 8, lineHeight: 20 },
});
