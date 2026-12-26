import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../src/context/ThemeContext';
import api, { unwrapData } from '../src/services/api';
import { Badge, Card, EmptyState } from '../src/components/UI';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { Radii, ThemeColors } from '../src/theme';
import type { AccountNotification } from '../src/types';

function getIconConfig(
  type: string,
  colors: ThemeColors
): { name: keyof typeof Ionicons.glyphMap; color: string; bg: string } {
  switch (type) {
    case 'gps':
      return { name: 'location', color: colors.danger, bg: colors.dangerSoft };
    case 'scan':
      return { name: 'qr-code', color: colors.primary, bg: colors.primarySoft };
    case 'billing':
      return { name: 'card', color: colors.green, bg: colors.greenSoft };
    case 'user':
      return { name: 'people', color: colors.blue, bg: colors.blueSoft };
    case 'security':
      return { name: 'shield-checkmark', color: colors.amber, bg: colors.amberSoft };
    default:
      return { name: 'notifications', color: colors.primary, bg: colors.primarySoft };
  }
}

export default function NotificationsScreen() {
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [items, setItems] = useState<AccountNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const res = await api.get('/notifications');
      const payload = unwrapData<{ items?: AccountNotification[]; unreadCount?: number }>(res);
      const list = Array.isArray(payload?.items) ? payload.items : [];
      setItems(list);
      setUnreadCount(payload?.unreadCount ?? list.filter((n) => !n.isRead).length);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleMarkRead = async (item: AccountNotification) => {
    if (item.isRead) return;
    setItems((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
    setUnreadCount((c) => Math.max(0, c - 1));
    try {
      await api.patch(`/notifications/${item.id}/read`);
    } catch {
      loadNotifications();
    }
  };

  const handleMarkAllRead = async () => {
    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);
    try {
      await api.patch('/notifications/read-all');
    } catch {
      loadNotifications();
    }
  };

  const handleDelete = async (id: number) => {
    setItems((prev) => prev.filter((n) => n.id !== id));
    try {
      await api.delete(`/notifications/${id}`);
    } catch {
      loadNotifications();
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('notificationsTitle')}
        subtitle={unreadCount > 0 ? `${unreadCount} ${t('unreadCountLabel')}` : t('allCaughtUp')}
        showBack
        rightAction={
          unreadCount > 0
            ? {
                icon: 'checkmark-done-outline',
                onPress: handleMarkAllRead,
                accessibilityLabel: t('readAll'),
              }
            : undefined
        }
      />
      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
      <FlatList
        data={items}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          styles.list,
          items.length === 0 && styles.emptyList,
        ]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        ListEmptyComponent={
          <EmptyState
            icon="notifications-off-outline"
            title={t('noNotificationsTitle')}
            description={t('noNotificationsDesc')}
          />
        }
        renderItem={({ item }) => {
          const icon = getIconConfig(item.type, colors);
          return (
            <TouchableOpacity activeOpacity={0.8} onPress={() => handleMarkRead(item)}>
              <Card
                style={[
                  styles.card,
                  !item.isRead ? { backgroundColor: colors.surfaceSubtle, borderColor: colors.primaryBorder } : undefined,
                ]}
              >
                <View style={styles.row}>
                  <View style={[styles.iconBox, { backgroundColor: icon.bg }]}>
                    <Ionicons name={icon.name} size={18} color={icon.color} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.titleRow}>
                      <Text style={[styles.title, !item.isRead && styles.titleUnread]}>
                        {item.title}
                      </Text>
                      <Badge
                        label={item.isRead ? t('read') : t('unread')}
                        tone={item.isRead ? 'slate' : 'purple'}
                      />
                    </View>
                    <Text style={styles.message}>{item.message}</Text>
                    <View style={styles.footerRow}>
                      <Text style={styles.date}>
                        {new Date(item.createdAt).toLocaleString()}
                      </Text>
                      <TouchableOpacity onPress={() => handleDelete(item.id)}>
                        <Ionicons name="trash-outline" size={16} color={colors.textLight} />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          );
        }}
      />
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  loaderWrap: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  list: { padding: 16, paddingBottom: 32 },
  emptyList: { flexGrow: 1, justifyContent: 'center' as const },
  headerRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 12,
  },
  unreadLabel: { fontSize: 13, fontWeight: '700' as const, color: colors.textMuted },
  markAllText: { fontSize: 13, fontWeight: '700' as const, color: colors.primary },
  card: { marginBottom: 10 },
  row: { flexDirection: 'row' as const, alignItems: 'flex-start' as const, gap: 12 },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginTop: 2,
  },
  titleRow: { flexDirection: 'row' as const, justifyContent: 'space-between' as const, alignItems: 'center' as const, gap: 8 },
  title: { fontSize: 14, fontWeight: '600' as const, color: colors.textBody, flex: 1 },
  titleUnread: { fontWeight: '800' as const, color: colors.text },
  message: { fontSize: 13, color: colors.textBody, marginTop: 4, lineHeight: 18 },
  footerRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginTop: 8,
  },
  date: { fontSize: 11, color: colors.textLight },
});
