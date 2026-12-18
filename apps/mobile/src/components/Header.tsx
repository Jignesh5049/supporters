import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Menu, Bell, ShieldCheck } from 'lucide-react-native';
import { navigate, useCurrentRoute } from '../lib/navigation/app-navigation';
import { SessionStatus, useSessionStore } from '../stores/session-store';
import { useUiStore } from '../stores/ui-store';
import { useUnreadCount } from '../features/notifications/hooks';
import { colors } from '../styles/theme';

export function Header() {
  const setDrawerOpen = useUiStore((state) => state.setDrawerOpen);
  const openAuthModal = useUiStore((state) => state.openAuthModal);
  const isSignedIn = useSessionStore((state) => state.status === SessionStatus.SignedIn);
  const currentRoute = useCurrentRoute();

  const unreadNotificationsCount = useUnreadCount();

  return (
    <View style={styles.headerContainer}>
      {/* Left: Hamburger menu & Supporters Brand Logo */}
      <View style={styles.leftSection}>
        <TouchableOpacity
          onPress={() => setDrawerOpen(true)}
          style={styles.iconButton}
          activeOpacity={0.7}
          testID="header-menu"
          accessibilityLabel="Open Navigation Menu"
        >
          <Menu size={22} color={colors.textPrimary} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => navigate('home')}
          style={styles.brandContainer}
          activeOpacity={0.8}
        >
          <View style={styles.brandIcon}>
            <ShieldCheck size={16} color={colors.textWhite} strokeWidth={2} />
          </View>
          <Text style={styles.brandText}>Supporters</Text>
        </TouchableOpacity>
      </View>

      {/* Right: Sign in (guests) or Notifications */}
      <View style={styles.rightSection}>
        {!isSignedIn ? (
          <TouchableOpacity
            onPress={() => openAuthModal({ view: 'login' })}
            style={styles.signInBtn}
            activeOpacity={0.8}
            accessibilityRole="button"
            testID="header-sign-in"
            accessibilityLabel="Sign in"
          >
            <Text style={styles.signInBtnText}>Sign in</Text>
          </TouchableOpacity>
        ) : null}
        {isSignedIn && currentRoute !== 'notifications' && (
          <TouchableOpacity
            onPress={() => navigate('notifications')}
            style={styles.iconButton}
            activeOpacity={0.7}
            accessibilityLabel="Notifications"
          >
            <Bell size={20} color={colors.textPrimary} strokeWidth={1.75} />
            {unreadNotificationsCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.badgeText}>
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  brandIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  signInBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    minHeight: 36,
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: colors.primary,
  },
  signInBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textWhite,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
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
});
