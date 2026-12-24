import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../../src/context/AuthContext';
import api, { unwrapData } from '../../src/services/api';
import { Badge, Card, EmptyState } from '../../src/components/UI';
import { Colors, Radii } from '../../src/theme';
import type { AccountNotification, ChildProfile, EmergencyContact, SmartTag } from '../../src/types';

export default function OverviewScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [counts, setCounts] = useState({
    children: 0,
    tags: 0,
    contacts: 0,
    unread: 0,
  });
  const [recentNotifications, setRecentNotifications] = useState<AccountNotification[]>([]);

  const loadDashboard = useCallback(async () => {
    try {
      const [childrenRes, tagsRes, contactsRes, notifRes] = await Promise.all([
        api.get('/children'),
        api.get('/tags'),
        api.get('/contacts'),
        api.get('/notifications?limit=5'),
      ]);

      const children = unwrapData<ChildProfile[]>(childrenRes) || [];
      const tags = unwrapData<SmartTag[]>(tagsRes) || [];
      const contacts = unwrapData<EmergencyContact[]>(contactsRes) || [];
      const notifPayload = unwrapData<{ items?: AccountNotification[]; unreadCount?: number }>(notifRes);
      const items = Array.isArray(notifPayload?.items) ? notifPayload.items : [];

      setCounts({
        children: Array.isArray(children) ? children.length : 0,
        tags: Array.isArray(tags) ? tags.length : 0,
        contacts: Array.isArray(contacts) ? contacts.length : 0,
        unread: notifPayload?.unreadCount ?? items.filter((n) => !n.isRead).length,
      });
      setRecentNotifications(items.slice(0, 4));
    } catch {
      // Errors handled gracefully
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboard();
    setRefreshing(false);
  };

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.name ||
    user?.email ||
    'Caregiver';

  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'KT';

  return (
    <View style={styles.container}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#ffffff"
            colors={[Colors.primary]}
          />
        }
      >
        {/* Branded Purple Hero Header */}
        <View style={[styles.hero, { paddingTop: Math.max(insets.top, 16) + 12 }]}>
          <View style={styles.decorCircleLarge} />
          <View style={styles.decorCircleSmall} />

          {/* Top Bar */}
          <View style={styles.heroTopRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push('/settings/profile')}
              style={styles.profileRow}
            >
              <View style={styles.avatarRing}>
                <Text style={styles.avatarText}>{initials}</Text>
              </View>
              <View>
                <Text style={styles.greetingSub}>Welcome back</Text>
                <Text style={styles.greetingName} numberOfLines={1}>
                  {displayName}
                </Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => router.push('/notifications')}
              style={styles.bellBtn}
              accessibilityLabel="Notifications"
            >
              <Ionicons name="notifications-outline" size={22} color="#ffffff" />
              {counts.unread > 0 ? (
                <View style={styles.bellBadge}>
                  <Text style={styles.bellBadgeText}>
                    {counts.unread > 99 ? '99+' : counts.unread}
                  </Text>
                </View>
              ) : null}
            </TouchableOpacity>
          </View>

          {/* Protection Status Pill */}
          <View style={styles.shieldPill}>
            <View style={styles.shieldDot} />
            <Ionicons name="shield-checkmark" size={14} color="#86efac" />
            <Text style={styles.shieldText}>
              KiddieTag Safety Shield Active · {counts.tags} {counts.tags === 1 ? 'Tag' : 'Tags'} Protected
            </Text>
          </View>

          {/* Quick Actions */}
          <View style={styles.quickRow}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push('/(tabs)/children')}
              style={styles.quickBtn}
            >
              <Ionicons name="person-add-outline" size={16} color="#ffffff" />
              <Text style={styles.quickBtnText}>Children</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push('/(tabs)/tags')}
              style={styles.quickBtn}
            >
              <Ionicons name="qr-code-outline" size={16} color="#ffffff" />
              <Text style={styles.quickBtnText}>Smart Tags</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push('/(tabs)/contacts')}
              style={styles.quickBtn}
            >
              <Ionicons name="call-outline" size={16} color="#ffffff" />
              <Text style={styles.quickBtnText}>Contacts</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Body Content */}
        <View style={styles.body}>
          {/* Stats Grid */}
          <View style={styles.grid}>
            <TouchableOpacity style={styles.statTouch} onPress={() => router.push('/(tabs)/children')}>
              <Card style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: Colors.primarySoft }]}>
                  <Ionicons name="people" size={20} color={Colors.primary} />
                </View>
                <Text style={styles.statNumber}>{counts.children}</Text>
                <Text style={styles.statLabel}>Children</Text>
              </Card>
            </TouchableOpacity>

            <TouchableOpacity style={styles.statTouch} onPress={() => router.push('/(tabs)/tags')}>
              <Card style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: Colors.greenSoft }]}>
                  <Ionicons name="qr-code" size={20} color={Colors.green} />
                </View>
                <Text style={styles.statNumber}>{counts.tags}</Text>
                <Text style={styles.statLabel}>Smart Tags</Text>
              </Card>
            </TouchableOpacity>

            <TouchableOpacity style={styles.statTouch} onPress={() => router.push('/(tabs)/contacts')}>
              <Card style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: Colors.blueSoft }]}>
                  <Ionicons name="call" size={20} color={Colors.blue} />
                </View>
                <Text style={styles.statNumber}>{counts.contacts}</Text>
                <Text style={styles.statLabel}>Contacts</Text>
              </Card>
            </TouchableOpacity>

            <TouchableOpacity style={styles.statTouch} onPress={() => router.push('/notifications')}>
              <Card style={styles.statCard}>
                <View style={[styles.statIcon, { backgroundColor: Colors.dangerSoft }]}>
                  <Ionicons name="notifications" size={20} color={Colors.danger} />
                </View>
                <Text style={styles.statNumber}>{counts.unread}</Text>
                <Text style={styles.statLabel}>Unread Alerts</Text>
              </Card>
            </TouchableOpacity>
          </View>

          {/* Recent Notifications */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => router.push('/notifications')}>
              <Text style={styles.seeAll}>View All</Text>
            </TouchableOpacity>
          </View>

          {recentNotifications.length === 0 ? (
            <EmptyState
              icon="notifications-off-outline"
              title="No notifications yet"
              description="Tag scan alerts, account updates, and billing activity will appear here."
            />
          ) : (
            <Card>
              {recentNotifications.map((item, idx) => (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => router.push('/notifications')}
                  style={[
                    styles.notifRow,
                    idx < recentNotifications.length - 1 && styles.notifBorder,
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <View style={styles.notifTop}>
                      <Text style={styles.notifTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                      <Badge
                        label={item.isRead ? 'Read' : 'Unread'}
                        tone={item.isRead ? 'slate' : 'purple'}
                      />
                    </View>
                    <Text style={styles.notifMsg} numberOfLines={2}>
                      {item.message}
                    </Text>
                    <Text style={styles.notifDate}>
                      {new Date(item.createdAt).toLocaleString()}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))}
            </Card>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  scrollContent: { paddingBottom: 32 },
  hero: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingBottom: 36,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden',
    position: 'relative',
  },
  decorCircleLarge: {
    position: 'absolute',
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: -65,
    right: -45,
  },
  decorCircleSmall: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(14, 167, 107, 0.22)',
    bottom: -40,
    left: -25,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  avatarRing: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800',
  },
  greetingSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.78)',
    fontWeight: '600',
  },
  greetingName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#ffffff',
    marginTop: 1,
  },
  bellBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    borderWidth: 2,
    borderColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  shieldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 18,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  shieldDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.green,
  },
  shieldText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
  },
  quickRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radii.md,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
  },
  quickBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  body: {
    paddingHorizontal: 16,
    marginTop: -20,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12, marginBottom: 22 },
  statTouch: { width: '48.2%' },
  statCard: { padding: 14, alignItems: 'center' },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statNumber: { fontSize: 24, fontWeight: '800', color: Colors.text, textAlign: 'center' },
  statLabel: { fontSize: 12, color: Colors.textMuted, fontWeight: '600', marginTop: 2, textAlign: 'center' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: Colors.text },
  seeAll: { fontSize: 13, fontWeight: '700', color: Colors.primary },
  emptyText: { fontSize: 13, color: Colors.textMuted, textAlign: 'center', paddingVertical: 14 },
  notifRow: { paddingVertical: 12 },
  notifBorder: { borderBottomWidth: 1, borderBottomColor: Colors.borderSubtle },
  notifTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  notifTitle: { fontSize: 14, fontWeight: '700', color: Colors.text, flex: 1 },
  notifMsg: { fontSize: 13, color: Colors.textBody, marginTop: 4, lineHeight: 18 },
  notifDate: { fontSize: 11, color: Colors.textLight, marginTop: 4 },
});
