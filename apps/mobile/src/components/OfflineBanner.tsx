import { Text } from '@supporters/ui-native/components/text';
import { WifiOff } from 'lucide-react-native';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useIsOffline } from '../lib/offline/online-manager';

/** A slim strip under the status bar while the device is offline; cached data stays readable. */
export function OfflineBanner() {
  const offline = useIsOffline();
  const insets = useSafeAreaInsets();
  if (!offline) return null;
  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      className="bg-foreground flex-row items-center justify-center gap-2 px-4 pb-2"
      style={{ paddingTop: insets.top + 8 }}
    >
      <WifiOff size={16} color="white" accessibilityElementsHidden />
      <Text className="text-background shrink text-sm font-medium">
        You&apos;re offline. Showing saved content.
      </Text>
    </View>
  );
}
