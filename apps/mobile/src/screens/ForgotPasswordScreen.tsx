import React from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { ArrowLeft, Lock } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ForgotResetFlow } from '../features/auth/components/ForgotResetFlow';
import { navigate, useRouteParams } from '../lib/navigation/app-navigation';
import { colors } from '../styles/theme';

export function ForgotPasswordScreen() {
  const insets = useSafeAreaInsets();
  const verified = useRouteParams<{ phone?: string; otp?: string }>();

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.keyboardContainer}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top + 16 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.innerContainer}>
          <View style={styles.brandingHeader}>
            <View style={styles.iconCircle}>
              <Lock size={26} color={colors.primary} />
            </View>
            <Text style={styles.heading}>Reset Password</Text>
            <Text style={styles.subtitle}>
              Enter your registered mobile number and we will send you a code by SMS.
            </Text>
          </View>

          <View style={styles.card}>
            <ForgotResetFlow
              initialPhone={verified.phone}
              initialOtp={verified.otp}
              onReturnToSignIn={() => navigate('sign_in')}
            />
          </View>

          <TouchableOpacity
            style={styles.backLink}
            onPress={() => navigate('sign_in')}
            activeOpacity={0.7}
          >
            <ArrowLeft size={16} color={colors.primary} />
            <Text style={styles.backLinkText}>Back to Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  innerContainer: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
  },
  brandingHeader: {
    alignItems: 'center',
    marginBottom: 24,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#EEF0FA',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heading: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.textPrimary,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: 20,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  backLinkText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '600',
  },
});
