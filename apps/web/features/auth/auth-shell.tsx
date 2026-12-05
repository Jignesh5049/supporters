import React, { type ReactNode } from 'react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { AuthHeroIllustration } from '@/components/common/Illustrations';

interface AuthShellProps {
  heroTitle: string;
  heroSubtitle: string;
  formTitle: string;
  formSubtitle: string;
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * Split-card authentication layout matching the airy ice-blue Supporters style.
 * Standalone: rendered without the global header or sidebar.
 */
export function AuthShell({
  heroTitle,
  heroSubtitle,
  formTitle,
  formSubtitle,
  footer,
  children,
}: AuthShellProps) {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#F3F6FD] px-4 py-12">
      {/* Subtle decorative corner waves */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 text-[#DCE8FF]"
        viewBox="0 0 400 400"
        fill="currentColor"
      >
        <circle cx="150" cy="150" r="150" fillOpacity="0.6" />
      </svg>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -bottom-24 h-[28rem] w-[28rem] text-[#DCE8FF]"
        viewBox="0 0 400 400"
        fill="currentColor"
      >
        <circle cx="240" cy="240" r="180" fillOpacity="0.55" />
      </svg>

      <div className="relative z-10 w-full max-w-[920px] overflow-hidden rounded-3xl border border-white/80 bg-card shadow-lg grid grid-cols-1 lg:grid-cols-12">
        {/* Left soft ice-blue illustration panel */}
        <div className="hidden lg:flex lg:col-span-5 flex-col justify-between bg-gradient-to-br from-[#EEF4FF] via-[#E4EEFF] to-[#D6E6FF] p-10">
          <div className="space-y-3">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground">{heroTitle}</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">{heroSubtitle}</p>
          </div>
          <div className="pt-8">
            <AuthHeroIllustration />
          </div>
        </div>

        {/* Right clean white form panel */}
        <div className="lg:col-span-7 flex flex-col justify-center bg-card p-7 sm:p-10 lg:p-12">
          <div className="mx-auto w-full max-w-md space-y-6">
            <div className="flex flex-col items-center text-center space-y-2.5">
              <BrandLogo size="lg" showWordmark={false} />
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">{formTitle}</h1>
              <p className="text-xs leading-relaxed text-muted-foreground max-w-xs">
                {formSubtitle}
              </p>
            </div>

            {children}

            {footer && (
              <div className="pt-1 text-center text-xs text-muted-foreground">{footer}</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
