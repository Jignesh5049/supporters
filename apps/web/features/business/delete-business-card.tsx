'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@supporters/ui-web/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@supporters/ui-web/components/dialog';
import { Input } from '@supporters/ui-web/components/input';
import { Label } from '@supporters/ui-web/components/label';
import { Loader2, Trash2 } from 'lucide-react';
import { deleteBusiness } from '@/features/business/business-api';
import { ApiError, errorMessage } from '@/lib/api/errors';
import { notify } from '@/lib/notify';

export function DeleteBusinessCard({ businessName }: { businessName: string }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [confirmation, setConfirmation] = useState('');

  const remove = useMutation({
    mutationFn: deleteBusiness,
    onSuccess: () => {
      setOpen(false);
      setConfirmation('');
      queryClient.clear();
      notify('Your business page has been deleted.', 'success');
      router.replace('/');
      router.refresh();
    },
  });

  const canConfirm = confirmation.trim().toUpperCase() === 'DELETE';
  const errorText = remove.error
    ? remove.error instanceof ApiError && remove.error.status === 409
      ? (remove.error.detail ?? remove.error.message)
      : errorMessage(remove.error)
    : null;

  function handleOpenChange(nextOpen: boolean) {
    if (remove.isPending) return;
    setOpen(nextOpen);
    if (!nextOpen) {
      setConfirmation('');
      remove.reset();
    }
  }

  return (
    <section className="space-y-4 rounded-3xl border border-destructive/25 bg-card p-6 shadow-xs">
      <div className="space-y-2">
        <div className="flex items-center gap-2.5">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <Trash2 className="size-4" aria-hidden />
          </span>
          <h2 className="text-base font-semibold tracking-tight text-destructive">
            Delete business page
          </h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Deleting <span className="font-semibold text-foreground">{businessName}</span> permanently
          removes your business page along with its products, services, posts, followers, enquiries,
          and reviews. Your personal account and wallet remain active, and you can create a new
          business page later.
        </p>
      </div>

      <Button
        type="button"
        variant="destructive"
        className="rounded-full px-5 shadow-xs"
        onClick={() => setOpen(true)}
      >
        <Trash2 aria-hidden />
        Delete business page
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Delete {businessName}?</DialogTitle>
            <DialogDescription>
              This permanently deletes your business page and all of its products, services, posts,
              enquiries, followers, and reviews. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2">
            <Label htmlFor="delete-business-confirm">
              Type <span className="font-mono font-semibold">DELETE</span> to confirm
            </Label>
            <Input
              id="delete-business-confirm"
              value={confirmation}
              onChange={(event) => setConfirmation(event.target.value)}
              placeholder="DELETE"
              autoComplete="off"
              disabled={remove.isPending}
            />
            {errorText && (
              <p role="alert" className="text-sm text-destructive">
                {errorText}
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              className="rounded-full px-5"
              onClick={() => handleOpenChange(false)}
              disabled={remove.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              className="rounded-full px-5"
              disabled={!canConfirm || remove.isPending}
              onClick={() => remove.mutate()}
            >
              {remove.isPending ? (
                <>
                  <Loader2 aria-hidden className="animate-spin" />
                  Deleting...
                </>
              ) : (
                'Permanently delete'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
