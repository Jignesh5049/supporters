import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const ICON_SIZES = {
  sm: 'size-8 rounded-xl',
  md: 'size-9 rounded-xl',
  lg: 'size-12 rounded-2xl',
} as const;

const SVG_SIZES = {
  sm: 'size-4',
  md: 'size-5',
  lg: 'size-6',
} as const;

const TEXT_SIZES = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-2xl',
} as const;

/** Supporters geometric cobalt-blue badge + crisp dark wordmark. */
export function BrandLogo({ size = 'md', showWordmark = true, className = '' }: BrandLogoProps) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-[#2563EB] to-[#1D4ED8] text-white shadow-xs ${ICON_SIZES[size]}`}
      >
        <svg className={SVG_SIZES[size]} viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M12 2.5L4.5 6.4v5.5c0 4.9 3.2 9.4 7.5 10.6 4.3-1.2 7.5-5.7 7.5-10.6V6.4L12 2.5z"
            fill="currentColor"
            fillOpacity="0.24"
          />
          <circle cx="9.5" cy="10.5" r="2.2" fill="currentColor" />
          <circle cx="15" cy="9" r="1.5" fill="#93C5FD" />
          <path
            d="M6.8 16.2c.6-2 2.4-3.2 4.5-3.2 2 0 3.7 1.1 4.4 3.1"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </span>
      {showWordmark && (
        <span className={`font-semibold tracking-tight text-foreground ${TEXT_SIZES[size]}`}>
          Supporters
        </span>
      )}
    </span>
  );
}
