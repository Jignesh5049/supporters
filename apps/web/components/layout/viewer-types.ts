/** Signed-in viewer state used by the global Header, Sidebar, and AppShell. Null when signed out. */
export interface ChromeViewer {
  name: string;
  hasBusiness: boolean;
  businessName: string | null;
  businessSlug: string | null;
  isPremium: boolean;
}
