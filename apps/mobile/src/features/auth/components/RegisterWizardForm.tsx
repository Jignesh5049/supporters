import React, { useEffect, useRef, useState } from 'react';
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
import { router } from 'expo-router';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  Eye,
  EyeOff,
  Gift,
  Lock,
  Phone,
  RotateCcw,
  ShieldCheck,
  User,
} from 'lucide-react-native';
import { ACCOUNT_LIMITS, OTP, OtpPurpose, RATE_LIMITS, type Me } from '@supporters/shared';
import { useScreenSecurity } from '../../../hooks/useScreenSecurity';
import { ApiErrorCode } from '../../../lib/api';
import { requestOtp, signUp, verifyOtp } from '../../../lib/auth/app-auth';
import { toE164Phone } from '../../../services/authService';
import { showToast } from '../../../stores/toast-store';
import { colors } from '../../../styles/theme';
import {
  formatDobInput,
  formatIndianPhone,
  otpFormSchema,
  registerStep1Schema,
  registerStep2Schema,
  registerStep3Schema,
  type OtpFormValues,
  type RegisterStep1Values,
  type RegisterStep2Values,
  type RegisterStep3Values,
} from '../auth-forms';

interface RegisterWizardFormProps {
  /** When provided, caller handles post-signup navigation/welcome view. */
  onSuccess?: (user: Me) => void;
  initialReferralCode?: string;
  onLegalLinkClick?: () => void;
  onSwitchToLogin?: () => void;
}

interface WizardDraft {
  name: string;
  phone: string;
  phoneDisplay: string;
  otp: string;
  password: string;
  confirmPassword: string;
  dateOfBirth: string;
  referralCode: string;
}

const STEP_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Verify Phone',
  2: 'Set Password',
  3: 'Profile Details',
};

export function RegisterWizardForm({
  onSuccess,
  initialReferralCode,
  onLegalLinkClick,
  onSwitchToLogin,
}: RegisterWizardFormProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [otpSent, setOtpSent] = useState(false);
  const [focusPhone, setFocusPhone] = useState(false);
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [resendIn, setResendIn] = useState<number>(RATE_LIMITS.otpSendCooldownSec);
  const [draft, setDraft] = useState<WizardDraft>(() => ({
    name: '',
    phone: '',
    phoneDisplay: '',
    otp: '',
    password: '',
    confirmPassword: '',
    dateOfBirth: '',
    referralCode: (initialReferralCode ?? '').slice(0, 16),
  }));

  useEffect(() => {
    if (!otpSent || resendIn <= 0) return;
    const timer = setTimeout(() => setResendIn((seconds) => seconds - 1), 1000);
    return () => clearTimeout(timer);
  }, [otpSent, resendIn]);

  return (
    <View style={styles.container}>
      <View style={styles.progressWrap}>
        <View style={styles.progressHeader}>
          <Text style={styles.progressStep}>Step {step} of 3</Text>
          <Text style={styles.progressLabel}>{STEP_LABELS[step]}</Text>
        </View>
        <View style={styles.progressBarRow}>
          {([1, 2, 3] as const).map((n) => (
            <View
              key={n}
              style={[
                styles.progressSegment,
                n <= step ? styles.progressSegmentActive : styles.progressSegmentIdle,
              ]}
            />
          ))}
        </View>
      </View>

      {step === 1 && !otpSent ? (
        <Step1ContactForm
          initialName={draft.name}
          initialPhone={draft.phoneDisplay}
          focusPhone={focusPhone}
          verifiedPhone={verifiedPhone}
          onComplete={({ name, phone, phoneDisplay, resendAfter, alreadyVerified }) => {
            setFocusPhone(false);
            if (alreadyVerified) {
              setDraft((prev) => ({ ...prev, name, phone, phoneDisplay }));
              setStep(2);
              return;
            }
            setVerifiedPhone(null);
            setDraft((prev) => ({ ...prev, name, phone, phoneDisplay, otp: '' }));
            setResendIn(resendAfter);
            setOtpSent(true);
          }}
        />
      ) : null}

      {step === 1 && otpSent ? (
        <Step1OtpForm
          phone={draft.phone}
          resendIn={resendIn}
          onResent={(resendAfter) => setResendIn(resendAfter)}
          onChangeNumber={() => {
            setVerifiedPhone(null);
            setOtpSent(false);
            setFocusPhone(true);
          }}
          onVerified={(otp) => {
            setVerifiedPhone(draft.phone);
            setDraft((prev) => ({ ...prev, otp }));
            setStep(2);
          }}
        />
      ) : null}

      {step === 2 ? (
        <Step2PasswordForm
          initialPassword={draft.password}
          initialConfirmPassword={draft.confirmPassword}
          onBack={({ password, confirmPassword }) => {
            setDraft((prev) => ({ ...prev, password, confirmPassword }));
            setOtpSent(false);
            setFocusPhone(false);
            setStep(1);
          }}
          onComplete={({ password, confirmPassword }) => {
            setDraft((prev) => ({ ...prev, password, confirmPassword }));
            setStep(3);
          }}
        />
      ) : null}

      {step === 3 ? (
        <Step3DetailsForm
          draft={draft}
          onBack={({ dateOfBirth, referralCode }) => {
            setDraft((prev) => ({ ...prev, dateOfBirth, referralCode }));
            setStep(2);
          }}
          onLegalLinkClick={onLegalLinkClick}
          onRestartOtp={() => {
            setVerifiedPhone(null);
            setOtpSent(false);
            setFocusPhone(true);
            setStep(1);
          }}
          onFixPassword={() => setStep(2)}
          onSwitchToLogin={onSwitchToLogin}
          onSuccess={onSuccess}
        />
      ) : null}
    </View>
  );
}

