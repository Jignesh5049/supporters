import React from 'react';
import { View } from 'react-native';
import { Input } from '@supporters/ui-native/components/input';
import { FormField } from './FormField';
import type { EditTabProps } from './EditBusinessBasicTab';

export function EditBusinessSocialTab({ values, onChange, errors = {} }: EditTabProps) {
  return (
    <View className="gap-4 p-4">
      <FormField label="Instagram Profile Link" error={errors.instagram}>
        <Input
          value={values.instagram}
          onChangeText={(instagram) => onChange({ instagram })}
          placeholder="https://instagram.com/shree_electronics"
          keyboardType="url"
          autoCapitalize="none"
        />
      </FormField>

      <FormField label="Company Website URL" error={errors.website}>
        <Input
          value={values.website}
          onChangeText={(website) => onChange({ website })}
          placeholder="https://shreeelectronics.in"
          keyboardType="url"
          autoCapitalize="none"
        />
      </FormField>

      <FormField label="Facebook Page Link" error={errors.facebook}>
        <Input
          value={values.facebook}
          onChangeText={(facebook) => onChange({ facebook })}
          placeholder="https://facebook.com/shreeelectronics"
          keyboardType="url"
          autoCapitalize="none"
        />
      </FormField>

      <FormField label="LinkedIn Company Page" error={errors.linkedin}>
        <Input
          value={values.linkedin}
          onChangeText={(linkedin) => onChange({ linkedin })}
          placeholder="https://linkedin.com/company/shreeelectronics"
          keyboardType="url"
          autoCapitalize="none"
        />
      </FormField>

      <FormField label="YouTube Channel / Demo Reel" error={errors.youtube}>
        <Input
          value={values.youtube}
          onChangeText={(youtube) => onChange({ youtube })}
          placeholder="https://youtube.com/@shreeelectronics"
          keyboardType="url"
          autoCapitalize="none"
        />
      </FormField>

      <FormField label="X (Twitter) Profile" error={errors.x}>
        <Input
          value={values.x}
          onChangeText={(x) => onChange({ x })}
          placeholder="https://x.com/shreeelectronics"
          keyboardType="url"
          autoCapitalize="none"
        />
      </FormField>
    </View>
  );
}
