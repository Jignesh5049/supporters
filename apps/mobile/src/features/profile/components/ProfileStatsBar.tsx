import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Briefcase, CreditCard, Crown } from 'lucide-react-native';
import { colors, spacing, borderRadius } from '../../../styles/theme';

interface ProfileStatsBarProps {
  followingCount: number;
  followingHasMore?: boolean;
  followerCount?: number;
  businessesCount: number;
  businessId?: string;
  onOpenFollowing: () => void;
  onOpenFollowers?: () => void;
  onOpenStorefront: () => void;
  onOpenHub: () => void;
  onOpenWallet: () => void;
  onOpenPro: () => void;
}

export function ProfileStatsBar({
  followingCount,
  followingHasMore = false,
  followerCount = 0,
  businessesCount,
  businessId,
  onOpenFollowing,
  onOpenFollowers,
  onOpenStorefront,
  onOpenHub,
  onOpenWallet,
  onOpenPro,
}: ProfileStatsBarProps) {
  return (
    <View style={styles.container}>
      {/* Stats Counter Row */}
      <View style={styles.statsCard}>
        <TouchableOpacity style={styles.statItem} onPress={onOpenFollowing} activeOpacity={0.75}>
          <Text style={styles.statNumber}>
            {followingCount}
            {followingHasMore ? '+' : ''}
          </Text>
          <Text style={styles.statLabel}>Following</Text>
        </TouchableOpacity>

        {businessId && onOpenFollowers ? (
          <>
            <View style={styles.statDivider} />
            <TouchableOpacity
              style={styles.statItem}
              onPress={onOpenFollowers}
              activeOpacity={0.75}
            >
              <Text style={styles.statNumber}>{followerCount}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </TouchableOpacity>
          </>
        ) : null}

        <View style={styles.statDivider} />

        <TouchableOpacity style={styles.statItem} onPress={onOpenStorefront} activeOpacity={0.75}>
          <Text style={styles.statNumber}>{businessesCount}</Text>
          <Text style={styles.statLabel}>{businessId ? 'Storefront' : 'Add Business'}</Text>
        </TouchableOpacity>
      </View>

      {/* Growth Shortcuts */}
      <View style={styles.shortcutsRow}>
        <TouchableOpacity style={styles.shortcutCard} onPress={onOpenHub} activeOpacity={0.8}>
          <Briefcase size={16} color={colors.textPrimary} strokeWidth={1.75} />
          <Text style={styles.shortcutTitle}>Business Hub</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.shortcutCard} onPress={onOpenWallet} activeOpacity={0.8}>
          <CreditCard size={16} color={colors.textPrimary} strokeWidth={1.75} />
          <Text style={styles.shortcutTitle}>Wallet</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.shortcutCard} onPress={onOpenPro} activeOpacity={0.8}>
          <Crown size={16} color={colors.textPrimary} strokeWidth={1.75} />
          <Text style={styles.shortcutTitle}>Premium</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.card,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
    backgroundColor: colors.border,
  },
  statNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    fontVariant: ['tabular-nums'],
  },
  statLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.textSecondary,
    marginTop: 4,
  },
  shortcutsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  shortcutCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 12,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
  },
  shortcutTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
  },
});
