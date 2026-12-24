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
import { Card, InputField, PrimaryButton } from '../../src/components/UI';
import { GoogleSignInButton } from '../../src/components/GoogleSignInButton';
import { Colors } from '../../src/theme';

export default function RegisterScreen() {
  const { register } = useAuth();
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
      setError('Please fill in all required fields.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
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
            {successMsg ? (
              <View style={styles.successBox}>
                <Ionicons name="checkmark-circle-outline" size={64} color={Colors.green} />
                <Text style={styles.successTitle}>Account Created</Text>
                <Text style={styles.successText}>{successMsg}</Text>
                <PrimaryButton
                  title="Go to Sign In"
                  onPress={() => router.replace('/(auth)/login')}
                  style={{ width: '100%', marginTop: 18 }}
                />
              </View>
            ) : (
              <>
                <Text style={styles.title}>Create your account</Text>
                <Text style={styles.subtitle}>
                  Start protecting your family with KiddieTag smart safety tags.
                </Text>

                <View style={styles.row}>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="First Name"
                      value={firstName}
                      onChangeText={setFirstName}
                      placeholder="Sarah"
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <InputField
                      label="Last Name"
                      value={lastName}
                      onChangeText={setLastName}
                      placeholder="Sinclair"
                    />
                  </View>
                </View>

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
                  placeholder="At least 6 characters"
                />

                <InputField
                  label="Confirm Password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  secureTextEntry
                  placeholder="Re-enter password"
                />

                {error ? <Text style={styles.errorBanner}>{error}</Text> : null}

                <PrimaryButton title="Create Account" onPress={handleRegister} loading={loading} />

                <GoogleSignInButton
                  label="Sign up with Google"
                  onError={(msg) => setError(msg || null)}
                />

                <View style={styles.footerRow}>
                  <Text style={styles.footerText}>Already have an account? </Text>
                  <Link href="/(auth)/login" asChild>
                    <TouchableOpacity>
                      <Text style={styles.linkText}>Sign in</Text>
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
  brandRow: { alignItems: 'center', marginBottom: 20 },
  logo: { width: 170, height: 48 },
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
