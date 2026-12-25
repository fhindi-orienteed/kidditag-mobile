import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as Notifications from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/context/AuthContext';
import { LanguageProvider, useLanguage } from '../src/context/LanguageContext';
import { ONBOARDING_STORAGE_KEY } from './onboarding';
import { AnimatedSplash } from '../src/components/AnimatedSplash';
import { Colors } from '../src/theme';

function RootNavigator() {
  const { token, loading } = useAuth();
  const { isRtl } = useLanguage();
  const segments = useSegments();
  const router = useRouter();
  const [onboardingChecked, setOnboardingChecked] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const seen = await SecureStore.getItemAsync(ONBOARDING_STORAGE_KEY);
        setHasSeenOnboarding(seen === 'true');
      } finally {
        setOnboardingChecked(true);
      }
    })();
  }, [segments]);

  // Redirect between onboarding, auth flow, and authenticated tabs
  useEffect(() => {
    if (loading || !onboardingChecked) return;
    const inAuthGroup = segments[0] === '(auth)';
    const inOnboarding = segments[0] === 'onboarding';

    if (!token) {
      if (!hasSeenOnboarding && !inOnboarding) {
        router.replace('/onboarding');
      } else if (hasSeenOnboarding && !inAuthGroup && !inOnboarding) {
        router.replace('/(auth)/login');
      }
    } else if (token && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [token, loading, onboardingChecked, hasSeenOnboarding, segments, router]);

  // Open Notifications screen when user taps a push notification
  useEffect(() => {
    const sub = Notifications.addNotificationResponseReceivedListener(() => {
      if (token) {
        router.push('/notifications');
      }
    });
    return () => sub.remove();
  }, [token, router]);

  const appReady = !loading && onboardingChecked;

  return (
    <View style={{ flex: 1, direction: isRtl ? 'rtl' : 'ltr' }}>
      {appReady ? (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: Colors.bg },
          }}
        >
          <Stack.Screen name="onboarding" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="children/[id]"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="notifications"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="settings/profile"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen
            name="settings/language"
            options={{
              headerShown: false,
            }}
          />
        </Stack>
      ) : (
        <View style={{ flex: 1, backgroundColor: Colors.bg }} />
      )}
      <AnimatedSplash ready={appReady} />
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <LanguageProvider>
        <AuthProvider>
          <StatusBar style="dark" />
          <RootNavigator />
        </AuthProvider>
      </LanguageProvider>
    </SafeAreaProvider>
  );
}
