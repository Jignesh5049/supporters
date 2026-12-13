import React, { type ReactNode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { ActivityIndicator } from 'react-native';
import { ShareModal } from './ShareModal';
import { chatApi } from '../lib/api';
import { showToast } from '../stores/toast-store';
import { useUiStore } from '../stores/ui-store';

// ui-native ships untranspiled JSX that the app's Jest preset does not compile.
jest.mock('@supporters/ui-native/components/text', () => ({
  Text: jest.requireActual('react-native').Text,
}));
jest.mock('@supporters/ui-native/components/button', () => ({
  Button: jest.requireActual('react-native').Pressable,
}));
jest.mock('@supporters/ui-native/components/input', () => ({
  Input: jest.requireActual('react-native').TextInput,
}));
jest.mock('@supporters/ui-native/components/icon', () => ({ Icon: () => null }));
jest.mock('lucide-react-native', () => ({
  Check: () => null,
  MessageCircle: () => null,
  Search: () => null,
  Send: () => null,
  Share2: () => null,
}));
jest.mock('expo-crypto', () => ({ randomUUID: () => 'test-message-id' }));
jest.mock('@tanstack/react-query', () => ({
  useQuery: () => ({ data: { data: [{ id: 'conversation' }] } }),
}));
jest.mock('../features/messages/chat-cache', () => ({
  counterpart: () => ({ name: 'Recipient', subtitle: 'Business' }),
}));
jest.mock('../features/search/hooks', () => ({ useDebouncedValue: (value: string) => value }));
jest.mock('../lib/api', () => ({ chatApi: { send: jest.fn() } }));
jest.mock('../stores/session-store', () => ({
  SessionStatus: { SignedIn: 'signed-in' },
  useSessionStore: (select: (state: { status: string }) => boolean) =>
    select({ status: 'signed-in' }),
}));
jest.mock('../stores/toast-store', () => ({ showToast: jest.fn() }));
jest.mock('@supporters/ui-native/components/sheet', () => {
  const { Text: NativeText, View } = jest.requireActual('react-native');
  return {
    Sheet: ({ open, children }: { open: boolean; children: ReactNode }) => (open ? children : null),
    SheetContent: View,
    SheetHeader: View,
    SheetTitle: NativeText,
    SheetDescription: NativeText,
  };
});

type SentMessage = Awaited<ReturnType<typeof chatApi.send>>;

function pendingSend() {
  let resolve!: (message: SentMessage) => void;
  const result = new Promise<SentMessage>((done) => {
    resolve = done;
  });
  return { result, finish: () => resolve({} as SentMessage) };
}

it('does not let an old completion change a reopened sheet or its pending send', async () => {
  const first = pendingSend();
  const second = pendingSend();
  jest.mocked(chatApi.send).mockReturnValueOnce(first.result).mockReturnValueOnce(second.result);
  const store = useUiStore.getState();
  store.openShareModal({ title: 'First item', url: 'https://supporters.in/first' });
  await render(<ShareModal />);

  try {
    await fireEvent.press(screen.getByText('Send'));
    expect(chatApi.send).toHaveBeenCalledTimes(1);

    await act(async () => {
      store.closeShareModal();
      store.openShareModal({ title: 'Second item', url: 'https://supporters.in/second' });
    });
    await fireEvent.press(screen.getByText('Send'));
    expect(chatApi.send).toHaveBeenCalledTimes(2);
    expect(screen.UNSAFE_getByType(ActivityIndicator)).toBeOnTheScreen();

    await act(async () => first.finish());
    expect(screen.queryByText('Sent')).toBeNull();
    expect(screen.UNSAFE_getByType(ActivityIndicator)).toBeOnTheScreen();
    expect(showToast).not.toHaveBeenCalled();

    await act(async () => second.finish());
    expect(screen.getByText('Sent')).toBeOnTheScreen();
    expect(showToast).toHaveBeenCalledTimes(1);
  } finally {
    await act(async () => store.closeShareModal());
  }
});
