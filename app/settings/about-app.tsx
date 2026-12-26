import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useLanguage } from '../../src/context/LanguageContext';
import { Card, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { Colors } from '../../src/theme';

export default function AboutAppScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const version = Constants.expoConfig?.version || '1.0.0';

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('aboutAppTitle')}
        subtitle={`KiddiTag ${t('appVersionLabel')} ${version}`}
        showBack
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Image
            source={require('../../assets/splash-logo.png')}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.tagline}>Smart QR & NFC Child Safety</Text>
          <Text style={styles.versionText}>
            {t('appVersionLabel')} {version}
          </Text>
          <Text style={styles.copyright}>© 2026 KiddiTag. All rights reserved.</Text>

          <PrimaryButton
            title={t('appWalkthroughTitle')}
            variant="secondary"
            onPress={() => router.push('/onboarding')}
            style={{ width: '100%', marginTop: 20 }}
          />
        </Card>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },
  content: { padding: 16, paddingBottom: 40 },
  card: { alignItems: 'center', paddingVertical: 28, paddingHorizontal: 20 },
  logo: { width: 210, height: 115, marginBottom: 10 },
  tagline: { fontSize: 15, fontWeight: '700', color: Colors.text, textAlign: 'center' },
  versionText: { fontSize: 13, color: Colors.textMuted, marginTop: 6 },
  copyright: { fontSize: 12, color: Colors.textLight, marginTop: 12, textAlign: 'center' },
});
