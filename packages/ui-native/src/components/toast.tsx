import { Icon } from '@supporters/ui-native/components/icon';
import { NativeOnlyAnimatedView } from '@supporters/ui-native/components/native-only-animated-view';
import { cn } from '@supporters/ui-native/lib/utils';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react-native';
import * as React from 'react';
import { AccessibilityInfo, Pressable, Text, View } from 'react-native';
import { FadeInUp, FadeOutUp, ReduceMotion } from 'react-native-reanimated';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: number;
  message: string;
  variant: ToastVariant;
}

const DEFAULT_DURATION_MS = 3500;

/**
 * One toast at a time, held outside React so any code (a mutation's onError, a service) can
 * call `showToast` without a context provider. Render a single `<Toaster />` near the root.
 */
let current: ToastMessage | null = null;
let nextId = 1;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function dismissToast(): void {
  clearTimeout(timer);
  current = null;
  emit();
}

export function showToast(
  message: string,
  variant: ToastVariant = 'success',
  durationMs = DEFAULT_DURATION_MS,
): number {
  clearTimeout(timer);
  const toast = { id: nextId++, message, variant };
  current = toast;
  emit();
  // Screen readers get the message even if focus is elsewhere.
  AccessibilityInfo.announceForAccessibility(message);
  timer = setTimeout(() => {
    if (current?.id === toast.id) dismissToast();
  }, durationMs);
  return toast.id;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useToast(): ToastMessage | null {
  return React.useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

const VARIANT = {
  success: { box: 'bg-success', text: 'text-success-foreground', icon: CheckCircle2 },
  error: { box: 'bg-destructive', text: 'text-destructive-foreground', icon: AlertCircle },
  info: { box: 'bg-foreground', text: 'text-background', icon: Info },
} as const;

/** Renders the current toast. `top` is the offset from the screen top (safe-area inset + header). */
function Toaster({ top = 0, className }: { top?: number; className?: string }) {
  const toast = useToast();
  if (!toast) return null;
  const style = VARIANT[toast.variant];
  return (
    <View
      pointerEvents="box-none"
      className="absolute left-4 right-4 z-50 items-center"
      style={{ top }}
    >
      <NativeOnlyAnimatedView
        entering={FadeInUp.duration(200).reduceMotion(ReduceMotion.System)}
        exiting={FadeOutUp.duration(150).reduceMotion(ReduceMotion.System)}
        className="max-w-full"
      >
        <Pressable
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessibilityLabel={toast.message}
          accessibilityHint="Double tap to dismiss"
          onPress={dismissToast}
          // A toast is small; the whole pill is the 44pt dismiss target.
          className={cn(
            'min-h-11 max-w-full flex-row items-center gap-2 rounded-full px-4 py-2 shadow-lg shadow-black/20',
            style.box,
            className,
          )}
        >
          <Icon as={style.icon} className={cn('size-4 shrink-0', style.text)} />
          <Text className={cn('shrink text-sm font-semibold', style.text)}>{toast.message}</Text>
        </Pressable>
      </NativeOnlyAnimatedView>
    </View>
  );
}

export { Toaster };
