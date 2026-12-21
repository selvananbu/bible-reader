'use client';
import { t } from '@bible/core';
import { useSyncExternalStore } from 'react';
import { usePrefs, writePrefs } from '@/lib/prefs';

const query = '(prefers-color-scheme: dark)';
const subscribe = (cb: () => void) => {
  const mq = window.matchMedia(query);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
};
const systemDark = () => window.matchMedia(query).matches;

/** One-tap light/dark switch in the top bar. The default stays "system"; the Aa panel keeps the full choice. */
export function ThemeToggle() {
  const p = usePrefs();
  const lang = p.uiLang;
  const sysDark = useSyncExternalStore(subscribe, systemDark, () => false);
  const dark = p.theme === 'dark' || (p.theme === 'system' && sysDark);
  return (
    <button
      className="chip icon"
      aria-label={t(lang, dark ? 'switchToLight' : 'switchToDark')}
      title={t(lang, dark ? 'switchToLight' : 'switchToDark')}
      onClick={() => writePrefs({ theme: dark ? 'light' : 'dark' })}
    >
      {dark ? (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6" />
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
          <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
        </svg>
      )}
    </button>
  );
}
