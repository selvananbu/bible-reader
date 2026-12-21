// Opens the header search from anywhere (the desktop header button, the Search tab on phones, the home page).
const EVENT = 'dawnward:search';
export const openSearch = () => window.dispatchEvent(new Event(EVENT));
export const onOpenSearch = (fn: () => void) => {
  window.addEventListener(EVENT, fn);
  return () => window.removeEventListener(EVENT, fn);
};

const RECENT_KEY = 'dawnward.recentSearches';
export function readRecent(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
export function writeRecent(list: string[]) {
  try {
    if (list.length) localStorage.setItem(RECENT_KEY, JSON.stringify(list));
    else localStorage.removeItem(RECENT_KEY);
  } catch {
    // storage unavailable: recent searches just aren't kept
  }
}
