import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Switch,
  TouchableOpacity,
  View,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ArrowLeft, ArrowRight, Camera, CheckCircle2, Upload } from 'lucide-react-native';
import { BUSINESS_LIMITS, BusinessType, type MyBusiness } from '@supporters/shared';
import { Button } from '@supporters/ui-native/components/button';
import { Icon } from '@supporters/ui-native/components/icon';
import { Input } from '@supporters/ui-native/components/input';
import { Text } from '@supporters/ui-native/components/text';
import { Textarea } from '@supporters/ui-native/components/textarea';
import { ApiError, messageForError, uploadsApi } from '../../../lib/api';
import { showToast } from '../../../stores/toast-store';
import { useCategoriesQuery } from '../../categories/hooks';
import { FormField } from '../../hub/components/FormField';
import { OptionPicker } from '../../hub/components/OptionPicker';
import { pickCroppedImage } from '../../hub/image-picker';
import { useCities, useStates } from '../../places/hooks';
import {
  buildCreateBusinessInput,
  emptyBusinessForm,
  validateBusinessStep,
  type BusinessFormValues,
} from '../business-form';
import { BUSINESS_STEPS, stepForBusinessField, type BusinessStepId } from '../business-steps';
import { useCreateBusinessMutation } from '../hooks';
import { businessTypeLabel } from '../labels';

const TYPE_OPTIONS = Object.values(BusinessType).map((type) => ({
  id: type,
  label: businessTypeLabel(type),
}));

interface BusinessOnboardingWizardProps {
  onCancel?: () => void;
  onCreated?: (business: MyBusiness) => void;
  onDone?: () => void;
  onCreationPendingChange?: (keepMounted: boolean) => void;
}

