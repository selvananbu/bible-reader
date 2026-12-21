'use client';
import { t } from '@bible/core';
import { usePrefs } from '@/lib/prefs';
import { PLAY_URL } from '@/lib/site';
import { LegalLinks } from './LegalLinks';

/** Quiet reassurance instead of a banner: free, no ads, private, and where to get the app (which works offline). */
export function HomeFooter() {
  const { uiLang: lang } = usePrefs();
  return (
    <footer className="home-foot">
      <p>
        <span aria-hidden style={{ color: '#d14' }}>♥ </span>
        <strong>{t(lang, 'noAds')}</strong>
      </p>
      <p>{t(lang, 'marksInBrowser')}</p>
      <p>
        <a href={PLAY_URL} target="_blank" rel="noopener">{t(lang, 'getAndroidApp')}</a>
      </p>
      <LegalLinks />
    </footer>
  );
}
