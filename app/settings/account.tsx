import React, { useCallback, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import api, { unwrapData } from '../../src/services/api';
import { Badge, Card, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Colors } from '../../src/theme';

export default function SettingsAccountScreen() {
  const { user, pushStatus, enablePushNotifications, logout } = useAuth();
  const { t } = useLanguage();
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
    Alert.alert(res.ok ? t('pushNotificationsTitle') : t('pushNotificationsTitle'), res.message);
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
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>{t('accountTitle')}</Text>
          <View style={styles.infoRow}>
            <Text style={styles.label}>{t('email')}</Text>
            <Text style={styles.value}>{user?.email || '—'}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.label}>Role</Text>
            <Badge label={user?.role || 'account_owner'} tone="purple" />
          </View>
          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.label}>Subscription</Text>
            <Badge label={`${planName.toUpperCase()} • ${planStatus}`} tone="green" />
          </View>
        </Card>

        <Card style={styles.card}>
          <View style={styles.pushHeader}>
            <Text style={styles.cardTitle}>{t('pushNotificationsTitle')}</Text>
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
        </Card>

        <PrimaryButton title={t('signOut')} variant="danger" onPress={handleLogout} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  card: { marginBottom: 16 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: Colors.text, marginBottom: 10 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  label: { fontSize: 13, fontWeight: '600', color: Colors.textMuted },
  value: { fontSize: 14, fontWeight: '700', color: Colors.text },
  pushHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  desc: { fontSize: 13, color: Colors.textBody, marginBottom: 14, lineHeight: 19 },
});