export function BusinessOnboardingWizard({
  onCancel,
  onCreated,
  onDone,
  onCreationPendingChange,
}: BusinessOnboardingWizardProps) {
  const createBusiness = useCreateBusinessMutation();
  const categories = useCategoriesQuery();
  const states = useStates();

  const [step, setStep] = useState<BusinessStepId>(1);
  const [values, setValues] = useState<BusinessFormValues>(emptyBusinessForm);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [createdBusiness, setCreatedBusiness] = useState<MyBusiness | null>(null);
  const [logoUri, setLogoUri] = useState<string | undefined>(undefined);
  const [coverUri, setCoverUri] = useState<string | undefined>(undefined);
  const [uploading, setUploading] = useState({ logo: false, cover: false });

  const cities = useCities(values.stateCode || null);
  const categoryList = categories.data?.data ?? [];
  const categoryOptions = categoryList.map(({ id, name }) => ({ id, label: name }));
  const selectedCategory = categoryList.find((c) => c.id === values.categoryId);
  const subcategoryOptions = (selectedCategory?.subcategories ?? []).map(({ id, name }) => ({
    id,
    label: name,
  }));

  const change = (patch: Partial<BusinessFormValues>) => {
    setFormError(null);
    const patchKeys = Object.keys(patch);
    setFieldErrors((prev) => {
      if (patchKeys.length === 0) return prev;
      const next = { ...prev };
      for (const k of patchKeys) delete next[k];
      return next;
    });
    setValues((current) => ({ ...current, ...patch }));
  };

  const pickImage = async (kind: 'logo' | 'cover') => {
    const picked = await pickCroppedImage(kind === 'logo' ? [1, 1] : [16, 9]);
    if (!picked.ok) {
      showToast('Allow photo access in Settings to choose a picture.', 'error');
      return;
    }
    const image = picked.media[0];
    if (!image) return;
    setUploading((current) => ({ ...current, [kind]: true }));
    try {
      const upload = await uploadsApi.uploadFile(
        image.uri,
        image.contentType,
        kind === 'logo' ? 'avatar' : 'cover',
      );
      if (kind === 'logo') {
        setLogoUri(image.uri);
        change({ logoMediaId: upload.id });
      } else {
        setCoverUri(image.uri);
        change({ coverMediaId: upload.id });
      }
    } catch (uploadError) {
      showToast(messageForError(uploadError), 'error');
    } finally {
      setUploading((current) => ({ ...current, [kind]: false }));
    }
  };

  const goToStep = (target: BusinessStepId) => {
    if (target <= step) {
      setFormError(null);
      setStep(target);
      return;
    }
    for (let s = step; s < target; s += 1) {
      const check = validateBusinessStep(s as BusinessStepId, values);
      if (!check.ok) {
        setFormError(check.message);
        setFieldErrors(check.fieldErrors ?? {});
        setStep(s as BusinessStepId);
        return;
      }
    }
    setFormError(null);
    setFieldErrors({});
    setStep(target);
  };

  const handleSubmit = () => {
    setFormError(null);
    setFieldErrors({});
    const built = buildCreateBusinessInput(values);
    if (!built.ok) {
      setFormError(built.message);
      const errs = built.fieldErrors ?? {};
      setFieldErrors(errs);
      const firstField = Object.keys(errs)[0];
      if (firstField) setStep(stepForBusinessField(firstField));
      return;
    }

    onCreationPendingChange?.(true);
    createBusiness.mutate(built.input, {
      onSuccess: (created) => {
        showToast('Your business page is live', 'success');
        onCreated?.(created);
        setCreatedBusiness(created);
      },
      onError: (err) => {
        onCreationPendingChange?.(false);
        if (err instanceof ApiError && err.fieldErrors.length > 0) {
          const next: Record<string, string> = {};
          for (const fe of err.fieldErrors) {
            const key = fe.path.startsWith('socials.') ? fe.path.slice('socials.'.length) : fe.path;
            if (!next[key]) next[key] = fe.message;
          }
          setFieldErrors(next);
          setFormError(err.fieldErrors[0]?.message ?? messageForError(err));
          setStep(stepForBusinessField(err.fieldErrors[0]?.path ?? 'name'));
        } else {
          setFormError(messageForError(err));
        }
      },
    });
  };

  if (createdBusiness) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-6">
        <View className="bg-success/15 h-16 w-16 items-center justify-center rounded-full">
          <Icon as={CheckCircle2} size={36} className="text-success" />
        </View>
        <Text className="text-center text-xl font-bold">{createdBusiness.name} is live</Text>
        <Text variant="muted" className="text-center text-sm">
          Your business page is ready. Start adding products or services, or keep browsing.
        </Text>
        <View className="mt-2 w-full max-w-sm gap-2">
          <Button
            onPress={() => {
              router.replace('/hub/products');
            }}
          >
            <Text>Add first product</Text>
          </Button>
          <Button
            variant="outline"
            onPress={() => {
              router.replace('/hub');
            }}
          >
            <Text>Business Hub</Text>
          </Button>
          <Button
            variant="ghost"
            onPress={() => {
              if (onDone) onDone();
              else router.replace('/');
            }}
          >
            <Text>Done</Text>
          </Button>
        </View>
      </View>
    );
  }

  const currentStepDef = BUSINESS_STEPS.find((s) => s.id === step) ?? BUSINESS_STEPS[0];
  const isBusy = createBusiness.isPending || uploading.logo || uploading.cover;

  return (
    <KeyboardAvoidingView className="bg-background flex-1" behavior="padding">
      {/* Step progress header */}
      <View className="border-border bg-card gap-2 border-b px-4 py-3">
        <View className="flex-row items-center justify-between">
          <Text className="text-xs font-bold">
            Step {step} of {BUSINESS_STEPS.length} · {currentStepDef.title}
          </Text>
          <Text variant="muted" className="text-xs">
            {currentStepDef.optional ? 'Optional' : 'Required'}
          </Text>
        </View>
        <View className="flex-row gap-1.5">
          {BUSINESS_STEPS.map((def) => (
            <Pressable
              key={def.id}
              onPress={() => goToStep(def.id)}
              accessibilityRole="tab"
              accessibilityState={{ selected: def.id === step }}
              accessibilityLabel={`Step ${def.id}: ${def.title}`}
              className="flex-1 gap-1 py-1"
            >
              <View
                className={
                  def.id <= step ? 'bg-primary h-1.5 rounded-full' : 'bg-muted h-1.5 rounded-full'
                }
              />
              <Text
                numberOfLines={1}
                className={
                  def.id === step
                    ? 'text-primary text-[10px] font-bold'
                    : 'text-muted-foreground text-[10px]'
                }
              >
                {def.id}. {def.title}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {formError ? (
        <View className="bg-destructive/10 border-destructive/30 mx-4 mt-3 rounded-xl border px-3 py-2">
          <Text className="text-destructive text-xs font-medium" role="alert">
            {formError}
          </Text>
        </View>
      ) : null}

      <ScrollView
        className="flex-1"
        contentContainerClassName="gap-4 p-4 pb-8"
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 ? (
          <>
            <FormField label="Business Name *" error={fieldErrors.name}>
              <Input
                value={values.name}
                onChangeText={(name) => change({ name })}
                maxLength={BUSINESS_LIMITS.name.max}
                placeholder="e.g. Shree Electronics & Systems"
              />
            </FormField>

            <FormField label="Business Type *" error={fieldErrors.type}>
              <OptionPicker
                title="Business type"
                placeholder="Choose a type"
                options={TYPE_OPTIONS}
                value={values.type || null}
                onChange={(type) => change({ type: type as BusinessFormValues['type'] })}
              />
            </FormField>

            <FormField label="Primary Category *" error={fieldErrors.categoryId}>
              <OptionPicker
                title="Category"
                placeholder="Choose a category"
                options={categoryOptions}
                value={values.categoryId || null}
                onChange={(categoryId) => change({ categoryId, subcategoryId: '' })}
                isLoading={categories.isPending}
                searchable
              />
            </FormField>

            {subcategoryOptions.length > 0 ? (
              <FormField label="Subcategory (optional)" error={fieldErrors.subcategoryId}>
                <OptionPicker
                  title="Subcategory"
                  placeholder="Choose a subcategory"
                  options={[{ id: '', label: 'None' }, ...subcategoryOptions]}
                  value={values.subcategoryId || ''}
                  onChange={(subcategoryId) => change({ subcategoryId })}
                  searchable
                />
              </FormField>
            ) : null}

            <FormField label="State *" error={fieldErrors.stateCode}>
              <OptionPicker
                title="State"
                placeholder="Choose a state"
                options={(states.data ?? []).map((s) => ({ id: s.code, label: s.name }))}
                value={values.stateCode || null}
                onChange={(stateCode) => change({ stateCode, cityId: '' })}
                isLoading={states.isPending}
                searchable
              />
            </FormField>

            <FormField label="City *" error={fieldErrors.cityId}>
              <OptionPicker
                title="City"
                placeholder={values.stateCode ? 'Choose a city' : 'Choose a state first'}
                options={(cities.data ?? []).map((c) => ({ id: c.id, label: c.name }))}
                value={values.cityId || null}
                onChange={(cityId) => change({ cityId })}
                isLoading={cities.isPending && Boolean(values.stateCode)}
                disabled={!values.stateCode}
                searchable
              />
            </FormField>

            <FormField label="About / Overview" error={fieldErrors.about}>
              <Textarea
                value={values.about}
                onChangeText={(about) => change({ about })}
                maxLength={BUSINESS_LIMITS.about.max}
                numberOfLines={4}
                placeholder="Describe your manufacturing capacity, products, and commercial specialties..."
              />
            </FormField>

            <FormField label="Established Year" error={fieldErrors.establishedYear}>
              <Input
                value={values.establishedYear}
                onChangeText={(establishedYear) =>
                  change({ establishedYear: establishedYear.replace(/\D/g, '').slice(0, 4) })
                }
                placeholder="e.g. 2012"
                keyboardType="numeric"
                maxLength={4}
              />
            </FormField>

            <FormField
              label="Tags"
              hint={`Comma-separated, up to ${BUSINESS_LIMITS.tagsMax} tags.`}
              error={fieldErrors.tags}
            >
              <Input
                value={values.tags}
                onChangeText={(tags) => change({ tags })}
                placeholder="e.g. wholesale, cotton, OEM"
              />
            </FormField>
          </>
        ) : null}

        {step === 2 ? (
          <View className="border-border bg-card gap-4 rounded-xl border p-4">
            <Text variant="muted" className="text-xs">
              Add a cover photo and logo to stand out in search results, or skip and add later.
            </Text>
            <View className="bg-muted h-36 overflow-hidden rounded-lg">
              {coverUri ? (
                <Image
                  source={{ uri: coverUri }}
                  style={{ width: '100%', height: '100%' }}
                  contentFit="cover"
                  accessibilityLabel="Cover photo"
                />
              ) : null}
              {uploading.cover ? (
                <View className="bg-background/70 absolute inset-0 items-center justify-center">
                  <ActivityIndicator />
                </View>
              ) : null}
              <TouchableOpacity
                onPress={() => void pickImage('cover')}
                disabled={uploading.cover}
                activeOpacity={0.8}
                accessibilityLabel="Upload cover photo"
                className="absolute bottom-2 right-2 flex-row items-center gap-1 rounded-md bg-black/65 px-2.5 py-1.5"
              >
                <Camera size={13} color="#FFFFFF" />
                <Text className="text-xs font-semibold text-white">
                  {coverUri ? 'Change Cover' : 'Add Cover Photo'}
                </Text>
              </TouchableOpacity>
            </View>

            <View className="flex-row items-center gap-3">
              <View className="bg-muted size-16 overflow-hidden rounded-xl">
                {logoUri ? (
                  <Image
                    source={{ uri: logoUri }}
                    style={{ width: '100%', height: '100%' }}
                    contentFit="cover"
                    accessibilityLabel="Logo"
                  />
                ) : null}
                {uploading.logo ? (
                  <View className="bg-background/70 absolute inset-0 items-center justify-center">
                    <ActivityIndicator />
                  </View>
                ) : null}
              </View>
              <Button
                variant="outline"
                size="sm"
                disabled={uploading.logo}
                onPress={() => void pickImage('logo')}
                accessibilityLabel="Upload logo"
              >
                <Icon as={Upload} size={13} />
                <Text>{logoUri ? 'Change Logo' : 'Upload Logo'}</Text>
              </Button>
            </View>
          </View>
        ) : null}

        {step === 3 ? (
          <>
            <FormField label="Contact Person" error={fieldErrors.contactPerson}>
              <Input
                value={values.contactPerson}
                onChangeText={(contactPerson) => change({ contactPerson })}
                placeholder="e.g. Aarav Mehta"
              />
            </FormField>

            <FormField
              label="Contact Phone"
              hint="A 10-digit Indian number. +91 is added for you."
              error={fieldErrors.contactPhone}
            >
              <Input
                value={values.contactPhone}
                onChangeText={(contactPhone) => change({ contactPhone })}
                placeholder="98765 43210"
                keyboardType="phone-pad"
                maxLength={16}
              />
            </FormField>

            <FormField label="Official Email Address" error={fieldErrors.contactEmail}>
              <Input
                value={values.contactEmail}
                onChangeText={(contactEmail) => change({ contactEmail })}
                placeholder="sales@shreeelectronics.in"
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </FormField>

            <FormField label="Website URL" error={fieldErrors.website}>
              <Input
                value={values.website}
                onChangeText={(website) => change({ website })}
                placeholder="https://shreeelectronics.in"
                keyboardType="url"
                autoCapitalize="none"
              />
            </FormField>

            <View className="border-border bg-card flex-row items-center justify-between gap-3 rounded-xl border p-3">
              <View className="flex-1">
                <Text className="text-sm font-medium">Show phone and email on my page</Text>
                <Text variant="muted" className="text-xs">
                  Buyers see your contact details on your public page.
                </Text>
              </View>
              <Switch
                value={values.isContactPublic}
                onValueChange={(isContactPublic) => change({ isContactPublic })}
                accessibilityLabel="Show phone and email on my page"
              />
            </View>

            <FormField label="Street / Factory Address" error={fieldErrors.address}>
              <Input
                value={values.address}
                onChangeText={(address) => change({ address })}
                maxLength={BUSINESS_LIMITS.address.max}
                placeholder="e.g. Plot 42, Phase II, GIDC Industrial Estate"
              />
            </FormField>

            <FormField label="PIN Code" error={fieldErrors.pincode}>
              <Input
                value={values.pincode}
                onChangeText={(pincode) =>
                  change({ pincode: pincode.replace(/\D/g, '').slice(0, 6) })
                }
                placeholder="382330"
                keyboardType="numeric"
                maxLength={6}
              />
            </FormField>

            <FormField label="Google Maps Location URL" error={fieldErrors.mapUrl}>
              <Input
                value={values.mapUrl}
                onChangeText={(mapUrl) => change({ mapUrl })}
                placeholder="https://maps.google.com/?q=..."
                keyboardType="url"
                autoCapitalize="none"
              />
            </FormField>

            <FormField label="GSTIN (optional)" error={fieldErrors.gstin}>
              <Input
                value={values.gstin}
                onChangeText={(gstin) => change({ gstin: gstin.toUpperCase() })}
                placeholder="e.g. 27AAPFU0939F1ZV"
                autoCapitalize="characters"
                maxLength={15}
              />
            </FormField>
          </>
        ) : null}

        {step === 4 ? (
          <>
            <FormField label="Instagram" error={fieldErrors.instagram}>
              <Input
                value={values.instagram}
                onChangeText={(instagram) => change({ instagram })}
                placeholder="https://instagram.com/shree_electronics"
                keyboardType="url"
                autoCapitalize="none"
              />
            </FormField>
            <FormField label="Facebook" error={fieldErrors.facebook}>
              <Input
                value={values.facebook}
                onChangeText={(facebook) => change({ facebook })}
                placeholder="https://facebook.com/shreeelectronics"
                keyboardType="url"
                autoCapitalize="none"
              />
            </FormField>
            <FormField label="LinkedIn" error={fieldErrors.linkedin}>
              <Input
                value={values.linkedin}
                onChangeText={(linkedin) => change({ linkedin })}
                placeholder="https://linkedin.com/company/shreeelectronics"
                keyboardType="url"
                autoCapitalize="none"
              />
            </FormField>
            <FormField label="YouTube" error={fieldErrors.youtube}>
              <Input
                value={values.youtube}
                onChangeText={(youtube) => change({ youtube })}
                placeholder="https://youtube.com/@shreeelectronics"
                keyboardType="url"
                autoCapitalize="none"
              />
            </FormField>
            <FormField label="X (Twitter)" error={fieldErrors.x}>
              <Input
                value={values.x}
                onChangeText={(x) => change({ x })}
                placeholder="https://x.com/shreeelectronics"
                keyboardType="url"
                autoCapitalize="none"
              />
            </FormField>
          </>
        ) : null}
      </ScrollView>

      {/* Footer navigation */}
      <View className="border-border bg-card flex-row items-center gap-2.5 border-t px-4 py-3">
        {step === 1 ? (
          onCancel ? (
            <Button variant="outline" onPress={onCancel} disabled={isBusy}>
              <Text>Cancel</Text>
            </Button>
          ) : null
        ) : (
          <Button
            variant="outline"
            onPress={() => goToStep((step - 1) as BusinessStepId)}
            disabled={isBusy}
          >
            <Icon as={ArrowLeft} size={16} />
            <Text>Back</Text>
          </Button>
        )}

        {step < 4 ? (
          <Button
            className="flex-1"
            onPress={() => goToStep((step + 1) as BusinessStepId)}
            disabled={isBusy}
          >
            <Text>Continue</Text>
            <Icon as={ArrowRight} size={16} className="text-primary-foreground" />
          </Button>
        ) : (
          <Button className="flex-1" onPress={handleSubmit} disabled={isBusy}>
            <Text>{createBusiness.isPending ? 'Creating...' : 'Create business page'}</Text>
          </Button>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}
