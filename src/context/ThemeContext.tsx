import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { DarkColors, LightColors, ThemeColors } from '../theme';

export const DARK_MODE_STORAGE_KEY = 'kidditag_dark_mode';

interface ThemeContextValue {
  isDark: boolean;
  colors: ThemeColors;
  setDarkMode: (enabled: boolean) => Promise<void>;
  toggleDarkMode: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  colors: LightColors,
  setDarkMode: async () => {},
  toggleDarkMode: async () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const stored = await SecureStore.getItemAsync(DARK_MODE_STORAGE_KEY);
        if (stored === 'true') {
          setIsDark(true);
        }
      } catch {
        // Default to light mode
      }
    })();
  }, []);

  const setDarkMode = useCallback(async (enabled: boolean) => {
    setIsDark(enabled);
    try {
      await SecureStore.setItemAsync(DARK_MODE_STORAGE_KEY, String(enabled));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleDarkMode = useCallback(async () => {
    await setDarkMode(!isDark);
  }, [isDark, setDarkMode]);

  const colors = isDark ? DarkColors : LightColors;

  const value = useMemo(
    () => ({ isDark, colors, setDarkMode, toggleDarkMode }),
    [isDark, colors, setDarkMode, toggleDarkMode]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function useThemedStyles<T extends Record<string, any>>(
  factory: (colors: ThemeColors, isDark: boolean) => T
): T {
  const { colors, isDark } = useTheme();
  return useMemo(() => StyleSheet.create(factory(colors, isDark)) as T, [colors, isDark, factory]);
}
