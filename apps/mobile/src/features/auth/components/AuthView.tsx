import React from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowLeft, Building2, Compass, X } from 'lucide-react-native';
import type { Me } from '@supporters/shared';
import { BrandLogo } from '../../../components/BrandLogo';
import { colors } from '../../../styles/theme';
import type { AuthModalView } from '../auth-modal-state';
import { ForgotResetFlow } from './ForgotResetFlow';
import { LoginForm } from './LoginForm';
import { RegisterWizardForm } from './RegisterWizardForm';

export interface AuthViewProps {
  view: AuthModalView;
  onViewChange: (view: AuthModalView) => void;
  onClose?: () => void;
  onLoginSuccess?: (user: Me) => void;
  onRegisterSuccess?: (user: Me) => void;
  onLegalLinkClick?: () => void;
  onWelcomeExplore?: () => void;
  onWelcomeSell?: () => void;
  isCheckingBusiness?: boolean;
  referralCode?: string;
  welcomeName?: string;
}

function headerCopy(
  view: AuthModalView,
  welcomeName?: string,
): { title: string; subtitle: string } {
  switch (view) {
    case 'login':
      return {
        title: 'Sign in to Supporters',
        subtitle: 'Enter your mobile number or email to continue',
      };
    case 'register':
      return {
        title: 'Create Account',
        subtitle: 'Set up your account in 3 quick steps',
      };
    case 'forgot-password':
    case 'reset-password':
      return {
        title: 'Reset Password',
        subtitle: 'Enter your registered mobile number and we will send you a code by SMS',
      };
    case 'welcome':
      return {
        title: welcomeName ? `Account ready, ${welcomeName}` : 'Account ready',
        subtitle: 'Choose how you want to start',
      };
  }
}

/**
 * Shared authentication view used by the Sign-In modal (`AuthModal`), `/sign-in`,
 * and `/sign-up` so every entry point shows the same clean card with a Sign In /
 * Create Account toggle.
 */
