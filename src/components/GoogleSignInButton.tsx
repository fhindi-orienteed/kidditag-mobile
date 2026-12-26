import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Text, TouchableOpacity, View } from 'react-native';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { Radii, ThemeColors } from '../theme';

interface GoogleSignInButtonProps {
  label?: string;
  onError?: (message: string) => void;
  onRequires2FA?: (tempToken: string) => void;
}

type GoogleSignInModule = typeof import('@react-native-google-signin/google-signin');

function loadNativeGoogleSignIn(): GoogleSignInModule | null {
  if (Platform.OS === 'web') return null;
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    // Native Google Sign-In module is not bundled inside Expo Go
    return null;
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@react-native-google-signin/google-signin') as GoogleSignInModule;
  } catch {
    return null;
  }
}

let isConfigured = false;

export function GoogleSignInButton({
  label = 'Continue with Google',
  onError,
  onRequires2FA,
}: GoogleSignInButtonProps) {
  const { loginWithGoogle } = useAuth();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [submitting, setSubmitting] = useState(false);

  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined;
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || undefined;

  useEffect(() => {
    if (isConfigured) return;
    const mod = loadNativeGoogleSignIn();
    if (!mod || !webClientId) return;
    try {
      mod.GoogleSignin.configure({
        webClientId,
        iosClientId,
        offlineAccess: false,
      });
      isConfigured = true;
    } catch {
      // Handled when user taps the button
    }
  }, [webClientId, iosClientId]);

  const handlePress = async () => {
    onError?.('');

    const mod = loadNativeGoogleSignIn();
    if (!mod) {
      onError?.(
        'Native Google Sign-In requires a development or production build (not available in Expo Go).'
      );
      return;
    }

    if (!webClientId) {
      onError?.('Google Sign-In is not configured for this build.');
      return;
    }

    if (!isConfigured) {
      mod.GoogleSignin.configure({
        webClientId,
        iosClientId,
        offlineAccess: false,
      });
      isConfigured = true;
    }

    setSubmitting(true);
    try {
      if (Platform.OS === 'android') {
        await mod.GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
      }

      const response = await mod.GoogleSignin.signIn();

      if (mod.isCancelledResponse(response)) {
        return;
      }

      if (!mod.isSuccessResponse(response)) {
        onError?.('Google sign in did not complete. Please try again.');
        return;
      }

      let idToken = response.data.idToken;
      if (!idToken) {
        const tokens = await mod.GoogleSignin.getTokens();
        idToken = tokens.idToken;
      }

      if (!idToken) {
        onError?.('Google did not return an ID token. Please check your Google OAuth setup.');
        return;
      }

      const res = await loginWithGoogle(idToken);
      if (res.requires2FA && res.tempToken) {
        onRequires2FA?.(res.tempToken);
      }
    } catch (err: any) {
      if (mod.isErrorWithCode(err)) {
        if (err.code === mod.statusCodes.SIGN_IN_CANCELLED) {
          return;
        }
        if (err.code === mod.statusCodes.IN_PROGRESS) {
          return;
        }
        if (err.code === mod.statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
          onError?.('Google Play Services is not available or outdated on this device.');
          return;
        }
      }
      onError?.(err?.message || 'Google sign in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View>
      <View style={styles.dividerRow}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerText}>{t('or')}</Text>
        <View style={styles.dividerLine} />
      </View>

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={handlePress}
        disabled={submitting}
        style={[styles.googleBtn, submitting && { opacity: 0.65 }]}
      >
        {submitting ? (
          <ActivityIndicator size="small" color={colors.text} />
        ) : (
          <>
            <Ionicons name="logo-google" size={18} color="#EA4335" />
            <Text style={styles.googleBtnText}>{label}</Text>
          </>
        )}
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  dividerRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    marginVertical: 16,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textLight,
    textTransform: 'uppercase' as const,
  },
  googleBtn: {
    height: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 10,
  },
  googleBtnText: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: colors.text,
  },
});
