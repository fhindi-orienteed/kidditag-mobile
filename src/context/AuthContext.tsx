import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import * as SecureStore from 'expo-secure-store';
import api, {
  TOKEN_STORAGE_KEY,
  USER_STORAGE_KEY,
  onUnauthorized,
  unwrapData,
} from '../services/api';
import {
  registerForPushNotificationsAsync,
  unregisterPushTokenAsync,
} from '../services/pushNotifications';
import {
  BIOMETRIC_STORAGE_KEY,
  APP_PIN_STORAGE_KEY,
} from '../components/AppLockOverlay';
import type { User } from '../types';

interface LoginResult {
  requires2FA?: boolean;
  tempToken?: string;
}

interface AuthContextValue {
  user: User | null;
  token: string | null;
  loading: boolean;
  pushToken: string | null;
  pushStatus: string;
  login: (identifier: string, password: string) => Promise<LoginResult>;
  loginWithGoogle: (idToken: string) => Promise<LoginResult>;
  verify2FA: (tempToken: string, code: string) => Promise<void>;
  register: (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => Promise<{ message?: string }>;
  refreshUser: () => Promise<void>;
  enablePushNotifications: () => Promise<{ ok: boolean; message: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [pushStatus, setPushStatus] = useState<string>('idle');

  const syncPushToken = useCallback(async () => {
    const result = await registerForPushNotificationsAsync();
    setPushStatus(result.status);
    if (result.token) setPushToken(result.token);
    return result;
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await api.get('/user/me');
      const me = unwrapData<User>(res);
      setUser(me);
      await SecureStore.setItemAsync(USER_STORAGE_KEY, JSON.stringify(me));
    } catch {
      // Handled by interceptor if 401
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          SecureStore.getItemAsync(TOKEN_STORAGE_KEY),
          SecureStore.getItemAsync(USER_STORAGE_KEY),
        ]);
        if (storedToken) {
          setToken(storedToken);
          if (storedUser) {
            setUser(JSON.parse(storedUser));
          }
          await refreshUser();
          syncPushToken();
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [refreshUser, syncPushToken]);

  const clearAppLockSettings = useCallback(async () => {
    try {
      await Promise.all([
        SecureStore.deleteItemAsync(BIOMETRIC_STORAGE_KEY),
        SecureStore.deleteItemAsync(APP_PIN_STORAGE_KEY),
      ]);
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    return onUnauthorized(() => {
      clearAppLockSettings();
      setToken(null);
      setUser(null);
      setPushToken(null);
    });
  }, [clearAppLockSettings]);

  const completeSession = async (jwt: string, nextUser?: User) => {
    await clearAppLockSettings();
    await SecureStore.setItemAsync(TOKEN_STORAGE_KEY, jwt);
    setToken(jwt);
    if (nextUser) {
      setUser(nextUser);
      await SecureStore.setItemAsync(USER_STORAGE_KEY, JSON.stringify(nextUser));
    } else {
      await refreshUser();
    }
    syncPushToken();
  };

  const login = async (identifier: string, password: string): Promise<LoginResult> => {
    const res = await api.post('/auth/login', {
      userName: identifier.trim(),
      password,
    });
    const payload = unwrapData<any>(res);
    if (payload?.requires2FA && payload?.tempToken) {
      return { requires2FA: true, tempToken: payload.tempToken };
    }
    if (!payload?.token) {
      throw new Error('Invalid login response from server');
    }
    await completeSession(payload.token, payload.user);
    return {};
  };

  const loginWithGoogle = async (idToken: string): Promise<LoginResult> => {
    const res = await api.post('/auth/google', { idToken });
    const payload = unwrapData<any>(res);
    if (payload?.requires2FA && payload?.tempToken) {
      return { requires2FA: true, tempToken: payload.tempToken };
    }
    if (!payload?.token) {
      throw new Error('Invalid Google login response from server');
    }
    await completeSession(payload.token, payload.user);
    return {};
  };

  const verify2FA = async (tempToken: string, code: string) => {
    const res = await api.post('/auth/2fa/verify-login', {
      tempToken,
      code: code.trim(),
    });
    const payload = unwrapData<any>(res);
    if (!payload?.token) {
      throw new Error('2FA verification failed');
    }
    await completeSession(payload.token, payload.user);
  };

  const register = async (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
  }) => {
    const fullName = `${payload.firstName.trim()} ${payload.lastName.trim()}`.trim();
    const res = await api.post('/auth/register', {
      userName: fullName,
      firstName: payload.firstName.trim(),
      lastName: payload.lastName.trim(),
      name: fullName,
      email: payload.email.trim().toLowerCase(),
      password: payload.password,
    });
    const data = unwrapData<any>(res);
    if (data?.token) {
      await completeSession(data.token, data.user);
    }
    return { message: data?.message || res.data?.message };
  };

  const enablePushNotifications = async () => {
    const result = await syncPushToken();
    if (result.status === 'granted') {
      return { ok: true, message: 'Push notifications enabled for this device.' };
    }
    return {
      ok: false,
      message: result.error || 'Unable to enable push notifications.',
    };
  };

  const logout = async () => {
    await unregisterPushTokenAsync(pushToken);
    await clearAppLockSettings();
    await SecureStore.deleteItemAsync(TOKEN_STORAGE_KEY);
    await SecureStore.deleteItemAsync(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
    setPushToken(null);
    setPushStatus('idle');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        pushToken,
        pushStatus,
        login,
        loginWithGoogle,
        verify2FA,
        register,
        refreshUser,
        enablePushNotifications,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
