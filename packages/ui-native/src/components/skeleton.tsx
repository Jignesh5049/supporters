import { cn } from '@supporters/ui-native/lib/utils';
import { View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

function Skeleton({
  className,
  ...props
}: React.ComponentProps<typeof View> & React.RefAttributes<View>) {
  // The pulse is decorative: it stops when the system asks for reduced motion.
  const reduceMotion = useReducedMotion();
  return (
    <View
      className={cn('bg-accent rounded-md', !reduceMotion && 'animate-pulse', className)}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      {...props}
    />
  );
}

export { Skeleton };
