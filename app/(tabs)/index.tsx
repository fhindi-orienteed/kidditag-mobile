import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import api, { unwrapData } from '../../src/services/api';
import { Badge, EmptyState } from '../../src/components/UI';
import { Radii, ThemeColors } from '../../src/theme';
import type {
  AccountNotification,
  ChildProfile,
  EmergencyContact,
  SmartTag,
  TagScanRecord,
} from '../../src/types';

interface RecentScanActivity {
  id: number;
  childId: number;
  childName: string;
  tagCode?: string;
  locationName?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  accuracy?: number | null;
  createdAt: string;
}

function formatScanTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function OverviewScreen() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);
  const [counts, setCounts] = useState({
    children: 0,
    tags: 0,
    contacts: 0,
    unread: 0,
  });
  const [recentScans, setRecentScans] = useState<RecentScanActivity[]>([]);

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
      const childList = Array.isArray(children) ? children : [];

      setCounts({
        children: childList.length,
        tags: Array.isArray(tags) ? tags.length : 0,
        contacts: Array.isArray(contacts) ? contacts.length : 0,
        unread: notifPayload?.unreadCount ?? items.filter((n) => !n.isRead).length,
      });

      // Load recent tag scans across all children
      if (childList.length > 0) {
        const scanResults = await Promise.all(
          childList.map(async (child) => {
            try {
              const res = await api.get(`/tags/scans/child/${child.id}`);
              const scanList = unwrapData<TagScanRecord[]>(res) || [];
              if (!Array.isArray(scanList)) return [];
              return scanList.map((s) => ({
                id: s.id,
                childId: child.id,
                childName: child.name,
                tagCode: s.tagCode,
                locationName: s.locationName,
                latitude: s.latitude,
                longitude: s.longitude,
                accuracy: s.accuracy,
                createdAt: s.createdAt,
              }));
            } catch {
              return [];
            }
          })
        );

        const merged = scanResults
          .flat()
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 6);
        setRecentScans(merged);
      } else {
        setRecentScans([]);
      }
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
    t('caregiver');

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
            colors={[colors.primary]}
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
                <Text style={styles.greetingSub}>{t('welcomeBack')}</Text>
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
              {t('safetyShieldActive')}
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
              <Text style={styles.quickBtnText}>{t('tabChildren')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push('/(tabs)/tags')}
              style={styles.quickBtn}
            >
              <Ionicons name="qr-code-outline" size={16} color="#ffffff" />
              <Text style={styles.quickBtnText}>{t('tabTags')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => router.push('/(tabs)/contacts')}
              style={styles.quickBtn}
            >
              <Ionicons name="call-outline" size={16} color="#ffffff" />
              <Text style={styles.quickBtnText}>{t('tabContacts')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Body Content */}
        <View style={styles.body}>
          {/* Stats Grid */}
          <View style={styles.grid}>
            {[
              {
                key: 'children',
                label: t('tabChildren'),
                value: counts.children,
                icon: 'people' as const,
                bg: isDark ? '#5433d6' : colors.primary,
                route: '/(tabs)/children' as const,
              },
              {
                key: 'tags',
                label: t('tabTags'),
                value: counts.tags,
                icon: 'qr-code' as const,
                bg: isDark ? '#0e8f5b' : colors.green,
                route: '/(tabs)/tags' as const,
              },
              {
                key: 'contacts',
                label: t('tabContacts'),
                value: counts.contacts,
                icon: 'call' as const,
                bg: '#2563eb',
                route: '/(tabs)/contacts' as const,
              },
              {
                key: 'alerts',
                label: t('unreadAlerts'),
                value: counts.unread,
                icon: 'notifications' as const,
                bg: '#e11d48',
                route: '/notifications' as const,
              },
            ].map((stat) => (
              <TouchableOpacity
                key={stat.key}
                activeOpacity={0.86}
                style={styles.statTouch}
                onPress={() => router.push(stat.route)}
              >
                <View style={[styles.statCard, { backgroundColor: stat.bg, shadowColor: stat.bg }]}>
                  <View style={styles.statBubbleLarge} />
                  <View style={styles.statBubbleSmall} />
                  <View style={styles.statIcon}>
                    <Ionicons name={stat.icon} size={20} color="#ffffff" />
                  </View>
                  <View style={styles.statTextWrap}>
                    <Text style={styles.statNumber}>{stat.value}</Text>
                    <Text style={styles.statLabel} numberOfLines={1}>
                      {stat.label}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {/* Recent Activity (Tag Scans) */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>{t('recentActivity')}</Text>
            <TouchableOpacity onPress={() => router.push('/activity')}>
              <Text style={styles.seeAll}>{t('viewAll')}</Text>
            </TouchableOpacity>
          </View>

          {recentScans.length === 0 ? (
            <EmptyState
              icon="qr-code-outline"
              title={t('noScansYet')}
              description={t('noNotificationsDesc')}
            />
          ) : (
            <View style={styles.activityList}>
              {recentScans.map((scan, idx) => {
                const hasCoords =
                  typeof scan.latitude === 'number' && typeof scan.longitude === 'number';
                const addressText =
                  scan.locationName ||
                  (hasCoords
                    ? `${scan.latitude!.toFixed(4)}, ${scan.longitude!.toFixed(4)}`
                    : 'Location not shared');

                return (
                  <TouchableOpacity
                    key={`${scan.childId}-${scan.id}`}
                    activeOpacity={0.75}
                    onPress={() =>
                      router.push({
                        pathname: '/scan-details',
                        params: {
                          childId: String(scan.childId),
                          childName: scan.childName,
                          tagCode: scan.tagCode || '',
                          locationName: scan.locationName || '',
                          latitude: scan.latitude != null ? String(scan.latitude) : '',
                          longitude: scan.longitude != null ? String(scan.longitude) : '',
                          accuracy: scan.accuracy != null ? String(scan.accuracy) : '',
                          createdAt: scan.createdAt,
                        },
                      })
                    }
                    style={[
                      styles.scanRow,
                      idx < recentScans.length - 1 && styles.scanBorder,
                    ]}
                  >
                    <View
                      style={[
                        styles.scanIconBox,
                        { backgroundColor: hasCoords ? colors.dangerSoft : colors.primarySoft },
                      ]}
                    >
                      <Ionicons
                        name={hasCoords ? 'location' : 'qr-code'}
                        size={19}
                        color={hasCoords ? colors.danger : colors.primary}
                      />
                    </View>

                    <View style={styles.scanInfo}>
                      <View style={styles.scanTopRow}>
                        <Text style={styles.scanChildName} numberOfLines={1}>
                          {scan.childName}
                        </Text>
                        <Text style={styles.scanTime}>
                          {formatScanTime(scan.createdAt)}
                        </Text>
                      </View>

                      <View style={styles.scanMetaRow}>
                        {scan.tagCode ? <Badge label={scan.tagCode} tone="purple" /> : null}
                        <View style={styles.addressWrap}>
                          <Ionicons name="navigate-outline" size={12} color={colors.textMuted} />
                          <Text style={styles.scanAddress} numberOfLines={1}>
                            {addressText}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { paddingBottom: 32 },
  hero: {
    backgroundColor: isDark ? '#3a1fa8' : colors.primary,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    overflow: 'hidden' as const,
    position: 'relative' as const,
  },
  decorCircleLarge: {
    position: 'absolute' as const,
    width: 210,
    height: 210,
    borderRadius: 105,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    top: -65,
    right: -45,
  },
  decorCircleSmall: {
    position: 'absolute' as const,
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: 'rgba(14, 167, 107, 0.22)',
    bottom: -40,
    left: -25,
  },
  heroTopRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 12,
  },
  profileRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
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
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  avatarText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '800' as const,
  },
  greetingSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.78)',
    fontWeight: '600' as const,
  },
  greetingName: {
    fontSize: 20,
    fontWeight: '800' as const,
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
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    position: 'relative' as const,
  },
  bellBadge: {
    position: 'absolute' as const,
    top: -3,
    right: -3,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#ef4444',
    borderWidth: 2,
    borderColor: isDark ? '#3a1fa8' : colors.primary,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800' as const,
  },
  shieldPill: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 6,
    marginTop: 18,
    alignSelf: 'flex-start' as const,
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
    backgroundColor: colors.green,
  },
  shieldText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600' as const,
  },
  quickRow: {
    flexDirection: 'row' as const,
    gap: 10,
    marginTop: 16,
  },
  quickBtn: {
    flex: 1,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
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
    fontWeight: '700' as const,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  grid: {
    flexDirection: 'row' as const,
    flexWrap: 'wrap' as const,
    justifyContent: 'space-between' as const,
    rowGap: 12,
    marginBottom: 24,
  },
  statTouch: { width: '48.2%' as const },
  statCard: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 11,
    paddingVertical: 13,
    paddingHorizontal: 13,
    borderRadius: Radii.lg,
    overflow: 'hidden' as const,
    position: 'relative' as const,
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  statBubbleLarge: {
    position: 'absolute' as const,
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    top: -22,
    right: -18,
  },
  statBubbleSmall: {
    position: 'absolute' as const,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    bottom: -14,
    left: -12,
  },
  statIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexShrink: 0,
  },
  statTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  statNumber: { fontSize: 21, fontWeight: '800' as const, color: '#ffffff', lineHeight: 24 },
  statLabel: { fontSize: 12, color: 'rgba(255, 255, 255, 0.9)', fontWeight: '600' as const, marginTop: 1 },
  sectionHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800' as const, color: colors.text },
  seeAll: { fontSize: 13, fontWeight: '700' as const, color: colors.primary },
  activityList: { marginHorizontal: -16 },
  scanRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  scanBorder: { borderBottomWidth: 1, borderBottomColor: colors.borderSubtle },
  scanIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexShrink: 0,
  },
  scanInfo: { flex: 1, minWidth: 0 },
  scanTopRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    gap: 8,
  },
  scanChildName: { fontSize: 15, fontWeight: '800' as const, color: colors.text, flex: 1 },
  scanTime: { fontSize: 11, fontWeight: '600' as const, color: colors.textLight },
  scanMetaRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
    marginTop: 5,
  },
  addressWrap: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
    flex: 1,
    minWidth: 0,
  },
  scanAddress: { fontSize: 12, color: colors.textMuted, flex: 1 },
});
