import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { Colors, Radii } from '../theme';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  rightAction?: {
    icon: keyof typeof Ionicons.glyphMap;
    label?: string;
    onPress: () => void;
    accessibilityLabel?: string;
  };
  showBell?: boolean;
}

export function ScreenHeader({
  title,
  showBack = false,
  rightAction,
  showBell = false,
}: ScreenHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isRtl } = useLanguage();
  const { isDark } = useTheme();

  const rightCount = (rightAction ? 1 : 0) + (showBell ? 1 : 0);
  const titleInset = rightCount >= 2 ? 92 : 54;

  return (
    <View
      style={[
        styles.header,
        {
          paddingTop: Math.max(insets.top, 16) + 10,
          backgroundColor: isDark ? '#3a1fa8' : Colors.primary,
        },
      ]}
    >
      <StatusBar style="light" />
      <View style={styles.decorLarge} />
      <View style={styles.decorSmall} />

      <View style={styles.row}>
        {/* Left: Back Button */}
        <View style={styles.sideSlot}>
          {showBack ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/(tabs)');
                }
              }}
              style={styles.iconCircle}
              accessibilityLabel="Go back"
            >
              <Ionicons name={isRtl ? 'arrow-forward' : 'arrow-back'} size={20} color="#ffffff" />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Center: Title Only */}
        <View
          pointerEvents="none"
          style={[styles.centerTitleWrap, { left: titleInset, right: titleInset }]}
        >
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
        </View>

        {/* Right: Action Buttons */}
        <View style={styles.right}>
          {rightAction ? (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={rightAction.onPress}
              style={rightAction.label ? styles.actionPill : styles.iconCircle}
              accessibilityLabel={rightAction.accessibilityLabel || rightAction.label || 'Action'}
            >
              <Ionicons name={rightAction.icon} size={18} color="#ffffff" />
              {rightAction.label ? (
                <Text style={styles.actionPillText}>{rightAction.label}</Text>
              ) : null}
            </TouchableOpacity>
          ) : null}

          {showBell ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/notifications')}
              style={styles.iconCircle}
              accessibilityLabel="Notifications"
            >
              <Ionicons name="notifications-outline" size={20} color="#ffffff" />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingBottom: 18,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  decorLarge: {
    position: 'absolute',
    width: 170,
    height: 170,
    borderRadius: 85,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: -65,
    right: -35,
  },
  decorSmall: {
    position: 'absolute',
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: 'rgba(14, 167, 107, 0.22)',
    bottom: -42,
    left: -20,
  },
  row: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
  },
  sideSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  centerTitleWrap: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    zIndex: 2,
  },
  title: {
    fontSize: 19,
    fontWeight: '800',
    color: '#ffffff',
    textAlign: 'center',
  },
  iconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.24)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  actionPillText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
});
