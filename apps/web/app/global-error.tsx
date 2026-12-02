'use client';

import * as Sentry from '@sentry/nextjs';
import { useEffect } from 'react';
import './globals.css';

/**
 * The last resort: the root layout itself failed, so this replaces it and must bring its own
 * `<html>` and `<body>`. Plain elements only; nothing here depends on providers or session.
 */
export default function GlobalError({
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
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#F7F8FC] p-6 text-[#111111]">
        <main role="alert" className="max-w-md space-y-4 text-center">
          <h1 className="text-2xl font-bold">Supporters ran into a problem</h1>
          <p className="text-sm text-[#667085]">
            Something went wrong on our side. Your data is safe. Reload the page, and if it keeps
            happening, email support@supporters.in.
          </p>
          {error.digest && <p className="text-xs text-[#667085]">Reference: {error.digest}</p>}
          <button
            type="button"
            onClick={reset}
            className="rounded-md bg-[#2E3192] px-4 py-2 text-sm font-medium text-white"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
