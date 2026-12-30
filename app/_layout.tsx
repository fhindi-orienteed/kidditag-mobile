import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import * as SplashScreen from 'expo-splash-screen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { LanguageProvider, useLanguage } from '../src/context/LanguageContext';
import { ThemeProvider, useTheme } from '../src/context/ThemeContext';
import { ONBOARDING_STORAGE_KEY } from './onboarding';
import { AnimatedSplash } from '../src/components/AnimatedSplash';
import { AppLockOverlay } from '../src/components/AppLockOverlay';
import { Colors } from '../src/theme';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected error occurred.' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View
          style={{
            flex: 1,
            backgroundColor: Colors.bg,
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
          }}
        >
          <Text style={{ fontSize: 18, fontWeight: '800', color: Colors.text, marginBottom: 8 }}>
            Something went wrong
          </Text>
          <Text
            style={{
              fontSize: 13,
              color: Colors.textMuted,
              textAlign: 'center',
              marginBottom: 18,
            }}
          >
            {this.state.message}
          </Text>
          <TouchableOpacity
            onPress={() => this.setState({ hasError: false, message: '' })}
            style={{
              backgroundColor: Colors.primary,
              paddingHorizontal: 20,
              paddingVertical: 12,
              borderRadius: 12,
            }}
          >
            <Text style={{ color: '#ffffff', fontWeight: '700' }}>Try Again</Text>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

function RootNavigator() {
  const { token, loading } = useAuth();
  const { isRtl } = useLanguage();
  const { colors, isDark } = useTheme();
  const segments = useSegments();
  const router = useRouter();
  const rootNavState = useRootNavigationState();
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const seen = await SecureStore.getItemAsync(ONBOARDING_STORAGE_KEY);
        setHasSeenOnboarding(seen === 'true');
      } catch {
        setHasSeenOnboarding(false);
      } finally {
        setOnboardingChecked(true);
      }
    })();
  }, [segments]);

  const navReady = Boolean(rootNavState?.key);
  const appReady = !loading && onboardingChecked && navReady;

  // Hide the native splash screen once React mounts so AnimatedSplash takes over seamlessly
  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  // Redirect between onboarding, auth flow, and authenticated tabs
  useEffect(() => {
    if (!appReady) return;
    const firstSegment = segments[0];
    const inAuthGroup = firstSegment === '(auth)';
    const inOnboarding = firstSegment === 'onboarding';
    const inTabs = firstSegment === '(tabs)';
    const inAllowedAuthedScreen =
      inTabs ||
      firstSegment === 'notifications' ||
      firstSegment === 'activity' ||
      firstSegment === 'scan-details' ||
      firstSegment === 'children' ||
      firstSegment === 'settings' ||
      inOnboarding;

    if (!token) {
      if (!hasSeenOnboarding && !inOnboarding) {
        router.replace('/onboarding');
      } else if (hasSeenOnboarding && !inAuthGroup && !inOnboarding) {
        router.replace('/(auth)/login');
      }
    } else if (!inAllowedAuthedScreen) {
      router.replace('/(tabs)');
    }
  }, [token, appReady, hasSeenOnboarding, segments, router]);

  // Open Notifications screen when user taps a push notification
  useEffect(() => {
    let sub: Notifications.EventSubscription | undefined;
    try {
      sub = Notifications.addNotificationResponseReceivedListener(() => {
        if (token && navReady) {
          router.push('/notifications');
        }
      });
    } catch {
      // Safe fallback in unsupported environments
    }
    return () => sub?.remove();
  }, [token, navReady, router]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.bg, direction: isRtl ? 'rtl' : 'ltr' }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.bg },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="children/create" options={{ headerShown: false }} />
        <Stack.Screen name="children/edit/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="children/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="notifications" options={{ headerShown: false }} />
        <Stack.Screen name="activity" options={{ headerShown: false }} />
        <Stack.Screen name="scan-details" options={{ headerShown: false }} />
        <Stack.Screen name="settings/account" options={{ headerShown: false }} />
        <Stack.Screen name="settings/profile" options={{ headerShown: false }} />
        <Stack.Screen name="settings/change-password" options={{ headerShown: false }} />
        <Stack.Screen name="settings/pin" options={{ headerShown: false }} />
        <Stack.Screen name="settings/language" options={{ headerShown: false }} />
        <Stack.Screen name="settings/about-app" options={{ headerShown: false }} />
      </Stack>
      <AppLockOverlay ready={appReady} />
      <AnimatedSplash ready={appReady} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <AppErrorBoundary>
      <SafeAreaProvider>
        <ThemeProvider>
          <LanguageProvider>
            <AuthProvider>
              <RootNavigator />
            </AuthProvider>
          </LanguageProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </AppErrorBoundary>
  );
}
