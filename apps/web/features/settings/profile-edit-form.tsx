'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  type Me,
  type State,
  type UpdateMeInput,
  citiesResponseSchema,
  dateOfBirthSchema,
  meSchema,
  personNameSchema,
} from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { Input } from '@supporters/ui-web/components/input';
import { Label } from '@supporters/ui-web/components/label';
import { NativeSelect, NativeSelectOption } from '@supporters/ui-web/components/native-select';
import { toast } from '@supporters/ui-web/components/sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { FormError } from '@/features/auth/form-field';
import { api } from '@/lib/api/client';
import { errorMessage, formFieldErrors } from '@/lib/api/errors';

const profileEditSchema = z.object({
  name: personNameSchema,
  dateOfBirth: z
    .string()
    .trim()
    .refine(
      (value) => value === '' || dateOfBirthSchema.safeParse(value).success,
      'You must be between 18 and 120 years old',
    ),
  stateCode: z.string(),
  cityId: z.string(),
});

type ProfileEditValues = z.infer<typeof profileEditSchema>;

interface ProfileEditFormProps {
  me: Me;
  states: State[];
  onSaved?: (updated: Me) => void;
  onCancel?: () => void;
}

export function ProfileEditForm({ me, states, onSaved, onCancel }: ProfileEditFormProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [clearCity, setClearCity] = useState(false);

  const form = useForm<ProfileEditValues>({
    mode: 'onTouched',
    resolver: zodResolver(profileEditSchema),
    defaultValues: {
      name: me.name,
      dateOfBirth: me.dateOfBirth ?? '',
      stateCode: '',
      cityId: '',
    },
  });

  const { register, handleSubmit, setValue, setError, control, formState } = form;
  const stateCode = useWatch({ control, name: 'stateCode' });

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
    mutationFn: async (values: ProfileEditValues) => {
      const body: UpdateMeInput = {
        name: values.name,
      };
      const nextDob = values.dateOfBirth === '' ? null : values.dateOfBirth;
      if (nextDob !== (me.dateOfBirth ?? null)) {
        body.dateOfBirth = nextDob;
      }
      if (clearCity && me.cityId) {
        body.cityId = null;
      } else if (values.cityId) {
        body.cityId = values.cityId;
      }
      const raw = await api.request('/v1/me', { method: 'PATCH', body });
      return meSchema.parse(raw);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(['me'], updated);
      queryClient.invalidateQueries({ queryKey: ['me'] });
      toast.success('Profile details updated.');
      router.refresh();
      onSaved?.(updated);
    },
    onError: (error) => {
      for (const field of formFieldErrors(error)) {
        if (field.name === 'name' || field.name === 'dateOfBirth' || field.name === 'cityId') {
          setError(field.name, { message: field.message });
        }
      }
      setFormError(errorMessage(error));
    },
  });

  const onSubmit = handleSubmit((values) => {
    setFormError(null);
    save.mutate(values);
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="profile-edit-name">Full name</Label>
          <Input
            id="profile-edit-name"
            placeholder="e.g. Ramesh Patel"
            aria-invalid={Boolean(formState.errors.name)}
            {...register('name')}
          />
          {formState.errors.name?.message && (
            <p className="text-caption text-destructive">{formState.errors.name.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-edit-dob">Date of birth</Label>
          <Input
            id="profile-edit-dob"
            type="date"
            max={new Date().toISOString().slice(0, 10)}
            placeholder="YYYY-MM-DD"
            aria-invalid={Boolean(formState.errors.dateOfBirth)}
            {...register('dateOfBirth')}
          />
          {formState.errors.dateOfBirth?.message && (
            <p className="text-caption text-destructive">{formState.errors.dateOfBirth.message}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="profile-edit-phone">Mobile number</Label>
          <Input id="profile-edit-phone" value={me.phone} disabled />
        </div>

        {states.length > 0 && (
          <>
            <div className="space-y-1.5">
              <Label htmlFor="profile-edit-state">State (change city)</Label>
              <NativeSelect
                id="profile-edit-state"
                {...register('stateCode', {
                  onChange: () => {
                    setValue('cityId', '');
                    setClearCity(false);
                  },
                })}
              >
                <NativeSelectOption value="">Keep current city</NativeSelectOption>
                {states.map((state) => (
                  <NativeSelectOption key={state.code} value={state.code}>
                    {state.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-edit-city">City</Label>
              <NativeSelect
                id="profile-edit-city"
                disabled={stateCode === '' || cities.isPending}
                {...register('cityId')}
              >
                <NativeSelectOption value="">
                  {stateCode === ''
                    ? me.cityId
                      ? 'Current city saved'
                      : 'Select state first'
                    : cities.isPending
                      ? 'Loading cities...'
                      : 'Choose city'}
                </NativeSelectOption>
                {(cities.data ?? []).map((city) => (
                  <NativeSelectOption key={city.id} value={city.id}>
                    {city.name}
                  </NativeSelectOption>
                ))}
              </NativeSelect>
              {me.cityId && stateCode === '' && (
                <button
                  type="button"
                  onClick={() => setClearCity((prev) => !prev)}
                  className="text-caption font-medium text-primary hover:underline"
                >
                  {clearCity ? 'Will clear saved city (undo)' : 'Clear saved city'}
                </button>
              )}
            </div>
          </>
        )}
      </div>

      <FormError message={formError} />

      <div className="flex flex-wrap justify-end gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={save.isPending}>
            Cancel
          </Button>
        )}
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? 'Saving...' : 'Save changes'}
        </Button>
      </div>
    </form>
  );
}
