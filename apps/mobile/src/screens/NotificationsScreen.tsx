import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, Bell, BellOff } from 'lucide-react-native';
import { NotificationCategory, type Notification } from '@supporters/shared';
import { messageForError } from '../lib/api';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationsRead,
  useNotifications,
} from '../features/notifications/hooks';
import {
  CATEGORY_LABELS,
  groupByDay,
  notificationHref,
  notificationText,
  relativeTime,
} from '../features/notifications/present';
import { colors } from '../styles/theme';

type Filter = NotificationCategory | 'all';
const FILTERS: Filter[] = [
  'all',
  NotificationCategory.Messages,
  NotificationCategory.Enquiries,
  NotificationCategory.Business,
  NotificationCategory.Referrals,
  NotificationCategory.Subscription,
  NotificationCategory.Account,
];

type Row = { kind: 'header'; group: string } | { kind: 'item'; item: Notification };

export function NotificationsScreen() {
  const [filter, setFilter] = useState<Filter>('all');
  const query = useNotifications(filter);
  const markRead = useMarkNotificationsRead();
  const markAll = useMarkAllNotificationsRead();

  const rows = useMemo<Row[]>(() => {
    const items = query.data?.pages.flatMap((page) => page.data) ?? [];
    return groupByDay(items).flatMap((section) => [
      { kind: 'header' as const, group: section.group },
      ...section.items.map((item) => ({ kind: 'item' as const, item })),
    ]);
  }, [query.data]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const open = (item: Notification) => {
    if (!item.readAt) markRead.mutate([item.id]);
    // The target is checked by safeInternalPath; an unknown one just stays on the list.
    const href = notificationHref(item.target);
    if (href) router.push(href as never);
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.titleWithBack}>
            <TouchableOpacity
              onPress={goBack}
              style={styles.backBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityLabel="Go back"
            >
              <ArrowLeft size={20} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.heading}>Notifications</Text>
          </View>
          <TouchableOpacity
            onPress={() => markAll.mutate()}
            disabled={markAll.isPending}
            style={styles.markAllBtn}
          >
            <Text style={styles.markAllText}>Mark all as read</Text>
          </TouchableOpacity>
        </View>
        <FlatList
          horizontal
          data={FILTERS}
          keyExtractor={(value) => value}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
          renderItem={({ item: value }) => {
            const isSelected = filter === value;
            return (
              <TouchableOpacity
                onPress={() => setFilter(value)}
                style={[styles.catPill, isSelected ? styles.catPillActive : styles.catPillInactive]}
                activeOpacity={0.7}
                accessibilityState={{ selected: isSelected }}
              >
                <Text
                  style={[
                    styles.catText,
                    isSelected ? styles.catTextActive : styles.catTextInactive,
                  ]}
                >
                  {value === 'all' ? 'All' : CATEGORY_LABELS[value]}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      <FlatList
        data={rows}
        keyExtractor={(row) => (row.kind === 'header' ? `h-${row.group}` : row.item.id)}
        contentContainerStyle={styles.listContent}
        onEndReached={() => {
          if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
        }}
        onEndReachedThreshold={0.5}
        refreshing={query.isRefetching && !query.isFetchingNextPage}
        onRefresh={() => void query.refetch()}
        renderItem={({ item: row }) => {
          if (row.kind === 'header') {
            return <Text style={styles.groupHeader}>{row.group}</Text>;
          }
          const { item } = row;
          const text = notificationText(item);
          const unread = !item.readAt;
          return (
            <TouchableOpacity
              onPress={() => open(item)}
              style={[styles.notifCard, unread && styles.notifCardUnread]}
              activeOpacity={0.75}
              accessibilityLabel={`${text.title}. ${text.body}${unread ? '. Unread' : ''}`}
            >
              <View style={styles.avatarCol}>
                <View style={styles.iconPlaceholder}>
                  <Bell size={16} color={colors.primary} />
                </View>
              </View>
              <View style={styles.notifContent}>
                <View style={styles.notifHeaderRow}>
                  <Text style={styles.notifTitle} numberOfLines={1}>
                    {text.title}
                  </Text>
                  {unread && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.notifDesc} numberOfLines={2}>
                  {text.body}
                </Text>
                <Text style={styles.notifTime}>{relativeTime(item.updatedAt)}</Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          query.isPending ? (
            <ActivityIndicator style={styles.spinner} color={colors.primary} />
          ) : query.isError ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{messageForError(query.error)}</Text>
              <TouchableOpacity onPress={() => void query.refetch()}>
                <Text style={styles.markAllText}>Try again</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.emptyContainer}>
              <BellOff size={32} color={colors.textMuted} strokeWidth={1.75} />
              <Text style={styles.emptyText}>
                {filter === 'all' ? 'No notifications yet' : 'No notifications in this category'}
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          query.isFetchingNextPage ? <ActivityIndicator color={colors.primary} /> : undefined
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingTop: 12,
    paddingBottom: 12,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  titleWithBack: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    padding: 4,
  },
  heading: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  markAllBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  categoryScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  catPillActive: {
    backgroundColor: colors.primary,
  },
  catPillInactive: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  catText: {
    fontSize: 12,
    fontWeight: '600',
  },
  catTextActive: {
    color: colors.textWhite,
  },
  catTextInactive: {
    color: colors.textSecondary,
  },
  listContent: {
    padding: 12,
    paddingBottom: 24,
  },
  groupSection: {
    marginBottom: 16,
  },
  groupHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  notifCard: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    marginBottom: 8,
    alignItems: 'flex-start',
  },
  notifCardUnread: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.border,
  },
  avatarCol: {
    marginRight: 12,
  },
  avatarImg: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
  },
  iconPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifContent: {
    flex: 1,
  },
  notifHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notifTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    flex: 1,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginLeft: 8,
  },
  notifDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
    marginTop: 4,
  },
  notifTime: {
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
  },
  spinner: { marginTop: 24 },
  emptyContainer: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 32,
    alignItems: 'center',
    marginTop: 12,
    gap: 8,
  },
  emptyText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
});
