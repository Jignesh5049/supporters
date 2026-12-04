import { ArrowRight, Compass, Gift } from 'lucide-react';
import Link from 'next/link';

/** The home page's side column: the referral program and ways in. Nothing here is per-user data. */
export function RightSidebar() {
  return (
    <aside
      aria-label="Shortcuts"
      className="sticky top-20 z-30 hidden h-[calc(100vh-5.5rem)] w-80 shrink-0 self-start xl:block"
    >
      <div className="no-scrollbar h-full space-y-4 overflow-y-auto pr-1 pb-6">
        <div className="space-y-2.5 rounded-3xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Gift className="size-4" aria-hidden />
            </span>
            <h2 className="text-sm font-semibold text-foreground">Invite and earn</h2>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Invite fellow business owners. When a business you referred buys Premium, you earn a
            reward in your wallet.
          </p>
          <Link
            href="/referral"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Open referrals
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        <div className="space-y-2.5 rounded-3xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Compass className="size-4" aria-hidden />
            </span>
            <h2 className="text-sm font-semibold text-foreground">Find businesses</h2>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Search suppliers by category and city, then follow the ones you want in your feed.
          </p>
          <Link
            href="/discover?tab=businesses"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            Discover businesses
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        <nav
          aria-label="About Supporters"
          className="flex flex-wrap gap-x-2 gap-y-1 px-2 pt-1 text-xs text-muted-foreground"
        >
          <Link href="/about" className="hover:text-primary hover:underline">
            About
          </Link>
          <span aria-hidden>·</span>
          <Link href="/privacy" className="hover:text-primary hover:underline">
            Privacy
          </Link>
          <span aria-hidden>·</span>
          <Link href="/terms" className="hover:text-primary hover:underline">
            Terms
          </Link>
          <span aria-hidden>·</span>
          <Link href="/help" className="hover:text-primary hover:underline">
            Help
          </Link>
        </nav>
      </div>
    </aside>
  );
}
