'use client';

import * as Sentry from '@sentry/nextjs';
import { Button } from '@supporters/ui-web/components/button';
import { TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useEffect } from 'react';

/** A page or section threw while rendering. `digest` ties the report to the server log. */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <div
      role="alert"
      className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <TriangleAlert className="size-7" aria-hidden />
      </span>
      <h1 className="text-title font-bold text-foreground">Something went wrong</h1>
      <p className="text-body-sm text-muted-foreground">
        We could not load this page. Your data is safe. Try again, and if it keeps happening, let us
        know.
      </p>
      {error.digest && (
        <p className="text-caption text-muted-foreground">Reference: {error.digest}</p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={reset}>
          Try again
        </Button>
        <Button asChild variant="outline">
          <Link href="/report-problem">Report a problem</Link>
        </Button>
      </div>
    </div>
  );
}
