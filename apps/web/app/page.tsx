import { Button } from '@supporters/ui-web/components/button';
import { ArrowRight, Building2, PenSquare, Store, User } from 'lucide-react';
import Link from 'next/link';
import { Suspense } from 'react';
import { z } from 'zod';
import { StorefrontIllustration } from '@/components/common/Illustrations';
import { RightSidebar } from '@/components/layout/RightSidebar';
import { OpenAuthModalButton, OpenBusinessOnboardingButton } from '@/features/auth/modal-triggers';
import { getMyBusiness } from '@/dal/my-business';
import { getSession } from '@/dal/session';
import { getFeedPage } from '@/dal/social';
import { PinnedRequirement } from '@/features/requirements/pinned-requirement';
import { FeedSkeleton, HomeFeed } from '@/features/social/home-feed';

/** The home feed: the first page renders on the server, the rest loads as you scroll. */
export default function HomePage({ searchParams }: PageProps<'/'>) {
  return (
    <div className="flex items-start justify-center gap-6 pb-12">
      <div className="min-w-0 max-w-2xl flex-1 space-y-5">
        <Suspense fallback={<FeedSkeleton />}>
          <Feed searchParams={searchParams} />
        </Suspense>
      </div>
      <RightSidebar />
    </div>
  );
}

async function Feed({ searchParams }: { searchParams: PageProps<'/'>['searchParams'] }) {
  const session = await getSession();
  // Guests may pick a city (`?city=<id>`); signed-in viewers get their own feed.
  const cityParam = (await searchParams).city;
  const parsedCity = z.uuid().safeParse(cityParam);
  const city = !session && parsedCity.success ? parsedCity.data : null;
  const [firstPage, business] = await Promise.all([
    getFeedPage(city ?? undefined),
    session ? getMyBusiness() : Promise.resolve(null),
  ]);
  const hasBusiness = business !== null;
  const firstName = session?.name.split(' ')[0] ?? session?.name ?? null;

  return (
    <>
      {/* Welcome Hero Banner (Image 2 style) */}
      <section className="relative overflow-hidden rounded-3xl border border-primary/10 bg-gradient-to-br from-[#EEF4FF] via-[#E6EFFF] to-[#D9E8FF] p-6 shadow-xs">
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-5">
          <div className="space-y-3 max-w-sm">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card/85 px-3 py-1 text-xs font-semibold text-primary shadow-2xs">
              <User className="size-3.5" aria-hidden />
              {hasBusiness ? 'Your business' : session ? 'Your account' : 'Welcome to Supporters'}
            </span>

            <div className="space-y-1">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {session ? `Welcome back, ${firstName}` : 'Welcome back'}
              </h1>
              <p className="text-sm leading-relaxed text-muted-foreground">
                {hasBusiness
                  ? `Manage ${business.name} and grow your business.`
                  : session
                    ? 'Discover verified suppliers or add your own business page.'
                    : 'Discover verified suppliers, compare products, and connect directly with businesses.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {hasBusiness ? (
                <>
                  <Button asChild size="sm" className="rounded-full px-4 shadow-xs">
                    <Link href="/create">
                      <PenSquare aria-hidden />
                      Create post
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="rounded-full bg-card/90 px-4"
                  >
                    <Link href="/business/manage">
                      <Building2 aria-hidden />
                      Business Hub
                    </Link>
                  </Button>
                </>
              ) : session ? (
                <>
                  <OpenBusinessOnboardingButton
                    isSignedIn
                    size="sm"
                    className="rounded-full px-4 shadow-xs"
                  >
                    <Store aria-hidden />
                    Add Business
                  </OpenBusinessOnboardingButton>
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="rounded-full bg-card/90 px-4"
                  >
                    <Link href="/requirements/new">
                      Post requirement
                      <ArrowRight aria-hidden />
                    </Link>
                  </Button>
                </>
              ) : (
                <>
                  <OpenAuthModalButton
                    view="login"
                    size="sm"
                    className="rounded-full px-4 shadow-xs"
                  >
                    Sign in
                    <ArrowRight aria-hidden />
                  </OpenAuthModalButton>
                  <OpenAuthModalButton
                    view="register"
                    size="sm"
                    variant="outline"
                    className="rounded-full bg-card/90 px-4"
                  >
                    Sign up
                  </OpenAuthModalButton>
                  <OpenBusinessOnboardingButton
                    isSignedIn={false}
                    size="sm"
                    variant="outline"
                    className="rounded-full bg-card/90 px-4"
                  >
                    <Store aria-hidden />
                    Add Business
                  </OpenBusinessOnboardingButton>
                </>
              )}
            </div>
          </div>

          <div className="hidden sm:flex shrink-0 items-center justify-center">
            <StorefrontIllustration className="max-w-[165px]" />
          </div>
        </div>
      </section>

      {hasBusiness && <PinnedRequirement />}
      <HomeFeed initialPage={firstPage} isSignedIn={session !== null} city={city} />
    </>
  );
}
