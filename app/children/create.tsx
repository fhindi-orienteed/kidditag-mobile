import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useLanguage } from '../../src/context/LanguageContext';
import { useThemedStyles } from '../../src/context/ThemeContext';
import api from '../../src/services/api';
import { InputField, PrimaryButton } from '../../src/components/UI';
import { DatePickerField } from '../../src/components/DatePickerField';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Radii, ThemeColors } from '../../src/theme';

export default function CreateChildScreen() {
  const { t } = useLanguage();
  const router = useRouter();
  const styles = useThemedStyles(createStyles);

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female'>('Male');
  const [allergies, setAllergies] = useState('');
  const [medicalInfo, setMedicalInfo] = useState('');
  const [saving, setSaving] = useState(false);

  const handleCreate = async () => {
    if (!firstName.trim() || !dateOfBirth.trim()) {
      Alert.alert(t('error'), `${t('firstName')} & ${t('dob')}`);
      return;
    }
    setSaving(true);
    try {
      await api.post('/children', {
        firstName: firstName.trim(),
        lastName: lastName.trim() || undefined,
        name: `${firstName.trim()} ${lastName.trim()}`.trim(),
        dateOfBirth: dateOfBirth.trim(),
        gender,
        allergies: allergies.trim() || undefined,
        medicalInfo: medicalInfo.trim() || undefined,
      });
      router.back();
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Could not create child profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader title={t('addChildProfile')} showBack />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
        >
          <InputField
            label={`${t('firstName')} *`}
            value={firstName}
            onChangeText={setFirstName}
            placeholder="e.g. Maya"
          />
          <InputField
            label={t('lastName')}
            value={lastName}
            onChangeText={setLastName}
            placeholder="e.g. Sinclair"
          />
          <DatePickerField
            label={`${t('dob')} *`}
            value={dateOfBirth}
            onChange={setDateOfBirth}
            placeholder="YYYY-MM-DD"
          />

          <Text style={styles.genderLabel}>{t('genderLabel')}</Text>
          <View style={styles.genderRow}>
            {(['Male', 'Female'] as const).map((g) => (
              <TouchableOpacity
                key={g}
                onPress={() => setGender(g)}
                style={[styles.genderBtn, gender === g && styles.genderBtnActive]}
              >
                <Text style={[styles.genderText, gender === g && styles.genderTextActive]}>
                  {g === 'Male' ? t('male') : t('female')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <InputField
            label={t('knownAllergies')}
            value={allergies}
            onChangeText={setAllergies}
            multiline
            placeholder="e.g. Peanut allergy, dairy..."
          />
          <InputField
            label={t('medicalProtocol')}
            value={medicalInfo}
            onChangeText={setMedicalInfo}
            multiline
            placeholder="e.g. EpiPen in outer backpack pocket..."
          />

          <PrimaryButton
            title={t('createProfile')}
            onPress={handleCreate}
            loading={saving}
            style={{ marginTop: 8 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 20, paddingBottom: 40 },
  genderLabel: { fontSize: 13, fontWeight: '600' as const, color: colors.text, marginBottom: 6 },
  genderRow: { flexDirection: 'row' as const, gap: 10, marginBottom: 14 },
  genderBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center' as const,
  },
  genderBtnActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  genderText: { fontWeight: '600' as const, color: colors.textBody },
  genderTextActive: { color: colors.primary, fontWeight: '700' as const },
});
