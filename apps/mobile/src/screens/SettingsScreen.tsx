import React from 'react';
import { View, Text, TouchableOpacity, Switch, ScrollView, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  ArrowLeft,
  Bell,
  ChevronRight,
  Download,
  ExternalLink,
  LogOut,
  Trash2,
} from 'lucide-react-native';
import { colors } from '../styles/theme';
import { messageForError } from '../lib/api';
import { signOut } from '../lib/auth/session';
import { useMyBusiness, useUpdateBusinessMutation } from '../features/business/hooks';
import { LEGAL_LINKS } from '../features/account/links';
import { openHttpsLink } from '../features/account/open-link';
import { useSessionStore } from '../stores/session-store';
import { showToast } from '../stores/toast-store';
import { RequireSession } from '../features/auth/components/RequireSession';
import Constants from 'expo-constants';

function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/profile');
}

function openLink(url: string) {
  void openHttpsLink(url).then((opened) => {
    if (!opened) showToast('Could not open the link.', 'error');
  });
}

export function SettingsScreen() {
  const me = useSessionStore((state) => state.user);
  const { data: business } = useMyBusiness();
  const updateBusiness = useUpdateBusinessMutation();
  const showPhoneOnCatalog = business?.isContactPublic ?? false;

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
              <ArrowLeft size={20} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Settings & Preferences</Text>
          </View>

          <View style={styles.content}>
            <Text style={styles.sectionHeader}>ACCOUNT & PROFILE</Text>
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
            </View>

            <Text style={styles.sectionHeader}>NOTIFICATIONS & ALERTS</Text>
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
                <Bell size={16} color="#667085" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionHeader}>PRIVACY</Text>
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
                  trackColor={{ false: '#D1D5DB', true: colors.primary }}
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
                <ChevronRight size={16} color="#667085" />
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
                <ChevronRight size={16} color="#667085" />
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
                <Download size={16} color="#667085" />
              </TouchableOpacity>
            </View>

            <Text style={styles.sectionHeader}>SUPPORT & ABOUT</Text>
            <View style={styles.card}>
              <TouchableOpacity style={styles.row} onPress={() => openLink(LEGAL_LINKS.help)}>
                <Text style={styles.rowTitle}>Help & Support</Text>
                <ExternalLink size={16} color="#667085" />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <TouchableOpacity style={styles.row} onPress={() => openLink(LEGAL_LINKS.terms)}>
                <Text style={styles.rowTitle}>Terms of Service</Text>
                <ExternalLink size={16} color="#667085" />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <TouchableOpacity style={styles.row} onPress={() => openLink(LEGAL_LINKS.privacy)}>
                <Text style={styles.rowTitle}>Privacy Policy</Text>
                <ExternalLink size={16} color="#667085" />
              </TouchableOpacity>
              <View style={styles.rowDivider} />
              <View style={styles.row}>
                <Text style={styles.rowTitle}>App Version</Text>
                <Text style={styles.rowSub}>v{Constants.expoConfig?.version ?? '0.0.0'}</Text>
              </View>
            </View>

            <Text style={styles.sectionHeader}>DANGER ZONE</Text>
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
                <Trash2 size={16} color={colors.danger} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
              <LogOut size={16} color={colors.textSecondary} />
              <Text style={styles.logoutText}>Sign Out of Supporters</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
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
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
    marginLeft: 10,
  },
  content: {
    padding: 14,
    paddingBottom: 30,
  },
  sectionHeader: {
    fontSize: 10,
    fontWeight: '800',
    color: '#9CA3AF',
    letterSpacing: 0.8,
    marginTop: 14,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
  },
  toggleTextCol: {
    flex: 1,
    paddingRight: 10,
  },
  rowTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  rowSub: {
    fontSize: 11,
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
    fontSize: 12,
    fontWeight: '700',
    color: colors.danger,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.3)',
    borderRadius: 12,
    paddingVertical: 12,
    gap: 8,
    marginTop: 24,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.danger,
  },
});
