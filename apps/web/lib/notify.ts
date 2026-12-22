import { toast } from '@supporters/ui-web/components/sonner';

export type NotifyKind = 'success' | 'info' | 'error';

/** A Sonner toast by kind: the one place the app's messages go through. */
export function notify(message: string, kind: NotifyKind = 'success') {
  toast[kind](message);
}
