import React from 'react';
import { View } from 'react-native';
import { CheckCircle2, History, Inbox } from 'lucide-react-native';
import { Button } from '@supporters/ui-native/components/button';
import { Icon } from '@supporters/ui-native/components/icon';
import { Text } from '@supporters/ui-native/components/text';
import { EmptyState } from '@supporters/ui-native/patterns';

interface FeedEmptyStateProps {
  isGuest: boolean;
  showOlder?: boolean;
  onShowOlder?: () => void;
  onAction: () => void;
}

export function FeedEmptyState({
  isGuest,
  showOlder = false,
  onShowOlder,
  onAction,
}: FeedEmptyStateProps) {
  if (!isGuest && !showOlder) {
    return (
      <View className="border-border bg-card mx-4 my-8 items-center gap-3 rounded-3xl border p-6">
        <View className="bg-primary/10 h-14 w-14 items-center justify-center rounded-2xl">
          <Icon as={CheckCircle2} size={28} className="text-primary" />
        </View>
        <Text className="text-center text-base font-bold">You've seen everything</Text>
        <Text variant="muted" className="text-center text-sm">
          You're all caught up on new posts. Browse older posts or discover more businesses.
        </Text>
        <View className="flex-row flex-wrap items-center justify-center gap-2 pt-1">
          {onShowOlder ? (
            <Button size="sm" onPress={onShowOlder} accessibilityLabel="See older posts">
              <Icon as={History} size={15} className="text-primary-foreground" />
              <Text>See older posts</Text>
            </Button>
          ) : null}
          <Button
            variant="outline"
            size="sm"
            onPress={onAction}
            accessibilityLabel="Discover businesses"
          >
            <Text>Discover businesses</Text>
          </Button>
        </View>
      </View>
    );
  }

  return (
    <EmptyState
      icon={<Inbox size={36} color="#9CA3AF" />}
      title={isGuest ? 'No posts yet' : "You've reached the end of older posts."}
      description={
        isGuest
          ? 'Sign in to follow businesses and see their updates here.'
          : 'Follow businesses on Discover to fill your feed with their updates.'
      }
      actionLabel={isGuest ? 'Sign in' : 'Discover businesses'}
      onAction={onAction}
      className="mx-4 my-8"
    />
  );
}
