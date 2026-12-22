import * as Sentry from '@sentry/react-native';
import { scrubValue } from './scrub';

/**
 * Crash reporting for release builds. The DSN is a public identifier, read from
 * `EXPO_PUBLIC_SENTRY_DSN` at build time (set it in the EAS build profile or secret); without it
 * Sentry stays off, as in local development and CI. No auth token is used or needed here.
 */
export function initSentry() {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn || __DEV__) return;

  Sentry.init({
    dsn,
    sendDefaultPii: false,
    // Crash-free sessions are the release gate; performance tracing stays off.
    tracesSampleRate: 0,
    beforeSend: (event) => scrubValue(event),
    beforeBreadcrumb: (breadcrumb) => scrubValue(breadcrumb),
  });
}
