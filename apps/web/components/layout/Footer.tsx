import React from 'react';
import Link from 'next/link';
import { BrandLogo } from '@/components/common/BrandLogo';

export function Footer() {
  return (
    <footer className="w-full bg-card border-t border-border mt-16 pb-20 lg:pb-10 pt-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 pb-10 border-b border-border">
          {/* Brand info */}
          <div className="col-span-2">
            <Link href="/" className="inline-flex items-center">
              <BrandLogo size="sm" />
            </Link>
            <p className="text-xs text-muted-foreground mt-3 max-w-sm leading-relaxed">
              India&apos;s premier social-commerce and business discovery platform. Connecting
              manufacturers, wholesalers, and service providers through social discovery and
              transparent B2B collaboration.
            </p>
            <div className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
              <span>Network Active across 10+ Major Commercial Hubs</span>
            </div>
          </div>

          {/* Column 1: Discovery */}
          <div>
            <h4 className="text-xs font-medium text-foreground mb-3">Explore</h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="/search?type=product" className="hover:text-primary">
                  Browse Products
                </Link>
              </li>
              <li>
                <Link href="/search?type=service" className="hover:text-primary">
                  Verified Services
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-primary">
                  Business Directory
                </Link>
              </li>
              <li>
                <Link href="/saved" className="hover:text-primary">
                  Saved Listings
                </Link>
              </li>
              <li>
                <Link href="/create" className="hover:text-primary">
                  Post an Update
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 2: Growth */}
          <div>
            <h4 className="text-xs font-medium text-foreground mb-3">Platform</h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="/referral" className="hover:text-highlight text-highlight font-medium">
                  Invite & Earn
                </Link>
              </li>
              <li>
                <Link href="/business/premium" className="hover:text-primary">
                  Supporters Premium
                </Link>
              </li>
              <li>
                <Link href="/business/manage" className="hover:text-primary">
                  Business Suite
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-primary">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/help" className="hover:text-primary">
                  Help & FAQ
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Legal & Trust */}
          <div>
            <h4 className="text-xs font-medium text-foreground mb-3">Trust & Legal</h4>
            <ul className="space-y-2 text-xs text-muted-foreground">
              <li>
                <Link href="/privacy" className="hover:text-primary">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-primary">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-primary">
                  Refund & Cancellation
                </Link>
              </li>
              <li>
                <Link href="/community-guidelines" className="hover:text-primary">
                  Community Guidelines
                </Link>
              </li>
              <li>
                <Link href="/report-problem" className="hover:text-primary">
                  Report a Problem
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground">
          <p>© 2026 Supporters Technologies India Pvt Ltd. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span className="text-primary font-semibold">Proudly Built in India</span>
            <span>·</span>
            <span>v2.4.0 Production</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
