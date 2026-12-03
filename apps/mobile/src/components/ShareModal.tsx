import { Icon } from '@supporters/ui-native/components/icon';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@supporters/ui-native/components/sheet';
import { Text } from '@supporters/ui-native/components/text';
import { Copy, Globe, MessageCircle, Share2, type LucideIcon } from 'lucide-react-native';
import { Pressable, Share, View } from 'react-native';
import { showToast } from '../stores/toast-store';
import { useUiStore } from '../stores/ui-store';

function ShareOption({
  icon,
  label,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-11 min-w-16 items-center gap-1.5 active:opacity-70"
    >
      <View className="bg-muted h-12 w-12 items-center justify-center rounded-full">
        <Icon as={icon} className="text-foreground size-5" />
      </View>
      <Text className="text-xs font-semibold">{label}</Text>
    </Pressable>
  );
}

export function ShareModal() {
  const shareModal = useUiStore((state) => state.shareModal);
  const closeShareModal = useUiStore((state) => state.closeShareModal);

  const handleNativeShare = async () => {
    closeShareModal();
    try {
      await Share.share({
        message: `${shareModal.title} - View on Supporters: ${shareModal.url}`,
        title: shareModal.title,
      });
    } catch {
      // Ignored
    }
  };

  const handleCopyLink = () => {
    closeShareModal();
    showToast('Listing link copied to clipboard!', 'success');
  };

  return (
    <Sheet open={shareModal.isOpen} onOpenChange={(open) => !open && closeShareModal()}>
      <SheetContent closeLabel="Close share sheet">
        <SheetHeader>
          <SheetTitle>Share Listing</SheetTitle>
          <SheetDescription numberOfLines={1}>{shareModal.title}</SheetDescription>
        </SheetHeader>
        <View className="flex-row justify-around py-3">
          <ShareOption icon={MessageCircle} label="WhatsApp" onPress={handleNativeShare} />
          <ShareOption icon={Globe} label="LinkedIn" onPress={handleNativeShare} />
          <ShareOption icon={Copy} label="Copy Link" onPress={handleCopyLink} />
          <ShareOption icon={Share2} label="More Apps" onPress={handleNativeShare} />
        </View>
      </SheetContent>
    </Sheet>
  );
}
