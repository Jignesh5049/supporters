/** Public pages on the web app (apps/web/app/terms, privacy, help); opened in the browser. */
const ORIGIN = 'https://supporters.in';

export const LEGAL_LINKS = {
  terms: `${ORIGIN}/terms`,
  privacy: `${ORIGIN}/privacy`,
  help: `${ORIGIN}/help`,
} as const;
