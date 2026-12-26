import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import * as Google from 'expo-auth-session/providers/google';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { Radii, ThemeColors } from '../theme';

WebBrowser.maybeCompleteAuthSession();

interface GoogleSignInButtonProps {
  label?: string;
  onError?: (message: string) => void;
  onRequires2FA?: (tempToken: string) => void;
}

interface ConfiguredGoogleButtonProps extends GoogleSignInButtonProps {
  webClientId?: string;
  iosClientId?: string;
  androidClientId?: string;
}

function ConfiguredGoogleButton({
  label = 'Continue with Google',
  onError,
  onRequires2FA,
  webClientId,
  iosClientId,
  androidClientId,
}: ConfiguredGoogleButtonProps) {
  const { loginWithGoogle } = useAuth();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [submitting, setSubmitting] = useState(false);

  const [request, response, promptAsync] = Google.useIdTokenAuthRequest({
    clientId: webClientId,
    webClientId,
    iosClientId,
    androidClientId,
  });

  useEffect(() => {
    if (!response) return;

    if (response.type === 'success') {
      const idToken = response.params?.id_token || response.authentication?.idToken;
      if (!idToken) {
        onError?.('Google did not return an ID token. Please check your OAuth client configuration.');
        return;
      }

      setSubmitting(true);
      loginWithGoogle(idToken)
        .then((res) => {
          if (res.requires2FA && res.tempToken) {
            onRequires2FA?.(res.tempToken);
          }
        })
        .catch((err: any) => {
          onError?.(err?.message || 'Google sign in failed.');
        })
        .finally(() => {
          setSubmitting(false);
        });
    } else if (response.type === 'error') {
      onError?.(response.error?.message || 'Google sign in was interrupted.');
    }
  }, [response, loginWithGoogle, onError, onRequires2FA]);

  const handlePress = async () => {
    onError?.('');
    try {
      await promptAsync();
    } catch (err: any) {
      onError?.(err?.message || 'Could not open Google Sign-In.');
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
        disabled={submitting || !request}
        style={[
          styles.googleBtn,
          (submitting || !request) && { opacity: 0.65 },
        ]}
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

export function GoogleSignInButton(props: GoogleSignInButtonProps) {
  const { t } = useLanguage();
  const styles = useThemedStyles(createStyles);

  const webClientId = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID || undefined;
  const iosClientId = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID || webClientId;
  const androidClientId = process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID || webClientId;

  const isConfigured = Boolean(
    Platform.OS === 'ios'
      ? iosClientId
      : Platform.OS === 'android'
        ? androidClientId
        : webClientId
  );

  // Never invoke Google.useIdTokenAuthRequest when client IDs are missing (prevents standalone crash)
  if (!isConfigured) {
    return (
      <View>
        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>{t('or')}</Text>
          <View style={styles.dividerLine} />
        </View>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() =>
            props.onError?.(
              'Google Sign-In is not configured for this build.'
            )
          }
          style={[styles.googleBtn, { opacity: 0.65 }]}
        >
          <Ionicons name="logo-google" size={18} color="#EA4335" />
          <Text style={styles.googleBtnText}>{props.label || 'Continue with Google'}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <ConfiguredGoogleButton
      {...props}
      webClientId={webClientId}
      iosClientId={iosClientId}
      androidClientId={androidClientId}
    />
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
