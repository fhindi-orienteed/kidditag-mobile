import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import { useTheme, useThemedStyles } from '../../src/context/ThemeContext';
import api from '../../src/services/api';
import { InputField, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { ThemeColors } from '../../src/theme';

export default function ChangePasswordScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert(t('error'), t('errFillAll'));
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert(t('error'), t('errPasswordShort'));
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert(t('error'), t('errPasswordMismatch'));
      return;
    }

    setSaving(true);
    try {
      await api.post('/auth/change-password', {
        currentPassword,
        newPassword,
      });
      Alert.alert(t('saved'), t('passwordChangedMsg'), [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert(t('error'), err.message || 'Could not change password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('changePasswordTitle')}
        subtitle={t('changePasswordSub')}
        showBack
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.iconWrap}>
          <View style={styles.iconCircle}>
            <Ionicons name="key-outline" size={34} color={colors.primary} />
          </View>
        </View>

        <InputField
          label={t('currentPassword')}
          value={currentPassword}
          onChangeText={setCurrentPassword}
          secureTextEntry
          placeholder={t('passwordPlaceholder')}
        />
        <InputField
          label={t('newPassword')}
          value={newPassword}
          onChangeText={setNewPassword}
          secureTextEntry
          placeholder={t('passwordMinHint')}
        />
        <InputField
          label={t('confirmPassword')}
          value={confirmPassword}
          onChangeText={setConfirmPassword}
          secureTextEntry
          placeholder={t('reenterPassword')}
        />
        <PrimaryButton
          title={t('changePasswordTitle')}
          onPress={handleSubmit}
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
  iconWrap: {
    alignItems: 'center' as const,
    marginTop: 8,
    marginBottom: 24,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: colors.primaryBorder,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
});
