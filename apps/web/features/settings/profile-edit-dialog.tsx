'use client';

import type { Me, State } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@supporters/ui-web/components/dialog';
import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { ProfileEditForm } from './profile-edit-form';

interface ProfileEditDialogProps {
  me: Me;
  states: State[];
}

export function ProfileEditDialog({ me, states }: ProfileEditDialogProps) {
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline">
          <Pencil aria-hidden />
          Edit profile
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg rounded-2xl">
        <DialogHeader>
          <DialogTitle>Edit profile details</DialogTitle>
          <DialogDescription>
            Update your name, date of birth, or home city on Supporters.
          </DialogDescription>
        </DialogHeader>
        <ProfileEditForm
          me={me}
          states={states}
          onSaved={() => setOpen(false)}
          onCancel={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
