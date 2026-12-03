import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { X, Check } from 'lucide-react-native';
import { updateBusinessSchema, type MyBusiness } from '@supporters/shared';
import { messageForError } from '../../../lib/api';
import { useShowToast } from '../../../stores/toast-store';
import { useUpdateBusinessMutation } from '../../business/hooks';
import type { ProfileView } from '../profile-model';
import { colors, spacing, borderRadius } from '../../../styles/theme';

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  profile: ProfileView;
  /** The owner's business: name and description are edited there. Null before they have one. */
  business: MyBusiness | null;
}

/**
 * Edits the public profile, which is the owner's business (PATCH /v1/me/business). The account
 * fields (name, phone, email) are shown but read-only: the API has no endpoint to change them.
 */
export function EditProfileModal({ visible, onClose, profile, business }: EditProfileModalProps) {
  const showToast = useShowToast();
  const update = useUpdateBusinessMutation();
  const [name, setName] = useState(business?.name ?? '');
  const [about, setAbout] = useState(business?.about ?? '');
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setName(business?.name ?? '');
      setAbout(business?.about ?? '');
      setProblem(null);
    }
  }, [visible, business]);

  const handleSave = () => {
    const parsed = updateBusinessSchema.safeParse({
      name: name.trim(),
      about: about.trim() === '' ? null : about.trim(),
    });
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message ?? 'Check the highlighted fields.');
      return;
    }
    setProblem(null);
    update.mutate(parsed.data, {
      onSuccess: () => {
        showToast('Profile updated');
        onClose();
      },
      onError: (error) => setProblem(messageForError(error)),
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={true} onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.modalBackdrop}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Cancel"
            >
              <X size={20} color={colors.textSecondary} />
            </TouchableOpacity>

            <Text style={styles.modalTitle}>Update Profile</Text>

            <TouchableOpacity
              onPress={handleSave}
              disabled={!business || update.isPending}
              style={styles.saveHeaderBtn}
              activeOpacity={0.8}
            >
              <Text style={styles.saveHeaderBtnText}>Save</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            style={styles.formScroll}
            contentContainerStyle={styles.formContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {business ? (
              <>
                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Business Name</Text>
                  <TextInput
                    style={styles.fieldInput}
                    value={name}
                    onChangeText={setName}
                    placeholder="Business name"
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel="Business name"
                  />
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={styles.fieldLabel}>Bio / Business Summary</Text>
                  <TextInput
                    style={[styles.fieldInput, styles.fieldInputMultiline]}
                    value={about}
                    onChangeText={setAbout}
                    placeholder="Write a brief description..."
                    placeholderTextColor={colors.textMuted}
                    multiline
                    numberOfLines={3}
                    textAlignVertical="top"
                    accessibilityLabel="Business summary"
                  />
                </View>
              </>
            ) : (
              <Text style={styles.note}>
                Create your business from the Business Hub to add a public profile.
              </Text>
            )}

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Your account</Text>
              <Text style={styles.readOnly}>{profile.name}</Text>
              <Text style={styles.readOnly}>{profile.phone}</Text>
              <Text style={styles.readOnly}>{profile.email ?? 'No email on file'}</Text>
            </View>

            {problem && <Text style={styles.problem}>{problem}</Text>}

            <TouchableOpacity
              style={styles.saveSubmitBtn}
              onPress={handleSave}
              disabled={!business || update.isPending}
              activeOpacity={0.85}
            >
              {update.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Check size={16} color="#FFFFFF" />
              )}
              <Text style={styles.saveSubmitBtnText}>Save Profile Changes</Text>
            </TouchableOpacity>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  note: { fontSize: 13, color: colors.textSecondary, marginBottom: spacing.md },
  readOnly: { fontSize: 14, color: colors.textSecondary, paddingVertical: 2 },
  problem: { fontSize: 12, color: '#B42318', marginBottom: spacing.sm },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  closeBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  saveHeaderBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.md,
    backgroundColor: colors.primary,
  },
  saveHeaderBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  formScroll: {
    paddingHorizontal: spacing.md,
  },
  formContent: {
    paddingVertical: spacing.md,
    paddingBottom: spacing.xxl,
  },
  avatarRow: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  avatarImg: {
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 2,
    borderColor: colors.border,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
    marginBottom: 5,
  },
  fieldInput: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 14,
    color: colors.textPrimary,
  },
  fieldInputMultiline: {
    height: 80,
  },
  usernameWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingLeft: 10,
  },
  atSymbol: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textMuted,
  },
  usernameInput: {
    flex: 1,
    borderWidth: 0,
    backgroundColor: 'transparent',
    paddingLeft: 4,
  },
  rowFields: {
    flexDirection: 'row',
    gap: 10,
  },
  saveSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 13,
    borderRadius: borderRadius.lg,
    marginTop: 10,
  },
  saveSubmitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
