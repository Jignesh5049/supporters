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
        <div className="space-y-2 rounded-2xl border border-highlight/25 bg-highlight/5 p-4">
          <div className="flex items-center gap-2">
            <span className="flex size-8 items-center justify-center rounded-lg bg-highlight text-white">
              <Gift className="size-4" aria-hidden />
            </span>
            <h2 className="text-caption font-bold text-highlight uppercase">Invite and earn</h2>
          </div>
          <p className="text-body-sm text-muted-foreground">
            Invite fellow business owners. When a business you referred buys Premium, you earn a
            reward in your wallet.
          </p>
          <Link
            href="/referral"
            className="flex items-center gap-1 text-caption font-semibold text-highlight hover:underline"
          >
            Open referrals
            <ArrowRight className="size-3.5" aria-hidden />
          </Link>
        </div>

        <div className="space-y-2 rounded-2xl border border-border bg-card p-4">
          <div className="flex items-center gap-2">
            <Compass className="size-4 text-primary" aria-hidden />
            <h2 className="text-body-sm font-bold text-foreground">Find businesses</h2>
          </div>
          <p className="text-body-sm text-muted-foreground">
            Search suppliers by category and city, then follow the ones you want in your feed.
          </p>
          <Link
            href="/discover?tab=businesses"
            className="text-caption font-semibold text-primary hover:underline"
          >
            Discover businesses
          </Link>
        </div>

        <nav
          aria-label="About Supporters"
          className="flex flex-wrap gap-x-2 gap-y-1 px-1 pt-2 text-caption text-muted-foreground"
        >
          <Link href="/about" className="hover:underline">
            About
          </Link>
          <span aria-hidden>·</span>
          <Link href="/privacy" className="hover:underline">
            Privacy
          </Link>
          <span aria-hidden>·</span>
          <Link href="/terms" className="hover:underline">
            Terms
          </Link>
          <span aria-hidden>·</span>
          <Link href="/help" className="hover:underline">
            Help
          </Link>
        </nav>
      </div>
    </aside>
  );
}
