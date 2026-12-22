import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { DataExportStatus } from '@supporters/shared';
import {
  AccountScreenFrame,
  accountStyles,
} from '../features/account/components/AccountScreenFrame';
import { openHttpsLink } from '../features/account/open-link';
import { useLatestExport, useRequestExport } from '../features/account/hooks';
import {
  EXPORT_STATUS_TEXT,
  canRequestExport,
  formatBytes,
  formatDay,
} from '../features/account/labels';
import { messageForError } from '../lib/api';
import { showToast } from '../stores/toast-store';
import { colors } from '../styles/theme';

export function DataExportScreen() {
  const latest = useLatestExport();
  const request = useRequestExport();
  const current = latest.data;
  const busy =
    current?.status === DataExportStatus.Queued || current?.status === DataExportStatus.Processing;

  const download = () => {
    if (!current?.downloadUrl) return;
    void openHttpsLink(current.downloadUrl).then((opened) => {
      if (!opened) showToast('Could not open the download link.', 'error');
    });
  };

  return (
    <AccountScreenFrame title="Download my data">
      <Text style={accountStyles.body}>
        Get a copy of the personal data we hold about you as a JSON file. The file stays available
        for 24 hours, and you can ask for up to 3 exports a day.
      </Text>

      {latest.isPending ? (
        <ActivityIndicator color={colors.primary} />
      ) : latest.isError ? (
        <View style={accountStyles.card}>
          <Text style={accountStyles.error}>{messageForError(latest.error)}</Text>
          <Text style={accountStyles.link} onPress={() => void latest.refetch()}>
            Try again
          </Text>
        </View>
      ) : current ? (
        <View style={accountStyles.card}>
          <Text style={accountStyles.heading}>{EXPORT_STATUS_TEXT[current.status]}</Text>
          <Text style={accountStyles.body}>Requested {formatDay(current.requestedAt)}</Text>
          {busy && <ActivityIndicator color={colors.primary} />}
          {current.status === DataExportStatus.Ready && current.downloadUrl && (
            <>
              <Text style={accountStyles.body}>
                {formatBytes(current.sizeBytes)}
                {current.expiresAt ? ` · available until ${formatDay(current.expiresAt)}` : ''}
              </Text>
              <TouchableOpacity
                style={accountStyles.primaryBtn}
                onPress={download}
                accessibilityRole="button"
              >
                <Text style={accountStyles.btnText}>Download</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      ) : null}

      {request.isError && <Text style={accountStyles.error}>{messageForError(request.error)}</Text>}

      {!latest.isPending && !latest.isError && canRequestExport(current) && (
        <TouchableOpacity
          style={[accountStyles.primaryBtn, request.isPending && accountStyles.disabled]}
          disabled={request.isPending}
          onPress={() => request.mutate()}
          accessibilityRole="button"
        >
          <Text style={accountStyles.btnText}>
            {current ? 'Request a new export' : 'Request my data'}
          </Text>
        </TouchableOpacity>
      )}
    </AccountScreenFrame>
  );
}
