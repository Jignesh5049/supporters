import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Check, X } from 'lucide-react-native';
import {
  updateBusinessSchema,
  updateMeSchema,
  type MyBusiness,
  type UpdateMeInput,
} from '@supporters/shared';
import { messageForError } from '../../../lib/api';
import { useShowToast } from '../../../stores/toast-store';
import { borderRadius, colors, spacing } from '../../../styles/theme';
import { useUpdateMe } from '../../account/me-hooks';
import { dobInputSchema, formatDobInput, isoToDobInput } from '../../auth/auth-forms';
import { useUpdateBusinessMutation } from '../../business/hooks';
import { OptionPicker } from '../../hub/components/OptionPicker';
import { useCities, useSavedCity, useStates } from '../../places/hooks';
import type { ProfileView } from '../profile-model';

interface EditProfileModalProps {
  visible: boolean;
  onClose: () => void;
  profile: ProfileView;
  /** The owner's business: name and description are edited there. Null before they have one. */
  business: MyBusiness | null;
}

/**
 * Edits account profile details (`PATCH /v1/me`: name, date of birth, home city) and,
 * when the user owns a business page, its name and summary (`PATCH /v1/me/business`).
 */
export function EditProfileModal({ visible, onClose, profile, business }: EditProfileModalProps) {
  const showToast = useShowToast();
  const update = useUpdateBusinessMutation();
  const updateMe = useUpdateMe();
  const states = useStates();

  const [personName, setPersonName] = useState(profile.name);
  const [dateOfBirth, setDateOfBirth] = useState(isoToDobInput(profile.dateOfBirth));
  const [initialCityId] = useState(profile.cityId);
  // Undefined means the saved home city has not been edited in this draft.
  const [selectedCity, setSelectedCity] = useState<{ stateCode: string; cityId: string }>();
  const [clearCity, setClearCity] = useState(false);

  const [name, setName] = useState(business?.name ?? '');
  const [about, setAbout] = useState(business?.about ?? '');
  const [problem, setProblem] = useState<string | null>(null);

  const savedCity = useSavedCity(!clearCity && !selectedCity ? initialCityId : null, states.data);
  const stateCode = selectedCity?.stateCode ?? savedCity.data?.stateCode ?? '';
  const cityId = selectedCity?.cityId ?? initialCityId ?? '';
  const cities = useCities(stateCode || null);
  const isResolvingSavedCity = Boolean(
    initialCityId && !selectedCity && (states.isPending || savedCity.isFetching),
  );

  const isSaving = update.isPending || updateMe.isPending;

  const handleSave = async () => {
    const trimmedDob = dateOfBirth.trim();
    let nextDob: string | null = null;
    if (trimmedDob !== '') {
      const parsed = dobInputSchema.safeParse(trimmedDob);
      if (!parsed.success) {
        setProblem(parsed.error.issues[0]?.message ?? 'Enter a valid date of birth (DD/MM/YYYY)');
        return;
      }
      nextDob = parsed.data;
    }

    const prevDob: string | null = profile.dateOfBirth ?? null;

    const mePatch: UpdateMeInput = {};
    if (personName.trim() !== profile.name) {
      mePatch.name = personName.trim();
    }
    if (nextDob !== prevDob) {
      mePatch.dateOfBirth = nextDob;
    }
    if (clearCity && profile.cityId !== null) {
      mePatch.cityId = null;
    } else if (!clearCity && selectedCity?.cityId && selectedCity.cityId !== profile.cityId) {
      mePatch.cityId = selectedCity.cityId;
    }

    const hasMeChanges = Object.keys(mePatch).length > 0;
    if (hasMeChanges) {
      const meResult = updateMeSchema.safeParse(mePatch);
      if (!meResult.success) {
        setProblem(meResult.error.issues[0]?.message ?? 'Check your profile details.');
        return;
      }
    }

    const businessChanged =
      business !== null &&
      (name.trim() !== business.name ||
        (about.trim() === '' ? null : about.trim()) !== business.about);

    const businessInput = businessChanged
      ? updateBusinessSchema.safeParse({
          name: name.trim(),
          about: about.trim() === '' ? null : about.trim(),
        })
      : null;

    if (businessInput && !businessInput.success) {
      setProblem(businessInput.error.issues[0]?.message ?? 'Check the highlighted fields.');
      return;
    }

    setProblem(null);
    try {
      if (hasMeChanges) await updateMe.mutateAsync(mePatch);
      if (businessInput?.success) await update.mutateAsync(businessInput.data);
      showToast('Profile details updated.');
      onClose();
    } catch (error) {
      setProblem(messageForError(error));
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.modalBackdrop}>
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

            <Text style={styles.modalTitle}>Edit Profile</Text>

            <TouchableOpacity
              onPress={() => void handleSave()}
              disabled={isSaving}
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
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Your name</Text>
              <TextInput
                style={styles.fieldInput}
                value={personName}
                onChangeText={setPersonName}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Your name"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Date of birth (DD/MM/YYYY, optional)</Text>
              <TextInput
                style={styles.fieldInput}
                value={dateOfBirth}
                onChangeText={(text) => setDateOfBirth(formatDobInput(text))}
                placeholder="DD/MM/YYYY (leave empty to clear)"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                maxLength={10}
                accessibilityLabel="Date of birth"
              />
              <Text style={styles.helperText}>Must be 18 or older.</Text>
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.rowBetween}>
                <Text style={styles.fieldLabel}>Home city (for your feed)</Text>
                {profile.cityId || cityId ? (
                  <TouchableOpacity
                    onPress={() => {
                      setClearCity((prev) => !prev);
                      if (!clearCity) {
                        setSelectedCity(undefined);
                      }
                    }}
                  >
                    <Text style={styles.clearLink}>
                      {clearCity ? 'Keep saved city' : 'Clear saved city'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
              {clearCity ? (
                <Text style={styles.helperText}>Your saved home city will be cleared on save.</Text>
              ) : (
                <View style={{ gap: 8 }}>
                  <OptionPicker
                    title="State"
                    placeholder="Choose a state to change city"
                    options={(states.data ?? []).map((s) => ({ id: s.code, label: s.name }))}
                    value={stateCode || null}
                    onChange={(code) => {
                      setClearCity(false);
                      setSelectedCity({ stateCode: code, cityId: '' });
                    }}
                    isLoading={states.isPending || isResolvingSavedCity}
                    searchable
                  />
                  {initialCityId && !selectedCity && !isResolvingSavedCity && !stateCode ? (
                    <Text style={styles.helperText}>
                      Your saved city stays unchanged unless you choose another.
                    </Text>
                  ) : null}
                  {stateCode ? (
                    <OptionPicker
                      title="City"
                      placeholder="Choose a city"
                      options={(cities.data ?? []).map((c) => ({ id: c.id, label: c.name }))}
                      value={cityId || null}
                      onChange={(id) => {
                        setClearCity(false);
                        setSelectedCity({ stateCode, cityId: id });
                      }}
                      isLoading={cities.isPending}
                      searchable
                    />
                  ) : null}
                </View>
              )}
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Contact (cannot be changed here)</Text>
              <Text style={styles.readOnly}>{profile.phone}</Text>
              <Text style={styles.readOnly}>{profile.email ?? 'No email on file'}</Text>
            </View>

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
            ) : null}

            {problem ? <Text style={styles.problem}>{problem}</Text> : null}

            <TouchableOpacity
              style={styles.saveSubmitBtn}
              onPress={() => void handleSave()}
              disabled={isSaving}
              activeOpacity={0.85}
            >
              {isSaving ? (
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
  readOnly: { fontSize: 13, color: colors.textSecondary, paddingVertical: 2 },
  helperText: { fontSize: 11, color: colors.textSecondary, marginTop: 4 },
  problem: { fontSize: 12, color: '#B42318', marginBottom: spacing.sm },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  clearLink: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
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