function Step1ContactForm({
  initialName,
  initialPhone,
  focusPhone,
  verifiedPhone,
  onComplete,
}: {
  initialName: string;
  initialPhone: string;
  focusPhone: boolean;
  verifiedPhone: string | null;
  onComplete: (result: {
    name: string;
    phone: string;
    phoneDisplay: string;
    resendAfter: number;
    alreadyVerified: boolean;
  }) => void;
}) {
  const phoneInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const {
    control,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterStep1Values>({
    mode: 'onTouched',
    resolver: zodResolver(registerStep1Schema),
    defaultValues: { name: initialName, phone: initialPhone },
  });

  const phoneValue = watch('phone');
  const isSameVerifiedPhone =
    verifiedPhone !== null && toE164Phone(phoneValue ?? '') === verifiedPhone;

  useEffect(() => {
    if (focusPhone) {
      phoneInputRef.current?.focus();
    }
  }, [focusPhone]);

  const onSubmit = async ({ name, phone }: RegisterStep1Values) => {
    Keyboard.dismiss();
    setErrorMessage(null);
    if (verifiedPhone !== null && phone === verifiedPhone) {
      onComplete({
        name,
        phone,
        phoneDisplay: phoneValue,
        resendAfter: RATE_LIMITS.otpSendCooldownSec,
        alreadyVerified: true,
      });
      return;
    }
    const result = await requestOtp(OtpPurpose.Signup, phone);
    if (!result.success) {
      setErrorMessage(result.error ?? 'Could not send verification code.');
      return;
    }
    onComplete({
      name,
      phone,
      phoneDisplay: phoneValue,
      resendAfter: result.resendAfter ?? RATE_LIMITS.otpSendCooldownSec,
      alreadyVerified: false,
    });
  };

  return (
    <View style={styles.stepBody}>
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Full name</Text>
        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={[styles.inputWrapper, errors.name ? styles.inputWrapperError : null]}>
              <User size={16} color={errors.name ? colors.danger : '#667085'} />
              <TextInput
                style={styles.textInput}
                value={value}
                onChangeText={(text) => {
                  onChange(text);
                  if (errorMessage) setErrorMessage(null);
                }}
                onBlur={onBlur}
                placeholder="e.g. Ramesh Patel"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="words"
                testID="signup-name-input"
                accessibilityLabel="Full name"
                editable={!isSubmitting}
              />
            </View>
          )}
        />
        {errors.name ? <Text style={styles.fieldErrorText}>{errors.name.message}</Text> : null}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Mobile number (+91)</Text>
        <Controller
          control={control}
          name="phone"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={[styles.inputWrapper, errors.phone ? styles.inputWrapperError : null]}>
              <Phone size={16} color={errors.phone ? colors.danger : '#667085'} />
              <TextInput
                ref={phoneInputRef}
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
                testID="signup-phone-input"
                accessibilityLabel="Mobile number"
                autoCorrect={false}
                editable={!isSubmitting}
              />
            </View>
          )}
        />
        {errors.phone ? <Text style={styles.fieldErrorText}>{errors.phone.message}</Text> : null}
      </View>

      {errorMessage ? (
        <View style={styles.errorBanner}>
          <AlertCircle size={16} color={colors.danger} />
          <Text style={styles.errorBannerText}>{errorMessage}</Text>
        </View>
      ) : null}

      <TouchableOpacity
        style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
        onPress={() => handleSubmit(onSubmit)()}
        disabled={isSubmitting}
        activeOpacity={0.85}
        accessibilityRole="button"
        testID="signup-send-code"
        accessibilityLabel={isSameVerifiedPhone ? 'Continue' : 'Send Verification Code'}
      >
        {isSubmitting ? (
          <View style={styles.buttonRow}>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Sending code...</Text>
          </View>
        ) : (
          <View style={styles.buttonRow}>
            <Text style={styles.primaryButtonText}>
              {isSameVerifiedPhone ? 'Continue' : 'Send Verification Code'}
            </Text>
            <ArrowRight size={16} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

function Step1OtpForm({
  phone,
  resendIn,
  onResent,
  onChangeNumber,
  onVerified,
}: {
  phone: string;
  resendIn: number;
  onResent: (resendAfter: number) => void;
  onChangeNumber: () => void;
  onVerified: (otp: string) => void;
}) {
  useScreenSecurity('register-otp-step');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<OtpFormValues>({
    mode: 'onTouched',
    resolver: zodResolver(otpFormSchema),
    defaultValues: { otp: '' },
  });

  const onSubmit = async ({ otp }: OtpFormValues) => {
    Keyboard.dismiss();
    setErrorMessage(null);
    const result = await verifyOtp(OtpPurpose.Signup, phone, otp);
    if (!result.success) {
      setErrorMessage(result.error ?? 'Could not verify code.');
      return;
    }
    onVerified(otp);
  };

  const handleResend = async () => {
    setErrorMessage(null);
    setResending(true);
    const result = await requestOtp(OtpPurpose.Signup, phone);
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
        <TouchableOpacity onPress={onChangeNumber} hitSlop={8}>
          <Text style={styles.linkText}>Change</Text>
        </TouchableOpacity>
      </View>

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
                onChangeText={(text) => {
                  onChange(text.replace(/\D/g, '').slice(0, OTP.digits));
                  if (errorMessage) setErrorMessage(null);
                }}
                onBlur={onBlur}
                placeholder="000000"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete={Platform.OS === 'android' ? 'sms-otp' : 'one-time-code'}
                maxLength={OTP.digits}
                autoFocus
                testID="signup-otp-input"
                accessibilityLabel="Confirmation code"
                editable={!isSubmitting}
              />
            </View>
          )}
        />
        {errors.otp ? <Text style={styles.fieldErrorText}>{errors.otp.message}</Text> : null}
      </View>

      {errorMessage ? (
        <View style={styles.errorBanner}>
          <AlertCircle size={16} color={colors.danger} />
          <Text style={styles.errorBannerText}>{errorMessage}</Text>
        </View>
      ) : null}

      <TouchableOpacity
        style={[styles.primaryButton, isSubmitting && styles.buttonDisabled]}
        onPress={() => handleSubmit(onSubmit)()}
        disabled={isSubmitting}
        activeOpacity={0.85}
        accessibilityRole="button"
        testID="signup-verify-otp"
        accessibilityLabel="Verify and Continue"
      >
        {isSubmitting ? (
          <View style={styles.buttonRow}>
            <ActivityIndicator size="small" color="#FFFFFF" />
            <Text style={styles.primaryButtonText}>Verifying...</Text>
          </View>
        ) : (
          <View style={styles.buttonRow}>
            <Text style={styles.primaryButtonText}>Verify & Continue</Text>
            <ArrowRight size={16} color="#FFFFFF" />
          </View>
        )}
      </TouchableOpacity>
    </View>
  );
}

