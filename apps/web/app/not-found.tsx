import { Button } from '@supporters/ui-web/components/button';
import { SearchX } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found', robots: { index: false } };

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-20 text-center">
      <span className="flex size-14 items-center justify-center rounded-2xl border border-border bg-muted text-primary">
        <SearchX className="size-7" aria-hidden />
      </span>
      <h1 className="text-title font-bold text-foreground">We could not find that page</h1>
      <p className="text-body-sm text-muted-foreground">
        The link may be old, or the business, product or post may have been removed.
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild>
          <Link href="/">Go to the feed</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/discover">Discover businesses</Link>
        </Button>
      </div>
    </div>
  );
}
