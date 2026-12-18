import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Home, Compass, Plus, MessageSquare, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { navigate, useCurrentRoute } from '../lib/navigation/app-navigation';
import { useUiStore } from '../stores/ui-store';
import { useUnreadMessagesCount } from '../features/messages/hooks/use-conversations';
import { colors } from '../styles/theme';

export function BottomTabBar() {
  const insets = useSafeAreaInsets();
  const currentRoute = useCurrentRoute();
  const setCreateModalOpen = useUiStore((state) => state.setCreateModalOpen);
  const unreadMessagesCount = useUnreadMessagesCount();

  const tabs = [
    { key: 'home', label: 'Home', Icon: Home },
    { key: 'discover', label: 'Discover', Icon: Compass },
    { key: 'create', label: 'Create', Icon: Plus, isAction: true },
    {
      key: 'messages',
      label: 'Messages',
      Icon: MessageSquare,
      badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
    },
    { key: 'profile', label: 'Profile', Icon: User },
  ];

  return (
    <View style={[styles.container, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.tabBar}>
        {tabs.map((tab) => {
          if (tab.isAction) {
            return (
              <TouchableOpacity
                key={tab.key}
                onPress={() => setCreateModalOpen(true)}
                style={styles.tabButton}
                activeOpacity={0.85}
                accessibilityRole="button"
                testID="tab-create"
                accessibilityLabel="Create"
              >
                <View style={styles.actionIconContainer}>
                  <Plus size={20} color={colors.textWhite} strokeWidth={2} />
                </View>
                <Text style={styles.actionLabel}>Create</Text>
              </TouchableOpacity>
            );
          }

          const isActive = currentRoute === tab.key;
          const TabIcon = tab.Icon;

          return (
            <TouchableOpacity
              key={tab.key}
              onPress={() => navigate(tab.key as any)}
              testID={`tab-${tab.key}`}
              style={styles.tabButton}
              activeOpacity={0.7}
            >
              <View style={styles.iconWrapper}>
                <TabIcon
                  size={20}
                  color={isActive ? colors.primary : colors.textSecondary}
                  strokeWidth={isActive ? 2 : 1.75}
                />
                {tab.badge && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{tab.badge}</Text>
                  </View>
                )}
              </View>
              <Text
                style={[
                  styles.tabLabel,
                  isActive ? styles.tabLabelActive : styles.tabLabelInactive,
                ]}
              >
                {tab.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 4,
  },
  tabBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    height: 56,
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingVertical: 4,
  },
  iconWrapper: {
    position: 'relative',
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 4,
  },
  tabLabelActive: {
    fontWeight: '600',
    color: colors.primary,
  },
  tabLabelInactive: {
    fontWeight: '500',
    color: colors.textSecondary,
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.danger,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: colors.card,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textWhite,
    lineHeight: 12,
    fontVariant: ['tabular-nums'],
  },
  actionIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.primary,
    marginTop: 2,
  },
});