function Step2PasswordForm({
  initialPassword,
  initialConfirmPassword,
  onBack,
  onComplete,
}: {
  initialPassword: string;
  initialConfirmPassword: string;
  onBack: (values: { password: string; confirmPassword: string }) => void;
  onComplete: (values: { password: string; confirmPassword: string }) => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    control,
    getValues,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterStep2Values>({
    mode: 'onTouched',
    resolver: zodResolver(registerStep2Schema),
    defaultValues: { password: initialPassword, confirmPassword: initialConfirmPassword },
  });

  return (
    <View style={styles.stepBody}>
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Password</Text>
        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <View style={[styles.inputWrapper, errors.password ? styles.inputWrapperError : null]}>
              <Lock size={16} color={errors.password ? colors.danger : '#667085'} />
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
                testID="signup-password-input"
                accessibilityLabel="Password"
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
        {errors.password ? (
          <Text style={styles.fieldErrorText}>{errors.password.message}</Text>
        ) : null}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Confirm password</Text>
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
                placeholder="Repeat password"
                placeholderTextColor="#9CA3AF"
                secureTextEntry={!showConfirm}
                textContentType="newPassword"
                autoComplete="new-password"
                autoCapitalize="none"
                testID="signup-confirm-password-input"
                accessibilityLabel="Confirm password"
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

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() =>
            onBack({
              password: getValues('password'),
              confirmPassword: getValues('confirmPassword'),
            })
          }
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={16} color={colors.textPrimary} />
          <Text style={styles.secondaryButtonText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.primaryButton, styles.flexButton]}
          onPress={() =>
            handleSubmit(({ password, confirmPassword }) =>
              onComplete({ password, confirmPassword }),
            )()
          }
          activeOpacity={0.85}
          accessibilityRole="button"
          testID="signup-password-continue"
          accessibilityLabel="Continue"
        >
          <View style={styles.buttonRow}>
            <Text style={styles.primaryButtonText}>Continue</Text>
            <ArrowRight size={16} color="#FFFFFF" />
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function Step3DetailsForm({
  draft,
  onBack,
  onLegalLinkClick,
  onRestartOtp,
  onFixPassword,
  onSwitchToLogin,
  onSuccess,
}: {
  draft: WizardDraft;
  onBack: (values: { dateOfBirth: string; referralCode: string }) => void;
  onLegalLinkClick?: () => void;
  onRestartOtp: () => void;
  onFixPassword: () => void;
  onSwitchToLogin?: () => void;
  onSuccess?: (user: Me) => void;
}) {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | undefined>(undefined);

  const {
    control,
    getValues,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterStep3Values>({
    mode: 'onTouched',
    resolver: zodResolver(registerStep3Schema),
    defaultValues: { dateOfBirth: draft.dateOfBirth, referralCode: draft.referralCode },
  });

  const onSubmit = async ({ dateOfBirth, referralCode }: RegisterStep3Values) => {
    Keyboard.dismiss();
    setErrorMessage(null);
    setErrorCode(undefined);

    const result = await signUp(
      {
        name: draft.name,
        phone: draft.phone,
        otp: draft.otp,
        password: draft.password,
        dateOfBirth,
        ...(referralCode ? { referralCode } : {}),
      },
      onSuccess ? { skipNavigation: true } : undefined,
    );

    if (!result.success) {
      setErrorCode(result.code);
      setErrorMessage(result.error ?? 'Could not create account.');
      return;
    }

    showToast('Account created', 'success');
    if (onSuccess && result.user) {
      onSuccess(result.user);
    }
  };

  const openLegal = (path: '/terms' | '/privacy') => {
    onLegalLinkClick?.();
    router.push(path);
  };

  return (
    <View style={styles.stepBody}>
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Date of birth (DD/MM/YYYY)</Text>
        <Controller
          control={control}
          name="dateOfBirth"
          render={({ field: { onChange, onBlur, value } }) => (
            <View
              style={[styles.inputWrapper, errors.dateOfBirth ? styles.inputWrapperError : null]}
            >
              <Calendar size={16} color={errors.dateOfBirth ? colors.danger : '#667085'} />
              <TextInput
                style={styles.textInput}
                value={value}
                onChangeText={(text) => {
                  onChange(formatDobInput(text));
                  if (errorMessage) setErrorMessage(null);
                }}
                onBlur={onBlur}
                placeholder="DD/MM/YYYY (e.g. 15/06/1995)"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                maxLength={10}
                testID="signup-dob-input"
                accessibilityLabel="Date of birth"
                editable={!isSubmitting}
              />
            </View>
          )}
        />
        <Text style={styles.hintText}>Must be 18 or older to create an account.</Text>
        {errors.dateOfBirth ? (
          <Text style={styles.fieldErrorText}>{errors.dateOfBirth.message}</Text>
        ) : null}
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>Referral code (optional)</Text>
        <Controller
          control={control}
          name="referralCode"
          render={({ field: { onChange, onBlur, value } }) => (
            <View
              style={[styles.inputWrapper, errors.referralCode ? styles.inputWrapperError : null]}
            >
              <Gift size={16} color={errors.referralCode ? colors.danger : '#667085'} />
              <TextInput
                style={styles.textInput}
                value={value ?? ''}
                onChangeText={(text) => {
                  onChange(text);
                  if (errorMessage) setErrorMessage(null);
                }}
                onBlur={onBlur}
                placeholder="From a friend's invite"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={16}
                accessibilityLabel="Referral code"
                editable={!isSubmitting}
              />
            </View>
          )}
        />
        {errors.referralCode ? (
          <Text style={styles.fieldErrorText}>Enter the 8-character code, or leave it empty</Text>
        ) : null}
      </View>

      <Text style={styles.legalNotice}>
        By continuing you agree to our{' '}
        <Text style={styles.legalLink} onPress={() => openLegal('/terms')}>
          Terms
        </Text>{' '}
        and{' '}
        <Text style={styles.legalLink} onPress={() => openLegal('/privacy')}>
          Privacy Policy
        </Text>
        .
      </Text>

      {errorMessage ? (
        <View style={styles.errorStack}>
          <View style={styles.errorBanner}>
            <AlertCircle size={16} color={colors.danger} />
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
          </View>
          {errorCode === ApiErrorCode.OtpInvalid ||
          errorCode === ApiErrorCode.OtpAttemptsExceeded ? (
            <TouchableOpacity onPress={onRestartOtp}>
              <Text style={styles.linkText}>Verify number again</Text>
            </TouchableOpacity>
          ) : null}
          {errorCode === ApiErrorCode.PasswordBreached ? (
            <TouchableOpacity onPress={onFixPassword}>
              <Text style={styles.linkText}>Choose another password</Text>
            </TouchableOpacity>
          ) : null}
          {errorCode === ApiErrorCode.PhoneTaken && onSwitchToLogin ? (
            <TouchableOpacity onPress={onSwitchToLogin}>
              <Text style={styles.linkText}>Sign in instead</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={styles.secondaryButton}
          disabled={isSubmitting}
          onPress={() =>
            onBack({
              dateOfBirth: getValues('dateOfBirth'),
              referralCode: getValues('referralCode') ?? '',
            })
          }
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <ArrowLeft size={16} color={colors.textPrimary} />
          <Text style={styles.secondaryButtonText}>Back</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.primaryButton, styles.flexButton, isSubmitting && styles.buttonDisabled]}
          onPress={() => handleSubmit(onSubmit)()}
          disabled={isSubmitting}
          activeOpacity={0.85}
          accessibilityRole="button"
          testID="signup-submit"
          accessibilityLabel="Create Account"
        >
          {isSubmitting ? (
            <View style={styles.buttonRow}>
              <ActivityIndicator size="small" color="#FFFFFF" />
              <Text style={styles.primaryButtonText}>Creating account...</Text>
            </View>
          ) : (
            <View style={styles.buttonRow}>
              <Text style={styles.primaryButtonText}>Create Account</Text>
              <ArrowRight size={16} color="#FFFFFF" />
            </View>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  progressWrap: {
    gap: 6,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  progressStep: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  progressLabel: {
    fontSize: 12,
    color: colors.textSecondary,
  },
  progressBarRow: {
    flexDirection: 'row',
    gap: 6,
  },
  progressSegment: {
    flex: 1,
    height: 5,
    borderRadius: 999,
  },
  progressSegmentActive: {
    backgroundColor: colors.primary,
  },
  progressSegmentIdle: {
    backgroundColor: '#E5E7EB',
  },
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
  hintText: {
    fontSize: 11,
    color: colors.textSecondary,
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
  legalNotice: {
    fontSize: 11,
    lineHeight: 16,
    color: colors.textSecondary,
  },
  legalLink: {
    color: colors.primary,
    fontWeight: '600',
    textDecorationLine: 'underline',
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
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 46,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flexButton: {
    flex: 1,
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
