import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  BarChart3,
  ChevronRight,
  Crown,
  FileSearch,
  FileText,
  Inbox,
  Newspaper,
  Package,
  PlusCircle,
  ShieldCheck,
  Sliders,
  Wrench,
} from 'lucide-react-native';
import { colors } from '../../../styles/theme';

interface HubPageControlsProps {
  draftPostsCount: number;
  onOpenProducts: () => void;
  onOpenServices: () => void;
  onOpenEnquiries: () => void;
  onOpenVerification: () => void;
  onOpenPremium: () => void;
  onOpenAnalytics: () => void;
  onOpenRequirements: () => void;
  onNavigate: (route: string) => void;
}

export function HubPageControls({
  draftPostsCount,
  onOpenProducts,
  onOpenServices,
  onOpenEnquiries,
  onOpenVerification,
  onOpenPremium,
  onOpenAnalytics,
  onOpenRequirements,
  onNavigate,
}: HubPageControlsProps) {
  return (
    <View style={styles.container}>
      <Text style={styles.sectionHeader}>Business Page Controls</Text>

      <View style={styles.hubGrid}>
        <TouchableOpacity
          style={styles.hubCard}
          onPress={() => onNavigate('business_posts')}
          activeOpacity={0.8}
        >
          <View style={styles.hubIconCircle}>
            <Newspaper size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <View style={styles.hubTitleRow}>
              <Text style={styles.hubCardTitle}>Manage Posts</Text>
              {draftPostsCount > 0 && (
                <View style={styles.draftBadge}>
                  <Text style={styles.draftBadgeText}>{draftPostsCount} Draft</Text>
                </View>
              )}
            </View>
            <Text style={styles.hubCardDesc}>
              Publish updates, manage drafts, archive or delete factory posts
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.hubCard} onPress={onOpenProducts} activeOpacity={0.8}>
          <View style={styles.hubIconCircle}>
            <Package size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <Text style={styles.hubCardTitle}>Manage Products</Text>
            <Text style={styles.hubCardDesc}>
              Add, edit, publish or archive your product listings
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.hubCard} onPress={onOpenServices} activeOpacity={0.8}>
          <View style={styles.hubIconCircle}>
            <Wrench size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <Text style={styles.hubCardTitle}>Manage Services</Text>
            <Text style={styles.hubCardDesc}>
              Add, edit, publish or archive your service listings
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.hubCard} onPress={onOpenEnquiries} activeOpacity={0.8}>
          <View style={styles.hubIconCircle}>
            <Inbox size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <Text style={styles.hubCardTitle}>Enquiries</Text>
            <Text style={styles.hubCardDesc}>
              Review incoming buyer leads and reply directly in chat
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.hubCard} onPress={onOpenRequirements} activeOpacity={0.8}>
          <View style={styles.hubIconCircle}>
            <FileSearch size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <Text style={styles.hubCardTitle}>Buyer Requirements</Text>
            <Text style={styles.hubCardDesc}>
              Browse matched sourcing requests and submit quotes
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.hubCard} onPress={onOpenVerification} activeOpacity={0.8}>
          <View style={styles.hubIconCircle}>
            <ShieldCheck size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <Text style={styles.hubCardTitle}>Business Verification</Text>
            <Text style={styles.hubCardDesc}>
              Submit GSTIN or registration documents for a verified badge
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.hubCard} onPress={onOpenPremium} activeOpacity={0.8}>
          <View style={styles.hubIconCircle}>
            <Crown size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <Text style={styles.hubCardTitle}>Supporters Premium</Text>
            <Text style={styles.hubCardDesc}>
              View your business plan status and included benefits
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity style={styles.hubCard} onPress={onOpenAnalytics} activeOpacity={0.8}>
          <View style={styles.hubIconCircle}>
            <BarChart3 size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <Text style={styles.hubCardTitle}>Analytics</Text>
            <Text style={styles.hubCardDesc}>
              Track storefront visits, listing clicks and lead trends
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.hubCard}
          onPress={() => onNavigate('business_edit')}
          activeOpacity={0.8}
        >
          <View style={styles.hubIconCircle}>
            <FileText size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <Text style={styles.hubCardTitle}>Edit Business Information</Text>
            <Text style={styles.hubCardDesc}>
              Address, Google Maps link, GSTIN, social links, opening hours
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.hubCard}
          onPress={() => onNavigate('create')}
          activeOpacity={0.8}
        >
          <View style={styles.hubIconCircle}>
            <PlusCircle size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <Text style={styles.hubCardTitle}>Create New Listing / Post</Text>
            <Text style={styles.hubCardDesc}>
              Broadcast catalog items, offers or factory milestones
            </Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.hubCard}
          onPress={() => onNavigate('business_settings')}
          activeOpacity={0.8}
        >
          <View style={styles.hubIconCircle}>
            <Sliders size={18} color={colors.textPrimary} strokeWidth={1.75} />
          </View>
          <View style={styles.hubCardText}>
            <Text style={styles.hubCardTitle}>Business Hub Settings</Text>
            <Text style={styles.hubCardDesc}>Contact visibility and business page deletion</Text>
          </View>
          <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    marginTop: 4,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 12,
  },
  hubGrid: {
    gap: 8,
  },
  hubCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  hubIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hubCardText: {
    flex: 1,
  },
  hubTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  hubCardTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  draftBadge: {
    backgroundColor: colors.warningLight,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  draftBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.warning,
    fontVariant: ['tabular-nums'],
  },
  hubCardDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 16,
  },
});
