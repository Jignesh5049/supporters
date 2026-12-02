import React from 'react';
import { Stack } from 'expo-router';
import { RequireSession } from '../../src/features/auth/components';

/** Business Hub is for signed-in owners; guests who land here by deep link are asked to sign in. */
export default function HubLayout() {
  return (
    <RequireSession
      title="Sign in to manage your business"
      description="Sign in to open your Business Hub, listings, posts and enquiries."
    >
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right' }} />
    </RequireSession>
  );
}
