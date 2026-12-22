import type { ReactNode } from 'react';
import { getChromeViewer } from '@/dal/chrome';
import { AppShell } from './AppShell';

/** Reads viewer and business ownership on the server and passes them to AppShell. */
export async function AppShellWithSession({ children }: { children: ReactNode }) {
  const viewer = await getChromeViewer();
  return <AppShell viewer={viewer}>{children}</AppShell>;
}
