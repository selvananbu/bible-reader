// Public address of the website (canonical links, sitemap, share links). NEXT_PUBLIC_SITE_URL overrides it.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://dawnwardbible.com').replace(/\/$/, '');
export const absolute = (path: string) => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

// Google Play listing of the English app. Live once the app is published.
export const PLAY_URL = 'https://play.google.com/store/apps/details?id=app.dawnward.english';
