'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { isSidebarHiddenRoute } from './routes';
import type { ChromeViewer } from './viewer-types';

export function AppShell({
  children,
  viewer,
}: {
  children: React.ReactNode;
  viewer: ChromeViewer | null;
}) {
  const pathname = usePathname();

  if (isSidebarHiddenRoute(pathname)) {
    return (
      <main className="flex-1 flex flex-col">
        <div key={pathname} className="page-enter flex-1 flex flex-col">
          {children}
        </div>
      </main>
    );
  }

  return (
    <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-6 py-4 sm:py-6 pb-24 lg:pb-6 flex gap-6 items-start">
      <Sidebar viewer={viewer} />
      <main className="flex-1 min-w-0">
        <div key={pathname} className="page-enter">
          {children}
        </div>
      </main>
    </div>
  );
}
