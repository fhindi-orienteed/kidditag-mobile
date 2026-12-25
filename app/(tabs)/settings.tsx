import React from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { Badge, Card, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Colors, Radii } from '../../src/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const { user, pushStatus, enablePushNotifications, logout } = useAuth();
  const { currentOption } = useLanguage();

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') ||
    user?.name ||
    user?.email ||
    'Caregiver';

  const initials =
    displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'KT';

  const handleEnablePush = async () => {
    const res = await enablePushNotifications();
    Alert.alert(res.ok ? 'Push Notifications Active' : 'Push Notifications', res.message);
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => logout() },
    ]);
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Settings"
        subtitle="Manage your account & app preferences"
        showBell
      />

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        {/* Profile Summary Card */}
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={() => router.push('/settings/profile')}
        >
          <Card style={styles.profileCard}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName} numberOfLines={1}>
                {displayName}
              </Text>
              <Text style={styles.userEmail} numberOfLines={1}>
                {user?.email}
              </Text>
              <View style={{ marginTop: 6 }}>
                <Badge label={user?.role || 'account_owner'} tone="purple" />
              </View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={Colors.textLight} />
          </Card>
        </TouchableOpacity>

        {/* Account Section */}
        <Text style={styles.sectionLabel}>Account</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/settings/profile')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.primarySoft }]}>
              <Ionicons name="person-outline" size={19} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Profile</Text>
              <Text style={styles.menuSub}>Name, phone, mobile & address</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/settings/language')}
            style={styles.menuRow}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.blueSoft }]}>
              <Ionicons name="globe-outline" size={19} color={Colors.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Language</Text>
              <Text style={styles.menuSub}>{currentOption.label}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>
        </Card>

        {/* Notifications Section */}
        <Text style={styles.sectionLabel}>Alerts & Notifications</Text>
        <Card style={styles.menuCard}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleEnablePush}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.greenSoft }]}>
              <Ionicons name="notifications-outline" size={19} color={Colors.green} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Push Notifications</Text>
              <Text style={styles.menuSub}>Tap to enable or refresh device alerts</Text>
            </View>
            <Badge
              label={pushStatus === 'granted' ? 'Enabled' : pushStatus}
              tone={pushStatus === 'granted' ? 'green' : 'amber'}
            />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/notifications')}
            style={[styles.menuRow, styles.menuBorder]}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.amberSoft }]}>
              <Ionicons name="mail-unread-outline" size={19} color={Colors.amber} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>Notification History</Text>
              <Text style={styles.menuSub}>View tag scans & account alerts</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => router.push('/onboarding')}
            style={styles.menuRow}
          >
            <View style={[styles.menuIcon, { backgroundColor: Colors.primarySoft }]}>
              <Ionicons name="sparkles-outline" size={19} color={Colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.menuTitle}>App Walkthrough</Text>
              <Text style={styles.menuSub}>View the 3-step onboarding intro</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={Colors.textLight} />
          </TouchableOpacity>
        </Card>

        {/* Sign Out */}
        <PrimaryButton
          title="Sign Out"
          variant="danger"
          onPress={handleLogout}
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 20,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.primary,
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.text,
  },
  userEmail: {
    fontSize: 13,
    color: Colors.textMuted,
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  menuCard: {
    padding: 0,
    overflow: 'hidden',
    marginBottom: 20,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  menuBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  menuIcon: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Colors.text,
  },
  menuSub: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
