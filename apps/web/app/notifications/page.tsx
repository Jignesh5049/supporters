import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireSession } from '@/dal/session';
import { NotificationsScreen } from '@/features/notifications/notifications-screen';

export const metadata: Metadata = { title: 'Notifications', robots: { index: false } };

async function Notifications() {
  await requireSession('/notifications');
  return <NotificationsScreen />;
}

export default function NotificationsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Notifications />
    </Suspense>
  );
}
