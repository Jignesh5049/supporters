import { colors as tokens } from '@supporters/design-tokens';

/**
 * Legacy-friendly aliases for the native app. Keep these values mapped to the
 * shared design tokens so web and mobile never drift apart again.
 */
export const colors = {
  primary: tokens.primary,
  primaryDark: tokens.primaryHover,
  primaryLight: tokens.primarySoft,
  primaryMuted: tokens.primary,

  accentCyan: tokens.info,
  accentCyanLight: tokens.infoSoft,

  accentMagenta: tokens.highlight,
  accentMagentaLight: tokens.highlightSoft,

  background: tokens.background,
  surface: tokens.secondary,
  card: tokens.card,
  border: tokens.border,
  borderLight: tokens.borderSubtle,

  textPrimary: tokens.foreground,
  textSecondary: tokens.mutedForeground,
  textMuted: tokens.subtle,
  textWhite: tokens.primaryForeground,

  gray50: tokens.background,
  gray100: tokens.borderSubtle,
  gray200: tokens.border,
  gray300: '#CBD5E1',
  gray400: tokens.subtle,
  gray500: tokens.mutedForeground,
  gray600: '#475569',
  gray700: '#334155',
  gray800: '#1E293B',
  gray900: tokens.foreground,

  success: tokens.success,
  successLight: tokens.successSoft,
  warning: tokens.warning,
  warningLight: tokens.warningSoft,
  danger: tokens.destructive,
  dangerLight: tokens.destructiveSoft,
  error: tokens.destructive,
  errorLight: tokens.destructiveSoft,

  badgeVerified: tokens.info,
  heartRed: tokens.destructive,
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  '2xl': 24,
  '3xl': 32,
};

export const borderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
};

export const typography = {
  fontSizeXs: 11,
  fontSizeSm: 12,
  fontSizeBase: 14,
  fontSizeMd: 16,
  fontSizeLg: 18,
  fontSizeXl: 20,
  fontSizeXxl: 24,

  h1: {
    fontSize: 28,
    fontWeight: '800' as const,
    lineHeight: 34,
  },
  h2: {
    fontSize: 22,
    fontWeight: '800' as const,
    lineHeight: 28,
  },
  h3: {
    fontSize: 18,
    fontWeight: '700' as const,
    lineHeight: 24,
  },
  subtitle1: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  subtitle2: {
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 20,
  },
  body1: {
    fontSize: 15,
    fontWeight: '400' as const,
    lineHeight: 22,
  },
  body2: {
    fontSize: 13,
    fontWeight: '400' as const,
    lineHeight: 18,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    lineHeight: 16,
  },
};
