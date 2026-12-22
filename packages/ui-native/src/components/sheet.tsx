import { Icon } from '@supporters/ui-native/components/icon';
import { NativeOnlyAnimatedView } from '@supporters/ui-native/components/native-only-animated-view';
import { cn } from '@supporters/ui-native/lib/utils';
import * as DialogPrimitive from '@rn-primitives/dialog';
import { X } from 'lucide-react-native';
import * as React from 'react';
import { KeyboardAvoidingView, Platform, Text, View, type ViewProps } from 'react-native';
import { FadeIn, FadeOut, ReduceMotion, SlideInDown, SlideOutDown } from 'react-native-reanimated';
import { FullWindowOverlay as RNFullWindowOverlay } from 'react-native-screens';

/**
 * A bottom sheet on the same primitive as Dialog, so it is a modal for screen readers, closes
 * on a back gesture or a tap on the backdrop, and slides (or just appears when the system's
 * reduce-motion setting is on).
 */
const Sheet = DialogPrimitive.Root;
const SheetTrigger = DialogPrimitive.Trigger;
const SheetPortal = DialogPrimitive.Portal;
const SheetClose = DialogPrimitive.Close;

const FullWindowOverlay = Platform.OS === 'ios' ? RNFullWindowOverlay : React.Fragment;

function SheetContent({
  className,
  portalHost,
  children,
  closeLabel = 'Close',
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  portalHost?: string;
  /** Spoken name of the close button. */
  closeLabel?: string;
}) {
  return (
    <SheetPortal hostName={portalHost}>
      <FullWindowOverlay>
        <DialogPrimitive.Overlay
          className={cn(
            'absolute bottom-0 left-0 right-0 top-0 justify-end bg-black/50',
            Platform.select({ web: 'fixed cursor-default' }),
          )}
          asChild={Platform.OS !== 'web'}
        >
          <NativeOnlyAnimatedView
            entering={FadeIn.duration(200).reduceMotion(ReduceMotion.System)}
            exiting={FadeOut.duration(150).reduceMotion(ReduceMotion.System)}
            as="Pressable"
          >
            <KeyboardAvoidingView
              behavior="padding"
              enabled={Platform.OS !== 'web'}
              className="w-full"
            >
              <NativeOnlyAnimatedView
                entering={SlideInDown.duration(250).reduceMotion(ReduceMotion.System)}
                exiting={SlideOutDown.duration(200).reduceMotion(ReduceMotion.System)}
              >
                <DialogPrimitive.Content
                  className={cn(
                    'bg-background border-border max-h-[90%] w-full gap-4 rounded-t-2xl border-t p-6 pb-8 shadow-lg shadow-black/5',
                    className,
                  )}
                  {...props}
                >
                  <View
                    className="bg-border mb-1 h-1 w-10 self-center rounded-full"
                    importantForAccessibility="no-hide-descendants"
                    accessibilityElementsHidden
                  />
                  <>{children}</>
                  <DialogPrimitive.Close
                    className="absolute right-2 top-2 h-11 w-11 items-center justify-center rounded"
                    accessibilityLabel={closeLabel}
                    hitSlop={4}
                  >
                    <Icon as={X} className="text-accent-foreground size-4 shrink-0" />
                    <Text className="sr-only">{closeLabel}</Text>
                  </DialogPrimitive.Close>
                </DialogPrimitive.Content>
              </NativeOnlyAnimatedView>
            </KeyboardAvoidingView>
          </NativeOnlyAnimatedView>
        </DialogPrimitive.Overlay>
      </FullWindowOverlay>
    </SheetPortal>
  );
}

function SheetHeader({ className, ...props }: ViewProps) {
  return <View className={cn('flex flex-col gap-1.5 pr-8', className)} {...props} />;
}

function SheetFooter({ className, ...props }: ViewProps) {
  return <View className={cn('flex flex-col gap-2', className)} {...props} />;
}

function SheetTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cn('text-foreground text-lg font-semibold', className)}
      {...props}
    />
  );
}

function SheetDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cn('text-muted-foreground text-sm', className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetPortal,
  SheetTitle,
  SheetTrigger,
};
