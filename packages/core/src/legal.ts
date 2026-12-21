import type { StringKey } from './i18n';

/** The website's about and legal pages, in the order they are listed (site footer, side menu, app settings). */
export const LEGAL_PAGES: { path: string; label: StringKey }[] = [
  { path: '/about/', label: 'aboutApp' },
  { path: '/privacy/', label: 'privacy' },
  { path: '/terms/', label: 'termsOfUse' },
  { path: '/credits/', label: 'credits' },
  { path: '/accessibility/', label: 'accessibility' },
];
