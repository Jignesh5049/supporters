import React, { useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowLeft, Settings, ShieldCheck } from 'lucide-react-native';
import { navigate } from '../lib/navigation/app-navigation';
import { colors } from '../styles/theme';
import {
  HubEmptyState,
  HubBannerHeader,
  HubMetricsAndCompletion,
  HubPageControls,
  HubStorefrontHighlights,
} from '../features/hub/components';
import { useMyPosts } from '../features/hub/hooks/use-my-posts';
import { hasNoBusiness, useMyBusiness } from '../features/business/hooks';
import { listingsUsage } from '../features/business/labels';
import { messageForError } from '../lib/api';
import { FollowersModal } from '../features/business/components/FollowersModal';

export function BusinessHubScreen() {
  const publishedPosts = useMyPosts('published');
  const draftPosts = useMyPosts('draft');
  const myBusiness = useMyBusiness();
  const business = myBusiness.data;
  const [followersModalOpen, setFollowersModalOpen] = useState(false);

  if (myBusiness.isPending) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={[styles.screenWrapper, styles.centered]}>
        <ActivityIndicator />
      </SafeAreaView>
    );
  }

  if (myBusiness.isError && !hasNoBusiness(myBusiness.error)) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={[styles.screenWrapper, styles.centered]}>
        <Text style={styles.errorText}>{messageForError(myBusiness.error)}</Text>
        <TouchableOpacity onPress={() => myBusiness.refetch()} style={styles.retryBtn}>
          <Text style={styles.retryBtnText}>Try again</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  if (!business) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.screenWrapper}>
        <View style={styles.topBar}>
          <TouchableOpacity
            onPress={() => navigate('profile')}
            style={styles.backBtn}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={colors.textPrimary} />
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>Business Hub</Text>
          <View style={styles.topBarSpacer} />
        </View>

        <HubEmptyState onCreateProfile={() => navigate('business_register')} />
      </SafeAreaView>
    );
  }

  // Counts of the first page (20) of each list; the Posts screen has the full lists.
  const publishedPostsCount = publishedPosts.data?.pages[0]?.data.length ?? 0;
  const draftPostsCount = draftPosts.data?.pages[0]?.data.length ?? 0;
  const usage = listingsUsage(business.publishedListings, business.publishedListingsLimit);

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screenWrapper}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          onPress={() => navigate('profile')}
          style={styles.backBtn}
          accessibilityLabel="Go back"
        >
          <ArrowLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Business Hub</Text>
        <TouchableOpacity
          onPress={() => navigate('business_settings')}
          style={styles.settingsBtn}
          activeOpacity={0.8}
          accessibilityLabel="Business settings"
        >
          <Settings size={18} color={colors.textPrimary} strokeWidth={1.75} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <HubBannerHeader
          business={business}
          onViewPublicProfile={() => navigate('business_detail', { slug: business.slug })}
          onEditProfile={() => navigate('business_edit')}
        />

        {business.verificationStatus !== 'verified' ? (
          <TouchableOpacity
            style={styles.verifyBanner}
            onPress={() => router.push('/hub/verification')}
            activeOpacity={0.85}
          >
            <View style={styles.verifyIconWrap}>
              <ShieldCheck size={18} color={colors.primary} strokeWidth={1.75} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.verifyTitle}>
                {business.verificationStatus === 'pending'
                  ? 'Verification under review'
                  : 'Get your business verified'}
              </Text>
              <Text style={styles.verifyDesc}>
                {business.verificationStatus === 'pending'
                  ? 'Tap to check your verification submission status'
                  : 'Submit GSTIN or registration documents to earn the verified badge'}
              </Text>
            </View>
          </TouchableOpacity>
        ) : null}

        <HubMetricsAndCompletion
          completionPercent={business.profileCompletion}
          followersCount={business.followerCount}
          postsCount={publishedPostsCount + draftPostsCount}
          publishedPostsCount={publishedPostsCount}
          listingsLabel={usage.label}
          isAtListingLimit={usage.atLimit}
          onOpenFollowers={() => setFollowersModalOpen(true)}
          onNavigatePosts={() => navigate('business_posts')}
          onCompleteProfile={() => navigate('business_edit')}
        />

        <HubPageControls
          draftPostsCount={draftPostsCount}
          onOpenProducts={() => router.push('/hub/products')}
          onOpenServices={() => router.push('/hub/services')}
          onOpenEnquiries={() => router.push('/hub/enquiries')}
          onOpenVerification={() => router.push('/hub/verification')}
          onOpenPremium={() => router.push('/hub/premium')}
          onOpenAnalytics={() => router.push('/hub/analytics')}
          onOpenRequirements={() => router.push('/requirements')}
          onNavigate={(route: string) => navigate(route as any)}
        />

        <HubStorefrontHighlights business={business} />
      </ScrollView>

      <FollowersModal
        visible={followersModalOpen}
        onClose={() => setFollowersModalOpen(false)}
        businessId={business.id}
        businessName={business.name}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 8,
  },
  topBarTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  settingsBtn: {
    padding: 8,
  },
  topBarSpacer: {
    width: 36,
  },
  container: {
    flex: 1,
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  errorText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 12,
  },
  retryBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 10,
  },
  retryBtnText: {
    color: colors.textWhite,
    fontWeight: '600',
  },
  verifyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  verifyIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  verifyDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
});
