import { Toaster, showToast as showUiToast } from '@supporters/ui-native/components/toast';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useToastStore } from '../stores/toast-store';

/**
 * Bridges the app's toast store (`showToast`, `useShowToast`) to the shared ui-native toast, which
 * owns the look, timing and screen-reader announcement. Callers keep using the store.
 */
export function Toast() {
  const insets = useSafeAreaInsets();
  const toast = useToastStore((state) => state.toast);

  useEffect(() => {
    if (toast) showUiToast(toast.message, toast.type);
  }, [toast]);

  return <Toaster top={insets.top + 58} />;
}
