import { Skeleton } from '@supporters/ui-web/components/skeleton';

export default function AppLoading() {
  return (
    <div
      className="mx-auto w-full max-w-4xl space-y-5 py-2 animate-in fade-in duration-150"
      aria-busy="true"
      aria-label="Loading page"
    >
      <div className="flex items-center gap-3">
        <div className="size-8 rounded-xl bg-primary-soft flex items-center justify-center">
          <div className="size-4 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-3 w-28" />
        </div>
      </div>

      <div className="rounded-3xl border border-border bg-card p-5 space-y-4 shadow-xs">
        <div className="flex items-center gap-3">
          <Skeleton className="size-11 rounded-2xl" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>

      <div className="rounded-3xl border border-border bg-card p-5 space-y-3 shadow-xs">
        <div className="flex items-center gap-3">
          <Skeleton className="size-11 rounded-2xl" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-32 w-full rounded-2xl" />
      </div>
    </div>
  );
}
