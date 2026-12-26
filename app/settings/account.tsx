import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useThemedStyles } from '../../src/context/ThemeContext';
import api, { unwrapData } from '../../src/services/api';
import { Badge, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { ThemeColors } from '../../src/theme';

export default function SettingsAccountScreen() {
  const { user, pushStatus, enablePushNotifications, logout } = useAuth();
  const { t } = useLanguage();
  const styles = useThemedStyles(createStyles);
  const [planName, setPlanName] = useState<string>('free');
  const [planStatus, setPlanStatus] = useState<string>('active');

  useFocusEffect(
    useCallback(() => {
      (async () => {
        try {
          const res = await api.get('/billing/status');
          const data = unwrapData<any>(res);
          if (data?.plan) setPlanName(String(data.plan));
          if (data?.status) setPlanStatus(String(data.status));
        } catch {
          // Non-blocking
        }
      })();
    }, [])
  );

  const handleEnablePush = async () => {
    const res = await enablePushNotifications();
    Alert.alert(t('pushNotificationsTitle'), res.message);
  };

  const handleLogout = () => {
    Alert.alert(t('signOut'), t('signOutConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('signOut'), style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('accountTitle')}
        subtitle={user?.email || ''}
        showBack
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <Text style={styles.sectionTitle}>{t('accountTitle')}</Text>

        <View style={styles.infoRow}>
          <Text style={styles.label}>{t('email')}</Text>
          <Text style={styles.value}>{user?.email || '—'}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Role</Text>
          <Badge label={user?.role || 'account_owner'} tone="purple" />
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.label}>Subscription</Text>
          <Badge label={`${planName.toUpperCase()} • ${planStatus}`} tone="green" />
        </View>

        <View style={styles.pushSection}>
          <View style={styles.pushHeader}>
            <Text style={styles.sectionTitle}>{t('pushNotificationsTitle')}</Text>
            <Badge
              label={pushStatus === 'granted' ? t('enabled') : pushStatus}
              tone={pushStatus === 'granted' ? 'green' : 'amber'}
            />
          </View>
          <Text style={styles.desc}>{t('pushNotificationsSub')}</Text>
          <PrimaryButton
            title={t('pushNotificationsTitle')}
            variant="secondary"
            onPress={handleEnablePush}
          />
        </View>

        <PrimaryButton
          title={t('signOut')}
          variant="danger"
          onPress={handleLogout}
          style={{ marginTop: 24 }}
        />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  sectionTitle: { fontSize: 15, fontWeight: '800' as const, color: colors.text, marginBottom: 8 },
  infoRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderSubtle,
  },
  label: { fontSize: 13, fontWeight: '600' as const, color: colors.textMuted },
  value: { fontSize: 14, fontWeight: '700' as const, color: colors.text },
  pushSection: {
    marginTop: 24,
  },
  pushHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 4,
  },
  desc: { fontSize: 13, color: colors.textBody, marginBottom: 14, lineHeight: 19 },
});
