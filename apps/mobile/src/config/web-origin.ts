/**
 * The public web origin used for share links, invites and the legal pages. It must match the
 * deep-link domain in app.config.js. Defaults to production; a staging or white-label build sets
 * EXPO_PUBLIC_WEB_ORIGIN (an https origin, no trailing slash). Expo only inlines the literal
 * `process.env.EXPO_PUBLIC_*` form, so do not read it through a variable.
 */
const DEFAULT_ORIGIN = 'https://supporters.in';

export function resolveWebOrigin(value: string | undefined): string {
  const origin = (value ?? '').trim().replace(/\/+$/, '') || DEFAULT_ORIGIN;
  if (!/^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(origin)) {
    throw new Error('EXPO_PUBLIC_WEB_ORIGIN must be an https origin such as https://supporters.in');
  }
  return origin;
}

export const WEB_ORIGIN = resolveWebOrigin(process.env.EXPO_PUBLIC_WEB_ORIGIN);
