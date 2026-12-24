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
import { useAuth } from '../../src/context/AuthContext';
import api, { unwrapData } from '../../src/services/api';
import { Badge, Card } from '../../src/components/UI';
import { Colors, Radii } from '../../src/theme';
import type { AccountNotification, ChildProfile, EmergencyContact, SmartTag } from '../../src/types';

export default function OverviewScreen() {
  const { user } = useAuth();
  const router = useRouter();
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

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Colors.primary} />}
    >
      {/* Greeting Header */}
      <View style={styles.greetingWrap}>
        <Text style={styles.greetingSub}>Welcome back,</Text>
        <Text style={styles.greetingName}>{displayName}</Text>
      </View>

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

      <Card>
        {recentNotifications.length === 0 ? (
          <Text style={styles.emptyText}>
            No notifications yet. Tag scan alerts and account updates will appear here.
          </Text>
        ) : (
          recentNotifications.map((item, idx) => (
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
          ))
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 16, paddingBottom: 32 },
  greetingWrap: { marginBottom: 18 },
  greetingSub: { fontSize: 13, color: Colors.textMuted, fontWeight: '500' },
  greetingName: { fontSize: 22, fontWeight: '800', color: Colors.text, marginTop: 2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 22 },
  statTouch: { width: '48%' },
  statCard: { padding: 14 },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  statNumber: { fontSize: 24, fontWeight: '800', color: Colors.text },
  statLabel: { fontSize: 12, color: Colors.textMuted, fontWeight: '600', marginTop: 2 },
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
