import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { MapPin, Sparkles, Check, ChevronRight } from 'lucide-react-native';
import { MAX_INTERESTS } from '@supporters/shared';
import { messageForError, meApi } from '../lib/api';
import { useCategoriesQuery } from '../features/categories/hooks';
import { useCities, useStates } from '../features/places/hooks';
import { useSessionStore } from '../stores/session-store';
import { showToast } from '../stores/toast-store';
import { colors, typography, spacing, borderRadius } from '../styles/theme';

/**
 * First-run setup after sign-up: the user's city (PATCH /v1/me) and the categories they care
 * about (PUT /v1/me/interests). Both are optional; Skip leaves the app as it was.
 */
export function OnboardingScreen() {
  const states = useStates();
  const categories = useCategoriesQuery();
  const [stateCode, setStateCode] = useState<string | null>(null);
  const cities = useCities(stateCode);
  const [cityId, setCityId] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const finish = () => router.replace('/');

  const toggle = (id: string) =>
    setSelected((prev) =>
      prev.includes(id)
        ? prev.filter((c) => c !== id)
        : prev.length < MAX_INTERESTS
          ? [...prev, id]
          : prev,
    );

  const save = async () => {
    setIsSubmitting(true);
    try {
      if (cityId) useSessionStore.getState().setSignedIn(await meApi.update({ cityId }));
      if (selected.length > 0) await meApi.setInterests({ categoryIds: selected });
      showToast('Account setup complete');
      finish();
    } catch (error) {
      showToast(messageForError(error), 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.badge}>
            <Sparkles size={16} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.badgeText}>Quick Setup</Text>
          </View>
          <Text style={styles.title}>Personalize Your Feed</Text>
          <Text style={styles.subtitle}>
            Pick your city and the industries you care about to see relevant local suppliers and
            buyer requirements. You can skip this.
          </Text>
        </View>

        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <MapPin size={18} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={styles.sectionTitle}>Select Your City</Text>
          </View>
          {states.isPending ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <View style={styles.chipGrid}>
              {(states.data ?? []).map((state) => {
                const isSelected = stateCode === state.code;
                return (
                  <TouchableOpacity
                    key={state.id}
                    style={[styles.cityChip, isSelected && styles.cityChipSelected]}
                    onPress={() => {
                      setStateCode(state.code);
                      setCityId(null);
                    }}
                    accessibilityRole="button"
                    testID="onboarding-state-chip"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={[styles.cityChipText, isSelected && styles.cityChipTextSelected]}>
                      {state.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
          {stateCode && (
            <View style={styles.chipGrid}>
              {cities.isPending && <ActivityIndicator color={colors.primary} />}
              {(cities.data ?? []).map((city) => {
                const isSelected = cityId === city.id;
                return (
                  <TouchableOpacity
                    key={city.id}
                    style={[styles.cityChip, isSelected && styles.cityChipSelected]}
                    onPress={() => setCityId(city.id)}
                    accessibilityRole="button"
                    testID="onboarding-city-chip"
                    accessibilityState={{ selected: isSelected }}
                  >
                    <Text style={[styles.cityChipText, isSelected && styles.cityChipTextSelected]}>
                      {city.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Industries of Interest</Text>
          <Text style={styles.sectionSubtitle}>
            Choose categories you want to source from or sell to:
          </Text>
          {categories.isPending && <ActivityIndicator color={colors.primary} />}
          <View style={styles.categoriesContainer}>
            {(categories.data?.data ?? []).map((cat) => {
              const isSelected = selected.includes(cat.id);
              return (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.categoryRow, isSelected && styles.categoryRowSelected]}
                  onPress={() => toggle(cat.id)}
                  accessibilityRole="checkbox"
                  testID="onboarding-category-row"
                  accessibilityState={{ checked: isSelected }}
                >
                  <Text
                    style={[styles.categoryRowText, isSelected && styles.categoryRowTextSelected]}
                  >
                    {cat.name}
                  </Text>
                  <View style={[styles.checkbox, isSelected && styles.checkboxSelected]}>
                    {isSelected && <Check size={14} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.continueButton, isSubmitting && styles.buttonDisabled]}
          testID="onboarding-start"
          onPress={() => void save()}
          disabled={isSubmitting}
          accessibilityRole="button"
        >
          {isSubmitting ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <View style={styles.buttonContent}>
              <Text style={styles.continueButtonText}>Start Exploring Supporters</Text>
              <ChevronRight size={18} color="#FFFFFF" style={{ marginLeft: 6 }} />
            </View>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          onPress={finish}
          disabled={isSubmitting}
          accessibilityRole="button"
          testID="onboarding-skip"
        >
          <Text style={styles.skipText}>Skip for now</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  skipText: {
    textAlign: 'center',
    marginTop: 12,
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
  },
  header: {
    marginBottom: spacing.xl,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primaryLight,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.full,
    marginBottom: spacing.sm,
  },
  badgeText: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: '700',
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body2,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  section: {
    marginBottom: spacing.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  sectionTitle: {
    ...typography.subtitle1,
    fontWeight: '700',
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.md,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  cityChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    borderRadius: borderRadius.full,
    backgroundColor: colors.gray100,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  cityChipSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  cityChipText: {
    ...typography.body2,
    color: colors.textSecondary,
    fontWeight: '600',
  },
  cityChipTextSelected: {
    color: colors.primary,
    fontWeight: '700',
  },
  customInput: {
    height: 48,
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.gray300,
    paddingHorizontal: spacing.md,
    fontSize: 14,
    color: colors.textPrimary,
  },
  categoriesContainer: {
    gap: spacing.sm,
  },
  categoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.gray50,
    borderRadius: borderRadius.md,
    borderWidth: 1,
    borderColor: colors.gray200,
  },
  categoryRowSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
  },
  categoryRowText: {
    ...typography.body2,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  categoryRowTextSelected: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.gray400,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  footer: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.gray200,
  },
  continueButton: {
    backgroundColor: colors.primary,
    height: 52,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
});
