import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../src/context/AuthContext';
import { useLanguage } from '../../src/context/LanguageContext';
import { useThemedStyles } from '../../src/context/ThemeContext';
import api from '../../src/services/api';
import { Badge, InputField, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { ThemeColors } from '../../src/theme';

export default function NestedProfileScreen() {
  const { user, refreshUser } = useAuth();
  const { t } = useLanguage();
  const styles = useThemedStyles(createStyles);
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
      Alert.alert(t('saved'), t('profileUpdated'));
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('personalInfo')}
        subtitle={user?.email || t('profileSub')}
        showBack
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.headerMeta}>
          <Text style={styles.emailText}>{user?.email}</Text>
          <Badge label={user?.role || 'account_owner'} tone="purple" />
        </View>

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <InputField label={t('firstName')} value={firstName} onChangeText={setFirstName} />
          </View>
          <View style={{ flex: 1 }}>
            <InputField label={t('lastName')} value={lastName} onChangeText={setLastName} />
          </View>
        </View>

        <InputField
          label={t('phoneNumber')}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          placeholder="+34 665 091 344"
        />
        <InputField
          label={t('mobileNumber')}
          value={mobileNumber}
          onChangeText={setMobileNumber}
          keyboardType="phone-pad"
          placeholder="+34 665 091 344"
        />

        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <InputField label={t('city')} value={city} onChangeText={setCity} />
          </View>
          <View style={{ flex: 1 }}>
            <InputField label={t('country')} value={country} onChangeText={setCountry} />
          </View>
        </View>

        <PrimaryButton
          title={t('saveProfile')}
          onPress={handleSaveProfile}
          loading={saving}
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  headerMeta: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'space-between' as const,
    marginBottom: 18,
  },
  emailText: { fontSize: 13, fontWeight: '600' as const, color: colors.textMuted },
  row: { flexDirection: 'row' as const, gap: 10 },
});
