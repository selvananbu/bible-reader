'use client';
import { t } from '@bible/core';
import { usePrefs } from '@/lib/prefs';

const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** Quiet reassurance instead of a banner: free, no ads, offline, private. */
export function HomeFooter() {
  const { uiLang: lang } = usePrefs();
  return (
    <footer className="home-foot">
      <p>
        <span aria-hidden style={{ color: '#d14' }}>♥ </span>
        <strong>{t(lang, 'noAds')}</strong>
      </p>
      <p>{t(lang, 'worksOffline')}</p>
      <p>
        <a href={`${BASE}/app/`}>{lang === 'ta' ? 'கைபேசி செயலியை முயற்சிக்கவும்' : 'Try the mobile app'}</a>
      </p>
    </footer>
  );
}
