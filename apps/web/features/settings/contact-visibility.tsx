'use client';

import { Checkbox } from '@supporters/ui-web/components/checkbox';
import { toast } from '@supporters/ui-web/components/sonner';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import { updateBusiness } from '@/features/business/business-api';
import { errorMessage } from '@/lib/api/errors';

export interface ContactVisibilityBusiness {
  name: string;
  isContactPublic: boolean;
}

/** Whether the business phone and email show on its public page (`PATCH /v1/me/business`). */
export function ContactVisibility({ business }: { business: ContactVisibilityBusiness }) {
  const router = useRouter();
  const [isPublic, setIsPublic] = useState(business.isContactPublic);
  const save = useMutation({
    mutationFn: (next: boolean) => updateBusiness({ isContactPublic: next }),
    onSuccess: (updated) => {
      setIsPublic(updated.isContactPublic);
      toast.success(
        updated.isContactPublic
          ? 'Phone and email are now shown on your business page'
          : 'Phone and email are now hidden on your business page',
      );
      router.refresh();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  const id = useId();

  return (
    <div className="flex items-start gap-3">
      <Checkbox
        id={id}
        checked={isPublic}
        disabled={save.isPending}
        onCheckedChange={(checked) => save.mutate(checked === true)}
        className="mt-1"
      />
      <label htmlFor={id} className="space-y-0.5">
        <span className="block text-body-sm font-semibold text-foreground">
          Show contact details on {business.name}
        </span>
        <span className="block text-caption text-muted-foreground">
          Buyers can see the business phone and email on its public page. Turn this off to be
          reached only through enquiries and chat.
        </span>
      </label>
    </div>
  );
}
