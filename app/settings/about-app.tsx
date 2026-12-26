import React from 'react';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useLanguage } from '../../src/context/LanguageContext';
import { useThemedStyles } from '../../src/context/ThemeContext';
import { Badge, PrimaryButton } from '../../src/components/UI';
import { ScreenHeader } from '../../src/components/ScreenHeader';
import { ThemeColors } from '../../src/theme';

export default function AboutAppScreen() {
  const router = useRouter();
  const { t } = useLanguage();
  const styles = useThemedStyles(createStyles);
  const version = Constants.expoConfig?.version || '1.0.0';

  return (
    <View style={styles.container}>
      <ScreenHeader
        title={t('aboutAppTitle')}
        subtitle={`KiddiTag ${t('appVersionLabel')} ${version}`}
        showBack
      />
      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.content}>
        <Image
          source={require('../../assets/splash-logo.png')}
          style={styles.logo}
          resizeMode="contain"
        />

        <View style={styles.versionBadgeWrap}>
          <Badge label={`${t('appVersionLabel')} ${version}`} tone="purple" />
        </View>

        <Text style={styles.tagline}>Smart QR & NFC Child Safety</Text>

        <Text style={styles.description}>
          KiddiTag helps parents and caregivers protect children anywhere they go. Manage child profiles, allergies, medical protocols, and emergency contacts in one place, and receive instant alerts the moment a smart QR or NFC safety tag is scanned — with zero apps required for finders.
        </Text>

        <PrimaryButton
          title={t('appWalkthroughTitle')}
          variant="secondary"
          onPress={() => router.push('/onboarding')}
          style={styles.walkthroughBtn}
        />

        <Text style={styles.copyright}>© 2026 KiddiTag. All rights reserved.</Text>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors: ThemeColors) => ({
  container: { flex: 1, backgroundColor: colors.bg },
  content: {
    flexGrow: 1,
    alignItems: 'center' as const,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 40,
  },
  logo: {
    width: 220,
    height: 120,
    marginBottom: 12,
  },
  versionBadgeWrap: {
    marginBottom: 16,
  },
  tagline: {
    fontSize: 18,
    fontWeight: '800' as const,
    color: colors.text,
    textAlign: 'center' as const,
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: colors.textBody,
    textAlign: 'center' as const,
    lineHeight: 22,
    maxWidth: 340,
    marginBottom: 28,
  },
  walkthroughBtn: {
    width: '100%' as const,
    maxWidth: 320,
  },
  copyright: {
    fontSize: 12,
    color: colors.textLight,
    marginTop: 28,
    textAlign: 'center' as const,
  },
});
