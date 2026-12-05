import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireMe } from '@/dal/me';
import { getMyBusiness } from '@/dal/my-business';
import { getStates } from '@/dal/reference';
import { SettingsScreen } from '@/features/settings/settings-screen';

export const metadata: Metadata = { title: 'Settings', robots: { index: false } };

async function Settings() {
  const [me, business, states] = await Promise.all([
    requireMe('/settings'),
    getMyBusiness(),
    getStates(),
  ]);
  return (
    <SettingsScreen
      me={me}
      business={
        business ? { name: business.name, isContactPublic: business.isContactPublic } : null
      }
      states={states}
    />
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Settings />
    </Suspense>
  );
}
