import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { router } from 'expo-router';
import {
  AccountScreenFrame,
  accountStyles,
} from '../features/account/components/AccountScreenFrame';
import {
  useDeletionPreview,
  useRequestDeletion,
  useSendDeletionOtp,
} from '../features/account/hooks';
import {
  BLOCKER_TEXT,
  deletionErrorMessage,
  formatDay,
  reauthInput,
} from '../features/account/labels';
import { formatRupees } from '../features/wallet/format';
import { messageForError } from '../lib/api';
import { signOut } from '../lib/auth/session';
import { showToast } from '../stores/toast-store';
import { colors } from '../styles/theme';
import { DeletionBlocker } from '@supporters/shared';

type Mode = 'password' | 'otp';

export function DeleteAccountScreen() {
  const preview = useDeletionPreview();
  const sendOtp = useSendDeletionOtp();
  const requestDeletion = useRequestDeletion();
  const [mode, setMode] = useState<Mode>('password');
  const [secret, setSecret] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const data = preview.data;
  const forfeit = data?.forfeit.amountPaise ?? 0;
  // The forfeit confirmation is asked on the screen itself, so it is not a blocker to fix elsewhere.
  const blockers = (data?.blockers ?? []).filter((b) => b !== DeletionBlocker.ForfeitUnconfirmed);
  const needsForfeitAck =
    forfeit > 0 || (data?.blockers ?? []).includes(DeletionBlocker.ForfeitUnconfirmed);
  const canSubmit =
    secret.length > 0 &&
    blockers.length === 0 &&
    (!needsForfeitAck || acknowledged) &&
    !requestDeletion.isPending;

  const switchMode = (next: Mode) => {
    setMode(next);
    setSecret('');
    setProblem(null);
  };

  const askForCode = () => {
    setProblem(null);
    sendOtp.mutate(undefined, {
      onSuccess: () => {
        switchMode('otp');
        showToast('We sent a code to your mobile number.', 'info');
      },
      onError: (error) => setProblem(messageForError(error)),
    });
  };

  const submit = () => {
    setProblem(null);
    requestDeletion.mutate(reauthInput(mode, secret, acknowledged), {
      onSuccess: async (scheduled) => {
        // The server already signed this account out everywhere: clear the device too.
        await signOut();
        router.replace('/');
        showToast(
          `Deletion scheduled for ${formatDay(scheduled.scheduledFor)}. Sign in before then to cancel.`,
          'info',
        );
      },
      onError: (error) => setProblem(deletionErrorMessage(error)),
    });
  };

  const confirm = () =>
    Alert.alert(
      'Delete your account?',
      `Your account, business, listings and messages will be erased after ${data?.graceDays ?? 7} days. You can cancel by signing in before then.`,
      [
        { text: 'Keep my account', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: submit },
      ],
    );

  return (
    <AccountScreenFrame title="Delete account">
      {preview.isPending ? (
        <ActivityIndicator color={colors.primary} />
      ) : preview.isError || !data ? (
        <View style={accountStyles.card}>
          <Text style={accountStyles.error}>{messageForError(preview.error)}</Text>
          <Text style={accountStyles.link} onPress={() => void preview.refetch()}>
            Try again
          </Text>
        </View>
      ) : (
        <>
          <View style={accountStyles.card}>
            <Text style={accountStyles.heading}>What happens</Text>
            <Text style={accountStyles.body}>
              Your account, business profile, listings, posts and messages are erased after a{' '}
              {data.graceDays}-day cooling-off period. You are signed out on every device now. Sign
              in again within {data.graceDays} days and the deletion is cancelled.
            </Text>
            {data.pending && (
              <Text style={accountStyles.heading}>
                A deletion is already scheduled for {formatDay(data.pending.scheduledFor)}.
              </Text>
            )}
          </View>

          {blockers.length > 0 && (
            <View style={accountStyles.card}>
              <Text style={accountStyles.heading}>Before you can delete</Text>
              {blockers.map((blocker) => (
                <Text key={blocker} style={accountStyles.body}>
                  • {BLOCKER_TEXT[blocker]}
                </Text>
              ))}
            </View>
          )}

          {needsForfeitAck && (
            <View style={accountStyles.card}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Switch
                  value={acknowledged}
                  onValueChange={setAcknowledged}
                  trackColor={{ false: '#D1D5DB', true: colors.primary }}
                  accessibilityLabel="I give up my wallet balance"
                />
                <Text style={[accountStyles.body, { flex: 1 }]}>
                  I give up my wallet balance
                  {forfeit > 0 ? ` of ${formatRupees(forfeit)}` : ''}, which is below the minimum
                  withdrawal.
                </Text>
              </View>
            </View>
          )}

          <View style={accountStyles.card}>
            <Text style={accountStyles.heading}>Confirm it is you</Text>
            <TextInput
              style={accountStyles.input}
              value={secret}
              onChangeText={setSecret}
              placeholder={mode === 'password' ? 'Your password' : 'Code from the text message'}
              placeholderTextColor={colors.textMuted}
              secureTextEntry={mode === 'password'}
              keyboardType={mode === 'otp' ? 'number-pad' : 'default'}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType={mode === 'otp' ? 'oneTimeCode' : 'password'}
              accessibilityLabel={mode === 'password' ? 'Password' : 'Code'}
            />
            {mode === 'password' ? (
              <Text style={accountStyles.link} onPress={askForCode}>
                {sendOtp.isPending ? 'Sending…' : 'Use a code sent to my phone instead'}
              </Text>
            ) : (
              <Text style={accountStyles.link} onPress={() => switchMode('password')}>
                Use my password instead
              </Text>
            )}
            {problem && <Text style={accountStyles.error}>{problem}</Text>}
          </View>

          <TouchableOpacity
            style={[accountStyles.dangerBtn, !canSubmit && accountStyles.disabled]}
            disabled={!canSubmit}
            onPress={confirm}
            accessibilityRole="button"
          >
            {requestDeletion.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={accountStyles.btnText}>Delete my account</Text>
            )}
          </TouchableOpacity>
          <Text style={accountStyles.body}>
            Want a copy of your data first?{' '}
            <Text style={accountStyles.link} onPress={() => router.push('/account/export')}>
              Download my data
            </Text>
          </Text>
        </>
      )}
    </AccountScreenFrame>
  );
}
