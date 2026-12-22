import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { router } from 'expo-router';
import { Briefcase } from 'lucide-react-native';
import { EmptyState } from '@supporters/ui-native/patterns';
import { SessionStatus, useSessionStore } from '../../../stores/session-store';

interface RequireSessionProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

/**
 * Route guard for screens that only make sense signed in. In-app navigation already sends guests
 * to sign-in (`navigate` in app-navigation); this covers the paths that skip it: a deep link or a
 * notification tap that opens a protected route directly.
 */
export function RequireSession({ title, description, children }: RequireSessionProps) {
  const status = useSessionStore((state) => state.status);

  if (status === SessionStatus.Restoring) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  if (status === SessionStatus.Guest) {
    return (
      <View className="flex-1 justify-center bg-background">
        <EmptyState
          icon={<Briefcase size={36} color="#9CA3AF" />}
          title={title}
          description={description}
          actionLabel="Sign in"
          onAction={() => router.replace('/sign-in')}
          className="mx-4"
        />
      </View>
    );
  }

  return <>{children}</>;
}
