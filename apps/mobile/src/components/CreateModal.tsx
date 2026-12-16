import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { router } from 'expo-router';
import {
  Building2,
  X,
  ChevronRight,
  FileText,
  Package,
  Wrench,
  Megaphone,
  Tag,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PostType } from '@supporters/shared';
import { useMyBusiness } from '../features/business/hooks';
import { navigate } from '../lib/navigation/app-navigation';
import { SessionStatus, useSessionStore } from '../stores/session-store';
import { useUiStore } from '../stores/ui-store';
import { colors } from '../styles/theme';

export function CreateModal() {
  const insets = useSafeAreaInsets();
  const createModalOpen = useUiStore((state) => state.createModalOpen);
  const setCreateModalOpen = useUiStore((state) => state.setCreateModalOpen);
  const openAuthModal = useUiStore((state) => state.openAuthModal);
  const isSignedIn = useSessionStore((state) => state.status === SessionStatus.SignedIn);
  const myBusiness = useMyBusiness();
  const hasBusiness = isSignedIn && Boolean(myBusiness.data);

  const handleSelectOption = (tab: string) => {
    setCreateModalOpen(false);
    if (tab === 'requirement') {
      if (!isSignedIn) {
        openAuthModal({ view: 'login' });
        return;
      }
      router.push('/requirements/new');
      return;
    }

    if (!isSignedIn) {
      openAuthModal({ view: 'login', afterAuth: 'onboard-business' });
      return;
    }

    if (!hasBusiness) {
      navigate('business_register');
      return;
    }

    if (tab === 'product') {
      router.push('/hub/products');
    } else if (tab === 'service') {
      router.push('/hub/services');
    } else if (tab === 'offer') {
      navigate('create', { initialType: PostType.Offer });
    } else {
      navigate('create', { initialType: PostType.Update });
    }
  };

  const options = [
    {
      id: 'requirement',
      title: 'Post a Requirement',
      desc: 'Looking for products or materials? Request quotes from sellers',
      Icon: FileText,
    },
    {
      id: 'product',
      title: 'List a Product',
      desc: 'Add physical items, wholesale inventory, MOQ & specs',
      Icon: Package,
    },
    {
      id: 'service',
      title: 'Add a Service',
      desc: 'List manufacturing, repairs, consulting, or custom work',
      Icon: Wrench,
    },
    {
      id: 'post',
      title: 'Share an Update',
      desc: 'Post dispatch photos, milestones, or attach catalog items',
      Icon: Megaphone,
    },
    {
      id: 'offer',
      title: 'Post Limited Offer',
      desc: 'Share clearance discounts, wholesale lots, or timed offers',
      Icon: Tag,
    },
  ];

  return (
    <Modal
      visible={createModalOpen}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="slide"
      onRequestClose={() => setCreateModalOpen(false)}
    >
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={() => setCreateModalOpen(false)}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        <View style={[styles.sheetContent, { paddingBottom: Math.max(insets.bottom, 20) }]}>
          <View style={styles.dragIndicator} />

          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.sheetTitle}>New listing or post</Text>
              <Text style={styles.sheetSubtitle}>Post a requirement, catalog item, or update</Text>
            </View>
            <TouchableOpacity
              onPress={() => setCreateModalOpen(false)}
              style={styles.closeBtn}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <X size={20} color={colors.textSecondary} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>

          {isSignedIn && !hasBusiness && !myBusiness.isPending ? (
            <TouchableOpacity
              onPress={() => {
                setCreateModalOpen(false);
                navigate('business_register');
              }}
              style={styles.businessBanner}
              activeOpacity={0.85}
            >
              <View style={styles.bannerIcon}>
                <Building2 size={16} color={colors.primary} strokeWidth={1.75} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.bannerTitle}>Add your business page first</Text>
                <Text style={styles.bannerDesc}>Required to list products, services, or posts</Text>
              </View>
              <Text style={styles.bannerCta}>Add Business</Text>
            </TouchableOpacity>
          ) : null}

          <View style={styles.optionsList}>
            {options.map((opt) => {
              const OptIcon = opt.Icon;
              return (
                <TouchableOpacity
                  key={opt.id}
                  onPress={() => handleSelectOption(opt.id)}
                  style={styles.optionCard}
                  activeOpacity={0.8}
                >
                  <View style={styles.iconContainer}>
                    <OptIcon size={18} color={colors.textPrimary} strokeWidth={1.75} />
                  </View>

                  <View style={styles.optionDetails}>
                    <Text style={styles.optionTitle}>{opt.title}</Text>
                    <Text style={styles.optionDesc} numberOfLines={2}>
                      {opt.desc}
                    </Text>
                  </View>

                  <ChevronRight size={18} color={colors.textMuted} strokeWidth={1.75} />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  sheetContent: {
    backgroundColor: colors.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 12,
    paddingHorizontal: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.12,
        shadowRadius: 10,
      },
      android: {
        elevation: 16,
      },
    }),
  },
  dragIndicator: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
    alignSelf: 'center',
    marginBottom: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  sheetSubtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 4,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  businessBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    marginBottom: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.primaryLight,
  },
  bannerIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  bannerDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  bannerCta: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  optionsList: {
    gap: 8,
    marginBottom: 8,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionDetails: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  optionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  optionDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
});
