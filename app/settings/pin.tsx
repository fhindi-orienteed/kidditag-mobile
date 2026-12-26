import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../src/context/LanguageContext';
import { Badge, InputField, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Colors } from '../../src/theme';

export const APP_PIN_STORAGE_KEY = 'kidditag_app_pin';

export default function SetPinScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const [hasExistingPin, setHasExistingPin] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const existing = await SecureStore.getItemAsync(APP_PIN_STORAGE_KEY);
        setHasExistingPin(Boolean(existing));
      } catch {
        // Ignore
      }
    })();
  }, []);

  const handleSave = async () => {
    if (pin.length !== 4 || confirmPin.length !== 4) {
      Alert.alert(t('error'), t('enterPinLabel'));
      return;
    }
    if (pin !== confirmPin) {
      Alert.alert(t('error'), t('errPasswordMismatch'));
      return;
    }

    setSaving(true);
    try {
      await SecureStore.setItemAsync(APP_PIN_STORAGE_KEY, pin);
      setHasExistingPin(true);
      Alert.alert(t('saved'), t('pinSavedMsg'), [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch {
      Alert.alert(t('error'), 'Could not save PIN.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemove = async () => {
    try {
      await SecureStore.deleteItemAsync(APP_PIN_STORAGE_KEY);
      setHasExistingPin(false);
      setPin('');
      setConfirmPin('');
      Alert.alert(t('saved'), t('pinRemovedMsg'));
    } catch {
      Alert.alert(t('error'), 'Could not remove PIN.');
    }
  };

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('setPinTitle')}
        subtitle={t('setPinSub')}
        showBack
      />
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.iconWrap}>
          <View style={styles.iconCircle}>
            <Ionicons name="keypad-outline" size={34} color={Colors.primary} />
          </View>
          {hasExistingPin ? (
            <View style={{ marginTop: 12 }}>
              <Badge label={t('pinConfigured')} tone="green" />
            </View>
          ) : null}
        </View>

        <InputField
          label={t('enterPinLabel')}
          value={pin}
          onChangeText={(val) => setPin(val.replace(/[^0-9]/g, '').slice(0, 4))}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
          placeholder="••••"
        />

        <InputField
          label={t('confirmPinLabel')}
          value={confirmPin}
          onChangeText={(val) => setConfirmPin(val.replace(/[^0-9]/g, '').slice(0, 4))}
          keyboardType="number-pad"
          secureTextEntry
          maxLength={4}
          placeholder="••••"
        />

        <PrimaryButton
          title={t('savePin')}
          onPress={handleSave}
          loading={saving}
          style={{ marginTop: 8 }}
        />

        {hasExistingPin ? (
          <PrimaryButton
            title={t('removePin')}
            variant="danger"
            onPress={handleRemove}
            style={{ marginTop: 10 }}
          />
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 20, paddingBottom: 40 },
  iconWrap: {
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 24,
  },
  iconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1.5,
    borderColor: Colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
