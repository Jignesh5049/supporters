'use client';

import { Badge } from '@supporters/ui-web/components/badge';
import { Button } from '@supporters/ui-web/components/button';
import { cn } from '@supporters/ui-web/lib/utils';
import {
  BadgeCheck,
  BarChart3,
  Building2,
  Crown,
  Eye,
  FileQuestion,
  FileText,
  Package,
  Pencil,
  Settings,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BusinessLogo } from '@/components/catalog/business-logo';

export interface HubBusiness {
  name: string;
  slug: string;
  city: string;
  state: string;
  logoUrl: string | null;
  isVerified: boolean;
  isPremium: boolean;
}

const LINKS = [
  { label: 'Overview', href: '/business/manage', icon: Building2 },
  { label: 'Edit profile', href: '/business/edit', icon: Pencil },
  { label: 'Products', href: '/business/products', icon: Package },
  { label: 'Services', href: '/business/services', icon: Wrench },
  { label: 'Posts', href: '/business/posts', icon: FileText },
  { label: 'Enquiries', href: '/business/enquiries', icon: FileQuestion },
  { label: 'Analytics', href: '/business/analytics', icon: BarChart3 },
  { label: 'Verification', href: '/business/verification', icon: BadgeCheck },
  { label: 'Premium', href: '/business/premium', icon: Crown },
  { label: 'Settings', href: '/business/settings', icon: Settings },
];

export function HubHeader({ business }: { business: HubBusiness }) {
  const pathname = usePathname();
  return (
    <div className="overflow-hidden rounded-3xl border border-primary/15 bg-card shadow-xs">
      <div className="flex flex-col justify-between gap-4 bg-gradient-to-br from-[#EEF4FF] via-[#E6EFFF] to-[#D9E8FF] px-5 py-5 sm:flex-row sm:items-center sm:px-6">
        <div className="flex items-center gap-3.5">
          <BusinessLogo
            name={business.name}
            url={business.logoUrl}
            isPremium={business.isPremium}
          />
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-lg font-semibold tracking-tight text-foreground sm:text-xl">
                {business.name}
              </p>
              {business.isVerified && (
                <Badge className="rounded-full border border-primary/15 bg-card/90 text-primary shadow-2xs">
                  <BadgeCheck aria-hidden />
                  Verified
                </Badge>
              )}
              {business.isPremium && (
                <Badge className="rounded-full border border-amber-200/80 bg-amber-100/90 text-amber-800">
                  <Crown aria-hidden />
                  Premium
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground sm:text-sm">
              {business.city}, {business.state} · Business Hub
            </p>
          </div>
        </div>
        <Button
          asChild
          variant="outline"
          size="sm"
          className="self-start rounded-full bg-card/90 px-4 shadow-2xs hover:bg-card sm:self-auto"
        >
          <Link href={`/business/${business.slug}`}>
            <Eye aria-hidden />
            View public page
          </Link>
        </Button>
      </div>
      <nav
        aria-label="Business Hub"
        className="no-scrollbar overflow-x-auto border-t border-primary/10 bg-card px-4 py-2.5 sm:px-5"
      >
        <ul className="flex items-center gap-1.5">
          {LINKS.map(({ label, href, icon: Icon }) => {
            const isActive = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActive ? 'page' : undefined}
                  className={cn(
                    'flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-xs'
                      : 'text-muted-foreground hover:bg-primary-soft/60 hover:text-foreground',
                  )}
                >
                  <Icon className="size-3.5" aria-hidden />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
