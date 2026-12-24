import { Platform } from 'react-native';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import api from './api';

// Configure foreground notification display behavior
try {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });
} catch {
  // Safe fallback in unsupported environments
}

export interface PushRegistrationResult {
  token: string | null;
  status: 'granted' | 'denied' | 'simulator' | 'expo-go' | 'error';
  error?: string;
}

/**
 * Requests OS push notification permission, obtains the Expo Push Token,
 * and registers it with kidditag-api (`POST /api/notifications/push-token`).
 */
export async function registerForPushNotificationsAsync(): Promise<PushRegistrationResult> {
  // Remote push notifications are unavailable inside Expo Go on Android since SDK 53+
  const isExpoGo =
    Constants.executionEnvironment === ExecutionEnvironment.StoreClient ||
    Constants.appOwnership === 'expo';

  if (Platform.OS === 'android' && isExpoGo) {
    return {
      token: null,
      status: 'expo-go',
      error: 'Remote push notifications on Android require an Expo development or production build (not Expo Go).',
    };
  }

  if (!Device.isDevice) {
    return {
      token: null,
      status: 'simulator',
      error: 'Push notifications require a physical iOS or Android device.',
    };
  }

  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('kidditag-alerts', {
        name: 'KiddieTag Safety Alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#5832e5',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return {
        token: null,
        status: 'denied',
        error: 'Push notification permission was not granted.',
      };
    }

    const projectId =
      Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId;

    const tokenResponse = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    const expoPushToken = tokenResponse.data;

    // Register token with KiddieTag API
    await api.post('/notifications/push-token', {
      token: expoPushToken,
      platform: Platform.OS,
      deviceName: Device.modelName || Device.deviceName || undefined,
    });

    return { token: expoPushToken, status: 'granted' };
  } catch (err: any) {
    return {
      token: null,
      status: 'error',
      error: err?.message || 'Failed to register push token',
    };
  }
}

export async function unregisterPushTokenAsync(token: string | null) {
  if (!token) return;
  try {
    await api.delete('/notifications/push-token', { data: { token } });
  } catch {
    // Non-blocking on logout
  }
}
