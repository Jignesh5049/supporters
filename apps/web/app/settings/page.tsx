import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { requireMe } from '@/dal/me';
import { getMyBusiness } from '@/dal/my-business';
import { SettingsScreen } from '@/features/settings/settings-screen';

export const metadata: Metadata = { title: 'Settings', robots: { index: false } };

async function Settings() {
  const me = await requireMe('/settings');
  const business = await getMyBusiness();
  return (
    <SettingsScreen
      me={me}
      business={
        business ? { name: business.name, isContactPublic: business.isContactPublic } : null
      }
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
