import React from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { router } from 'expo-router';
import type { Session } from '@supporters/shared';
import {
  AccountScreenFrame,
  accountStyles,
} from '../features/account/components/AccountScreenFrame';
import {
  useRevokeOtherSessions,
  useRevokeSession,
  useSessions,
} from '../features/account/me-hooks';
import { relativeTime } from '../features/notifications/present';
import { messageForError } from '../lib/api';
import { signOut } from '../lib/auth/session';
import { showToast } from '../stores/toast-store';
import { colors } from '../styles/theme';

export function SessionsScreen() {
  const sessions = useSessions();
  const revoke = useRevokeSession();
  const revokeOthers = useRevokeOtherSessions();
  const items = sessions.data ?? [];
  const hasOthers = items.some((item) => !item.current);

  const confirmRevoke = (item: Session) =>
    Alert.alert(
      item.current ? 'Sign out of this device?' : `Sign out ${item.deviceLabel}?`,
      item.current ? 'You will need to sign in again.' : 'That device will need to sign in again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: () =>
            revoke.mutate(item.id, {
              onSuccess: () => {
                if (item.current) {
                  void signOut().then(() => router.replace('/'));
                } else {
                  showToast('Device signed out', 'info');
                }
              },
              onError: (error) => showToast(messageForError(error), 'error'),
            }),
        },
      ],
    );

  const confirmRevokeOthers = () =>
    Alert.alert('Sign out all other devices?', 'This device stays signed in.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out others',
        style: 'destructive',
        onPress: () =>
          revokeOthers.mutate(undefined, {
            onSuccess: ({ revoked }) =>
              showToast(`Signed out ${revoked} other device${revoked === 1 ? '' : 's'}`, 'info'),
            onError: (error) => showToast(messageForError(error), 'error'),
          }),
      },
    ]);

  return (
    <AccountScreenFrame title="Active sessions">
      <Text style={accountStyles.body}>
        Devices where you are signed in. Sign out any you do not recognise, then change your
        password.
      </Text>
      {sessions.isPending ? (
        <ActivityIndicator color={colors.primary} />
      ) : sessions.isError ? (
        <View style={accountStyles.card}>
          <Text style={accountStyles.error}>{messageForError(sessions.error)}</Text>
          <Text style={accountStyles.link} onPress={() => void sessions.refetch()}>
            Try again
          </Text>
        </View>
      ) : (
        <View style={accountStyles.card}>
          {items.map((item, index) => (
            <View key={item.id} style={[styles.row, index > 0 && styles.divider]}>
              <View style={styles.text}>
                <Text style={accountStyles.heading}>
                  {item.deviceLabel}
                  {item.current ? ' (this device)' : ''}
                </Text>
                <Text style={accountStyles.body}>Last active {relativeTime(item.lastUsedAt)}</Text>
              </View>
              <TouchableOpacity
                onPress={() => confirmRevoke(item)}
                disabled={revoke.isPending}
                accessibilityRole="button"
                accessibilityLabel={`Sign out ${item.deviceLabel}`}
              >
                <Text style={accountStyles.link}>Sign out</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}
      {hasOthers && (
        <TouchableOpacity
          style={[accountStyles.dangerBtn, revokeOthers.isPending && accountStyles.disabled]}
          disabled={revokeOthers.isPending}
          onPress={confirmRevokeOthers}
          accessibilityRole="button"
        >
          <Text style={accountStyles.btnText}>Sign out all other devices</Text>
        </TouchableOpacity>
      )}
    </AccountScreenFrame>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 },
  text: { flex: 1, gap: 2 },
});
