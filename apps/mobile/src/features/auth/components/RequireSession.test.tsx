import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { RequireSession } from './RequireSession';
import { SessionStatus, useSessionStore } from '../../../stores/session-store';

jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
// ui-native ships untranspiled JSX that this Jest preset does not compile: stand in for EmptyState.
jest.mock('@supporters/ui-native/patterns', () => {
  const { Text, Pressable } = require('react-native');
  return {
    EmptyState: ({ title, actionLabel, onAction }: any) => (
      <>
        <Text>{title}</Text>
        <Pressable onPress={onAction}>
          <Text>{actionLabel}</Text>
        </Pressable>
      </>
    ),
  };
});

const renderGuard = async () =>
  await render(
    <RequireSession title="Sign in first" description="Needs an account.">
      <Text>protected</Text>
    </RequireSession>,
  );

describe('RequireSession', () => {
  beforeEach(() => jest.clearAllMocks());

  it('hides the screen while the session is being restored', async () => {
    useSessionStore.setState({ status: SessionStatus.Restoring });
    await renderGuard();
    expect(screen.queryByText('protected')).toBeNull();
    expect(screen.queryByText('Sign in first')).toBeNull();
  });

  it('asks a guest to sign in instead of showing the screen', async () => {
    useSessionStore.setState({ status: SessionStatus.Guest, user: null });
    await renderGuard();
    expect(screen.queryByText('protected')).toBeNull();
    await fireEvent.press(screen.getByText('Sign in'));
    expect(router.replace).toHaveBeenCalledWith('/sign-in');
  });

  it('shows the screen to a signed-in user', async () => {
    useSessionStore.setState({ status: SessionStatus.SignedIn });
    await renderGuard();
    expect(screen.getByText('protected')).toBeTruthy();
  });
});
