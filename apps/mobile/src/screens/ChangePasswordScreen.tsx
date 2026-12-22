import React, { useState } from 'react';
import { ActivityIndicator, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { passwordSchema } from '@supporters/shared';
import {
  AccountScreenFrame,
  accountStyles,
  goBackOrSettings,
} from '../features/account/components/AccountScreenFrame';
import { passwordErrorMessage, useChangePassword } from '../features/account/me-hooks';
import { showToast } from '../stores/toast-store';
import { colors } from '../styles/theme';

export function ChangePasswordScreen() {
  const change = useChangePassword();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [problem, setProblem] = useState<string | null>(null);

  const submit = () => {
    const parsed = passwordSchema.safeParse(next);
    if (!parsed.success) {
      setProblem(parsed.error.issues[0]?.message ?? 'Choose a stronger password.');
      return;
    }
    if (next !== confirm) {
      setProblem('The new passwords do not match.');
      return;
    }
    setProblem(null);
    change.mutate(
      { currentPassword: current, newPassword: next },
      {
        onSuccess: () => {
          showToast('Password changed. Other devices were signed out.');
          goBackOrSettings();
        },
        onError: (error) => setProblem(passwordErrorMessage(error)),
      },
    );
  };

  const field = (
    value: string,
    onChange: (text: string) => void,
    label: string,
    type: 'password' | 'newPassword',
  ) => (
    <TextInput
      style={accountStyles.input}
      value={value}
      onChangeText={onChange}
      placeholder={label}
      placeholderTextColor={colors.textMuted}
      secureTextEntry
      autoCapitalize="none"
      autoCorrect={false}
      textContentType={type}
      accessibilityLabel={label}
    />
  );

  return (
    <AccountScreenFrame title="Change password">
      <View style={accountStyles.card}>
        {field(current, setCurrent, 'Current password', 'password')}
        {field(next, setNext, 'New password', 'newPassword')}
        {field(confirm, setConfirm, 'Confirm new password', 'newPassword')}
        {problem && <Text style={accountStyles.error}>{problem}</Text>}
      </View>
      <Text style={accountStyles.body}>
        Changing your password signs you out on every other device.
      </Text>
      <TouchableOpacity
        style={[
          accountStyles.primaryBtn,
          (change.isPending || !current || !next) && accountStyles.disabled,
        ]}
        disabled={change.isPending || !current || !next}
        onPress={submit}
        accessibilityRole="button"
      >
        {change.isPending ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={accountStyles.btnText}>Change password</Text>
        )}
      </TouchableOpacity>
    </AccountScreenFrame>
  );
}
