import { Linking } from 'react-native';

/** The https URL to open, or null for anything else (`javascript:`, `file:`, plain http). */
export function httpsUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/** Opens an https link in the browser (legal pages, signed export downloads). */
export async function openHttpsLink(raw: string | null | undefined): Promise<boolean> {
  const vetted = httpsUrl(raw);
  if (!vetted) return false;
  try {
    await Linking.openURL(vetted);
    return true;
  } catch {
    return false;
  }
}
