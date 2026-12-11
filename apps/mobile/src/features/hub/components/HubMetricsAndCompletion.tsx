import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../../../styles/theme';

interface HubMetricsAndCompletionProps {
  completionPercent: number;
  followersCount: number;
  postsCount: number;
  publishedPostsCount: number;
  /** Published listings, e.g. '12 / 25' on the free plan or '12' when there is no limit. */
  listingsLabel: string;
  isAtListingLimit: boolean;
  onOpenFollowers: () => void;
  onNavigatePosts: () => void;
  onCompleteProfile: () => void;
}

export function HubMetricsAndCompletion({
  completionPercent,
  followersCount,
  postsCount,
  publishedPostsCount,
  listingsLabel,
  isAtListingLimit,
  onOpenFollowers,
  onNavigatePosts,
  onCompleteProfile,
}: HubMetricsAndCompletionProps) {
  return (
    <View style={styles.container}>
      {/* Profile Completion Card */}
      <View style={styles.completionCard}>
        <View style={styles.completionTop}>
          <View style={styles.completionTextCol}>
            <Text style={styles.completionTitle}>Profile Completion: {completionPercent}%</Text>
            <Text style={styles.completionSub}>
              {completionPercent >= 100
                ? 'Your profile is complete'
                : 'Add the missing details, like links and opening hours, to rank higher in search'}
            </Text>
          </View>
          <TouchableOpacity onPress={onCompleteProfile}>
            <Text style={styles.completeLink}>Complete</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.completionTrack}>
          <View style={[styles.completionBar, { width: `${completionPercent}%` }]} />
        </View>
      </View>

      {/* Metric Cards Row */}
      <View style={styles.metricsRow}>
        <TouchableOpacity style={styles.metricCard} onPress={onOpenFollowers} activeOpacity={0.75}>
          <Text style={styles.metricNumber}>{followersCount}</Text>
          <Text style={styles.metricLabel}>Followers</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.metricCard} onPress={onNavigatePosts} activeOpacity={0.75}>
          <Text style={styles.metricNumber}>{postsCount}</Text>
          <Text style={styles.metricLabel}>Posts ({publishedPostsCount} Live)</Text>
        </TouchableOpacity>

        <View style={styles.metricCard}>
          <Text
            style={[
              styles.metricNumber,
              isAtListingLimit ? { color: colors.danger } : null,
            ]}
          >
            {listingsLabel}
          </Text>
          <Text style={styles.metricLabel}>Published Listings</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginBottom: 8,
  },
  completionCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  completionTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  completionTextCol: {
    flex: 1,
    paddingRight: 8,
  },
  completionTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  completionSub: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
  },
  completeLink: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  completionTrack: {
    height: 4,
    backgroundColor: colors.surface,
    borderRadius: 2,
    overflow: 'hidden',
  },
  completionBar: {
    height: '100%',
    backgroundColor: colors.primary,
    borderRadius: 2,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 8,
  },
  metricCard: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  metricNumber: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: 4,
    fontVariant: ['tabular-nums'],
  },
  metricLabel: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
  },
});
