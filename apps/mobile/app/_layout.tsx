import '../global.css';
import '../src/lib/nativewind';
import React, { useCallback, useEffect } from 'react';
import { LogBox } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Stack } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { PortalHost } from '@rn-primitives/portal';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient } from '../src/lib/query-client';
import { AppBootstrap } from '../src/components/AppBootstrap';
import { AnimatedSplashScreen } from '../src/components/AnimatedSplashScreen';
import { SessionStatus, useSessionStore } from '../src/stores/session-store';
import { persistOptions } from '../src/lib/query-persist';
import { setupOnlineManager } from '../src/lib/offline/online-manager';
import { ErrorFallback } from '../src/components/ErrorFallback';
import { OfflineBanner } from '../src/components/OfflineBanner';
import { Toast } from '../src/components/Toast';
import { DrawerMenu } from '../src/components/DrawerMenu';
import { CreateModal } from '../src/components/CreateModal';
import { AuthModal } from '../src/features/auth/components/AuthModal';
import { EnquiryModal } from '../src/components/EnquiryModal';
import { ShareModal } from '../src/components/ShareModal';
import { ReportSheet } from '../src/features/moderation/ReportSheet';
import { handleNotificationResponse } from '../src/lib/push/notifications';
import { usePushRegistration } from '../src/lib/push/use-push-registration';
import { initSentry } from '../src/lib/monitoring/sentry';
import { RealtimeBridge } from '../src/features/messages/components/RealtimeBridge';

/** Expo Router renders this when any screen below throws; every route inherits it. */
export { ErrorFallback as ErrorBoundary };

// End-to-end runs (Maestro, debug build only) hide LogBox: its toasts and full-screen errors cover
// the tab bar and native dialogs and swallow taps. __DEV__ is false in release builds.
if (__DEV__ && process.env.EXPO_PUBLIC_E2E === 'true') LogBox.ignoreAllLogs();

// Crash reporting starts before the first render so launch crashes are caught too.
initSentry();

// Keep the native launch screen visible until the animated splash overlay paints its first frame.
void SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const isSessionReady = useSessionStore((state) => state.status !== SessionStatus.Restoring);
  usePushRegistration();
  useEffect(() => setupOnlineManager(), []);

  const hideNativeSplash = useCallback(() => {
    void SplashScreen.hideAsync().catch(() => {});
  }, []);

  useEffect(() => {
    const subResponse = Notifications.addNotificationResponseReceivedListener(
      handleNotificationResponse,
    );

    return () => {
      subResponse.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
        <>
          <AppBootstrap />
          <RealtimeBridge />
          <StatusBar style="dark" />
          <OfflineBanner />
          <Stack
            screenOptions={{
              headerShown: false,
              animation: 'slide_from_right',
              contentStyle: { backgroundColor: '#F5F7FC' },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="(auth)" options={{ headerShown: false }} />
            <Stack.Screen name="business/[slug]" options={{ headerShown: false }} />
            <Stack.Screen name="product/[id]" options={{ headerShown: false }} />
            <Stack.Screen name="service/[id]" options={{ headerShown: false }} />
            <Stack.Screen name="post/[id]" options={{ headerShown: false }} />
            <Stack.Screen name="search" options={{ headerShown: false }} />
            <Stack.Screen name="messages/[conversationId]" options={{ headerShown: false }} />
            <Stack.Screen name="notifications" options={{ headerShown: false }} />
            <Stack.Screen name="saved" options={{ headerShown: false }} />
            <Stack.Screen name="requirements" options={{ headerShown: false }} />
            <Stack.Screen name="hub" options={{ headerShown: false }} />
            <Stack.Screen name="wallet" options={{ headerShown: false }} />
            <Stack.Screen name="referral" options={{ headerShown: false }} />
            <Stack.Screen name="settings" options={{ headerShown: false }} />
            <Stack.Screen name="about" options={{ headerShown: false }} />
            <Stack.Screen name="help" options={{ headerShown: false }} />
            <Stack.Screen name="report-problem" options={{ headerShown: false }} />
            <Stack.Screen name="privacy" options={{ headerShown: false }} />
            <Stack.Screen name="terms" options={{ headerShown: false }} />
            <Stack.Screen name="refund-policy" options={{ headerShown: false }} />
            <Stack.Screen name="community-guidelines" options={{ headerShown: false }} />
            <Stack.Screen name="account" options={{ headerShown: false }} />
            <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          </Stack>

          {/* Global Modals & Overlays */}
          <DrawerMenu />
          <CreateModal />
          <AuthModal />
          <EnquiryModal />
          <ShareModal />
          <ReportSheet />
          <Toast />
          <PortalHost />
          <AnimatedSplashScreen isReady={isSessionReady} onFirstLayout={hideNativeSplash} />
        </>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}
