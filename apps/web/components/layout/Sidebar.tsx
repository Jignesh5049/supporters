'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useUnreadNotifications } from '@/features/notifications/use-notifications';
import { useApp } from '@/context/AppContext';
import { useUnreadCount } from '@/features/messaging/use-chat';
import { Avatar } from '@/components/common/Avatar';
import type { ChromeViewer } from './viewer-types';
import {
  Home,
  Compass,
  Bookmark,
  MessageSquare,
  Bell,
  Building,
  Package,
  HelpCircle,
  Gift,
  Crown,
  Settings,
  FileQuestion,
  Wallet,
  FileText,
  ClipboardList,
  Send,
  Zap,
  ChevronRight,
  ArrowRight,
  Store,
} from 'lucide-react';

function SidebarInner({ viewer }: { viewer: ChromeViewer | null }) {
  const pathname = usePathname();
  const { openAuthModal, openBusinessOnboardingModal } = useApp();
  const unreadNotificationsCount = useUnreadNotifications();
  const unreadMessagesCount = useUnreadCount();

  const handleAddBusiness = () => {
    if (viewer) {
      openBusinessOnboardingModal();
    } else {
      openAuthModal({ view: 'login', afterAuth: 'onboard-business' });
    }
  };

  const mainLinks = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Discover', href: '/discover', icon: Compass },
    { label: 'Saved', href: '/saved', icon: Bookmark },
    { label: 'Sent enquiries', href: '/enquiries', icon: Send },
    { label: 'Requirements', href: '/requirements', icon: ClipboardList },
    {
      label: 'Messages',
      href: '/messages',
      icon: MessageSquare,
      badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
      isDot: false,
    },
    {
      label: 'Notifications',
      href: '/notifications',
      icon: Bell,
      badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : undefined,
      isDot: true,
    },
  ];

  const businessLinks = [
    { label: 'Business Hub', href: '/business/manage', icon: Building },
    { label: 'Manage Posts', href: '/business/posts', icon: FileText },
    { label: 'My Products', href: '/business/products', icon: Package },
    { label: 'My Services', href: '/business/services', icon: Zap },
    { label: 'My Enquiries', href: '/business/enquiries', icon: FileQuestion },
  ];

  const utilityLinks = [
    { label: 'Settings', href: '/settings', icon: Settings },
    { label: 'Help & Support', href: '/help', icon: HelpCircle },
  ];

  const isPromoPremium = Boolean(viewer?.hasBusiness && !viewer.isPremium);

  return (
    <aside className="w-64 shrink-0 hidden lg:block sticky top-20 self-start h-[calc(100vh-5.5rem)] z-30">
      <div className="h-full overflow-y-auto no-scrollbar space-y-3 pb-6 pr-1">
        {/* User Mini Profile / Sign In Card */}
        {viewer ? (
          <Link
            href="/profile"
            className="flex items-center gap-3 p-3 bg-card hover:bg-muted/60 border border-border rounded-2xl transition-colors shadow-xs group"
          >
            <Avatar name={viewer.name} size="md" isPremium={viewer.isPremium} />
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                {viewer.name}
              </h4>
              <p className="text-xs text-muted-foreground truncate">Your profile</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => openAuthModal({ view: 'login' })}
            className="w-full text-left flex items-center gap-3 p-3 bg-card hover:bg-muted/60 border border-border rounded-2xl transition-colors shadow-xs group"
          >
            <span className="size-10 rounded-xl bg-primary-soft text-primary flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </span>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                Sign in
              </h4>
              <p className="text-xs text-muted-foreground truncate">to manage your account</p>
            </div>
            <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
          </button>
        )}

        {/* Main Navigation Surface */}
        <div className="bg-card border border-border rounded-2xl p-2 shadow-xs">
          <nav className="space-y-0.5" aria-label="Main navigation">
            {mainLinks.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/' ? pathname === '/' : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm transition-colors ${
                    isActive
                      ? 'bg-primary-soft text-primary font-semibold'
                      : 'text-foreground/85 font-medium hover:bg-muted hover:text-primary'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-primary' : 'text-muted-foreground'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>
                  {item.badge !== undefined &&
                    (item.isDot ? (
                      <span className="flex items-center">
                        <span className="size-2 rounded-full bg-rose-500" aria-hidden />
                        <span className="sr-only">{item.badge} unread</span>
                      </span>
                    ) : (
                      <span className="text-[11px] font-medium tabular-nums bg-primary text-primary-foreground px-1.5 py-0.5 rounded-full">
                        {item.badge}
                      </span>
                    ))}
                </Link>
              );
            })}
          </nav>

          {/* Business Section: Full Business Suite when user owns a business; Add Business CTA otherwise */}
          {viewer?.hasBusiness ? (
            <div className="pt-4 mt-3 border-t border-border">
              <p className="px-3 text-xs font-medium text-muted-foreground mb-1.5">
                Business suite
              </p>
              <nav className="space-y-0.5" aria-label="Business suite">
                {businessLinks.map((item) => {
                  const Icon = item.icon;
                  const isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
                        isActive
                          ? 'bg-primary-soft text-primary font-semibold'
                          : 'text-foreground/85 font-medium hover:bg-muted hover:text-primary'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-primary' : 'text-muted-foreground'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
          ) : (
            <div className="pt-4 mt-3 border-t border-border">
              <p className="px-3 text-xs font-medium text-muted-foreground mb-1.5">
                For businesses
              </p>
              <button
                type="button"
                onClick={handleAddBusiness}
                className={`w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm transition-colors group ${
                  pathname === '/onboarding/business'
                    ? 'bg-primary-soft text-primary font-semibold'
                    : 'bg-primary-soft/55 hover:bg-primary-soft text-primary font-semibold'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="size-7 rounded-lg bg-card text-primary flex items-center justify-center shadow-xs shrink-0">
                    <Store className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <span className="block truncate leading-tight">Add Business</span>
                    <span className="block text-[11px] font-normal text-muted-foreground truncate">
                      List products & services
                    </span>
                  </div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          )}

          {/* Grow & Upgrade Section */}
          <div className="pt-4 mt-3 border-t border-border">
            <p className="px-3 text-xs font-medium text-muted-foreground mb-1.5">Grow & upgrade</p>
            <nav className="space-y-0.5" aria-label="Grow and upgrade">
              <Link
                href="/wallet"
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
                  pathname.startsWith('/wallet')
                    ? 'bg-primary-soft text-primary font-semibold'
                    : 'text-foreground/85 font-medium hover:bg-muted hover:text-primary'
                }`}
              >
                <Wallet
                  className={`w-4 h-4 shrink-0 ${
                    pathname.startsWith('/wallet') ? 'text-primary' : 'text-muted-foreground'
                  }`}
                />
                <span>App Wallet</span>
              </Link>
              <Link
                href="/referral"
                className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
                  pathname.startsWith('/referral')
                    ? 'bg-primary-soft text-primary font-semibold'
                    : 'text-foreground/85 font-medium hover:bg-muted hover:text-primary'
                }`}
              >
                <Gift
                  className={`w-4 h-4 shrink-0 ${
                    pathname.startsWith('/referral') ? 'text-primary' : 'text-muted-foreground'
                  }`}
                />
                <span>Refer & Earn</span>
              </Link>
              {viewer?.hasBusiness && (
                <Link
                  href="/business/premium"
                  className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
                    pathname.startsWith('/business/premium')
                      ? 'bg-primary-soft text-primary font-semibold'
                      : 'text-foreground/85 font-medium hover:bg-muted hover:text-primary'
                  }`}
                >
                  <Crown
                    className={`w-4 h-4 shrink-0 ${
                      pathname.startsWith('/business/premium')
                        ? 'text-primary'
                        : 'text-muted-foreground'
                    }`}
                  />
                  <span>Supporters Premium</span>
                </Link>
              )}
            </nav>
          </div>

          {/* Utility Section */}
          <div className="pt-4 mt-3 border-t border-border">
            <nav className="space-y-0.5" aria-label="Account utilities">
              {utilityLinks.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-2 rounded-xl text-sm transition-colors ${
                      isActive
                        ? 'bg-primary-soft text-primary font-semibold'
                        : 'text-muted-foreground font-medium hover:bg-muted hover:text-foreground'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Bottom Ice-Blue Promo Card */}
        <Link
          href={isPromoPremium ? '/business/premium' : '/referral'}
          className="flex items-center gap-3 p-3.5 rounded-2xl bg-gradient-to-br from-[#EEF4FF] to-[#DFEAFF] border border-primary/15 shadow-xs hover:shadow-sm transition-shadow group"
        >
          <span className="size-9 rounded-xl bg-card text-primary flex items-center justify-center shadow-xs shrink-0">
            {isPromoPremium ? (
              <Crown className="w-4 h-4 text-primary" />
            ) : (
              <Gift className="w-4 h-4 text-primary" />
            )}
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">
              {isPromoPremium ? 'Grow your business' : 'Grow together'}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              {isPromoPremium
                ? 'Upgrade to Supporters Premium'
                : 'Invite businesses and earn rewards'}
            </p>
          </div>
          <ArrowRight className="w-4 h-4 text-primary shrink-0 transition-transform group-hover:translate-x-0.5" />
        </Link>
      </div>
    </aside>
  );
}

export function Sidebar({ viewer }: { viewer: ChromeViewer | null }) {
  return (
    <Suspense
      fallback={
        <aside className="w-64 shrink-0 hidden lg:block sticky top-20 self-start">
          <div className="h-96 bg-card border border-border rounded-2xl animate-pulse" />
        </aside>
      }
    >
      <SidebarInner viewer={viewer} />
    </Suspense>
  );
}
