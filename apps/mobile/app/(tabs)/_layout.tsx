import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Tabs } from 'expo-router';
import { Header } from '../../src/components/Header';
import { BottomTabBar } from '../../src/components/BottomTabBar';
import { colors } from '../../src/styles/theme';

export default function TabLayout() {
  return (
    <SafeAreaView edges={['top']} style={styles.container}>
      <Header />
      <Tabs
        tabBar={() => <BottomTabBar />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="discover" options={{ title: 'Discover' }} />
        <Tabs.Screen name="create" options={{ title: 'Create' }} />
        <Tabs.Screen name="messages/index" options={{ title: 'Messages' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.card,
  },
});

/** Errors in a tab keep the header and tab bar mounted around the recovery screen. */
export { ErrorFallback as ErrorBoundary } from '../../src/components/ErrorFallback';
