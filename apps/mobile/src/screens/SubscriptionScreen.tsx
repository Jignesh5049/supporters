import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PremiumStatusView } from '../features/premium/PremiumStatusView';
import { colors, spacing } from '../styles/theme';

/** The prototype's subscription tab: Premium status only. Purchases happen on the web. */
export function SubscriptionScreen() {
  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.container}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <PremiumStatusView />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: 60 },
});
