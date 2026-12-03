import { Toaster, showToast } from '@supporters/ui-native/components/toast';
import { useEffect } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';

/**
 * Bridges the app's `showToast` (AppContext) to the shared ui-native toast, which owns the
 * look, timing and screen-reader announcement. Screens keep calling `useApp().showToast`.
 */
export function Toast() {
  const insets = useSafeAreaInsets();
  const { toast } = useApp();

  useEffect(() => {
    if (toast) showToast(toast.message, toast.type);
  }, [toast]);

  return <Toaster top={insets.top + 58} />;
}
