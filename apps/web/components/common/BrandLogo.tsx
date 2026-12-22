import React from 'react';
import Image from 'next/image';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const ICON_SIZES = {
  sm: 'size-8',
  md: 'size-9',
  lg: 'size-12',
} as const;

const LOGO_SIZES = {
  sm: 'h-7 w-auto',
  md: 'h-7 sm:h-8 md:h-9 w-auto',
  lg: 'h-12 w-auto',
} as const;

/** Supporters chain-link brand icon or full horizontal wordmark logo. */
export function BrandLogo({ size = 'md', showWordmark = true, className = '' }: BrandLogoProps) {
  if (!showWordmark) {
    return (
      <span className={`inline-flex shrink-0 items-center select-none ${className}`}>
        <Image
          src="/images/supporters-icon.png"
          alt="Supporters"
          width={512}
          height={512}
          loading="eager"
          unoptimized
          className={`shrink-0 object-contain ${ICON_SIZES[size]}`}
        />
      </span>
    );
  }

  return (
    <span className={`inline-flex shrink-0 items-center select-none ${className}`}>
      <Image
        src="/images/supporters-logo.png"
        alt="Supporters"
        width={724}
        height={131}
        loading="eager"
        unoptimized
        className={`shrink-0 object-contain ${LOGO_SIZES[size]}`}
      />
    </span>
  );
}
