import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { BusinessRegisterScreen } from './BusinessRegisterScreen';

const mockBack = jest.fn();
let mockOwnedBusiness: { name: string } | undefined;
jest.mock('expo-router', () => ({ router: { replace: jest.fn() } }));
jest.mock('@supporters/ui-native/components/button', () => ({
  Button: require('react-native').Pressable,
}));
jest.mock('@supporters/ui-native/components/icon', () => ({ Icon: () => null }));
jest.mock('@supporters/ui-native/components/text', () => ({ Text: require('react-native').Text }));
jest.mock('react-native-safe-area-context', () => ({ SafeAreaView: require('react-native').View }));
jest.mock('../lib/navigation/app-navigation', () => ({ goBack: () => mockBack() }));
jest.mock('../lib/api', () => ({ messageForError: () => 'Request failed' }));
jest.mock('../features/business/hooks', () => ({
  useMyBusiness: () => ({
    data: mockOwnedBusiness,
    isPending: false,
    isError: !mockOwnedBusiness,
    error: new Error('Not found'),
  }),
  hasNoBusiness: () => true,
}));
jest.mock('../features/business/components/BusinessOnboardingWizard', () => ({
  BusinessOnboardingWizard: ({
    onCreationPendingChange,
    onDone,
  }: {
    onCreationPendingChange: (keepMounted: boolean) => void;
    onDone: () => void;
  }) => {
    const React = require('react') as typeof import('react');
    const { Text, Pressable } = require('react-native') as typeof import('react-native');
    const [submitted, setSubmitted] = React.useState(false);
    return submitted ? (
      <Pressable onPress={onDone}>
        <Text>Dismiss success</Text>
      </Pressable>
    ) : (
      <Pressable
        onPress={() => {
          onCreationPendingChange(true);
          setSubmitted(true);
        }}
      >
        <Text>Create business</Text>
      </Pressable>
    );
  },
}));

describe('business registration completion', () => {
  beforeEach(() => {
    mockBack.mockClear();
    mockOwnedBusiness = undefined;
  });

  it('keeps completion available after the ownership cache updates', async () => {
    const view = await render(<BusinessRegisterScreen />);
    await fireEvent.press(screen.getByText('Create business'));

    mockOwnedBusiness = { name: 'Asha Electronics' };
    await view.rerender(<BusinessRegisterScreen />);

    expect(screen.queryByText('Asha Electronics is already live')).toBeNull();
    await fireEvent.press(screen.getByText('Dismiss success'));
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it('shows the existing business if it was already owned when entering', async () => {
    mockOwnedBusiness = { name: 'Asha Electronics' };
    await render(<BusinessRegisterScreen />);
    expect(screen.getByText('Asha Electronics is already live')).toBeTruthy();
    expect(screen.queryByText('Create business')).toBeNull();
  });
});
