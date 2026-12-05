'use client';

import type { Me, State } from '@supporters/shared';
import { Button } from '@supporters/ui-web/components/button';
import { Checkbox } from '@supporters/ui-web/components/checkbox';
import { Skeleton } from '@supporters/ui-web/components/skeleton';
import { toast } from '@supporters/ui-web/components/sonner';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight, LogOut, Pencil } from 'lucide-react';
import Link from 'next/link';
import { type ReactNode, useId, useState } from 'react';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import { useLogout } from '@/features/auth/auth-api';
import {
  notificationKeys,
  notificationPrefsQueryOptions,
  notificationsApi,
} from '@/features/notifications/notifications-api';
import { errorMessage } from '@/lib/api/errors';
import { ContactVisibility, type ContactVisibilityBusiness } from './contact-visibility';
import { PREF_CATEGORIES, PREF_CHANNELS, prefCell, prefChange } from './prefs-view';
import { ProfileEditForm } from './profile-edit-form';

const memberSince = (iso: string) =>
  new Date(iso).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });

const formatDob = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

/** `/settings`: the real account, notification preferences, privacy, and links to everything else. */
export function SettingsScreen({
  me,
  business,
  states = [],
}: {
  me: Me;
  business: ContactVisibilityBusiness | null;
  states?: State[];
}) {
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const logout = useLogout();

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-12">
      <header>
        <h1 className="text-title font-bold text-foreground">Settings</h1>
        <p className="text-body-sm text-muted-foreground">
          Your account, notifications, privacy and where to find help.
        </p>
      </header>

      <Section title="Account">
        {editingProfile ? (
          <ProfileEditForm
            me={me}
            states={states}
            onSaved={() => setEditingProfile(false)}
            onCancel={() => setEditingProfile(false)}
          />
        ) : (
          <>
            <dl className="grid gap-3 sm:grid-cols-2">
              <Fact label="Name" value={me.name} />
              <Fact label="Mobile number" value={me.phone} />
              <Fact
                label="Date of birth"
                value={me.dateOfBirth ? formatDob(me.dateOfBirth) : 'Not added'}
              />
              <Fact
                label="Email"
                value={
                  me.email ? `${me.email}${me.emailVerified ? '' : ' (not verified)'}` : 'Not added'
                }
              />
              <Fact label="Member since" value={memberSince(me.createdAt)} />
            </dl>
            <p className="text-caption text-muted-foreground">
              To change your registered mobile number, contact support from the Help Center.
            </p>
          </>
        )}
        <div className="flex flex-wrap gap-2 border-t border-border pt-4">
          {!editingProfile && (
            <Button type="button" variant="outline" onClick={() => setEditingProfile(true)}>
              <Pencil aria-hidden />
              Edit profile
            </Button>
          )}
          {/* A password change goes through the SMS code flow: there is no signed-in change route. */}
          <Button asChild variant="outline">
            <Link href="/forgot-password">Change password</Link>
          </Button>
          <Button type="button" variant="outline" onClick={() => setConfirmingSignOut(true)}>
            <LogOut aria-hidden />
            Sign out
          </Button>
        </div>
      </Section>

      <Section
        title="Notifications"
        description="In-app notifications are always on. Choose what also reaches you by push or email."
      >
        <NotificationPrefsTable />
      </Section>

      <Section title="Privacy">
        {business ? (
          <ContactVisibility business={business} />
        ) : (
          <p className="text-body-sm text-muted-foreground">
            Your account details are never shown publicly. If you create a business page, you choose
            here whether its phone and email are visible.
          </p>
        )}
      </Section>

      <Section title="Business and billing">
        <LinkRow href="/business/manage" label="Business Hub" />
        <LinkRow href="/business/premium" label="Supporters Premium and invoices" />
        <LinkRow href="/wallet" label="Wallet and withdrawals" />
      </Section>

      <Section title="Help and legal">
        <LinkRow href="/help" label="Help Center and FAQs" />
        <LinkRow href="/report-problem" label="Report a problem" />
        <LinkRow href="/privacy" label="Privacy Policy" />
        <LinkRow href="/terms" label="Terms and Conditions" />
        <LinkRow href="/refund-policy" label="Refund and Cancellation Policy" />
        <LinkRow href="/community-guidelines" label="Community Guidelines" />
      </Section>

      {/*
        TODO(web-real-data): "Download my data" and "Delete my account" need POST /v1/me/export and
        POST /v1/me/delete, which are not on dev yet (api-account-deletion). Build the section here,
        under the privacy block, once their schemas land in @supporters/shared.
        TODO: "Active sessions" (list and revoke) needs a sessions API; none exists.
      */}

      <ConfirmDialog
        open={confirmingSignOut}
        onOpenChange={setConfirmingSignOut}
        title="Sign out of Supporters?"
        description="You will need to sign in again to use your account on this device."
        confirmLabel="Sign out"
        destructive
        onConfirm={() => logout.mutate()}
      />
    </div>
  );
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="space-y-4 rounded-2xl border border-border bg-card p-5"
    >
      <div>
        <h2 id={headingId} className="text-body font-bold text-foreground">
          {title}
        </h2>
        {description && <p className="text-body-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-muted px-3 py-2">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="text-body-sm font-semibold text-foreground">{value}</dd>
    </div>
  );
}

function LinkRow({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="flex items-center justify-between rounded-xl border border-border px-3 py-2.5 text-body-sm font-medium text-foreground hover:bg-muted"
    >
      <span>{label}</span>
      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
    </Link>
  );
}

function NotificationPrefsTable() {
  const client = useQueryClient();
  const query = useQuery(notificationPrefsQueryOptions);
  const save = useMutation({
    mutationFn: notificationsApi.savePrefs,
    onSuccess: (prefs) => client.setQueryData(notificationKeys.prefs, prefs),
    onError: (error) => toast.error(errorMessage(error)),
  });

  if (query.isPending) return <Skeleton className="h-48 w-full" aria-busy="true" />;
  if (query.isError) {
    return (
      <div role="alert" className="space-y-2 text-body-sm text-destructive">
        <p>{errorMessage(query.error)}</p>
        <Button type="button" variant="outline" size="sm" onClick={() => void query.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { prefs } = query.data;
  return (
    <table className="w-full text-left text-body-sm">
      <thead>
        <tr className="text-caption text-muted-foreground">
          <th scope="col" className="pb-2 font-medium">
            Category
          </th>
          {PREF_CHANNELS.map(({ channel, label }) => (
            <th key={channel} scope="col" className="w-20 pb-2 text-center font-medium">
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-border">
        {PREF_CATEGORIES.map(({ category, label, hint }) => (
          <tr key={category}>
            <th scope="row" className="py-2.5 pr-3 font-normal">
              <span className="block font-semibold text-foreground">{label}</span>
              <span className="block text-caption text-muted-foreground">{hint}</span>
            </th>
            {PREF_CHANNELS.map(({ channel, label: channelLabel }) => {
              const cell = prefCell(prefs, category, channel);
              return (
                <td key={channel} className="text-center">
                  <Checkbox
                    aria-label={`${label} by ${channelLabel.toLowerCase()}`}
                    checked={cell.enabled}
                    disabled={cell.isLocked || save.isPending}
                    onCheckedChange={(checked) => {
                      const change = prefChange(category, channel, checked === true);
                      if (change) save.mutate(change);
                    }}
                  />
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
