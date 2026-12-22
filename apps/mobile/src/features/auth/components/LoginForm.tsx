import React, { useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, User } from 'lucide-react-native';
import type { Me } from '@supporters/shared';
import { signIn } from '../../../lib/auth/app-auth';
import { showToast } from '../../../stores/toast-store';
import { colors } from '../../../styles/theme';
import { loginFormSchema, type LoginFormValues } from '../auth-forms';

interface LoginFormProps {
  /** When provided, caller handles navigation/modal dismissal after login. */
  onSuccess?: (user: Me) => void;
  onForgotPassword: () => void;
}

export function LoginForm({ onSuccess, onForgotPassword }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      identifier: '',
      password: '',
    },
    mode: 'onBlur',
  });

  const onSubmit = async (data: LoginFormValues) => {
    Keyboard.dismiss();
    setErrorMessage(null);

    try {
      const cleanIdentifier = data.identifier.trim();
      const result = onSuccess
        ? await signIn(
            { identifier: cleanIdentifier, password: data.password },
            { skipNavigation: true },
          )
        : await signIn({ identifier: cleanIdentifier, password: data.password });

      if (!result.success) {
        setErrorMessage(result.error || 'Authentication failed. Please verify credentials.');
      } else {
        showToast('Signed in to Supporters', 'success');
        if (onSuccess && result.user) {
          onSuccess(result.user);
        }
      }
    } catch {
      setErrorMessage('A network error occurred. Please try again.');
    }
  };

  return (
    <View>
      {errorMessage ? (
        <View style={styles.errorBanner}>
          <AlertCircle size={16} color={colors.danger} />
          <Text style={styles.errorBannerText}>{errorMessage}</Text>
        </View>
      ) : null}

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Mobile Number or Email</Text>
        <Controller
          control={control}
          name="identifier"
          render={({ field: { onChange, onBlur, value } }) => (
            <View
              style={[styles.inputWrapper, errors.identifier ? styles.inputWrapperError : null]}
            >
              <User
                size={16}
                color={errors.identifier ? colors.danger : colors.textSecondary}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.textInput}
                value={value}
                onChangeText={(val) => {
                  onChange(val);
                  if (errorMessage) setErrorMessage(null);
                }}
                onBlur={onBlur}
                placeholder="98765 43210 or name@business.com"
                placeholderTextColor={colors.textMuted}
                keyboardType="email-address"
                textContentType="username"
                autoComplete="username"
                testID="login-identifier-input"
                accessibilityLabel="Mobile number or email"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!isSubmitting}
              />
            </View>
          )}
        />
        {errors.identifier ? (
          <Text style={styles.fieldErrorText} accessibilityRole="alert">
            {errors.identifier.message}
          </Text>
        ) : null}
      </View>

      <View style={styles.fieldGroup}>
        <View style={styles.passwordLabelRow}>
          <Text style={styles.fieldLabel}>Password</Text>
          <TouchableOpacity
            onPress={onForgotPassword}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.forgotPasswordText}>Forgot Password?</Text>
          </TouchableOpacity>
        </View>

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={[styles.inputWrapper, errors.password ? styles.inputWrapperError : null]}>
              <Lock
                size={16}
                color={errors.password ? colors.danger : colors.textSecondary}
                style={styles.inputIcon}
              />
              <TextInput
                style={styles.textInput}
                value={value}
                onChangeText={(val) => {
                  onChange(val);
                  if (errorMessage) setErrorMessage(null);
                }}
                onBlur={onBlur}
                placeholder="Enter your password"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                textContentType="password"
                autoComplete="current-password"
                testID="login-password-input"
                accessibilityLabel="Password"
                autoCapitalize="none"
                editable={!isSubmitting}
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIconBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff size={18} color={colors.textSecondary} />
                ) : (
                  <Eye size={18} color={colors.textSecondary} />
                )}
              </TouchableOpacity>
            </View>
          )}
        />
        {errors.password ? (
          <Text style={styles.fieldErrorText} accessibilityRole="alert">
            {errors.password.message}
          </Text>
        ) : null}
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
        onPress={() => handleSubmit(onSubmit)()}
        disabled={isSubmitting}
        activeOpacity={0.85}
        accessibilityRole="button"
        testID="login-submit"
        accessibilityLabel="Sign in"
      >
        {isSubmitting ? (
          <View style={styles.buttonContentRow}>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Signing In...</Text>
          </View>
        ) : (
          <View style={styles.buttonContentRow}>
            <Text style={styles.primaryButtonText}>Sign In</Text>
            <ArrowRight size={16} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.danger,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
    gap: 8,
  },
  errorBannerText: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '600',
    flex: 1,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textPrimary,
    marginBottom: 8,
  },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  forgotPasswordText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primary,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 48,
  },
  inputWrapperError: {
    borderColor: colors.danger,
  },
  inputIcon: {
    marginRight: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  eyeIconBtn: {
    padding: 4,
  },
  fieldErrorText: {
    fontSize: 11,
    color: colors.danger,
    marginTop: 4,
    fontWeight: '500',
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textWhite,
  },
});
