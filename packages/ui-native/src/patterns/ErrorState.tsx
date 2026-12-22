import * as React from 'react';
import { EmptyState, type EmptyStateProps } from './EmptyState';

export interface ErrorStateProps extends Omit<
  EmptyStateProps,
  'title' | 'actionLabel' | 'onAction'
> {
  title?: string;
  /** Set while the user is offline so the copy says why nothing loaded. */
  offline?: boolean;
  onRetry?: () => void;
}

/** What a list or detail screen shows when its query failed: a message and a retry button. */
export function ErrorState({
  title,
  description,
  offline = false,
  onRetry,
  ...props
}: ErrorStateProps) {
  return (
    <EmptyState
      title={title ?? (offline ? "You're offline" : "Couldn't load this")}
      description={
        description ??
        (offline ? 'Check your connection and try again.' : 'Something went wrong. Try again.')
      }
      actionLabel={onRetry ? 'Try again' : undefined}
      onAction={onRetry}
      {...props}
    />
  );
}
