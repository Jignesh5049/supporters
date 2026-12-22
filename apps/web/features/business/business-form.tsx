'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  type CategoryTree,
  type CreateBusinessInput,
  type Media,
  type MyBusiness,
  type State,
  type UpdateBusinessInput,
  BUSINESS_LIMITS,
  BusinessType,
  citiesResponseSchema,
} from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { Checkbox } from '@supporters/ui-web/components/checkbox';
import { Input } from '@supporters/ui-web/components/input';
import { Label } from '@supporters/ui-web/components/label';
import { NativeSelect, NativeSelectOption } from '@supporters/ui-web/components/native-select';
import { Textarea } from '@supporters/ui-web/components/textarea';
import { useMutation, useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { type ReactNode, useState } from 'react';
import { Controller, type Resolver, useForm, useWatch } from 'react-hook-form';
import { FormError } from '@/features/auth/form-field';
import { notify } from '@/lib/notify';
import { api } from '@/lib/api/client';
import { errorMessage, formFieldErrors } from '@/lib/api/errors';
import { BUSINESS_TYPE_LABELS } from '@/lib/catalog/format';
import { createBusiness, updateBusiness } from './business-api';
import {
  type BusinessFormValues,
  EMPTY_BUSINESS_FORM,
  createBusinessFormSchema,
  updateBusinessFormSchema,
} from './business-form-values';
import { Field, FormSection } from './field';
import { FORM_PARSE_OPTIONS, firstError } from './form-errors';
import { ImageUploader } from './image-uploader';
import { BUSINESS_STEPS, type BusinessStepId, stepForBusinessField } from './business-steps';
import { useHydrated } from './use-hydrated';

type Mode = 'create' | 'update';
type Body = CreateBusinessInput | UpdateBusinessInput;

interface BusinessFormProps {
  mode: Mode;
  categories: CategoryTree[];
  states: State[];
  initialValues?: BusinessFormValues;
  initialLogo?: Media | null;
  initialCover?: Media | null;
  onCreated?: (business: MyBusiness) => void;
  onCancel?: () => void;
  /** Renders each section as a separate wizard step (used in BusinessOnboardingModal). */
  stepped?: boolean;
}

const SOCIAL_FIELDS = [
  ['instagram', 'Instagram'],
  ['facebook', 'Facebook'],
  ['linkedin', 'LinkedIn'],
  ['youtube', 'YouTube'],
  ['x', 'X'],
] as const;

function firstInvalidFieldPath(tree: Record<string, unknown>, prefix = ''): string | null {
  for (const [key, value] of Object.entries(tree)) {
    if (!value || typeof value !== 'object') continue;
    const path = prefix ? `${prefix}.${key}` : key;
    if ('message' in value || 'type' in value) return path;
    const nested = firstInvalidFieldPath(value as Record<string, unknown>, path);
    if (nested) return nested;
  }
  return null;
}

function BusinessStepSection({
  stepped,
  isActive,
  title,
  children,
}: {
  stepped: boolean;
  isActive: boolean;
  title: string;
  children: ReactNode;
}) {
  if (!stepped) {
    return <FormSection title={title}>{children}</FormSection>;
  }
  return <div className={isActive ? 'space-y-4' : 'hidden'}>{children}</div>;
}

/** Create (onboarding) and edit (Business Hub) for the owner's business page. */
export function BusinessForm({
  mode,
  categories,
  states,
  initialValues = EMPTY_BUSINESS_FORM,
  initialLogo = null,
  initialCover = null,
  onCreated,
  onCancel,
  stepped = false,
}: BusinessFormProps) {
  const router = useRouter();
  const isHydrated = useHydrated();
  const [step, setStep] = useState<BusinessStepId>(1);
  const [formError, setFormError] = useState<string | null>(null);
  const [logo, setLogo] = useState<Media[]>(initialLogo ? [initialLogo] : []);
  const [cover, setCover] = useState<Media[]>(initialCover ? [initialCover] : []);

  const schema = mode === 'create' ? createBusinessFormSchema : updateBusinessFormSchema;
  const form = useForm<BusinessFormValues, unknown, Body>({
    mode: 'onTouched',
    resolver: zodResolver(schema, FORM_PARSE_OPTIONS) as unknown as Resolver<
      BusinessFormValues,
      unknown,
      Body
    >,
    defaultValues: initialValues,
  });
  const { register, handleSubmit, setValue, setError, trigger, control, formState } = form;
  const errors = formState.errors;

  const categoryId = useWatch({ control, name: 'categoryId' });
  const stateCode = useWatch({ control, name: 'stateCode' });
  const subcategories = categories.find((category) => category.id === categoryId)?.subcategories;

  const cities = useQuery({
    queryKey: ['places', 'cities', stateCode],
    queryFn: async () =>
      citiesResponseSchema.parse(
        await api.request(`/v1/places/cities?state=${encodeURIComponent(stateCode)}`),
      ).data,
    enabled: stateCode !== '',
    staleTime: 60 * 60 * 1000,
  });

  const save = useMutation({
    mutationFn: (body: Body) =>
      mode === 'create' ? createBusiness(body as CreateBusinessInput) : updateBusiness(body),
    onSuccess: (business) => {
      if (mode === 'create') {
        notify('Your business page is live. Add your first product.', 'success');
        if (onCreated) {
          onCreated(business);
        } else {
          router.push('/business/products');
        }
      } else {
        notify('Business details saved.', 'success');
        form.reset({ ...form.getValues() });
      }
      router.refresh();
      return business;
    },
    onError: (error) => {
      const fields = formFieldErrors(error);
      for (const field of fields) {
        setError(field.name as keyof BusinessFormValues, { message: field.message });
      }
      if (stepped && fields[0]) {
        setStep(stepForBusinessField(fields[0].name));
      }
      setFormError(errorMessage(error));
    },
  });

  function setImage(field: 'logoMediaId' | 'coverMediaId', images: Media[]) {
    (field === 'logoMediaId' ? setLogo : setCover)(images);
    setValue(field, images[0]?.id ?? null, { shouldDirty: true });
  }

  async function validateStep(stepId: BusinessStepId): Promise<boolean> {
    const def = BUSINESS_STEPS.find((item) => item.id === stepId);
    if (!def) return true;
    return trigger(def.fields as unknown as Parameters<typeof trigger>[0]);
  }

  async function handleNext() {
    if (!(await validateStep(step))) return;
    setFormError(null);
    setStep((current) => Math.min(4, current + 1) as BusinessStepId);
  }

  async function handleStepJump(target: BusinessStepId) {
    if (target === step) return;
    setFormError(null);
    if (target < step) {
      setStep(target);
      return;
    }
    for (let current = step; current < target; current = (current + 1) as BusinessStepId) {
      if (!(await validateStep(current))) {
        setStep(current);
        return;
      }
    }
    setStep(target);
  }

  const submitForm = handleSubmit(
    (body) => {
      setFormError(null);
      save.mutate(body);
    },
    (invalidErrors) => {
      if (!stepped) return;
      const path = firstInvalidFieldPath(invalidErrors as Record<string, unknown>);
      if (path) setStep(stepForBusinessField(path));
    },
  );

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (stepped && step < 4) {
      event.preventDefault();
      void handleNext();
      return;
    }
    void submitForm(event);
  };

  const text = (name: keyof BusinessFormValues | `socials.${string}`) =>
    firstError(
      name
        .split('.')
        .reduce<unknown>(
          (tree, key) => (tree as Record<string, unknown> | undefined)?.[key],
          errors,
        ),
    );

  return (
    <form onSubmit={onSubmit} noValidate className={stepped ? 'space-y-3.5' : 'space-y-6'}>
      {stepped && (
        <div className="space-y-2 border-b border-border pb-3">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {BUSINESS_STEPS.map((s) => {
              const isCurrent = s.id === step;
              const isDone = s.id < step;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void handleStepJump(s.id)}
                  className={`rounded-xl border px-2.5 py-1.5 text-left text-xs transition-colors ${
                    isCurrent
                      ? 'border-primary bg-primary-soft font-semibold text-primary'
                      : isDone
                        ? 'border-primary/30 bg-primary-soft/40 font-medium text-foreground hover:bg-primary-soft/60'
                        : 'border-border bg-card text-muted-foreground hover:bg-muted/40'
                  }`}
                >
                  <span className="block truncate">
                    {s.id}. {s.title}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
            {BUSINESS_STEPS.map((s) => (
              <span
                key={s.id}
                className={`h-1 rounded-full transition-colors ${
                  s.id <= step ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>
        </div>
      )}

      <BusinessStepSection stepped={stepped} isActive={step === 1} title="Basics">
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${stepped ? 'gap-3' : 'gap-4'}`}>
          <Field label="Business name" error={text('name')} className="space-y-1.5 sm:col-span-2">
            {(control) => (
              <Input
                {...control}
                {...register('name')}
                placeholder="e.g. Greenfield Organics Pvt Ltd"
                maxLength={BUSINESS_LIMITS.name.max}
              />
            )}
          </Field>
          <Field label="Business type" error={text('type')}>
            {(control) => (
              <NativeSelect {...control} {...register('type')}>
                <NativeSelectOption value="">Choose a type</NativeSelectOption>
                {Object.values(BusinessType).map((type) => (
                  <NativeSelectOption key={type} value={type}>
                    {BUSINESS_TYPE_LABELS[type]}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field label="Category" error={text('categoryId')}>
            {(control) => (
              <NativeSelect
                {...control}
                {...register('categoryId', {
                  onChange: () => setValue('subcategoryId', ''),
                })}
              >
                <NativeSelectOption value="">Choose a category</NativeSelectOption>
                {categories.map((category) => (
                  <NativeSelectOption key={category.id} value={category.id}>
                    {category.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </Field>
          {subcategories && subcategories.length > 0 && (
            <Field label="Subcategory (optional)" error={text('subcategoryId')}>
              {(control) => (
                <NativeSelect {...control} {...register('subcategoryId')}>
                  <NativeSelectOption value="">None</NativeSelectOption>
                  {subcategories.map((sub) => (
                    <NativeSelectOption key={sub.id} value={sub.id}>
                      {sub.name}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              )}
            </Field>
          )}
          <Field label="State" error={text('stateCode')}>
            {(control) => (
              <NativeSelect
                {...control}
                {...register('stateCode', { onChange: () => setValue('cityId', '') })}
              >
                <NativeSelectOption value="">Choose a state</NativeSelectOption>
                {states.map((state) => (
                  <NativeSelectOption key={state.id} value={state.code}>
                    {state.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            label="City"
            error={
              text('cityId') ?? (cities.isError ? 'Could not load cities. Try again.' : undefined)
            }
          >
            {(control) => (
              <NativeSelect
                {...control}
                {...register('cityId')}
                disabled={!stateCode || cities.isPending}
              >
                <NativeSelectOption value="">
                  {stateCode
                    ? cities.isPending
                      ? 'Loading cities…'
                      : 'Choose a city'
                    : 'Choose a state first'}
                </NativeSelectOption>
                {cities.data?.map((city) => (
                  <NativeSelectOption key={city.id} value={city.id}>
                    {city.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            )}
          </Field>
          <Field
            label="About (optional)"
            error={text('about')}
            className="space-y-1.5 sm:col-span-2"
          >
            {(control) => (
              <Textarea
                {...control}
                {...register('about')}
                rows={stepped ? 2 : 4}
                placeholder="Tell buyers what you make, supply, or specialise in"
                maxLength={BUSINESS_LIMITS.about.max}
              />
            )}
          </Field>
          <Field label="Established year (optional)" error={text('establishedYear')}>
            {(control) => (
              <Input
                {...control}
                {...register('establishedYear')}
                inputMode="numeric"
                placeholder="e.g. 2016"
              />
            )}
          </Field>
          <Field
            label="Tags (optional)"
            hint={`Comma-separated, up to ${BUSINESS_LIMITS.tagsMax}`}
            error={text('tags')}
          >
            {(control) => (
              <Input
                {...control}
                {...register('tags')}
                placeholder="e.g. organic oils, bulk supply, pan-India"
              />
            )}
          </Field>
        </div>
      </BusinessStepSection>

      <BusinessStepSection stepped={stepped} isActive={step === 2} title="Logo and cover">
        <div className="flex flex-wrap gap-8">
          <ImageUploader
            label="Logo"
            purpose="avatar"
            max={1}
            value={logo}
            onChange={(images) => setImage('logoMediaId', images)}
            error={text('logoMediaId')}
          />
          <ImageUploader
            label="Cover image"
            purpose="cover"
            max={1}
            aspect="wide"
            value={cover}
            onChange={(images) => setImage('coverMediaId', images)}
            error={text('coverMediaId')}
          />
        </div>
      </BusinessStepSection>

      <BusinessStepSection stepped={stepped} isActive={step === 3} title="Contact and address">
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${stepped ? 'gap-3' : 'gap-4'}`}>
          <Field label="Contact person (optional)" error={text('contactPerson')}>
            {(control) => (
              <Input
                {...control}
                {...register('contactPerson')}
                autoComplete="name"
                placeholder="e.g. Suresh Mehta"
              />
            )}
          </Field>
          <Field label="Contact phone (optional)" error={text('contactPhone')}>
            {(control) => (
              <Input
                {...control}
                {...register('contactPhone')}
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="98250 14890"
              />
            )}
          </Field>
          <Field label="Contact email (optional)" error={text('contactEmail')}>
            {(control) => (
              <Input
                {...control}
                {...register('contactEmail')}
                type="email"
                autoComplete="email"
                placeholder="sales@yourbusiness.in"
              />
            )}
          </Field>
          <Field label="Website (optional)" error={text('website')}>
            {(control) => (
              <Input {...control} {...register('website')} type="url" placeholder="https://" />
            )}
          </Field>
          <div className="flex items-start gap-2 sm:col-span-2">
            <Controller
              control={control}
              name="isContactPublic"
              render={({ field }) => (
                <Checkbox
                  id="isContactPublic"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                  onBlur={field.onBlur}
                />
              )}
            />
            <Label htmlFor="isContactPublic" className="font-normal">
              Show the phone and email on my public page
            </Label>
          </div>
          <Field
            label="Address (optional)"
            error={text('address')}
            className="space-y-1.5 sm:col-span-2"
          >
            {(control) => (
              <Input
                {...control}
                {...register('address')}
                autoComplete="street-address"
                placeholder="Plot 42, GIDC Industrial Estate"
              />
            )}
          </Field>
          <div
            className={stepped ? 'grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-3' : 'contents'}
          >
            <Field label="PIN code (optional)" error={text('pincode')}>
              {(control) => (
                <Input
                  {...control}
                  {...register('pincode')}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="e.g. 395003"
                />
              )}
            </Field>
            <Field label="Map link (optional)" error={text('mapUrl')}>
              {(control) => (
                <Input {...control} {...register('mapUrl')} type="url" placeholder="https://" />
              )}
            </Field>
            <Field label="GSTIN (optional)" error={text('gstin')}>
              {(control) => (
                <Input
                  {...control}
                  {...register('gstin')}
                  autoCapitalize="characters"
                  placeholder="e.g. 24AAACG1234F1Z5"
                />
              )}
            </Field>
          </div>
        </div>
      </BusinessStepSection>

      <BusinessStepSection stepped={stepped} isActive={step === 4} title="Social links (optional)">
        <div className={`grid grid-cols-1 sm:grid-cols-2 ${stepped ? 'gap-3' : 'gap-4'}`}>
          {SOCIAL_FIELDS.map(([key, label]) => (
            <Field key={key} label={label} error={text(`socials.${key}`)}>
              {(control) => (
                <Input
                  {...control}
                  {...register(`socials.${key}`)}
                  type="url"
                  placeholder="https://"
                />
              )}
            </Field>
          ))}
        </div>
      </BusinessStepSection>

      {stepped ? (
        <div className="space-y-2 border-t border-border pt-3">
          <FormError message={formError} />
          <div className="flex items-center justify-between gap-2.5">
            {step === 1 ? (
              onCancel ? (
                <Button
                  type="button"
                  variant="ghost"
                  className="rounded-full px-5"
                  onClick={onCancel}
                  disabled={save.isPending}
                >
                  Cancel
                </Button>
              ) : (
                <span />
              )
            ) : (
              <Button
                type="button"
                variant="outline"
                className="rounded-full px-5"
                onClick={() => {
                  setFormError(null);
                  setStep((current) => Math.max(1, current - 1) as BusinessStepId);
                }}
                disabled={save.isPending}
              >
                <ArrowLeft />
                Back
              </Button>
            )}
            {step < 4 ? (
              <Button
                type="button"
                className="rounded-full px-6 shadow-xs"
                onClick={() => void handleNext()}
                disabled={!isHydrated}
              >
                Continue
                <ArrowRight />
              </Button>
            ) : (
              <Button
                type="submit"
                className="rounded-full px-6 shadow-xs"
                disabled={!isHydrated || save.isPending}
              >
                {save.isPending ? 'Saving…' : 'Create business page'}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end">
          <FormError message={formError} />
          {onCancel && (
            <Button
              type="button"
              variant="ghost"
              className="rounded-full px-5"
              onClick={onCancel}
              disabled={save.isPending}
            >
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            className="rounded-full px-6 shadow-xs"
            disabled={!isHydrated || save.isPending}
          >
            {save.isPending
              ? 'Saving…'
              : mode === 'create'
                ? 'Create business page'
                : 'Save changes'}
          </Button>
        </div>
      )}
    </form>
  );
}
