import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../src/context/ThemeContext';
import api, { unwrapData } from '../src/services/api';
import { Badge, EmptyState } from '../src/components/UI';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { ThemeColors } from '../src/theme';
import type { ChildProfile, TagScanRecord } from '../src/types';

interface ScanActivityItem {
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

export default function RecentActivityScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);

  const [scans, setScans] = useState<ScanActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadScans = useCallback(async () => {
    try {
      const childrenRes = await api.get('/children');
      const children = unwrapData<ChildProfile[]>(childrenRes) || [];
      const childList = Array.isArray(children) ? children : [];

      if (childList.length === 0) {
        setScans([]);
        return;
      }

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
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setScans(merged);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadScans();
    }, [loadScans])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await loadScans();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('recentActivity')}
        subtitle={loading ? undefined : `${scans.length} ${t('scansCountLabel')}`}
        showBack
      />

      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : (
        <FlatList
          data={scans}
          keyExtractor={(item) => `${item.childId}-${item.id}`}
          contentContainerStyle={[
            styles.list,
            scans.length === 0 && styles.emptyList,
          ]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="qr-code-outline"
              title={t('noScansYet')}
              description={t('noNotificationsDesc')}
            />
          }
          renderItem={({ item, index }) => {
            const hasCoords =
              typeof item.latitude === 'number' && typeof item.longitude === 'number';
            const addressText =
              item.locationName ||
              (hasCoords
                ? `${item.latitude!.toFixed(4)}, ${item.longitude!.toFixed(4)}`
                : 'Location not shared');

            return (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() =>
                  router.push({
                    pathname: '/scan-details',
                    params: {
                      childId: String(item.childId),
                      childName: item.childName,
                      tagCode: item.tagCode || '',
                      locationName: item.locationName || '',
                      latitude: item.latitude != null ? String(item.latitude) : '',
                      longitude: item.longitude != null ? String(item.longitude) : '',
                      accuracy: item.accuracy != null ? String(item.accuracy) : '',
                      createdAt: item.createdAt,
                    },
                  })
                }
                style={[
                  styles.scanRow,
                  index < scans.length - 1 && styles.scanBorder,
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
                      {item.childName}
                    </Text>
                    <Text style={styles.scanTime}>
                      {formatScanTime(item.createdAt)}
                    </Text>
                  </View>

                  <View style={styles.scanMetaRow}>
                    {item.tagCode ? <Badge label={item.tagCode} tone="purple" /> : null}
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
          }}
        />
      )}
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  loaderWrap: { flex: 1, alignItems: 'center' as const, justifyContent: 'center' as const },
  list: { paddingTop: 6, paddingBottom: 32 },
  emptyList: { flexGrow: 1, justifyContent: 'center' as const },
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
