import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { ShieldCheck } from 'lucide-react-native';
import { colors } from '../styles/theme';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showSubtitle?: boolean;
  subtitleText?: string;
}

export function BrandLogo({
  size = 'md',
  showSubtitle = true,
  subtitleText = 'B2B supplier network',
}: BrandLogoProps) {
  const iconBoxSize = size === 'lg' ? 56 : size === 'md' ? 46 : 32;
  const iconBoxRadius = size === 'lg' ? 12 : size === 'md' ? 10 : 8;
  const iconSize = size === 'lg' ? 28 : size === 'md' ? 22 : 16;
  const titleFontSize = size === 'lg' ? 26 : size === 'md' ? 22 : 18;

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.iconBox,
          {
            width: iconBoxSize,
            height: iconBoxSize,
            borderRadius: iconBoxRadius,
          },
        ]}
      >
        <ShieldCheck size={iconSize} color={colors.textWhite} strokeWidth={2} />
      </View>
      <View style={styles.textColumn}>
        <Text style={[styles.brandName, { fontSize: titleFontSize }]}>Supporters</Text>
        {showSubtitle && <Text style={styles.subtitle}>{subtitleText}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBox: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  textColumn: {
    alignItems: 'center',
  },
  brandName: {
    fontWeight: '700',
    color: colors.textPrimary,
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 12,
    color: colors.textSecondary,
    fontWeight: '500',
    marginTop: 4,
    textAlign: 'center',
  },
});
