import type { SessionPlatform } from '@supporters/shared';

/** Which kind of client a user agent is, or null when it can't be told. */
export function platformOf(userAgent: string | null): SessionPlatform | null {
  if (!userAgent) return null;
  if (/mozilla/i.test(userAgent)) return 'web';
  if (/android|okhttp/i.test(userAgent)) return 'android';
  if (/iphone|ipad|ios|cfnetwork|darwin/i.test(userAgent)) return 'ios';
  return null;
}

const OS: readonly [RegExp, string][] = [
  [/android/i, 'Android'],
  [/iphone|ipad|ios/i, 'iOS'],
  [/windows/i, 'Windows'],
  [/mac os x|macintosh/i, 'macOS'],
  [/cros/i, 'ChromeOS'],
  [/linux/i, 'Linux'],
];

const BROWSERS: readonly [RegExp, string][] = [
  [/edg\//i, 'Edge'],
  [/opr\/|opera/i, 'Opera'],
  [/firefox|fxios/i, 'Firefox'],
  [/chrome|crios/i, 'Chrome'],
  [/safari/i, 'Safari'],
];

/** A readable device name for the sessions list, e.g. "Chrome on Windows" or "App on Android". */
export function describeUserAgent(userAgent: string | null): string {
  if (!userAgent) return 'Unknown device';
  const platform = platformOf(userAgent);
  const os = OS.find(([pattern]) => pattern.test(userAgent))?.[1];
  const onOs = os ?? (platform === 'android' ? 'Android' : platform === 'ios' ? 'iOS' : undefined);
  if (platform !== 'web') return onOs ? `Supporters app on ${onOs}` : 'Unknown device';
  const browser = BROWSERS.find(([pattern]) => pattern.test(userAgent))?.[1] ?? 'Browser';
  return onOs ? `${browser} on ${onOs}` : browser;
}
