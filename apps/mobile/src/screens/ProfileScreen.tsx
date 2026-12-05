import React, { useMemo, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors } from '../styles/theme';
import { RequireSession } from '../features/auth/components/RequireSession';
import { ProfileHero } from '../features/profile/components/ProfileHero';
import { ProfileStatsBar } from '../features/profile/components/ProfileStatsBar';
import { ProfileTabs } from '../features/profile/components/ProfileTabs';
import { EditProfileModal } from '../features/profile/components/EditProfileModal';
import { buildProfile } from '../features/profile/profile-model';
import { useProfileImageUpdate } from '../features/profile/hooks';
import { hasNoBusiness, useMyBusiness } from '../features/business/hooks';
import { useBusinessProducts } from '../features/catalog/hooks';
import { useBusinessPosts } from '../features/feed/hooks';
import { usePostActions } from '../features/feed/use-post-actions';
import { useFollowing } from '../features/social/hooks/use-follow';
import { FollowingModal } from '../features/profile/components/FollowingModal';
import { messageForError } from '../lib/api';
import { useSessionStore } from '../stores/session-store';

export function ProfileScreen() {
  const me = useSessionStore((state) => state.user);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isFollowingModalOpen, setIsFollowingModalOpen] = useState(false);

  const postActions = usePostActions();
  const myBusinessQuery = useMyBusiness();
  // A 404 only means "no business yet"; any other failure is an error to show.
  const business = myBusinessQuery.data ?? null;
  const businessId = business?.id ?? '';
  const myPosts = useBusinessPosts(business?.id).data?.pages.flatMap((page) => page.data) ?? [];
  const products = useBusinessProducts(businessId);
  const myProducts = products.data?.pages.flatMap((page) => page.data) ?? [];
  const following = useFollowing();
  const followingCount = following.data?.pages.flatMap((page) => page.data).length ?? 0;
  const images = useProfileImageUpdate();

  const profile = useMemo(() => (me ? buildProfile(me, business) : null), [me, business]);

  const openEdit = () => {
    if (business) setIsEditModalOpen(true);
    else router.push('/hub');
  };

  return (
    <RequireSession
      title="Your profile"
      description="Sign in to view your profile, saved items, and business hub."
    >
      {myBusinessQuery.isPending ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} />
        </View>
      ) : myBusinessQuery.isError && !hasNoBusiness(myBusinessQuery.error) ? (
        <View style={styles.center}>
          <Text style={styles.error}>{messageForError(myBusinessQuery.error)}</Text>
          <Text style={styles.retry} onPress={() => void myBusinessQuery.refetch()}>
            Try again
          </Text>
        </View>
      ) : profile ? (
        <View style={styles.container}>
          <ScrollView showsVerticalScrollIndicator={false} style={styles.scroll}>
            <ProfileHero
              profile={profile}
              onEditProfile={openEdit}
              onOpenSettings={() => router.push('/settings')}
              onOpenReferral={() => router.push('/referral')}
              onUpdateAvatar={() => void images.pick('logo')}
              onUpdateCover={() => void images.pick('cover')}
            />

            <ProfileStatsBar
              followingCount={followingCount}
              businessesCount={business ? 1 : 0}
              businessId={profile.businessId ?? undefined}
              onOpenFollowing={() => setIsFollowingModalOpen(true)}
              onOpenStorefront={() => {
                if (profile.businessSlug) {
                  router.push(`/business/${encodeURIComponent(profile.businessSlug)}`);
                } else {
                  router.push('/hub');
                }
              }}
              onOpenHub={() => router.push('/hub')}
              onOpenWallet={() => router.push('/wallet')}
              onOpenPro={() => router.push('/hub/premium')}
            />

            <ProfileTabs
              profile={profile}
              posts={myPosts}
              postActions={postActions}
              products={myProducts}
              onOpenProduct={(productId) =>
                router.push(`/product/${encodeURIComponent(productId)}`)
              }
              onEditProfile={openEdit}
            />
          </ScrollView>

          <EditProfileModal
            visible={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            profile={profile}
            business={business}
          />

          <FollowingModal
            visible={isFollowingModalOpen}
            onClose={() => setIsFollowingModalOpen(false)}
            onOpenBusiness={(slug) => router.push(`/business/${encodeURIComponent(slug)}`)}
          />
        </View>
      ) : null}
    </RequireSession>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.background,
  },
  error: { fontSize: 13, color: colors.textSecondary, textAlign: 'center', padding: 16 },
  retry: { fontSize: 13, fontWeight: '700', color: colors.primary },
});
