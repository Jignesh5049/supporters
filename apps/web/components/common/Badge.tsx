import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'accent' | 'neutral' | 'success' | 'outline';
  size?: 'sm' | 'md';
  className?: string;
}

export function Badge({ children, variant = 'neutral', size = 'md', className = '' }: BadgeProps) {
  const variantStyles = {
    primary: 'bg-primary-soft text-primary border border-primary/20',
    secondary: 'bg-info-soft text-sky-700 border border-info/25',
    accent: 'bg-highlight-soft text-highlight border border-highlight/20',
    neutral: 'bg-muted text-muted-foreground border border-border',
    success: 'bg-success-soft text-success border border-success/20',
    outline: 'bg-transparent text-muted-foreground border border-border',
  };

  const sizeStyles = {
    sm: 'text-xs px-2 py-0.5 rounded-md font-medium',
    md: 'text-xs px-2.5 py-1 rounded-md font-medium',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 leading-none ${variantStyles[variant]} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  );
}
