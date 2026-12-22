import { AlertTriangle, Mail } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Report a problem' };

/**
 * There is no support-ticket API, so this page does not pretend to file one: it says where to
 * write, and points content reports to the Report button that does reach moderators.
 */
export default function ReportProblemPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4 pb-12">
      <div className="space-y-5 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
            <AlertTriangle className="size-5" aria-hidden />
          </span>
          <div>
            <h1 className="text-title font-bold text-foreground">Report a problem</h1>
            <p className="text-body-sm text-muted-foreground">
              Tell us what went wrong and we will look into it.
            </p>
          </div>
        </div>

        <section aria-labelledby="content-reports" className="space-y-1">
          <h2 id="content-reports" className="text-body font-bold text-foreground">
            A post, comment, message or business
          </h2>
          <p className="text-body-sm text-muted-foreground">
            Use the Report option on the item itself. It goes straight to our moderators with the
            content attached.
          </p>
        </section>

        <section aria-labelledby="other-problems" className="space-y-2">
          <h2 id="other-problems" className="text-body font-bold text-foreground">
            Anything else: your account, a payment or a bug
          </h2>
          <p className="text-body-sm text-muted-foreground">
            Email us from the address on your account. For a payment, include the invoice number.
          </p>
          <a
            href="mailto:support@supporters.in"
            className="inline-flex items-center gap-2 text-body-sm font-semibold text-primary hover:underline"
          >
            <Mail className="size-4" aria-hidden />
            support@supporters.in
          </a>
        </section>

        <p className="text-caption text-muted-foreground">
          Looking for an answer first? Try the{' '}
          <Link href="/help" className="font-semibold text-primary underline">
            Help Center
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
