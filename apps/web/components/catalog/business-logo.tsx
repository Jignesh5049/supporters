import { Avatar, AvatarFallback, AvatarImage } from '@supporters/ui-web/components/avatar';
import { cn } from '@supporters/ui-web/lib/utils';
import { initials } from '@/lib/catalog/format';

interface BusinessLogoProps {
  name: string;
  url: string | null | undefined;
  isPremium?: boolean;
  className?: string;
}

/** The business logo, or its initials when there is none. Size it with `className`. */
export function BusinessLogo({ name, url, isPremium = false, className }: BusinessLogoProps) {
  return (
    <Avatar
      title={isPremium ? 'Supporters Premium' : undefined}
      className={cn(
        'size-10 rounded-xl',
        className,
        isPremium && 'rounded-full ring-2 ring-amber-400 ring-offset-2 ring-offset-card',
      )}
    >
      {url && <AvatarImage src={url} alt={`${name} logo`} className="object-cover" />}
      <AvatarFallback
        className={cn(
          'bg-primary-soft font-bold text-primary',
          isPremium ? 'rounded-full' : 'rounded-xl',
        )}
      >
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
