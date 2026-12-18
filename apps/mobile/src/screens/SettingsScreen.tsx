import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, Switch, ScrollView, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import Constants from 'expo-constants';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Download,
  Edit3,
  LogOut,
  Trash2,
} from 'lucide-react-native';
import { colors } from '../styles/theme';
import { messageForError } from '../lib/api';
import { signOut } from '../lib/auth/session';
import { formatDobDisplay } from '../features/auth/auth-forms';
import { useMyBusiness, useUpdateBusinessMutation } from '../features/business/hooks';
import { EditProfileModal } from '../features/profile/components/EditProfileModal';
import { buildProfile, joinedLabel } from '../features/profile/profile-model';
import { useSessionStore } from '../stores/session-store';
import { showToast } from '../stores/toast-store';
import { RequireSession } from '../features/auth/components/RequireSession';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/profile');
}

export function SettingsScreen() {
  const me = useSessionStore((state) => state.user);
  const { data: business } = useMyBusiness();
  const updateBusiness = useUpdateBusinessMutation();
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const showPhoneOnCatalog = business?.isContactPublic ?? false;

  const profile = useMemo(() => (me ? buildProfile(me, business ?? null) : null), [me, business]);

  const handleToggleShowPhone = (val: boolean) => {
    updateBusiness.mutate(
      { isContactPublic: val },
      {
        onSuccess: () =>
          showToast(
            val
              ? 'Phone number will now be shown on your catalog'
              : 'Phone number is now hidden from your catalog',
            'info',
          ),
        onError: (error) => showToast(messageForError(error), 'error'),
      },
    );
  };

  const handleLogout = () => {
    Alert.alert('Sign out of Supporters', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: () => {
          void signOut().then(() => {
            router.replace('/');
            showToast('Signed out of Supporters', 'info');
          });
        },
      },
    ]);
  };

  return (
    <RequireSession title="Settings" description="Sign in to manage your account and settings.">
      <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
        <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <TouchableOpacity onPress={goBack} style={styles.backBtn} accessibilityLabel="Go back">
              <ArrowLeft size={20} color={colors.textPrimary} strokeWidth={1.75} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Settings</Text>
          </View>

          <View style={styles.content}>
            <View style={styles.sectionHeaderRow}>
              <Text style={styles.sectionHeaderInline}>Account & profile</Text>
              {profile ? (
                <TouchableOpacity
                  onPress={() => setEditProfileOpen(true)}
                  style={styles.editInlineBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Edit profile"
                >
                  <Edit3 size={12} color={colors.primary} strokeWidth={1.75} />
                  <Text style={styles.editInlineText}>Edit profile</Text>
                </TouchableOpacity>
              ) : null}
            </View>
            <View style={styles.card}>
              <View style={styles.row}>
                <View>
                  <Text style={styles.rowTitle}>Registered Name</Text>
                  <Text style={styles.rowSub}>{me?.name}</Text>
                </View>
              </View>
              <View style={styles.rowDivider} />
              <View style={styles.row}>
                <View>
                  <Text style={styles.rowTitle}>Date of birth</Text>
                  <Text style={styles.rowSub}>
                    {formatDobDisplay(me?.dateOfBirth) ?? 'Not added'}
                  </Text>
                </View>
              </View>
              <View style={styles.rowDivider} />
              <View style={styles.row}>
                <View>
                  <Text style={styles.rowTitle}>Email</Text>
                  <Text style={styles.rowSub}>{me?.email ?? 'Not added'}</Text>
                </View>
              </View>
              <View style={styles.rowDivider} />
              <View style={styles.row}>
                <View>
                  <Text style={styles.rowTitle}>Mobile number</Text>
                  <Text style={styles.rowSub}>{me?.phone}</Text>
                </View>
              </View>
              <View style={styles.rowDivider} />
              <View style={styles.row}>
                <View>
                  <Text style={styles.rowTitle}>Member since</Text>
                  <Text style={styles.rowSub}>
                    {me?.createdAt ? joinedLabel(me.createdAt) : '—'}
                  </Text>
                </View>
              </View>
            </View>
            <Text style={styles.helperCaption}>
              To change your registered mobile number, contact support from the Help Center.
            </Text>

            <Text style={styles.sectionHeader}>Notifications</Text>
            <View style={styles.card}>
              <TouchableOpacity
                style={styles.row}
                onPress={() => router.push('/account/notifications')}
                accessibilityRole="button"
              >
                <View style={styles.toggleTextCol}>
                  <Text style={styles.rowTitle}>Notification settings</Text>
                  <Text style={styles.rowSub}>Choose what is sent by push and email</Text>
                </View>
                <Bell size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionHeader}>Privacy & security</Text>
            <View style={styles.card}>
              <View style={styles.toggleRow}>
                <View style={styles.toggleTextCol}>
                  <Text style={styles.rowTitle}>Show Number on Catalog</Text>
                  <Text style={styles.rowSub}>
                    {showPhoneOnCatalog
                      ? 'Buyers can see your business contact number on your storefront'
                      : 'Your business contact number is hidden from your storefront'}
                  </Text>
                </View>
                <Switch
                  value={showPhoneOnCatalog}
                  disabled={!business || updateBusiness.isPending}
                  onValueChange={handleToggleShowPhone}
                  trackColor={{ false: colors.gray300, true: colors.primary }}
                />
              </View>
              <View style={styles.rowDivider} />
              <TouchableOpacity
                style={styles.row}
                onPress={() => router.push('/account/sessions')}
                accessibilityRole="button"
              >
                <View style={styles.toggleTextCol}>
                  <Text style={styles.rowTitle}>Active sessions</Text>
                  <Text style={styles.rowSub}>
                    See and sign out the devices you are signed in on
                  </Text>
                </View>
                <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <TouchableOpacity
                style={styles.row}
                onPress={() => router.push('/account/password')}
                accessibilityRole="button"
              >
                <View style={styles.toggleTextCol}>
                  <Text style={styles.rowTitle}>Change password</Text>
                  <Text style={styles.rowSub}>Signs you out on your other devices</Text>
                </View>
                <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <TouchableOpacity
                style={styles.row}
                onPress={() => router.push('/account/export')}
                accessibilityRole="button"
              >
                <View style={styles.toggleTextCol}>
                  <Text style={styles.rowTitle}>Download my data</Text>
                  <Text style={styles.rowSub}>Get a copy of the data we hold about you</Text>
                </View>
                <Download size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionHeader}>Support & legal</Text>
            <View style={styles.card}>
              <TouchableOpacity style={styles.row} onPress={() => router.push('/help')}>
                <Text style={styles.rowTitle}>Help Center</Text>
                <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <TouchableOpacity style={styles.row} onPress={() => router.push('/about')}>
                <Text style={styles.rowTitle}>About Supporters</Text>
                <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <TouchableOpacity style={styles.row} onPress={() => router.push('/report-problem')}>
                <Text style={styles.rowTitle}>Report a Problem</Text>
                <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <TouchableOpacity style={styles.row} onPress={() => router.push('/terms')}>
                <Text style={styles.rowTitle}>Terms of Service</Text>
                <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <TouchableOpacity style={styles.row} onPress={() => router.push('/privacy')}>
                <Text style={styles.rowTitle}>Privacy Policy</Text>
                <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <TouchableOpacity style={styles.row} onPress={() => router.push('/refund-policy')}>
                <Text style={styles.rowTitle}>Refund & Cancellation Policy</Text>
                <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <TouchableOpacity
                style={styles.row}
                onPress={() => router.push('/community-guidelines')}
              >
                <Text style={styles.rowTitle}>Community Guidelines</Text>
                <ChevronRight size={16} color={colors.textSecondary} strokeWidth={1.75} />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <View style={styles.row}>
                <Text style={styles.rowTitle}>App Version</Text>
                <Text style={styles.rowSub}>v{Constants.expoConfig?.version ?? '0.0.0'}</Text>
              </View>
            </View>

            <Text style={styles.sectionHeader}>Danger zone</Text>
            <View style={styles.card}>
              <TouchableOpacity
                style={styles.deleteRow}
                onPress={() => router.push('/account/delete')}
                accessibilityRole="button"
              >
                <View style={{ flex: 1, paddingRight: 8 }}>
                  <Text style={styles.deleteTitle}>Delete Account</Text>
                  <Text style={styles.rowSub}>
                    Erase your account, business profile and catalog after a cooling-off period
                  </Text>
                </View>
                <Trash2 size={16} color={colors.danger} strokeWidth={1.75} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.logoutBtn}
              onPress={handleLogout}
              testID="settings-sign-out"
            >
              <LogOut size={16} color={colors.danger} strokeWidth={1.75} />
              <Text style={styles.logoutText}>Sign Out of Supporters</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>

        {profile ? (
          <EditProfileModal
            visible={editProfileOpen}
            onClose={() => setEditProfileOpen(false)}
            profile={profile}
            business={business ?? null}
          />
        ) : null}
      </SafeAreaView>
    </RequireSession>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    marginLeft: 12,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionHeaderInline: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textMuted,
    marginTop: 16,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  editInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colors.primaryLight,
  },
  editInlineText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  helperCaption: {
    fontSize: 12,
    color: colors.textSecondary,
    paddingHorizontal: 4,
    marginTop: 8,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  toggleTextCol: {
    flex: 1,
    paddingRight: 12,
  },
  rowTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  rowSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  rowDivider: {
    height: 1,
    backgroundColor: colors.borderLight,
  },
  deleteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  deleteTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
    marginTop: 24,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.danger,
  },
});
