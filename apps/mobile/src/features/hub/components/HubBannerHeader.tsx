import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Image } from 'expo-image';
import { CheckCircle2, Eye, Edit2 } from 'lucide-react-native';
import { colors } from '../../../styles/theme';
import type { MyBusiness } from '@supporters/shared';
import { businessTypeLabel } from '../../business/labels';

interface HubBannerHeaderProps {
  business: MyBusiness;
  onViewPublicProfile: () => void;
  onEditProfile: () => void;
}

export function HubBannerHeader({
  business,
  onViewPublicProfile,
  onEditProfile,
}: HubBannerHeaderProps) {
  return (
    <View style={styles.bannerCard}>
      <Image
        source={{ uri: business.cover?.url }}
        style={styles.coverImage}
        contentFit="cover"
        transition={200}
      />

      <View style={styles.content}>
        <View style={styles.avatarRow}>
          <Image
            source={{ uri: business.logo?.url }}
            style={styles.avatar}
            contentFit="cover"
            transition={200}
          />

          <View style={styles.actionsCol}>
            <TouchableOpacity
              style={styles.publicBtn}
              onPress={onViewPublicProfile}
              activeOpacity={0.8}
            >
              <Eye size={14} color={colors.textWhite} strokeWidth={1.75} />
              <Text style={styles.publicBtnText}>View Public Profile</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.editBtn} onPress={onEditProfile} activeOpacity={0.8}>
              <Edit2 size={14} color={colors.primary} strokeWidth={1.75} />
              <Text style={styles.editBtnText}>Edit Profile</Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.titleRow}>
          <Text style={styles.businessName}>{business.name}</Text>
          {business.isVerified && (
            <CheckCircle2
              size={16}
              color={colors.primary}
              accessibilityLabel="Verified"
            />
          )}
        </View>

        <Text style={styles.businessCategory}>
          {business.category.name} · {businessTypeLabel(business.type)} · {business.city.name}
        </Text>

        <Text style={styles.aboutSnippet} numberOfLines={2}>
          {business.about ?? 'Add a short description of your business'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerCard: {
    backgroundColor: colors.card,
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  coverImage: {
    width: '100%',
    height: 112,
    backgroundColor: colors.border,
  },
  content: {
    padding: 16,
  },
  avatarRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginTop: -40,
    marginBottom: 12,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: 3,
    borderColor: colors.card,
    backgroundColor: colors.surface,
  },
  actionsCol: {
    flexDirection: 'row',
    gap: 8,
  },
  publicBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    borderRadius: 8,
    gap: 8,
  },
  publicBtnText: {
    color: colors.textWhite,
    fontSize: 12,
    fontWeight: '600',
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: 12,
    paddingVertical: 8,
    minHeight: 36,
    borderRadius: 8,
    gap: 8,
  },
  editBtnText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: '600',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  businessName: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  businessCategory: {
    fontSize: 12,
    color: colors.textSecondary,
    marginBottom: 8,
  },
  aboutSnippet: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 18,
  },
});
