import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Phone,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react-native';
import { ACCOUNT_LIMITS, OTP, OtpPurpose, RATE_LIMITS } from '@supporters/shared';
import { useScreenSecurity } from '../../../hooks/useScreenSecurity';
import { ApiErrorCode } from '../../../lib/api';
import { requestOtp, resetPassword } from '../../../lib/auth/app-auth';
import { showToast } from '../../../stores/toast-store';
import { colors } from '../../../styles/theme';
import {
  forgotPasswordFormSchema,
  formatIndianPhone,
  resetPasswordFormSchema,
  type ForgotPasswordFormValues,
  type ResetPasswordFormValues,
} from '../auth-forms';
import { PasswordResetSuccess } from './PasswordResetSuccess';

interface ForgotResetFlowProps {
  /** Initial verified phone/otp if entered via legacy route params. */
  initialPhone?: string;
  initialOtp?: string;
  onReturnToSignIn: () => void;
}

export function ForgotResetFlow({
  initialPhone,
  initialOtp,
  onReturnToSignIn,
}: ForgotResetFlowProps) {
  const [phone, setPhone] = useState(initialPhone ?? '');
  const [step, setStep] = useState<'phone' | 'reset' | 'done'>(initialPhone ? 'reset' : 'phone');
  const [resendIn, setResendIn] = useState<number>(RATE_LIMITS.otpSendCooldownSec);

  useEffect(() => {
    if (step !== 'reset' || resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [step, resendIn]);

  if (step === 'done') {
    return <PasswordResetSuccess onReturnToSignIn={onReturnToSignIn} />;
  }

  if (step === 'reset' && phone) {
    return (
      <ResetPasswordStep
        phone={phone}
        initialOtp={initialOtp ?? ''}
        resendIn={resendIn}
        onResent={(next) => setResendIn(next)}
        onRequestNewCode={() => setStep('phone')}
        onSuccess={() => setStep('done')}
      />
    );
  }

  return (
    <ForgotPhoneStep
      initialPhone={phone}
      onSent={(e164, resendAfter) => {
        setPhone(e164);
        setResendIn(resendAfter);
        setStep('reset');
      }}
    />
  );
}

function ForgotPhoneStep({
  initialPhone,
  onSent,
}: {
  initialPhone: string;
  onSent: (e164: string, resendAfter: number) => void;
}) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { phone: initialPhone },
  });

  const onSubmit = async ({ phone }: ForgotPasswordFormValues) => {
    Keyboard.dismiss();
    setErrorMessage(null);
    const result = await requestOtp(OtpPurpose.Reset, phone);
    if (!result.success) {
      setErrorMessage(result.error ?? 'Something went wrong. Try again.');
      return;
    }
    onSent(phone, result.resendAfter ?? RATE_LIMITS.otpSendCooldownSec);
  };

  return (
    <View style={styles.stepBody}>
      {errorMessage ? (
        <View style={styles.errorBanner}>
          <AlertCircle size={16} color={colors.danger} />
          <Text style={styles.errorBannerText}>{errorMessage}</Text>
        </View>
      ) : null}

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Mobile Number (+91)</Text>
        <Controller
          control={control}
          name="phone"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={[styles.inputWrapper, errors.phone ? styles.inputWrapperError : null]}>
              <Phone size={16} color={errors.phone ? colors.danger : '#667085'} />
              <TextInput
                style={styles.textInput}
                value={value}
                onChangeText={(text) => {
                  onChange(text);
                  if (errorMessage) setErrorMessage(null);
                }}
                onBlur={onBlur}
                placeholder="98765 43210"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                textContentType="telephoneNumber"
                autoComplete="tel-national"
                accessibilityLabel="Mobile number"
                editable={!isSubmitting}
              />
            </View>
          )}
        />
        {errors.phone ? <Text style={styles.fieldErrorText}>{errors.phone.message}</Text> : null}
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
        onPress={() => handleSubmit(onSubmit)()}
        disabled={isSubmitting}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Send Code"
      >
        {isSubmitting ? (
          <View style={styles.buttonRow}>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Sending Code...</Text>
          </View>
        ) : (
          <View style={styles.buttonRow}>
            <Text style={styles.primaryButtonText}>Send Code</Text>
            <ArrowRight size={16} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

function ResetPasswordStep({
  phone,
  initialOtp,
  resendIn,
  onResent,
  onRequestNewCode,
  onSuccess,
}: {
  phone: string;
  initialOtp: string;
  resendIn: number;
  onResent: (resendAfter: number) => void;
  onRequestNewCode: () => void;
  onSuccess: () => void;
}) {
  useScreenSecurity('reset-password-step');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCodeRejected, setIsCodeRejected] = useState(false);
  const [resending, setResending] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { otp: initialOtp, newPassword: '', confirmPassword: '' },
  });

  const onSubmit = async ({ otp, newPassword }: ResetPasswordFormValues) => {
    Keyboard.dismiss();
    setErrorMessage(null);
    setIsCodeRejected(false);

    const result = await resetPassword({ phone, otp, newPassword });
    if (result.success) {
      showToast('Password updated. Sign in with your new password.', 'success');
      onSuccess();
      return;
    }
    setIsCodeRejected(
      result.code === ApiErrorCode.OtpInvalid || result.code === ApiErrorCode.OtpAttemptsExceeded,
    );
    setErrorMessage(result.error ?? 'Something went wrong. Try again.');
  };

  const handleResend = async () => {
    setErrorMessage(null);
    setResending(true);
    const result = await requestOtp(OtpPurpose.Reset, phone);
    setResending(false);
    if (result.success) {
      onResent(result.resendAfter ?? RATE_LIMITS.otpSendCooldownSec);
      showToast('We sent a new code', 'info');
    } else {
      setErrorMessage(result.error ?? 'Could not resend code.');
    }
  };

  return (
    <View style={styles.stepBody}>
      <View style={styles.phoneNotice}>
        <Text style={styles.phoneNoticeText}>
          Code sent to <Text style={styles.phoneNoticeBold}>{formatIndianPhone(phone)}</Text>
        </Text>
        <TouchableOpacity onPress={onRequestNewCode} hitSlop={8}>
          <Text style={styles.linkText}>Change</Text>
        </TouchableOpacity>
      </View>

      {errorMessage ? (
        <View style={styles.errorStack}>
          <View style={styles.errorBanner}>
            <AlertCircle size={16} color={colors.danger} />
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
          {isCodeRejected ? (
            <TouchableOpacity onPress={onRequestNewCode}>
              <Text style={styles.linkText}>Request a new code</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <View style={styles.fieldGroup}>
        <View style={styles.labelRow}>
          <Text style={styles.fieldLabel}>Confirmation code</Text>
          <TouchableOpacity
            onPress={() => void handleResend()}
            disabled={resendIn > 0 || resending || isSubmitting}
            hitSlop={8}
            style={styles.resendBtn}
          >
            <RotateCcw size={12} color={resendIn > 0 ? '#9CA3AF' : colors.primary} />
            <Text style={[styles.linkText, resendIn > 0 && styles.linkMuted]}>
              {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend Code'}
            </Text>
          </TouchableOpacity>
        </View>
        <Controller
          control={control}
          name="otp"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={[styles.inputWrapper, errors.otp ? styles.inputWrapperError : null]}>
              <ShieldCheck size={16} color={errors.otp ? colors.danger : '#667085'} />
              <TextInput
                style={[styles.textInput, styles.otpInput]}
                value={value}
                onChangeText={(text) => onChange(text.replace(/\D/g, '').slice(0, OTP.digits))}
                onBlur={onBlur}
                placeholder="000000"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
                maxLength={OTP.digits}
                accessibilityLabel="Confirmation code"
                editable={!isSubmitting}
              />
            </View>
          )}
        />
        {errors.otp ? <Text style={styles.fieldErrorText}>{errors.otp.message}</Text> : null}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>New password</Text>
        <Controller
          control={control}
          name="newPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <View
              style={[styles.inputWrapper, errors.newPassword ? styles.inputWrapperError : null]}
            >
              <Lock size={16} color={errors.newPassword ? colors.danger : '#667085'} />
              <TextInput
                style={styles.textInput}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder={`At least ${ACCOUNT_LIMITS.password.min} characters`}
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showPassword}
                textContentType="newPassword"
                autoComplete="new-password"
                autoCapitalize="none"
                accessibilityLabel="New password"
                editable={!isSubmitting}
              />
              <TouchableOpacity
                onPress={() => setShowPassword((v) => !v)}
                hitSlop={8}
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeOff size={18} color="#667085" />
                ) : (
                  <Eye size={18} color="#667085" />
                )}
              </TouchableOpacity>
            </View>
          )}
        />
        {errors.newPassword ? (
          <Text style={styles.fieldErrorText}>{errors.newPassword.message}</Text>
        ) : null}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Confirm new password</Text>
        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <View
              style={[
                styles.inputWrapper,
                errors.confirmPassword ? styles.inputWrapperError : null,
              ]}
            >
              <Lock size={16} color={errors.confirmPassword ? colors.danger : '#667085'} />
              <TextInput
                style={styles.textInput}
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                placeholder="Repeat new password"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showConfirm}
                textContentType="newPassword"
                autoComplete="new-password"
                autoCapitalize="none"
                accessibilityLabel="Confirm new password"
                editable={!isSubmitting}
              />
              <TouchableOpacity
                onPress={() => setShowConfirm((v) => !v)}
                hitSlop={8}
                accessibilityLabel={showConfirm ? 'Hide password' : 'Show password'}
              >
                {showConfirm ? (
                  <EyeOff size={18} color="#667085" />
                ) : (
                  <Eye size={18} color="#667085" />
                )}
              </TouchableOpacity>
            </View>
          )}
        />
        {errors.confirmPassword ? (
          <Text style={styles.fieldErrorText}>{errors.confirmPassword.message}</Text>
        ) : null}
      </View>

      <TouchableOpacity
        style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
        onPress={() => handleSubmit(onSubmit)()}
        disabled={isSubmitting}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel="Save Password"
      >
        {isSubmitting ? (
          <View style={styles.buttonRow}>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Saving...</Text>
          </View>
        ) : (
          <View style={styles.buttonRow}>
            <Text style={styles.primaryButtonText}>Save Password</Text>
            <ArrowRight size={16} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  stepBody: {
    gap: 12,
  },
  fieldGroup: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    height: 46,
    gap: 8,
  },
  inputWrapperError: {
    borderColor: colors.danger,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: colors.textPrimary,
    paddingVertical: 0,
  },
  otpInput: {
    textAlign: 'center',
    fontWeight: '800',
    fontSize: 16,
    letterSpacing: 4,
  },
  fieldErrorText: {
    fontSize: 11,
    color: colors.danger,
    fontWeight: '500',
  },
  phoneNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  phoneNoticeText: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  phoneNoticeBold: {
    fontWeight: '700',
    color: colors.textPrimary,
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  linkText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  linkMuted: {
    color: '#9CA3AF',
  },
  errorStack: {
    gap: 6,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8,
  },
  errorBannerText: {
    fontSize: 12,
    color: colors.danger,
    fontWeight: '600',
    flex: 1,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: {
    opacity: 0.65,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
