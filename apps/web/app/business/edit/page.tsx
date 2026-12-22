import { Pencil } from 'lucide-react';
import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageSkeleton } from '@/components/catalog/page-skeleton';
import { BusinessForm } from '@/features/business/business-form';
import { businessToFormValues } from '@/features/business/business-form-values';
import { HubHeader } from '@/features/business/hub-header';
import { toHubBusiness } from '@/features/business/hub-mappers';
import { requireMyBusiness } from '@/dal/my-business';
import { getCategories, getStates } from '@/dal/reference';

export const metadata: Metadata = { title: 'Edit business profile', robots: { index: false } };

async function EditBusiness() {
  const business = await requireMyBusiness('/business/edit');
  const [categories, states] = await Promise.all([getCategories(), getStates()]);
  return (
    <div className="space-y-6 pb-12">
      <HubHeader business={toHubBusiness(business)} />
      <header className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3.5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <Pencil className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Edit business profile
            </h1>
            <p className="text-sm text-muted-foreground">
              Update your store details, photos, address and social links
            </p>
          </div>
        </div>
        <span className="self-start rounded-full bg-primary-soft px-3.5 py-1 text-xs font-semibold text-primary sm:self-auto">
          Profile {business.profileCompletion}% complete
        </span>
      </header>
      <BusinessForm
        mode="update"
        categories={categories}
        states={states}
        initialValues={businessToFormValues(business)}
        initialLogo={business.logo}
        initialCover={business.cover}
      />
    </div>
  );
}

export default function EditBusinessPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditBusiness />
    </Suspense>
  );
}
