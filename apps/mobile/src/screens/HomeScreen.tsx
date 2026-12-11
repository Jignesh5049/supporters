import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, NativeScrollEvent, NativeSyntheticEvent, View } from 'react-native';
import { FlashList, type ViewToken } from '@shopify/flash-list';
import { router } from 'expo-router';
import { CheckCircle2, History } from 'lucide-react-native';
import { Button } from '@supporters/ui-native/components/button';
import { Icon } from '@supporters/ui-native/components/icon';
import { Skeleton } from '@supporters/ui-native/components/skeleton';
import { Text } from '@supporters/ui-native/components/text';
import { useUiStore } from '../stores/ui-store';
import { messageForError } from '../lib/api';
import { navigate } from '../lib/navigation/app-navigation';
import { SessionStatus, useSessionStore } from '../stores/session-store';
import {
  FeedEmptyState,
  FeedHeader,
  FeedSignUpPrompt,
  PostCard,
} from '../features/feed/components';
import { buildFeedRows, type FeedRow } from '../features/feed/feed-items';
import { useFeed, useMarkFeedSeen } from '../features/feed/hooks';
import { usePostActions } from '../features/feed/use-post-actions';
import { toPostCardModel } from '../features/social/mappers';
import { useMyBusiness } from '../features/business/hooks';
import { RequirementCard } from '../features/requirements/components';
import { usePinnedRequirement } from '../features/requirements/hooks';

export function HomeScreen() {
  const setHeaderVisible = useUiStore((state) => state.setHeaderVisible);
  const openAuthModal = useUiStore((state) => state.openAuthModal);
  const status = useSessionStore((state) => state.status);
  const user = useSessionStore((state) => state.user);
  const isGuest = status !== SessionStatus.SignedIn;
  const isSignedIn = status === SessionStatus.SignedIn;
  const [showOlder, setShowOlder] = useState(false);

  const actions = usePostActions();
  const markSeen = useMarkFeedSeen();
  const feed = useFeed(undefined, showOlder);
  const myBusiness = useMyBusiness();
  // Sellers see the newest requirement matched to their business pinned on top.
  const pinned = usePinnedRequirement(!isGuest && Boolean(myBusiness.data));
  const lastOffsetY = useRef(0);

  useEffect(() => {
    if (!isSignedIn) setShowOlder(false);
  }, [isSignedIn]);

  useEffect(() => () => setHeaderVisible(true), [setHeaderVisible]);

  const rows = React.useMemo(
    () => buildFeedRows(feed.data?.pages ?? [], isGuest),
    [feed.data, isGuest],
  );

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const currentY = event.nativeEvent.contentOffset.y;
    const diff = currentY - lastOffsetY.current;
    if (currentY <= 15) setHeaderVisible(true);
    else if (diff > 8 && currentY > 35) setHeaderVisible(false);
    else if (diff < -8) setHeaderVisible(true);
    lastOffsetY.current = currentY;
  };

  const handleViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: ViewToken<FeedRow>[] }) => {
      const ids = viewableItems.flatMap(({ item }) =>
        item?.kind === 'post' ? [item.post.id] : [],
      );
      if (ids.length > 0) markSeen(ids);
    },
    [markSeen],
  );

  const handleEndReached = () => {
    if (feed.hasNextPage && !feed.isFetchingNextPage) feed.fetchNextPage();
  };

  if (feed.isPending) {
    return (
      <View className="bg-background flex-1 gap-3 p-4" accessibilityLabel="Loading feed">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-64 w-full rounded-xl" />
        ))}
      </View>
    );
  }

  if (feed.isError && rows.length === 0) {
    return (
      <View className="bg-background flex-1 items-center justify-center gap-3 p-6">
        <Text className="text-center">{messageForError(feed.error)}</Text>
        <Button onPress={() => feed.refetch()} accessibilityLabel="Try again">
          <Text>Try again</Text>
        </Button>
      </View>
    );
  }

  return (
    <View className="bg-background flex-1">
      <FlashList
        data={rows}
        keyExtractor={(row) => row.key}
        getItemType={(row) => row.kind}
        renderItem={({ item }) =>
          item.kind === 'prompt' ? (
            <FeedSignUpPrompt
              onSignUp={() => openAuthModal({ view: 'register' })}
              onSignIn={() => openAuthModal({ view: 'login' })}
            />
          ) : (
            <PostCard post={toPostCardModel(item.post)} {...actions} />
          )
        }
        ListHeaderComponent={
          <View>
            <FeedHeader
              isGuest={isGuest}
              hasBusiness={Boolean(myBusiness.data)}
              userName={user?.name}
              onPostRequirement={() => router.push('/requirements/new')}
              onCreatePost={() => navigate('create')}
              onSignIn={() => openAuthModal({ view: 'login' })}
              onSignUp={() => openAuthModal({ view: 'register' })}
            />
            {pinned.data ? (
              <View className="mx-4 mb-3">
                <RequirementCard
                  requirement={pinned.data}
                  isPinned
                  onPress={() => router.push(`/requirements/${pinned.data?.id ?? ''}`)}
                />
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          <FeedEmptyState
            isGuest={isGuest}
            showOlder={showOlder}
            onShowOlder={() => setShowOlder(true)}
            onAction={() => (isGuest ? openAuthModal({ view: 'login' }) : router.push('/discover'))}
          />
        }
        ListFooterComponent={
          feed.isFetchingNextPage ? (
            <ActivityIndicator className="my-4" />
          ) : !feed.hasNextPage && rows.length > 0 ? (
            <View className="border-border bg-card mx-4 mt-2 items-center gap-3 rounded-3xl border p-5">
              <View className="bg-primary/10 h-11 w-11 items-center justify-center rounded-2xl">
                <Icon as={CheckCircle2} size={22} className="text-primary" />
              </View>
              <View className="items-center gap-1">
                <Text className="text-sm font-bold">You've seen everything</Text>
                <Text variant="muted" className="text-center text-xs">
                  {isSignedIn && !showOlder
                    ? "You're all caught up on new posts."
                    : isSignedIn
                      ? "You've reached the end of older posts."
                      : "You're all caught up."}
                </Text>
              </View>
              {isSignedIn && !showOlder ? (
                <Button
                  size="sm"
                  onPress={() => setShowOlder(true)}
                  accessibilityLabel="See older posts"
                >
                  <Icon as={History} size={15} className="text-primary-foreground" />
                  <Text>See older posts</Text>
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onPress={() => router.push('/discover')}
                  accessibilityLabel="Discover businesses"
                >
                  <Text>Discover businesses</Text>
                </Button>
              )}
            </View>
          ) : null
        }
        onEndReached={handleEndReached}
        onEndReachedThreshold={0.5}
        onViewableItemsChanged={handleViewableItemsChanged}
        refreshing={feed.isRefetching && !feed.isFetchingNextPage}
        onRefresh={() => feed.refetch()}
        contentContainerStyle={{ paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
      />
    </View>
  );
}
