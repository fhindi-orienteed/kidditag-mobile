import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import api from '../../src/services/api';
import { Badge, Card, InputField, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Colors } from '../../src/theme';

export default function NestedProfileScreen() {
  const { user, refreshUser } = useAuth();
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

  return (
    <View style={styles.container}>
      <ScreenHeader
        title="Profile"
        subtitle={user?.email || 'Update your personal details'}
        showBack
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Card>
          <Text style={styles.sectionTitle}>Personal Information</Text>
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: Colors.text, marginBottom: 4 },
  emailText: { fontSize: 13, color: Colors.textMuted, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 10 },
});
