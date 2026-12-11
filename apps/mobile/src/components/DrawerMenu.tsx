import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Image,
  ScrollView,
  TouchableWithoutFeedback,
  Alert,
  Platform,
} from 'react-native';
import {
  X,
  CheckCircle2,
  Bookmark,
  FileText,
  CreditCard,
  Gift,
  Briefcase,
  Building2,
  Crown,
  CircleHelp,
  Info,
  LogIn,
  Settings,
  LogOut,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMyBusiness } from '../features/business/hooks';
import { initialsOf } from '../features/profile/profile-model';
import { signOutOfApp } from '../lib/auth/app-auth';
import { navigate } from '../lib/navigation/app-navigation';
import { SessionStatus, useSessionStore } from '../stores/session-store';
import { useUiStore } from '../stores/ui-store';
import { colors } from '../styles/theme';

export function DrawerMenu() {
  const insets = useSafeAreaInsets();
  const drawerOpen = useUiStore((state) => state.drawerOpen);
  const setDrawerOpen = useUiStore((state) => state.setDrawerOpen);
  const openAuthModal = useUiStore((state) => state.openAuthModal);
  const isSignedIn = useSessionStore((state) => state.status === SessionStatus.SignedIn);
  const me = useSessionStore((state) => state.user);
  const business = useMyBusiness().data;
  const signOut = signOutOfApp;

  const handleNavigate = (route: any, params?: any) => {
    setDrawerOpen(false);
    navigate(route, params);
  };

  const handleLogout = () => {
    setDrawerOpen(false);
    if (Platform.OS === 'web') {
      const confirmed =
        typeof window !== 'undefined'
          ? window.confirm('Are you sure you want to log out of Supporters?')
          : true;
      if (confirmed) {
        signOut();
      }
    } else {
      Alert.alert('Sign Out of Supporters', 'Are you sure you want to log out of your session?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await signOut();
          },
        },
      ]);
    }
  };

  return (
    <Modal
      visible={drawerOpen}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={() => setDrawerOpen(false)}
    >
      <View style={styles.overlay}>
        <TouchableWithoutFeedback onPress={() => setDrawerOpen(false)}>
          <View style={styles.backdrop} />
        </TouchableWithoutFeedback>

        <View
          style={[
            styles.drawerContent,
            { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, 8) },
          ]}
        >
          {/* Header Close */}
          <View style={styles.drawerHeader}>
            <Text style={styles.drawerTitle}>Menu</Text>
            <TouchableOpacity onPress={() => setDrawerOpen(false)} style={styles.closeButton}>
              <X size={20} color={colors.textSecondary} strokeWidth={1.75} />
            </TouchableOpacity>
          </View>

          {/* Profile Card */}
          <TouchableOpacity
            onPress={() =>
              isSignedIn ? handleNavigate('profile') : openAuthModal({ view: 'login' })
            }
            style={styles.profileCard}
            activeOpacity={0.8}
          >
            {business?.logo ? (
              <Image source={{ uri: business.logo.url }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarInitials}>{initialsOf(me?.name ?? '')}</Text>
              </View>
            )}
            <View style={styles.profileInfo}>
              <View style={styles.nameRow}>
                <Text style={styles.userName}>{me?.name ?? 'Guest'}</Text>
                {business?.isVerified && (
                  <CheckCircle2
                    size={15}
                    color={colors.primary}
                    accessibilityLabel="Verified"
                  />
                )}
              </View>
              {!isSignedIn ? (
                <Text style={styles.signInSubtle}>Sign in to your account</Text>
              ) : null}
              {business && <Text style={styles.userHandle}>{business.name}</Text>}
            </View>
          </TouchableOpacity>

          <ScrollView showsVerticalScrollIndicator={false} style={styles.menuList}>
            {isSignedIn ? (
              <>
                <Text style={styles.sectionHeader}>Collection</Text>

                <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('saved')}>
                  <Bookmark size={18} color={colors.textSecondary} strokeWidth={1.75} />
                  <Text style={styles.menuItemText}>Saved Collection</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => handleNavigate('requirements')}
                >
                  <FileText size={18} color={colors.textSecondary} strokeWidth={1.75} />
                  <Text style={styles.menuItemText}>Buyer Requirements</Text>
                </TouchableOpacity>

                <Text style={styles.sectionHeader}>Earnings & business</Text>

                <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('wallet')}>
                  <CreditCard size={18} color={colors.textSecondary} strokeWidth={1.75} />
                  <Text style={styles.menuItemText}>App Wallet</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => handleNavigate('referral')}
                >
                  <Gift size={18} color={colors.textSecondary} strokeWidth={1.75} />
                  <Text style={styles.menuItemText}>Refer & Earn</Text>
                  <View style={styles.rewardTag}>
                    <Text style={styles.rewardTagText}>Up to ₹500</Text>
                  </View>
                </TouchableOpacity>

                {business ? (
                  <>
                    <TouchableOpacity
                      style={styles.menuItem}
                      onPress={() => handleNavigate('business_hub')}
                    >
                      <Briefcase size={18} color={colors.textSecondary} strokeWidth={1.75} />
                      <Text style={styles.menuItemText}>Business Hub</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.menuItem}
                      onPress={() => handleNavigate('subscription')}
                    >
                      <Crown size={18} color={colors.textSecondary} strokeWidth={1.75} />
                      <Text style={styles.menuItemText}>Supporters Premium</Text>
                    </TouchableOpacity>
                  </>
                ) : (
                  <TouchableOpacity
                    style={[styles.menuItem, styles.addBusinessItem]}
                    onPress={() => handleNavigate('business_register')}
                  >
                    <Building2 size={18} color={colors.primary} strokeWidth={1.75} />
                    <Text
                      style={[styles.menuItemText, { color: colors.primary, fontWeight: '600' }]}
                    >
                      Add Business
                    </Text>
                  </TouchableOpacity>
                )}

                <Text style={styles.sectionHeader}>Account</Text>

                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => handleNavigate('settings')}
                >
                  <Settings size={18} color={colors.textSecondary} strokeWidth={1.75} />
                  <Text style={styles.menuItemText}>Settings & Preferences</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.sectionHeader}>Get started</Text>

                <TouchableOpacity
                  style={styles.menuItem}
                  onPress={() => openAuthModal({ view: 'login' })}
                >
                  <LogIn size={18} color={colors.primary} strokeWidth={1.75} />
                  <Text style={[styles.menuItemText, { color: colors.primary, fontWeight: '600' }]}>
                    Sign in
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.menuItem, styles.addBusinessItem]}
                  onPress={() => openAuthModal({ view: 'login', afterAuth: 'onboard-business' })}
                >
                  <Building2 size={18} color={colors.primary} strokeWidth={1.75} />
                  <Text style={[styles.menuItemText, { color: colors.primary, fontWeight: '600' }]}>
                    Add Business
                  </Text>
                </TouchableOpacity>

                <Text style={styles.sectionHeader}>Support</Text>
              </>
            )}

            <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('help')}>
              <CircleHelp size={18} color={colors.textSecondary} strokeWidth={1.75} />
              <Text style={styles.menuItemText}>Help Center</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.menuItem} onPress={() => handleNavigate('about')}>
              <Info size={18} color={colors.textSecondary} strokeWidth={1.75} />
              <Text style={styles.menuItemText}>About Supporters</Text>
            </TouchableOpacity>

            {isSignedIn ? (
              <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
                <LogOut size={18} color={colors.danger} strokeWidth={1.75} />
                <Text style={[styles.menuItemText, { color: colors.danger }]}>Sign Out</Text>
              </TouchableOpacity>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  drawerContent: {
    width: '82%',
    maxWidth: 320,
    backgroundColor: colors.card,
    height: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 16,
  },
  drawerHeader: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  drawerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  closeButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: colors.surface,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    gap: 12,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryLight,
  },
  avatarInitials: { fontSize: 16, fontWeight: '700', color: colors.primary },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.card,
  },
  profileInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  userName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  userHandle: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  signInSubtle: {
    fontSize: 12,
    color: colors.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  addBusinessItem: {
    backgroundColor: colors.primaryLight,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: 4,
  },
  menuList: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 16,
    marginBottom: 4,
    paddingHorizontal: 12,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 8,
    gap: 12,
  },
  menuItemText: {
    fontSize: 14,
    fontWeight: '500',
    color: colors.textPrimary,
    flex: 1,
  },
  rewardTag: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  rewardTagText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.textSecondary,
    fontVariant: ['tabular-nums'],
  },
});
