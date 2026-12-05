'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  type MyBusiness,
  categoriesResponseSchema,
  statesResponseSchema,
} from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@supporters/ui-web/components/dialog';
import { Skeleton } from '@supporters/ui-web/components/skeleton';
import { CheckCircle2 } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { BusinessForm } from '@/features/business/business-form';
import { api } from '@/lib/api/client';

const HOUR_MS = 60 * 60 * 1000;

export function BusinessOnboardingModal() {
  const { isBusinessOnboardingOpen, closeBusinessOnboardingModal } = useApp();

  return (
    <Dialog
      open={isBusinessOnboardingOpen}
      onOpenChange={(open) => !open && closeBusinessOnboardingModal()}
    >
      <DialogContent className="max-h-[95svh] overflow-y-auto rounded-3xl border-border/80 bg-card p-0 shadow-xl sm:max-w-3xl">
        {isBusinessOnboardingOpen && (
          <BusinessOnboardingBody onClose={closeBusinessOnboardingModal} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function BusinessOnboardingBody({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [createdBusiness, setCreatedBusiness] = useState<MyBusiness | null>(null);

  const categories = useQuery({
    queryKey: ['reference', 'categories'],
    staleTime: HOUR_MS,
    queryFn: async () =>
      categoriesResponseSchema.parse(await api.request('/v1/categories')).data,
  });

  const states = useQuery({
    queryKey: ['places', 'states'],
    staleTime: HOUR_MS,
    queryFn: async () =>
      statesResponseSchema.parse(await api.request('/v1/places/states')).data,
  });

  function handleCreated(business: MyBusiness) {
    setCreatedBusiness(business);
    void queryClient.invalidateQueries();
    router.refresh();
  }

  if (createdBusiness) {
    return (
      <div className="flex flex-col items-center gap-3 px-6 py-8 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-success-soft text-success">
          <CheckCircle2 aria-hidden className="size-8" />
        </span>
        <DialogHeader className="items-center text-center sm:items-center sm:text-center">
          <DialogTitle>{createdBusiness.name} is live</DialogTitle>
          <DialogDescription>
            Your business page is ready. Start adding products or services, or keep browsing.
          </DialogDescription>
        </DialogHeader>
        <div className="mt-3 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
          <Button asChild className="flex-1 sm:flex-initial" onClick={onClose}>
            <Link href="/business/products">Add first product</Link>
          </Button>
          <Button
            asChild
            variant="outline"
            className="flex-1 sm:flex-initial"
            onClick={onClose}
          >
            <Link href="/business/manage">Business Hub</Link>
          </Button>
          <Button type="button" variant="ghost" className="flex-1 sm:flex-initial" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    );
  }

  const isLoading = categories.isPending || states.isPending;
  const hasError = categories.isError || states.isError;

  return (
    <div>
      <div className="border-b border-primary/10 bg-gradient-to-br from-[#EEF4FF] via-[#E6EFFF] to-[#DCEAFF] px-5 py-3 pr-12">
        <DialogHeader className="gap-0.5 text-left sm:text-left">
          <DialogTitle className="text-base font-semibold tracking-tight text-foreground">
            Create your business page
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Buyers find you by name, category and city. You can add the rest later.
          </DialogDescription>
        </DialogHeader>
      </div>

      <div className="px-5 py-3.5">
        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-44 w-full rounded-2xl" />
            <Skeleton className="h-36 w-full rounded-2xl" />
          </div>
        ) : hasError || !categories.data || !states.data ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-border bg-card p-6 text-center">
            <p className="text-sm text-muted-foreground">
              Could not load categories and locations. Try again.
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="ghost" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={() => {
                  if (categories.isError) void categories.refetch();
                  if (states.isError) void states.refetch();
                }}
              >
                Try again
              </Button>
            </div>
          </div>
        ) : (
          <BusinessForm
            mode="create"
            stepped
            categories={categories.data}
            states={states.data}
            onCreated={handleCreated}
            onCancel={onClose}
          />
        )}
      </div>
    </div>
  );
}
