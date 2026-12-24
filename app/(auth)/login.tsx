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
import { Card, InputField, PrimaryButton } from '../../src/components/UI';
import { GoogleSignInButton } from '../../src/components/GoogleSignInButton';
import { Colors } from '../../src/theme';

export default function LoginScreen() {
  const { login, verify2FA } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [tempToken, setTempToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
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
      setError('Please enter the 6-digit verification code.');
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
            {tempToken ? (
              <>
                <Text style={styles.title}>Two-Factor Verification</Text>
                <Text style={styles.subtitle}>
                  Enter the 6-digit code from your authenticator app.
                </Text>

                <InputField
                  label="6-Digit Code"
                  value={otpCode}
                  onChangeText={(t) => setOtpCode(t.replace(/[^0-9]/g, '').slice(0, 6))}
                  keyboardType="number-pad"
                  placeholder="000000"
                  maxLength={6}
                />

                {error ? <Text style={styles.errorBanner}>{error}</Text> : null}

                <PrimaryButton title="Verify & Sign In" onPress={handleVerify2FA} loading={loading} />

                <TouchableOpacity
                  onPress={() => {
                    setTempToken(null);
                    setOtpCode('');
                    setError(null);
                  }}
                  style={styles.backLink}
                >
                  <Text style={styles.linkText}>Back to Sign In</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.title}>Welcome back</Text>
                <Text style={styles.subtitle}>
                  Sign in to manage your children, smart tags, and emergency contacts.
                </Text>

                <InputField
                  label="Email"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="parent@example.com"
                />

                <InputField
                  label="Password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="Enter your password"
                />

                <View style={styles.forgotRow}>
                  <Link href="/(auth)/forgot-password" asChild>
                    <TouchableOpacity>
                      <Text style={styles.linkText}>Forgot password?</Text>
                    </TouchableOpacity>
                  </Link>
                </View>

                {error ? <Text style={styles.errorBanner}>{error}</Text> : null}

                <PrimaryButton title="Sign In" onPress={handleLogin} loading={loading} />

                <GoogleSignInButton
                  label="Continue with Google"
                  onError={(msg) => setError(msg || null)}
                  onRequires2FA={(token) => setTempToken(token)}
                />

                <View style={styles.footerRow}>
                  <Text style={styles.footerText}>Don't have an account? </Text>
                  <Link href="/(auth)/register" asChild>
                    <TouchableOpacity>
                      <Text style={styles.linkText}>Create account</Text>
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
  scroll: { flexGrow: 1, justifyContent: 'center', padding: 20 },
  brandRow: { alignItems: 'center', marginBottom: 24 },
  logo: { width: 170, height: 48 },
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
