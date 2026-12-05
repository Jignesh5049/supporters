import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, Instrument_Sans } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/context/AppContext';
import { HeaderWithSession } from '@/components/layout/header-with-session';
import { ChatRealtimeWithSession } from '@/components/layout/chat-realtime-with-session';
import { QueryProvider } from '@/components/providers/query-provider';
import { MobileNavigation } from '@/components/layout/MobileNavigation';
import { Toaster } from '@supporters/ui-web/components/sonner';
import { EnquiryModal } from '@/components/common/EnquiryModal';
import { AuthModal } from '@/features/auth/auth-modal';
import { BusinessOnboardingModal } from '@/features/business/business-onboarding-modal';

export const metadata: Metadata = {
  title: {
    template: '%s | Supporters',
    default: 'Supporters - Social Commerce & Business Discovery Platform',
  },
  description:
    'Supporters connects manufacturers, retailers, distributors, wholesalers, and service providers across India with modern social discovery and direct business networking.',
  keywords: [
    'Supporters',
    'B2B marketplace India',
    'social commerce',
    'business discovery',
    'Ahmedabad manufacturers',
    'Surat textile wholesale',
    'Indian suppliers',
  ],
  authors: [{ name: 'Supporters India' }],
  creator: 'Supporters Technologies India Pvt Ltd',
  openGraph: {
    title: 'Supporters - Social Commerce & Business Discovery Platform',
    description:
      'Connect with verified Indian manufacturers, suppliers, and service providers. Discover products inside social feeds and enquire directly.',
    url: 'https://supporters.in',
    siteName: 'Supporters',
    type: 'website',
  },
  robots: {
    index: true,
    follow: true,
  },
};

// Every page renders per request: the CSP nonce (proxy.ts) can only be applied to HTML that is
// rendered with that request's headers, never to a prerendered one.
export const dynamic = 'force-dynamic';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

import React, { Suspense } from 'react';
import { AppShellWithSession } from '@/components/layout/app-shell-with-session';
import { ChromeGate } from '@/components/layout/ChromeGate';
import { NavigationProgress } from '@/components/layout/NavigationProgress';

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-instrument-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`min-h-full antialiased bg-background ${instrumentSans.variable} ${ibmPlexMono.variable}`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <QueryProvider>
          <AppProvider>
            <Suspense fallback={null}>
              <NavigationProgress />
            </Suspense>
            <Suspense fallback={null}>
              <ChatRealtimeWithSession />
            </Suspense>
            <ChromeGate>
              <Suspense fallback={<div className="h-16 bg-card border-b border-border" />}>
                <HeaderWithSession />
              </Suspense>
            </ChromeGate>
            <div className="flex-1 flex flex-col">
              <Suspense fallback={null}>
                <AppShellWithSession>{children}</AppShellWithSession>
              </Suspense>
            </div>
            <Suspense fallback={null}>
              <MobileNavigation />
            </Suspense>
            <Toaster position="bottom-right" richColors closeButton />
            <EnquiryModal />
            <AuthModal />
            <BusinessOnboardingModal />
          </AppProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
