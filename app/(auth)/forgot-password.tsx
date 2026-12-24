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
import { Card, InputField, PrimaryButton } from '../../src/components/UI';
import { Colors } from '../../src/theme';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (!email.trim()) {
      setError('Please enter your account email.');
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

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.brandRow}>
            <Image source={require('../../assets/logo.png')} style={styles.logo} resizeMode="contain" />
          </View>

          <Card style={styles.card}>
            {sent ? (
              <View style={styles.successBox}>
                <Ionicons name="checkmark-circle-outline" size={64} color={Colors.green} />
                <Text style={styles.successTitle}>Recovery Link Sent</Text>
                <Text style={styles.successText}>
                  If an account exists for {email}, you will receive password reset instructions shortly.
                </Text>
                <PrimaryButton
                  title="Return to Sign In"
                  onPress={() => router.replace('/(auth)/login')}
                  style={{ width: '100%', marginTop: 18 }}
                />
              </View>
            ) : (
              <>
                <Text style={styles.title}>Reset Password</Text>
                <Text style={styles.subtitle}>
                  Enter your email and we will send you a secure link to reset your password.
                </Text>

                <InputField
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="parent@example.com"
                />

                {error ? <Text style={styles.errorBanner}>{error}</Text> : null}

                <PrimaryButton title="Send Reset Link" onPress={handleSubmit} loading={loading} />

                <TouchableOpacity onPress={() => router.back()} style={styles.backLink}>
                  <Text style={styles.linkText}>Back to Sign In</Text>
                </TouchableOpacity>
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
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brandRow: { alignItems: 'center', marginBottom: 24 },
  logo: { width: 170, height: 48 },
  card: { padding: 22 },
  title: { fontSize: 22, fontWeight: '800', color: Colors.text, marginBottom: 6 },
  subtitle: { fontSize: 14, color: Colors.textMuted, marginBottom: 20, lineHeight: 20 },
  errorBanner: {
    color: Colors.danger,
    backgroundColor: Colors.dangerSoft,
    padding: 10,
    borderRadius: 10,
    fontSize: 13,
    marginBottom: 14,
  },
  backLink: { alignItems: 'center', marginTop: 16 },
  linkText: { fontSize: 14, fontWeight: '700', color: Colors.primary },
  successBox: { alignItems: 'center', paddingVertical: 16 },
  successTitle: { fontSize: 20, fontWeight: '800', color: Colors.text, marginTop: 12 },
  successText: { fontSize: 14, color: Colors.textMuted, textAlign: 'center', marginTop: 8, lineHeight: 20 },
});
