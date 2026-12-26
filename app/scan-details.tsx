import React, { useMemo } from 'react';
import {
  Linking,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { WebView } from 'react-native-webview';
import { useLanguage } from '../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../src/context/ThemeContext';
import { Badge, PrimaryButton } from '../src/components/UI';
import { ScreenHeader } from '../src/components/ScreenHeader';
import { Radii, ThemeColors } from '../src/theme';

function buildMapHtml(lat: number, lng: number, label: string, isDark: boolean): string {
  const safeLabel = label.replace(/[<>"'&]/g, '');
  const tileUrl = isDark
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';
  const bg = isDark ? '#0e0b1a' : '#f4f0ff';

  return `<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: ${bg}; }
    .pin-wrap { position: relative; width: 28px; height: 28px; }
    .pin-pulse {
      position: absolute; inset: -10px; border-radius: 50%;
      background: rgba(88, 43, 232, 0.25);
      animation: pulse 1.8s ease-out infinite;
    }
    .pin-dot {
      position: absolute; inset: 4px; border-radius: 50%;
      background: #582be8; border: 3px solid #ffffff;
      box-shadow: 0 3px 10px rgba(88, 43, 232, 0.45);
    }
    @keyframes pulse {
      0% { transform: scale(0.7); opacity: 0.9; }
      100% { transform: scale(1.7); opacity: 0; }
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', { zoomControl: true, attributionControl: false }).setView([${lat}, ${lng}], 15);
    L.tileLayer('${tileUrl}', { maxZoom: 19 }).addTo(map);
    var icon = L.divIcon({
      className: '',
      html: '<div class="pin-wrap"><div class="pin-pulse"></div><div class="pin-dot"></div></div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    var marker = L.marker([${lat}, ${lng}], { icon: icon }).addTo(map);
    if ('${safeLabel}') {
      marker.bindPopup('${safeLabel}');
    }
  </script>
</body>
</html>`;
}

export default function ScanDetailsScreen() {
  const router = useRouter();
  const { t, isRtl } = useLanguage();
  const { colors, isDark } = useTheme();
  const styles = useThemedStyles(createStyles);

  const params = useLocalSearchParams<{
    childId?: string;
    childName?: string;
    tagCode?: string;
    locationName?: string;
    latitude?: string;
    longitude?: string;
    accuracy?: string;
    createdAt?: string;
  }>();

  const childId = params.childId ? Number(params.childId) : null;
  const childName = params.childName || 'Child';
  const tagCode = params.tagCode || '';
  const locationName = params.locationName || '';
  const lat = params.latitude ? Number(params.latitude) : null;
  const lng = params.longitude ? Number(params.longitude) : null;
  const accuracy = params.accuracy ? Number(params.accuracy) : null;
  const hasCoords =
    lat !== null && lng !== null && !Number.isNaN(lat) && !Number.isNaN(lng);

  const formattedDate = useMemo(() => {
    if (!params.createdAt) return '—';
    const d = new Date(params.createdAt);
    if (Number.isNaN(d.getTime())) return params.createdAt;
    return d.toLocaleString(undefined, {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }, [params.createdAt]);

  const mapHtml = useMemo(() => {
    if (!hasCoords) return '';
    return buildMapHtml(lat!, lng!, locationName || childName, isDark);
  }, [hasCoords, lat, lng, locationName, childName, isDark]);

  const handleOpenExternalMap = () => {
    if (!hasCoords) return;
    const url =
      Platform.OS === 'ios'
        ? `http://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(locationName || childName)}`
        : `https://maps.google.com/?q=${lat},${lng}`;
    Linking.openURL(url);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('recentActivity')}
        subtitle={tagCode ? `${childName} • ${tagCode}` : childName}
        showBack
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollContent}>
        {/* Top Interactive Map */}
        <View style={styles.mapContainer}>
          {hasCoords ? (
            <WebView
              source={{ html: mapHtml }}
              style={styles.webview}
              javaScriptEnabled
              domStorageEnabled
              scrollEnabled={false}
              nestedScrollEnabled
            />
          ) : (
            <View style={styles.noMapBox}>
              <View style={styles.noMapIcon}>
                <Ionicons name="location-outline" size={32} color={colors.primary} />
              </View>
              <Text style={styles.noMapTitle}>Location Not Shared</Text>
              <Text style={styles.noMapSub}>
                GPS coordinates were not provided for this scan.
              </Text>
            </View>
          )}
        </View>

        {/* Scan Details List */}
        <View style={styles.detailsSection}>
          {/* Child */}
          <TouchableOpacity
            activeOpacity={childId ? 0.75 : 1}
            onPress={() => {
              if (childId) router.push(`/children/${childId}`);
            }}
            style={styles.detailRow}
          >
            <View style={[styles.detailIcon, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="person-outline" size={18} color={colors.primary} />
            </View>
            <View style={styles.detailBody}>
              <Text style={styles.detailLabel}>{t('childProfileSingular')}</Text>
              <Text style={styles.detailValue}>{childName}</Text>
            </View>
            {childId ? (
              <Ionicons
                name={isRtl ? 'chevron-back' : 'chevron-forward'}
                size={18}
                color={colors.textLight}
              />
            ) : null}
          </TouchableOpacity>

          {/* Tag Number */}
          <View style={styles.detailRow}>
            <View style={[styles.detailIcon, { backgroundColor: colors.greenSoft }]}>
              <Ionicons name="qr-code-outline" size={18} color={colors.green} />
            </View>
            <View style={styles.detailBody}>
              <Text style={styles.detailLabel}>{t('smartTagSingular')}</Text>
              <View style={{ marginTop: 4 }}>
                <Badge label={tagCode || '—'} tone="purple" />
              </View>
            </View>
          </View>

          {/* Time */}
          <View style={styles.detailRow}>
            <View style={[styles.detailIcon, { backgroundColor: colors.blueSoft }]}>
              <Ionicons name="time-outline" size={18} color={colors.blue} />
            </View>
            <View style={styles.detailBody}>
              <Text style={styles.detailLabel}>Scan Time</Text>
              <Text style={styles.detailValue}>{formattedDate}</Text>
            </View>
          </View>

          {/* Address */}
          <View style={styles.detailRow}>
            <View style={[styles.detailIcon, { backgroundColor: colors.dangerSoft }]}>
              <Ionicons name="location-outline" size={18} color={colors.danger} />
            </View>
            <View style={styles.detailBody}>
              <Text style={styles.detailLabel}>Address</Text>
              <Text style={styles.detailValue}>
                {locationName || (hasCoords ? 'Coordinates available below' : 'Location not shared')}
              </Text>
            </View>
          </View>

          {/* Coordinates & Accuracy */}
          {hasCoords ? (
            <View style={[styles.detailRow, styles.detailRowLast]}>
              <View style={[styles.detailIcon, { backgroundColor: colors.amberSoft }]}>
                <Ionicons name="navigate-outline" size={18} color={colors.amber} />
              </View>
              <View style={styles.detailBody}>
                <Text style={styles.detailLabel}>GPS Coordinates</Text>
                <Text style={styles.detailValue}>
                  {lat!.toFixed(6)}, {lng!.toFixed(6)}
                  {accuracy && !Number.isNaN(accuracy) ? `  (±${Math.round(accuracy)}m)` : ''}
                </Text>
              </View>
            </View>
          ) : null}

          {/* Action Buttons */}
          <View style={styles.actions}>
            {hasCoords ? (
              <PrimaryButton
                title={t('openMap')}
                onPress={handleOpenExternalMap}
              />
            ) : null}
            {childId ? (
              <PrimaryButton
                title={t('childDetailsTitle')}
                variant="secondary"
                onPress={() => router.push(`/children/${childId}`)}
              />
            ) : null}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { paddingBottom: 36 },
  mapContainer: {
    width: '100%' as const,
    height: 260,
    backgroundColor: colors.surfaceSubtle,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
    overflow: 'hidden' as const,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  noMapBox: {
    flex: 1,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 28,
  },
  noMapIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: colors.primaryBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    marginBottom: 10,
  },
  noMapTitle: {
    fontSize: 15,
    fontWeight: '800' as const,
    color: colors.text,
    marginBottom: 4,
  },
  noMapSub: {
    fontSize: 13,
    color: colors.textMuted,
    textAlign: 'center' as const,
  },
  detailsSection: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  detailRow: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 14,
    paddingVertical: 15,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  detailRowLast: {
    borderBottomWidth: 0,
  },
  detailIcon: {
    width: 40,
    height: 40,
    borderRadius: Radii.md,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    flexShrink: 0,
  },
  detailBody: {
    flex: 1,
    minWidth: 0,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600' as const,
    color: colors.textMuted,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '700' as const,
    color: colors.text,
    marginTop: 2,
    lineHeight: 20,
  },
  actions: {
    marginTop: 22,
    gap: 10,
  },
});
