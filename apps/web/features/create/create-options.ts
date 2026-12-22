import { ClipboardList, Megaphone, Package, Percent, Wrench, type LucideIcon } from 'lucide-react';

/** What `/create` offers. Each one opens a real form that saves through the API. */

export interface CreateOption {
  id: 'product' | 'service' | 'post' | 'offer' | 'requirement';
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
}

export const CREATE_OPTIONS: readonly CreateOption[] = [
  {
    id: 'product',
    title: 'List a product',
    description: 'Showcase an item with price, minimum order and photos.',
    href: '/business/products/new',
    icon: Package,
  },
  {
    id: 'service',
    title: 'Add a service',
    description: 'Describe what you offer, where, and how buyers can get a quote.',
    href: '/business/services/new',
    icon: Wrench,
  },
  {
    id: 'post',
    title: 'Share an update',
    description: 'Post news, photos or a catalog item to your followers and the feed.',
    href: '/business/posts/new?type=update',
    icon: Megaphone,
  },
  {
    id: 'offer',
    title: 'Launch an offer',
    description: 'A time-limited deal with an offer tag, shown on the feed.',
    href: '/business/posts/new?type=offer',
    icon: Percent,
  },
  {
    id: 'requirement',
    title: 'Post a requirement',
    description: 'Tell suppliers what you need to buy and collect their quotes.',
    href: '/requirements/new',
    icon: ClipboardList,
  },
];

/** Old `/create?tab=` links go straight to the matching form. */
export function legacyTabHref(tab: string | undefined): string | null {
  return CREATE_OPTIONS.find((option) => option.id === tab)?.href ?? null;
}
