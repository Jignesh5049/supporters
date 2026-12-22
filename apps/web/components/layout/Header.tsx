'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useUnreadNotifications } from '@/features/notifications/use-notifications';
import { useApp } from '@/context/AppContext';
import { useLogout } from '@/features/auth/auth-api';
import { searchHref } from '@/features/search/search-params';
import { Avatar } from '@/components/common/Avatar';
import { BrandLogo } from '@/components/common/BrandLogo';
import { ConfirmDialog } from '@/components/common/confirm-dialog';
import type { ChromeViewer } from './viewer-types';
import {
  Search,
  Bell,
  Plus,
  Menu,
  X,
  Compass,
  Bookmark,
  Building,
  Gift,
  Crown,
  Settings,
  HelpCircle,
  LogOut,
  ChevronRight,
  ChevronDown,
  Wallet,
  Store,
  User,
} from 'lucide-react';

export function Header({ viewer }: { viewer: ChromeViewer | null }) {
  const router = useRouter();
  const pathname = usePathname();
  const { openAuthModal, openBusinessOnboardingModal } = useApp();
  const [confirmingLogout, setConfirmingLogout] = useState(false);
  const unreadNotificationsCount = useUnreadNotifications();

  const logout = useLogout();
  const viewerName = viewer?.name ?? 'Guest';
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);

  const isDiscoverPage = pathname === '/discover' || pathname.startsWith('/discover/');

  const handleAddBusiness = () => {
    if (viewer) {
      openBusinessOnboardingModal();
    } else {
      openAuthModal({ view: 'login', afterAuth: 'onboard-business' });
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(searchHref({ q: searchQuery.trim() }));
  };

  const handleLogout = () => {
    setUserDropdownOpen(false);
    setConfirmingLogout(true);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-card/95 backdrop-blur-md border-b border-border/80">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand Identity */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 text-muted-foreground hover:text-foreground hover:bg-muted rounded-xl transition-colors"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>

          <Link href="/" className="group focus:outline-none">
            <BrandLogo size="md" />
          </Link>
        </div>

        {/* Center: Search Bar (Desktop) */}
        {!isDiscoverPage && (
          <div className="hidden md:flex flex-1 max-w-xl mx-2">
            <form onSubmit={handleSearchSubmit} className="w-full relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, services, or businesses"
                className="w-full pl-11 pr-4 py-2 bg-muted border border-transparent hover:border-border rounded-full text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:bg-card focus:border-primary/40 focus:ring-2 focus:ring-primary/15 transition-[background-color,border-color,box-shadow]"
              />
            </form>
          </div>
        )}

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          {/* Mobile search button */}
          {!isDiscoverPage && (
            <Link
              href="/discover"
              className="md:hidden p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-full transition-colors"
              aria-label="Search"
            >
              <Search className="w-5 h-5" />
            </Link>
          )}

          {/* Notifications */}
          {pathname !== '/notifications' && (
            <Link
              href="/notifications"
              className="relative p-2 text-muted-foreground hover:text-primary hover:bg-muted rounded-full transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadNotificationsCount > 0 && (
                <span className="absolute top-1 right-1 min-w-4 h-4 px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-card">
                  {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                </span>
              )}
            </Link>
          )}

          {/* Create Button */}
          <Link
            href="/create"
            className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 bg-primary hover:bg-primary-hover text-primary-foreground text-xs font-medium rounded-full shadow-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2]" />
            <span>Create</span>
          </Link>

          {!viewer && (
            <button
              type="button"
              onClick={() => openAuthModal({ view: 'login' })}
              className="inline-flex items-center justify-center px-4 py-2 bg-primary-soft hover:bg-primary/15 text-primary text-xs font-semibold rounded-full transition-colors"
            >
              Sign in
            </button>
          )}

          {/* User Profile Dropdown */}
          <div className="relative" hidden={!viewer}>
            <button
              type="button"
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-1.5 p-1 pr-2 rounded-full bg-muted/70 hover:bg-muted border border-border/70 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
              aria-expanded={userDropdownOpen}
              aria-label="User profile menu"
            >
              <Avatar name={viewerName} size="sm" isPremium={Boolean(viewer?.isPremium)} />
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block" />
            </button>

            {userDropdownOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setUserDropdownOpen(false)} />
                <div className="absolute right-0 mt-2 w-64 bg-card rounded-2xl border border-border shadow-lg z-50 py-2 animate-in fade-in duration-100">
                  <div className="px-4 py-3 border-b border-border">
                    <p className="text-sm font-bold text-foreground line-clamp-1">{viewerName}</p>
                    {viewer?.businessName && (
                      <p className="text-xs text-muted-foreground line-clamp-1 mt-0.5">
                        {viewer.businessName}
                      </p>
                    )}
                  </div>

                  <div className="py-1 text-sm text-foreground">
                    <Link
                      href="/profile"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center px-4 py-2 hover:bg-muted gap-2.5"
                    >
                      <User className="w-4 h-4 text-muted-foreground" />
                      <span>View Profile</span>
                    </Link>

                    {viewer?.hasBusiness ? (
                      <Link
                        href="/business/manage"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center px-4 py-2 hover:bg-muted gap-2.5"
                      >
                        <Building className="w-4 h-4 text-muted-foreground" />
                        <span>My Business Dashboard</span>
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setUserDropdownOpen(false);
                          handleAddBusiness();
                        }}
                        className="w-full flex items-center px-4 py-2 hover:bg-primary-soft/60 gap-2.5 text-primary font-medium text-left"
                      >
                        <Store className="w-4 h-4 text-primary" />
                        <span>Add Business</span>
                      </button>
                    )}

                    <Link
                      href="/wallet"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center px-4 py-2 hover:bg-muted gap-2.5 font-medium"
                    >
                      <Wallet className="w-4 h-4 text-muted-foreground" />
                      <span>App Wallet</span>
                    </Link>
                    <Link
                      href="/referral"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center px-4 py-2 hover:bg-muted gap-2.5 font-medium"
                    >
                      <Gift className="w-4 h-4 text-muted-foreground" />
                      <span>Refer & Earn (Up to ₹500)</span>
                    </Link>
                    {viewer?.hasBusiness && (
                      <Link
                        href="/business/premium"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center px-4 py-2 hover:bg-muted gap-2.5 font-medium"
                      >
                        <Crown className="w-4 h-4 text-muted-foreground" />
                        <span>Supporters Premium</span>
                      </Link>
                    )}
                    <Link
                      href="/settings"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center px-4 py-2 hover:bg-muted gap-2.5"
                    >
                      <Settings className="w-4 h-4 text-muted-foreground" />
                      <span>Settings</span>
                    </Link>
                  </div>

                  <div className="pt-1 border-t border-border">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center px-4 py-2 text-sm text-destructive hover:bg-destructive-soft gap-2.5 text-left font-medium"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Log Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmingLogout}
        onOpenChange={setConfirmingLogout}
        title="Sign out of Supporters?"
        description="You will need to sign in again to use your account on this device."
        confirmLabel="Log out"
        destructive
        onConfirm={() => logout.mutate()}
      />

      {/* Mobile Drawer Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-foreground/35 backdrop-blur-xs flex">
          <div className="w-4/5 max-w-sm bg-card h-full shadow-2xl flex flex-col animate-in slide-in-from-left duration-200">
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/60">
              <div className="flex items-center gap-2.5">
                <Avatar name={viewerName} size="sm" />
                <div>
                  <p className="text-sm font-bold text-foreground">{viewerName}</p>
                  {!viewer && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        openAuthModal({ view: 'login' });
                      }}
                      className="text-xs font-semibold text-primary hover:underline text-left"
                    >
                      Sign in to your account
                    </button>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 text-muted-foreground hover:text-foreground rounded-lg"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 border-b border-border">
              <form
                onSubmit={(e) => {
                  setMobileMenuOpen(false);
                  handleSearchSubmit(e);
                }}
              >
                <div className="relative">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Supporters..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-muted border border-border rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary"
                  />
                </div>
              </form>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1 text-sm font-medium text-foreground">
              <Link
                href="/"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted"
              >
                <span>Feed</span>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </Link>
              <Link
                href="/discover"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted"
              >
                <div className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-primary" />
                  <span>Discover</span>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </Link>
              <Link
                href="/saved"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted"
              >
                <div className="flex items-center gap-2.5">
                  <Bookmark className="w-4 h-4 text-primary" />
                  <span>Saved Items</span>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </Link>

              {viewer?.hasBusiness ? (
                <Link
                  href="/business/manage"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted"
                >
                  <div className="flex items-center gap-2.5">
                    <Building className="w-4 h-4 text-primary" />
                    <span>My Business</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </Link>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleAddBusiness();
                  }}
                  className="w-full flex items-center justify-between p-2.5 rounded-xl bg-primary-soft/60 text-primary font-semibold text-left"
                >
                  <div className="flex items-center gap-2.5">
                    <Store className="w-4 h-4 text-primary" />
                    <span>Add Business</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-primary" />
                </button>
              )}

              <Link
                href="/wallet"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted font-medium"
              >
                <div className="flex items-center gap-2.5">
                  <Wallet className="w-4 h-4 text-muted-foreground" />
                  <span>App Wallet</span>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </Link>
              <Link
                href="/referral"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted font-medium"
              >
                <div className="flex items-center gap-2.5">
                  <Gift className="w-4 h-4 text-muted-foreground" />
                  <span>Refer & Earn (Up to ₹500)</span>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </Link>
              {viewer?.hasBusiness && (
                <Link
                  href="/business/premium"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted font-medium"
                >
                  <div className="flex items-center gap-2.5">
                    <Crown className="w-4 h-4 text-muted-foreground" />
                    <span>Supporters Premium</span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </Link>
              )}
              <Link
                href="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted"
              >
                <div className="flex items-center gap-2.5">
                  <Settings className="w-4 h-4 text-muted-foreground" />
                  <span>Settings</span>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </Link>
              <Link
                href="/help"
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center justify-between p-2.5 rounded-xl hover:bg-muted"
              >
                <div className="flex items-center gap-2.5">
                  <HelpCircle className="w-4 h-4 text-muted-foreground" />
                  <span>Help & Support</span>
                </div>
                <ChevronRight className="w-4 h-4 text-muted-foreground" />
              </Link>
            </div>

            <div className="p-4 border-t border-border">
              <Link
                href="/create"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 py-2.5 bg-primary hover:bg-primary-hover text-primary-foreground font-semibold rounded-full text-sm active:scale-[0.98] transition-[transform,background-color] shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Create New Listing</span>
              </Link>
            </div>
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}
    </header>
  );
}