export function AuthView({
  view,
  onViewChange,
  onClose,
  onLoginSuccess,
  onRegisterSuccess,
  onLegalLinkClick,
  onWelcomeExplore,
  onWelcomeSell,
  isCheckingBusiness = false,
  referralCode,
  welcomeName,
}: AuthViewProps) {
  const insets = useSafeAreaInsets();
  const copy = headerCopy(view, welcomeName);
  const showAuthTabs = view === 'login' || view === 'register';

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.keyboardContainer}>
      {onClose ? (
        <TouchableOpacity
          onPress={onClose}
          style={[styles.closeBtn, { top: Math.max(insets.top + 8, 12) }]}
          activeOpacity={0.75}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Close"
        >
          <X size={20} color={colors.textSecondary} strokeWidth={1.75} />
        </TouchableOpacity>
      ) : null}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top + 20, 28),
            paddingBottom: Math.max(insets.bottom + 24, 32),
          },
        ]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.innerContainer}>
          <View style={styles.brandingHeader}>
            <BrandLogo size="lg" showSubtitle={false} />
            <Text style={styles.heading}>{copy.title}</Text>
            <Text style={styles.subtitle}>{copy.subtitle}</Text>

            {showAuthTabs ? (
              <View style={styles.tabsWrap} accessibilityRole="tablist">
                <TouchableOpacity
                  style={[styles.tabPill, view === 'login' && styles.tabPillActive]}
                  onPress={() => onViewChange('login')}
                  activeOpacity={0.85}
                  accessibilityRole="tab"
                  testID="auth-tab-login"
                  accessibilityState={{ selected: view === 'login' }}
                >
                  <Text style={[styles.tabText, view === 'login' && styles.tabTextActive]}>
                    Sign In
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.tabPill, view === 'register' && styles.tabPillActive]}
                  onPress={() => onViewChange('register')}
                  activeOpacity={0.85}
                  accessibilityRole="tab"
                  testID="auth-tab-register"
                  accessibilityState={{ selected: view === 'register' }}
                >
                  <Text style={[styles.tabText, view === 'register' && styles.tabTextActive]}>
                    Create Account
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>

          <View style={styles.card}>
            {isCheckingBusiness ? (
              <View style={styles.loadingBlock}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.subtitle}>Preparing your business setup...</Text>
              </View>
            ) : (
              <>
                {view === 'login' ? (
                  <LoginForm
                    onSuccess={onLoginSuccess}
                    onForgotPassword={() => onViewChange('forgot-password')}
                  />
                ) : null}

                {view === 'register' ? (
                  <RegisterWizardForm
                    initialReferralCode={referralCode}
                    onSuccess={onRegisterSuccess}
                    onLegalLinkClick={onLegalLinkClick}
                    onSwitchToLogin={() => onViewChange('login')}
                  />
                ) : null}

                {view === 'forgot-password' || view === 'reset-password' ? (
                  <ForgotResetFlow onReturnToSignIn={() => onViewChange('login')} />
                ) : null}

                {view === 'welcome' ? (
                  <View style={styles.welcomeGrid}>
                    <View style={styles.welcomeCard}>
                      <View style={styles.welcomeIcon}>
                        <Compass size={20} color={colors.primary} />
                      </View>
                      <Text style={styles.welcomeTitle}>Find suppliers</Text>
                      <Text style={styles.welcomeDesc}>
                        Browse the feed, search products and services, and send enquiries.
                      </Text>
                      <TouchableOpacity
                        style={styles.welcomeOutlineBtn}
                        onPress={onWelcomeExplore}
                        testID="welcome-explore"
                      >
                        <Text style={styles.welcomeOutlineText}>Explore Supporters</Text>
                      </TouchableOpacity>
                    </View>

                    <View style={styles.welcomeCard}>
                      <View style={styles.welcomeIcon}>
                        <Building2 size={20} color={colors.primary} />
                      </View>
                      <Text style={styles.welcomeTitle}>Sell to businesses</Text>
                      <Text style={styles.welcomeDesc}>
                        Create your business page to list products and services and get found.
                      </Text>
                      <TouchableOpacity
                        style={styles.welcomePrimaryBtn}
                        onPress={onWelcomeSell}
                        testID="welcome-sell"
                      >
                        <Text style={styles.welcomePrimaryText}>Create business page</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : null}
              </>
            )}
          </View>

          {!isCheckingBusiness && view === 'login' ? (
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Don't have an account? </Text>
              <TouchableOpacity onPress={() => onViewChange('register')}>
                <Text style={styles.footerLinkText}>Create Account</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {!isCheckingBusiness && view === 'register' ? (
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => onViewChange('login')}>
                <Text style={styles.footerLinkText}>Sign In</Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {!isCheckingBusiness && (view === 'forgot-password' || view === 'reset-password') ? (
            <TouchableOpacity
              style={styles.backToSignIn}
              onPress={() => onViewChange('login')}
              activeOpacity={0.75}
            >
              <ArrowLeft size={15} color={colors.primary} />
              <Text style={styles.footerLinkText}>Back to Sign In</Text>
            </TouchableOpacity>
          ) : null}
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
  closeBtn: {
    position: 'absolute',
    right: 16,
    zIndex: 10,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
  },
  scrollView: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerContainer: {
    width: '100%',
    maxWidth: 440,
  },
  brandingHeader: {
    alignItems: 'center',
    marginBottom: 20,
  },
  heading: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: 12,
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginTop: 4,
    textAlign: 'center',
    lineHeight: 18,
  },
  tabsWrap: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginTop: 16,
    width: '100%',
    maxWidth: 280,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
  },
  tabPillActive: {
    backgroundColor: colors.primary,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  tabTextActive: {
    color: colors.textWhite,
  },
  card: {
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  loadingBlock: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
  },
  footerText: {
    fontSize: 13,
    color: colors.textSecondary,
  },
  footerLinkText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.primary,
  },
  backToSignIn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 20,
    paddingVertical: 8,
  },
  welcomeGrid: {
    gap: 12,
  },
  welcomeCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 16,
    gap: 8,
  },
  welcomeIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  welcomeDesc: {
    fontSize: 12,
    color: colors.textSecondary,
    lineHeight: 17,
  },
  welcomeOutlineBtn: {
    marginTop: 4,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomeOutlineText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  welcomePrimaryBtn: {
    marginTop: 4,
    height: 44,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  welcomePrimaryText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textWhite,
  },
});
