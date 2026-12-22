import { Button } from '@supporters/ui-native/components/button';
import { Text } from '@supporters/ui-native/components/text';
import * as Sentry from '@sentry/react-native';
import type { ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

/**
 * Friendly recovery screen for Expo Router's `ErrorBoundary` export. The error goes to Sentry
 * (a no-op when Sentry is off), whose `beforeSend` scrubs tokens and personal data first; the
 * user never sees the raw message.
 */
export function ErrorFallback({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <SafeAreaView style={{ flex: 1 }}>
      <View
        accessibilityRole="alert"
        className="bg-background w-full max-w-md flex-1 justify-center gap-4 self-center px-6"
      >
        <Text variant="h3" className="text-center">
          Something went wrong
        </Text>
        <Text variant="muted" className="text-center">
          We hit an unexpected problem and have been told about it. Try again, and if it keeps
          happening, restart the app.
        </Text>
        <Button size="lg" onPress={() => void retry()}>
          <Text>Try again</Text>
        </Button>
      </View>
    </SafeAreaView>
  );
}
