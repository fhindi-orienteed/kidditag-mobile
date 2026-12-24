import React, { useEffect, useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import api from '../../src/services/api';
import { Badge, Card, InputField, PrimaryButton } from '../../src/components/UI';
import { Colors } from '../../src/theme';

export default function ProfileScreen() {
  const { user, refreshUser, pushStatus, enablePushNotifications, logout } = useAuth();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [city, setCity] = useState('');
  const [country, setCountry] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    const parts = (user.name || '').trim().split(/\s+/);
    setFirstName(user.firstName || parts[0] || '');
    setLastName(user.lastName || parts.slice(1).join(' ') || '');
    setPhoneNumber(user.phoneNumber || '');
    setMobileNumber(user.mobileNumber || '');
    setCity(user.city || '');
    setCountry(user.country || '');
  }, [user]);

  const handleSaveProfile = async () => {
    setSaving(true);
    try {
      await api.put('/user/me', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        phoneNumber: phoneNumber.trim(),
        mobileNumber: mobileNumber.trim(),
        city: city.trim(),
        country: country.trim(),
      });
      await refreshUser();
      Alert.alert('Saved', 'Your profile has been updated.');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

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
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* Account Info */}
      <Card style={styles.card}>
        <Text style={styles.sectionTitle}>Account Profile</Text>
        <Text style={styles.emailText}>{user?.email}</Text>
        <View style={{ marginBottom: 14 }}>
          <Badge label={user?.role || 'account_owner'} tone="purple" />
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <InputField label="First Name" value={firstName} onChangeText={setFirstName} />
          </View>
          <View style={{ flex: 1 }}>
            <InputField label="Last Name" value={lastName} onChangeText={setLastName} />
          </View>
        </View>

        <InputField
          label="Phone Number"
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          placeholder="+34 665 091 344"
        />
        <InputField
          label="Mobile Number"
          value={mobileNumber}
          onChangeText={setMobileNumber}
          keyboardType="phone-pad"
          placeholder="+34 665 091 344"
        />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <InputField label="City" value={city} onChangeText={setCity} />
          </View>
          <View style={{ flex: 1 }}>
            <InputField label="Country" value={country} onChangeText={setCountry} />
          </View>
        </View>

        <PrimaryButton title="Save Profile" onPress={handleSaveProfile} loading={saving} />
      </Card>

      {/* Push Notifications */}
      <Card style={styles.card}>
        <View style={styles.pushHeader}>
          <Text style={styles.sectionTitle}>Push Notifications</Text>
          <Badge
            label={pushStatus === 'granted' ? 'Enabled' : pushStatus}
            tone={pushStatus === 'granted' ? 'green' : 'amber'}
          />
        </View>
        <Text style={styles.pushDesc}>
          Receive instant alerts on this phone whenever one of your child's smart QR/NFC tags is scanned.
        </Text>
        <PrimaryButton
          title="Enable / Refresh Push Alerts"
          variant="secondary"
          onPress={handleEnablePush}
        />
      </Card>

      {/* Sign Out */}
      <PrimaryButton title="Sign Out" variant="danger" onPress={handleLogout} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  card: { marginBottom: 16 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: Colors.text, marginBottom: 4 },
  emailText: { fontSize: 13, color: Colors.textMuted, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10 },
  pushHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  pushDesc: { fontSize: 13, color: Colors.textBody, lineHeight: 19, marginBottom: 14 },
});
