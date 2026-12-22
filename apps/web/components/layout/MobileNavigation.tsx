'use client';

import React, { Suspense } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Compass, Plus, MessageSquare, User } from 'lucide-react';
import { useUnreadCount } from '@/features/messaging/use-chat';
import { isMobileNavHiddenRoute } from './routes';

function MobileNavigationInner() {
  const pathname = usePathname();
  const unreadMessagesCount = useUnreadCount();

  if (isMobileNavHiddenRoute(pathname)) {
    return null;
  }

  const navItems = [
    { label: 'Home', href: '/', icon: Home },
    { label: 'Discover', href: '/discover', icon: Compass },
    { label: 'Create', href: '/create', icon: Plus, isAction: true },
    {
      label: 'Messages',
      href: '/messages',
      icon: MessageSquare,
      badge: unreadMessagesCount > 0 ? unreadMessagesCount : undefined,
    },
    { label: 'Profile', href: '/profile', icon: User },
  ];

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-card/95 backdrop-blur-md border-t border-border px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href;

          if (item.isAction) {
            return (
              <Link
                key={item.label}
                href={item.href}
                className="flex flex-col items-center justify-center -mt-5 group focus:outline-none"
                aria-label="Create a post, product or service"
              >
                <div className="w-12 h-12 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-sm active:scale-[0.97] transition-[transform,background-color] ring-4 ring-card">
                  <Plus className="w-5 h-5 stroke-[2]" />
                </div>
                <span className="text-[10px] font-semibold text-primary mt-0.5">Create</span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl relative transition-colors active:scale-[0.97] ${
                isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2]' : 'stroke-[1.75]'}`} />
                {item.badge && (
                  <span className="absolute -top-1.5 -right-2 bg-primary text-primary-foreground text-[9px] font-semibold tabular-nums px-1.5 py-0.2 rounded-full border-2 border-card shadow-xs">
                    {item.badge}
                  </span>
                )}
              </div>
              <span
                className={`text-[10px] mt-0.5 ${isActive ? 'font-semibold text-primary' : 'font-medium'}`}
              >
                {item.label}
              </span>
              {isActive && <span className="w-1 h-1 rounded-full bg-primary mt-0.5" />}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function MobileNavigation() {
  return (
    <Suspense fallback={null}>
      <MobileNavigationInner />
    </Suspense>
  );
}
