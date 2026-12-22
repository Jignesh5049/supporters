import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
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
  const titleFontSize = size === 'lg' ? 26 : size === 'md' ? 22 : 18;

  return (
    <View style={styles.container}>
      <Image
        source={require('../../assets/supporters-icon.png')}
        style={[styles.iconImage, { width: iconBoxSize, height: iconBoxSize }]}
        resizeMode="contain"
        accessibilityLabel="Supporters"
      />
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
  iconImage: {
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
