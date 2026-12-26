import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Text, View } from 'react-native';
import { useTheme, useThemedStyles } from '../context/ThemeContext';
import { ThemeColors } from '../theme';

interface AnimatedSplashProps {
  ready: boolean;
}

export function AnimatedSplash({ ready }: AnimatedSplashProps) {
  const { colors } = useTheme();
  const styles = useThemedStyles(createStyles);
  const [visible, setVisible] = useState(true);
  const [minTimeElapsed, setMinTimeElapsed] = useState(false);

  const containerOpacity = useRef(new Animated.Value(1)).current;
  const containerScale = useRef(new Animated.Value(1)).current;

  const logoScale = useRef(new Animated.Value(0.76)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;

  const taglineOpacity = useRef(new Animated.Value(0)).current;
  const taglineY = useRef(new Animated.Value(14)).current;

  const pulseScale = useRef(new Animated.Value(0.85)).current;
  const pulseOpacity = useRef(new Animated.Value(0.45)).current;

  const dot1 = useRef(new Animated.Value(0.3)).current;
  const dot2 = useRef(new Animated.Value(0.3)).current;
  const dot3 = useRef(new Animated.Value(0.3)).current;

  // Entrance & ambient animations
  useEffect(() => {
    Animated.parallel([
      Animated.spring(logoScale, {
        toValue: 1,
        friction: 6,
        tension: 65,
        useNativeDriver: true,
      }),
      Animated.timing(logoOpacity, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    Animated.sequence([
      Animated.delay(260),
      Animated.parallel([
        Animated.timing(taglineOpacity, {
          toValue: 1,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(taglineY, {
          toValue: 0,
          duration: 480,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Soft breathing radar pulse behind logo
    const pulseAnim = Animated.loop(
      Animated.parallel([
        Animated.timing(pulseScale, {
          toValue: 1.55,
          duration: 1600,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(pulseOpacity, {
          toValue: 0,
          duration: 1600,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ])
    );
    pulseAnim.start();

    // Staggered 3-dot loading indicator
    const makeDotLoop = (val: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 1,
            duration: 360,
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 0.3,
            duration: 360,
            useNativeDriver: true,
          }),
          Animated.delay(360),
        ])
      );

    const d1 = makeDotLoop(dot1, 0);
    const d2 = makeDotLoop(dot2, 160);
    const d3 = makeDotLoop(dot3, 320);
    d1.start();
    d2.start();
    d3.start();

    const timer = setTimeout(() => setMinTimeElapsed(true), 3000);

    return () => {
      clearTimeout(timer);
      pulseAnim.stop();
      d1.stop();
      d2.stop();
      d3.stop();
    };
  }, [
    logoScale,
    logoOpacity,
    taglineOpacity,
    taglineY,
    pulseScale,
    pulseOpacity,
    dot1,
    dot2,
    dot3,
  ]);

  // Smooth fade-out once app is ready and minimum showcase time elapsed
  useEffect(() => {
    if (!ready || !minTimeElapsed) return;
    Animated.parallel([
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 380,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(containerScale, {
        toValue: 1.04,
        duration: 380,
        easing: Easing.inOut(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => setVisible(false));
  }, [ready, minTimeElapsed, containerOpacity, containerScale]);

  if (!visible) return null;

  return (
    <Animated.View
      pointerEvents="auto"
      style={[
        styles.overlay,
        {
          opacity: containerOpacity,
          transform: [{ scale: containerScale }],
        },
      ]}
    >
      {/* Subtle branded ambient accents */}
      <View style={styles.topAccent} />
      <View style={styles.bottomAccent} />

      <View style={styles.center}>
        <View style={styles.logoStage}>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                opacity: pulseOpacity,
                transform: [{ scale: pulseScale }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.logoBadge,
              {
                opacity: logoOpacity,
                transform: [{ scale: logoScale }],
              },
            ]}
          >
            <Image
              source={require('../../assets/splash-logo.png')}
              style={styles.logo}
              resizeMode="contain"
            />
          </Animated.View>
        </View>

        <Animated.Text
          style={[
            styles.tagline,
            {
              opacity: taglineOpacity,
              transform: [{ translateY: taglineY }],
            },
          ]}
        >
          Smart QR & NFC Child Safety
        </Animated.Text>
      </View>

      {/* Bottom 3-dot loader */}
      <View style={styles.dotsRow}>
        <Animated.View style={[styles.dot, { backgroundColor: colors.primary, opacity: dot1 }]} />
        <Animated.View style={[styles.dot, { backgroundColor: colors.green, opacity: dot2 }]} />
        <Animated.View style={[styles.dot, { backgroundColor: colors.primary, opacity: dot3 }]} />
      </View>
    </Animated.View>
  );
}

const createStyles = (colors: ThemeColors, isDark: boolean) => ({
  overlay: {
    position: 'absolute' as const,
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: isDark ? colors.bg : '#ffffff',
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    zIndex: 9999,
    overflow: 'hidden' as const,
  },
  topAccent: {
    position: 'absolute' as const,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: isDark ? 'rgba(124, 86, 255, 0.12)' : 'rgba(88, 43, 232, 0.07)',
    top: -110,
    right: -80,
  },
  bottomAccent: {
    position: 'absolute' as const,
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: isDark ? 'rgba(34, 197, 139, 0.10)' : 'rgba(14, 167, 107, 0.08)',
    bottom: -90,
    left: -70,
  },
  center: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    paddingHorizontal: 32,
  },
  logoStage: {
    width: 280,
    height: 170,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    position: 'relative' as const,
  },
  pulseRing: {
    position: 'absolute' as const,
    top: -18,
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  logoBadge: {
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
  },
  logo: {
    width: 260,
    height: 150,
  },
  tagline: {
    marginTop: 14,
    fontSize: 14,
    fontWeight: '700' as const,
    color: colors.textBody,
    letterSpacing: 0.3,
    textAlign: 'center' as const,
  },
  dotsRow: {
    position: 'absolute' as const,
    bottom: 64,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
