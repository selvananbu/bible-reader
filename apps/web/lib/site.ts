// Public address of the website. Set NEXT_PUBLIC_SITE_URL when the site moves to its own domain
// (e.g. https://tamilbible.app); until then it's the GitHub Pages address with the repo base path.
const base = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || `https://selvananbu.github.io${base}`).replace(/\/$/, '');
export const absolute = (path: string) => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

// Google Play listing of the English app. Live once the app is published.
export const PLAY_URL = 'https://play.google.com/store/apps/details?id=app.dawnward.english';
