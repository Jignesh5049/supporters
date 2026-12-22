import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Image, StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const IS_E2E = __DEV__ && process.env.EXPO_PUBLIC_E2E === 'true';
const MIN_DISPLAY_MS = IS_E2E ? 0 : 750;
const MAX_WAIT_MS = 2500;
const ENTER_DURATION_MS = 240;
const EXIT_DURATION_MS = 220;

const EASE_OUT = Easing.out(Easing.cubic);

interface AnimatedSplashScreenProps {
  /** True once startup session hydration has finished. */
  isReady: boolean;
  /** Called once the first frame has laid out so the native splash screen can hide seamlessly. */
  onFirstLayout: () => void;
}

/**
 * Minimal white launch overlay matching the native splash screen.
 * Pure white surface, crisp brand mark, near-black wordmark, single restrained fade transition.
 */
export function AnimatedSplashScreen({ isReady, onFirstLayout }: AnimatedSplashScreenProps) {
  const [unmounted, setUnmounted] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [minElapsed, setMinElapsed] = useState(MIN_DISPLAY_MS === 0);
  const [timedOut, setTimedOut] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const hasLaidOut = useRef(false);
  const exitStarted = useRef(false);

  const containerOpacity = useSharedValue(1);
  const contentOpacity = useSharedValue(0);
  const contentTranslateY = useSharedValue(6);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (active) setReduceMotion(enabled);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    contentOpacity.value = withTiming(1, { duration: ENTER_DURATION_MS, easing: EASE_OUT });
    contentTranslateY.value = reduceMotion
      ? 0
      : withTiming(0, { duration: ENTER_DURATION_MS, easing: EASE_OUT });
  }, [reduceMotion, contentOpacity, contentTranslateY]);

  useEffect(() => {
    const minTimer =
      MIN_DISPLAY_MS > 0 ? setTimeout(() => setMinElapsed(true), MIN_DISPLAY_MS) : undefined;
    const maxTimer = setTimeout(() => setTimedOut(true), MAX_WAIT_MS);
    return () => {
      if (minTimer) clearTimeout(minTimer);
      clearTimeout(maxTimer);
    };
  }, []);

  useEffect(() => {
    if (exitStarted.current) return;
    if (!((isReady && minElapsed) || timedOut)) return;

    exitStarted.current = true;
    setExiting(true);

    containerOpacity.value = withTiming(0, {
      duration: EXIT_DURATION_MS,
      easing: EASE_OUT,
    });

    const unmountTimer = setTimeout(() => setUnmounted(true), EXIT_DURATION_MS + 30);
    return () => clearTimeout(unmountTimer);
  }, [isReady, minElapsed, timedOut, containerOpacity]);

  const handleLayout = useCallback(() => {
    if (hasLaidOut.current) return;
    hasLaidOut.current = true;
    onFirstLayout();
  }, [onFirstLayout]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ translateY: contentTranslateY.value }],
  }));

  if (unmounted) return null;

  return (
    <Animated.View
      onLayout={handleLayout}
      pointerEvents={exiting ? 'none' : 'auto'}
      accessibilityLabel="Supporters"
      style={[StyleSheet.absoluteFill, styles.overlay, containerStyle]}
    >
      <Animated.View style={[styles.lockup, contentStyle]}>
        <Image
          source={require('../../assets/supporters-icon.png')}
          style={styles.icon}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
        <Image
          source={require('../../assets/supporters-wordmark.png')}
          style={styles.wordmark}
          resizeMode="contain"
          accessibilityIgnoresInvertColors
        />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 9999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockup: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginBottom: 40,
  },
  icon: {
    width: 64,
    height: 64,
  },
  wordmark: {
    width: 140,
    height: 25,
  },
});
