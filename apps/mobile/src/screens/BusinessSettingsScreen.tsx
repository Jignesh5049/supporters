import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronRight,
  Clock,
  Edit2,
  Instagram,
  MapPin,
  Trash2,
} from 'lucide-react-native';
import { messageForError } from '../lib/api';
import { navigate } from '../lib/navigation/app-navigation';
import { showToast } from '../stores/toast-store';
import { colors } from '../styles/theme';
import {
  useDeleteBusinessMutation,
  useMyBusiness,
  useUpdateBusinessMutation,
} from '../features/business/hooks';

export function BusinessSettingsScreen() {
  const { data: business } = useMyBusiness();
  const updateBusiness = useUpdateBusinessMutation();
  const deleteBusiness = useDeleteBusinessMutation();

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState<string | null>(null);

  // The server value; the switch follows it, so a failed save never leaves it flipped.
  const showPhone = business?.isContactPublic ?? false;
  const canConfirmDelete =
    confirmText.trim().toUpperCase() === 'DELETE' && !deleteBusiness.isPending;

  const openDeleteModal = () => {
    if (!business) return;
    setConfirmText('');
    setDeleteError(null);
    setDeleteModalOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!canConfirmDelete) return;
    setDeleteError(null);
    deleteBusiness.mutate(undefined, {
      onSuccess: () => {
        setDeleteModalOpen(false);
        showToast('Your business page has been deleted.', 'success');
        router.replace('/');
      },
      onError: (error) => {
        setDeleteError(messageForError(error));
      },
    });
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screenWrapper}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigate('business_hub')} style={styles.backBtn}>
          <ArrowLeft size={20} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.topBarTitle}>Business Hub Settings</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Profile Configuration</Text>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => navigate('business_edit')}
            activeOpacity={0.7}
          >
            <View style={styles.iconCircle}>
              <Edit2 size={16} color={colors.primary} />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Edit Business Information</Text>
              <Text style={styles.settingSub}>Company name, category, about statement</Text>
            </View>
            <ChevronRight size={18} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => navigate('business_edit')}
            activeOpacity={0.7}
          >
            <View style={styles.iconCircle}>
              <Instagram size={16} color="#A3238E" />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Manage Social Links & Website</Text>
              <Text style={styles.settingSub}>
                Instagram, website, Facebook, LinkedIn, YouTube, X
              </Text>
            </View>
            <ChevronRight size={18} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.settingItem}
            onPress={() => navigate('business_edit')}
            activeOpacity={0.7}
          >
            <View style={styles.iconCircle}>
              <MapPin size={16} color="#16A34A" />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Address, PIN & GSTIN</Text>
              <Text style={styles.settingSub}>Plot address, state, city, PIN, Google Maps</Text>
            </View>
            <ChevronRight size={18} color="#94A3B8" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.settingItem, { borderBottomWidth: 0 }]}
            onPress={() => navigate('business_edit')}
            activeOpacity={0.7}
          >
            <View style={styles.iconCircle}>
              <Clock size={16} color="#D97706" />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={styles.settingTitle}>Operating Hours & Availability</Text>
              <Text style={styles.settingSub}>Working schedule for your storefront</Text>
            </View>
            <ChevronRight size={18} color="#94A3B8" />
          </TouchableOpacity>
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionHeader}>Storefront Contact Visibility</Text>

          <View style={[styles.toggleRow, { borderBottomWidth: 0 }]}>
            <View style={styles.toggleTextCol}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.toggleTitle}>Show Number on Catalog</Text>
                <View
                  style={{
                    backgroundColor: showPhone ? '#ECFDF5' : '#F3F4F6',
                    paddingHorizontal: 6,
                    paddingVertical: 2,
                    borderRadius: 4,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 9,
                      fontWeight: '800',
                      color: showPhone ? '#065F46' : '#6B7280',
                    }}
                  >
                    {showPhone ? 'VISIBLE' : 'HIDDEN'}
                  </Text>
                </View>
              </View>
              <Text style={styles.toggleSub}>
                Allow buyers to view your contact number (
                {business?.contactPhone ?? 'no phone added yet'}) directly on your catalog
                storefront
              </Text>
            </View>
            <Switch
              value={showPhone}
              disabled={!business || updateBusiness.isPending}
              onValueChange={(val) =>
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
                )
              }
              trackColor={{ false: '#CBD5E1', true: colors.primary }}
            />
          </View>
        </View>

        <View style={[styles.sectionCard, { borderColor: '#FECACA' }]}>
          <Text style={[styles.sectionHeader, { color: '#DC2626' }]}>Danger Zone</Text>

          <TouchableOpacity
            style={styles.dangerItem}
            onPress={openDeleteModal}
            disabled={!business || deleteBusiness.isPending}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Delete business page"
          >
            <View style={[styles.iconCircle, { backgroundColor: '#FEE2E2' }]}>
              <Trash2 size={16} color="#DC2626" />
            </View>
            <View style={styles.settingTextCol}>
              <Text style={[styles.dangerTitle, { color: '#DC2626' }]}>Delete Business Page</Text>
              <Text style={styles.settingSub}>
                Permanently remove your business page, products, services, posts and reviews
              </Text>
            </View>
            <ChevronRight size={18} color="#DC2626" />
          </TouchableOpacity>
        </View>

        <View style={{ height: 40 }} />
      </ScrollView>

      <Modal
        visible={deleteModalOpen}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        animationType="fade"
        onRequestClose={() => {
          if (!deleteBusiness.isPending) setDeleteModalOpen(false);
        }}
      >
        <KeyboardAvoidingView behavior="padding" style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.modalHeaderRow}>
                <View style={styles.modalDangerIcon}>
                  <AlertTriangle size={20} color="#DC2626" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle}>Delete {business?.name ?? 'business'}?</Text>
                  <Text style={styles.modalSub}>
                    This action is permanent and cannot be undone.
                  </Text>
                </View>
              </View>

              <View style={styles.consequenceList}>
                <Text style={styles.consequenceItem}>
                  • Removes your public storefront, products, services and posts
                </Text>
                <Text style={styles.consequenceItem}>
                  • Deletes followers, buyer enquiries, reviews and analytics
                </Text>
                <Text style={styles.consequenceItem}>
                  • Your personal account and wallet balance stay active
                </Text>
              </View>

              <Text style={styles.confirmLabel}>Type DELETE to confirm</Text>
              <TextInput
                style={styles.confirmInput}
                value={confirmText}
                onChangeText={(text) => {
                  setConfirmText(text);
                  if (deleteError) setDeleteError(null);
                }}
                placeholder="DELETE"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
                autoCorrect={false}
                accessibilityLabel="Type DELETE to confirm"
                editable={!deleteBusiness.isPending}
              />

              {deleteError ? (
                <Text style={styles.deleteErrorText} accessibilityRole="alert">
                  {deleteError}
                </Text>
              ) : null}

              <View style={styles.modalActions}>
                <TouchableOpacity
                  style={styles.modalCancelBtn}
                  onPress={() => setDeleteModalOpen(false)}
                  disabled={deleteBusiness.isPending}
                >
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modalDeleteBtn, !canConfirmDelete && styles.modalBtnDisabled]}
                  onPress={handleConfirmDelete}
                  disabled={!canConfirmDelete}
                  accessibilityRole="button"
                  accessibilityLabel="Delete business forever"
                >
                  {deleteBusiness.isPending ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalDeleteText}>Delete forever</Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  backBtn: {
    padding: 4,
  },
  topBarTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  container: {
    flex: 1,
    padding: 14,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    marginBottom: 14,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.textPrimary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  settingTextCol: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  settingSub: {
    fontSize: 10.5,
    color: colors.textSecondary,
    marginTop: 1,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  toggleTextCol: {
    flex: 1,
    marginRight: 10,
  },
  toggleTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  toggleSub: {
    fontSize: 10.5,
    color: colors.textSecondary,
    marginTop: 1,
  },
  dangerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
  },
  dangerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#D97706',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  modalDangerIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  modalSub: {
    fontSize: 12,
    color: colors.textSecondary,
    marginTop: 2,
  },
  consequenceList: {
    backgroundColor: '#FEF2F2',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  consequenceItem: {
    fontSize: 12,
    color: '#7F1D1D',
    lineHeight: 17,
  },
  confirmLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  confirmInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 44,
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  deleteErrorText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  modalCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  modalDeleteBtn: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnDisabled: {
    opacity: 0.45,
  },
  modalDeleteText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
