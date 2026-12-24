import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { StatusBar } from 'expo-status-bar';
import { useLanguage } from '../src/context/LanguageContext';
import { LanguageSwitcher } from '../src/components/LanguageSwitcher';
import { PrimaryButton } from '../src/components/UI';
import { Colors, Radii } from '../src/theme';

export const ONBOARDING_STORAGE_KEY = 'kidditag_onboarding_done';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface OnboardingSlide {
  id: string;
  badgeKey: string;
  titleKey: string;
  descKey: string;
  icon: keyof typeof Ionicons.glyphMap;
  accentIcon: keyof typeof Ionicons.glyphMap;
  primaryColor: string;
  softColor: string;
  borderColor: string;
  accentColor: string;
}

const SLIDES: OnboardingSlide[] = [
  {
    id: '1',
    badgeKey: 'onb1Badge',
    titleKey: 'onb1Title',
    descKey: 'onb1Desc',
    icon: 'qr-code-outline',
    accentIcon: 'shield-checkmark',
    primaryColor: Colors.primary,
    softColor: Colors.primarySoft,
    borderColor: Colors.primaryBorder,
    accentColor: Colors.green,
  },
  {
    id: '2',
    badgeKey: 'onb2Badge',
    titleKey: 'onb2Title',
    descKey: 'onb2Desc',
    icon: 'location-outline',
    accentIcon: 'notifications',
    primaryColor: Colors.green,
    softColor: Colors.greenSoft,
    borderColor: Colors.greenBorder,
    accentColor: Colors.primary,
  },
  {
    id: '3',
    badgeKey: 'onb3Badge',
    titleKey: 'onb3Title',
    descKey: 'onb3Desc',
    icon: 'heart-outline',
    accentIcon: 'lock-closed',
    primaryColor: Colors.primary,
    softColor: Colors.primarySoft,
    borderColor: Colors.primaryBorder,
    accentColor: Colors.green,
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { t, isRtl } = useLanguage();
  const flatListRef = useRef<FlatList<OnboardingSlide>>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  const isLastSlide = activeIndex === SLIDES.length - 1;

  const finishOnboarding = async (target: '/(auth)/login' | '/(auth)/register' = '/(auth)/login') => {
    try {
      await SecureStore.setItemAsync(ONBOARDING_STORAGE_KEY, 'true');
    } catch {
      // Non-blocking
    }
    router.replace(target);
  };

  const handleNext = () => {
    if (isLastSlide) {
      finishOnboarding('/(auth)/login');
    } else {
      const nextIdx = activeIndex + 1;
      flatListRef.current?.scrollToIndex({ index: nextIdx, animated: true });
      setActiveIndex(nextIdx);
    }
  };

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (idx >= 0 && idx < SLIDES.length) {
      setActiveIndex(idx);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />

      {/* Top Bar: Logo + Language Switcher + Skip */}
      <View style={[styles.topBar, isRtl && styles.rowReverse]}>
        <Image source={require('../assets/logo.png')} style={styles.logo} resizeMode="contain" />
        <View style={[styles.topRight, isRtl && styles.rowReverse]}>
          <LanguageSwitcher />
          {!isLastSlide ? (
            <TouchableOpacity
              onPress={() => finishOnboarding('/(auth)/login')}
              style={styles.skipBtn}
              activeOpacity={0.7}
            >
              <Text style={styles.skipText}>{t('skip')}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* 3 Swipeable Slides */}
      <FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        getItemLayout={(_, index) => ({
          length: SCREEN_WIDTH,
          offset: SCREEN_WIDTH * index,
          index,
        })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
            {/* Branded Concentric Illustration */}
            <View style={styles.illustrationWrap}>
              <View
                style={[
                  styles.outerRing,
                  { backgroundColor: item.softColor, borderColor: item.borderColor },
                ]}
              >
                <View style={[styles.innerCircle, { backgroundColor: item.primaryColor }]}>
                  <Ionicons name={item.icon} size={64} color="#ffffff" />
                </View>

                <View style={[styles.floatingBadge, { backgroundColor: item.accentColor }]}>
                  <Ionicons name={item.accentIcon} size={22} color="#ffffff" />
                </View>
              </View>
            </View>

            {/* Pill Badge */}
            <View
              style={[
                styles.pill,
                { backgroundColor: item.softColor, borderColor: item.borderColor },
              ]}
            >
              <Text style={[styles.pillText, { color: item.primaryColor }]}>
                {t(item.badgeKey)}
              </Text>
            </View>

            {/* Title & Description */}
            <Text style={styles.title}>{t(item.titleKey)}</Text>
            <Text style={styles.desc}>{t(item.descKey)}</Text>
          </View>
        )}
      />

      {/* Footer: Pagination Dots & CTA Buttons */}
      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((s, idx) => {
            const active = idx === activeIndex;
            return (
              <View
                key={s.id}
                style={[
                  styles.dot,
                  active ? styles.dotActive : styles.dotInactive,
                ]}
              />
            );
          })}
        </View>

        <PrimaryButton
          title={isLastSlide ? t('getStarted') : t('next')}
          onPress={handleNext}
          style={styles.ctaBtn}
        />

        {isLastSlide ? (
          <TouchableOpacity
            onPress={() => finishOnboarding('/(auth)/register')}
            style={styles.secondaryAction}
            activeOpacity={0.75}
          >
            <Text style={styles.secondaryText}>{t('createAccount')}</Text>
          </TouchableOpacity>
        ) : (
          <View style={styles.secondarySpacer} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 6,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  logo: {
    width: 126,
    height: 36,
  },
  skipBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  skipText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textMuted,
  },
  slide: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  illustrationWrap: {
    marginBottom: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outerRing: {
    width: 210,
    height: 210,
    borderRadius: 105,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  innerCircle: {
    width: 136,
    height: 136,
    borderRadius: 68,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.primary,
    shadowOpacity: 0.25,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  floatingBadge: {
    position: 'absolute',
    bottom: 14,
    right: 14,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: Colors.bg,
    shadowColor: '#140d3a',
    shadowOpacity: 0.16,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
    marginBottom: 14,
  },
  pillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.8,
  },
  title: {
    fontSize: 25,
    fontWeight: '800',
    color: Colors.text,
    textAlign: 'center',
    lineHeight: 32,
    marginBottom: 12,
  },
  desc: {
    fontSize: 15,
    color: Colors.textBody,
    textAlign: 'center',
    lineHeight: 23,
    maxWidth: 330,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 20,
    paddingTop: 8,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 22,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  dotActive: {
    width: 26,
    backgroundColor: Colors.primary,
  },
  dotInactive: {
    width: 8,
    backgroundColor: Colors.primaryBorder,
  },
  ctaBtn: {
    width: '100%',
  },
  secondaryAction: {
    alignItems: 'center',
    paddingVertical: 14,
  },
  secondaryText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  secondarySpacer: {
    height: 46,
  },
});
