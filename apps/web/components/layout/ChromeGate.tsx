'use client';

import type { ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { isAuthChromeHiddenRoute } from './routes';

/** Hides the global top navigation bar on standalone authentication pages. */
export function ChromeGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (isAuthChromeHiddenRoute(pathname)) return null;
  return <>{children}</>;
}
