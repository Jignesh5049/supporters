import React from 'react';
import { ActivityIndicator, StyleSheet, Switch, Text, View } from 'react-native';
import {
  AccountScreenFrame,
  accountStyles,
} from '../features/account/components/AccountScreenFrame';
import {
  PREF_CHANNELS,
  PREF_ROWS,
  isEnabled,
  isLockedCategory,
  useNotificationPrefs,
  useUpdateNotificationPref,
} from '../features/notifications/prefs';
import { messageForError } from '../lib/api';
import { showToast } from '../stores/toast-store';
import { colors } from '../styles/theme';

export function NotificationPrefsScreen() {
  const prefs = useNotificationPrefs();
  const update = useUpdateNotificationPref();

  return (
    <AccountScreenFrame title="Notification settings">
      <Text style={accountStyles.body}>
        In-app notifications are always on. Choose what is also sent to your phone or email.
      </Text>
      {prefs.isPending ? (
        <ActivityIndicator color={colors.primary} />
      ) : prefs.isError ? (
        <View style={accountStyles.card}>
          <Text style={accountStyles.error}>{messageForError(prefs.error)}</Text>
          <Text style={accountStyles.link} onPress={() => void prefs.refetch()}>
            Try again
          </Text>
        </View>
      ) : (
        <View style={accountStyles.card}>
          {PREF_ROWS.map((row, index) => {
            const locked = isLockedCategory(row.category);
            return (
              <View key={row.category} style={[styles.row, index > 0 && styles.divider]}>
                <View style={styles.text}>
                  <Text style={accountStyles.heading}>{row.title}</Text>
                  <Text style={accountStyles.body}>{row.subtitle}</Text>
                </View>
                <View style={styles.switches}>
                  {PREF_CHANNELS.map(({ channel, label }) => (
                    <View key={channel} style={styles.switchCol}>
                      <Text style={styles.switchLabel}>{label}</Text>
                      <Switch
                        value={isEnabled(prefs.data.prefs, row.category, channel)}
                        disabled={locked}
                        accessibilityLabel={`${row.title} ${label}`}
                        trackColor={{ false: '#D1D5DB', true: colors.primary }}
                        onValueChange={(enabled) => {
                          if (row.category === 'account') return;
                          update.mutate(
                            { category: row.category, channel, enabled },
                            { onError: (error) => showToast(messageForError(error), 'error') },
                          );
                        }}
                      />
                    </View>
                  ))}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </AccountScreenFrame>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 },
  divider: { borderTopWidth: 1, borderTopColor: colors.border, paddingTop: 12 },
  text: { flex: 1, gap: 2 },
  switches: { flexDirection: 'row', gap: 10 },
  switchCol: { alignItems: 'center', gap: 2 },
  switchLabel: { fontSize: 10, fontWeight: '700', color: colors.textSecondary },
});
