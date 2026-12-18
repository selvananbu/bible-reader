'use client';
import { BOOKS, bookName, parseReference, t, versionForLanguage, type Lang, type VersionInfo } from '@bible/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BASE, usePrefs, writePrefs, type Theme } from '@/lib/prefs';

type Upcoming = Pick<VersionInfo, 'id' | 'abbrev' | 'name' | 'lang'>;
const slug = (book: number) => BOOKS[book - 1]!.osis.toLowerCase();

/** Top bar: reference, version switch (FR-5), go-to (FR-8), reading settings (FR-6, FR-10). */
export function Toolbar(props: { versionId: string; book?: number; chapter?: number; versions: VersionInfo[]; upcoming: Upcoming[]; hideGoto?: boolean }) {
  const { book, chapter, versions, upcoming, hideGoto } = props;
  const p = usePrefs();
  // Pages without a chapter (home, meditation) follow the version last chosen, which the language switch also changes.
  const versionId = hideGoto && p.currentVersion && versions.some((v) => v.id === p.currentVersion) ? p.currentVersion : props.versionId;
  const router = useRouter();
  const [open, setOpen] = useState<'versions' | 'settings' | null>(null);
  const [query, setQuery] = useState('');
  const [bad, setBad] = useState(false);
  const header = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const anchor = useRef(''); // verse at the top when the version panel opened

  // Publish the header's real height so #v links land below it (it wraps on phones).
  useEffect(() => {
    const el = header.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--bar-h', `${Math.round(el.getBoundingClientRect().height)}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Home-page tiles open the versions or settings panel through a window event.
  useEffect(() => {
    const onOpen = (e: Event) => {
      const which = (e as CustomEvent<'versions' | 'settings'>).detail;
      setOpen(which);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('bible:open', onOpen);
    return () => window.removeEventListener('bible:open', onOpen);
  }, []);
  const lang = p.uiLang;
  const current = versions.find((v) => v.id === versionId)!;
  const other = p.compareWith && p.compareWith !== versionId ? versions.find((v) => v.id === p.compareWith) : undefined;

  // Keep the verse at the top of the screen when switching version: the first verse mostly below the header.
  // Measured only while no panel is open (an open panel makes the header taller); panels remember it when they open.
  const topVerse = () => {
    const below = header.current?.getBoundingClientRect().bottom ?? 0;
    const els = Array.from(document.querySelectorAll<HTMLElement>('.v[id]'));
    return (
      els.find((el) => {
        const r = el.getBoundingClientRect();
        return r.bottom - below > r.height / 2;
      })?.id ?? ''
    );
  };
  const toggle = (which: 'versions' | 'settings') => {
    if (open !== which && !open) anchor.current = topVerse();
    setOpen(open === which ? null : which);
  };
  const switchTo = (id: string, patch: Partial<Parameters<typeof writePrefs>[0]> = {}) => {
    const lang = versions.find((v) => v.id === id)?.lang;
    writePrefs({
      lastVersion: versionId,
      compareWith: p.compareWith === id ? null : p.compareWith,
      langVersion: lang ? { ...p.langVersion, [lang]: id } : p.langVersion,
      ...patch,
    });
    const hash = (open && anchor.current) || topVerse();
    anchor.current = '';
    if (location.pathname === `${BASE}/` || location.pathname === BASE || location.pathname === '/') writePrefs({ currentVersion: id }); // home: stay here
    else if (book && chapter) router.push(`/${id}/${slug(book)}/${chapter}/${hash ? `#${hash}` : ''}`);
    else if (location.pathname.includes('/search')) {
      const q = new URLSearchParams(location.search).get('q') ?? '';
      router.replace(`/search/?v=${id}&q=${encodeURIComponent(q)}`);
    } else router.push(`/${id}/`);
    setOpen(null);
  };
  // The language button also switches the Bible to that language (to the one last read in it), when there is one.
  const changeLanguage = (lang: Lang) => {
    const target = versionForLanguage(versions, lang, versionId, p.langVersion);
    if (target) switchTo(target, { uiLang: lang, langVersion: { ...p.langVersion, [current.lang]: versionId, [lang]: target } });
    else writePrefs({ uiLang: lang });
  };
  const go = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const r = parseReference(q);
    setQuery('');
    if (!r) {
      router.push(`/search/?v=${versionId}&q=${encodeURIComponent(q)}`);
      return;
    }
    router.push(`/${versionId}/${slug(r.book)}/${r.chapter}/#v${r.verse}`);
  };

  const themes: [Theme, Parameters<typeof t>[1]][] = [['system', 'themeSystem'], ['light', 'themeLight'], ['dark', 'themeDark'], ['sepia', 'themeSepia']];
  return (
    <div className="head" ref={header}>
      <nav className="bar" ref={bar} aria-label={t(lang, 'appName')}>
        {hideGoto && <span className="brand-title">{t(lang, 'appName')}</span>}
        <Link className="chip icon brand desktop-only" href="/" aria-label={t(lang, 'home')}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round"><path d="M4 5.5C7 4 10 4.3 12 6v13c-2-1.7-5-2-8-.5z" /><path d="M20 5.5C17 4 14 4.3 12 6v13c2-1.7 5-2 8-.5z" /></svg>
        </Link>
        <Link className={`chip${book ? '' : ' desktop-only'}`} href={`/${versionId}/`} aria-label={t(lang, 'chooseBook')}>
          {book ? `${bookName(book, lang)} ${chapter}` : t(lang, 'books')}
        </Link>
        <button className="chip" aria-expanded={open === 'versions'} onClick={() => toggle('versions')}>
          {other ? `${current.abbrev} + ${other.abbrev}` : current.abbrev} ▾
        </button>
        {!hideGoto && (
        <form onSubmit={go} className="goto-form" style={{ display: 'contents' }}>
          <input
            className="goto"
            value={query}
            onChange={(e) => (setQuery(e.target.value), setBad(false))}
            placeholder={t(lang, 'goTo')}
            aria-label={t(lang, 'goTo')}
            aria-invalid={bad}
          />
        </form>
        )}
        <span className="spacer" />
        <button
          className="chip lang-chip push"
          onClick={() => changeLanguage(lang === 'en' ? 'ta' : 'en')}
          aria-label={t(lang, 'switchLang')}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /></svg>
          <span lang={lang === 'en' ? 'ta' : 'en'}>{lang === 'en' ? 'தமிழ்' : 'English'}</span>
        </button>
        <Link className="chip icon desktop-only" href={`/search/?v=${versionId}`} aria-label={t(lang, 'search')}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
        </Link>
        <Link className="chip icon desktop-only" href="/marks/" aria-label={t(lang, 'myMarks')}>★</Link>
        <button className="chip icon" aria-expanded={open === 'settings'} aria-label={t(lang, 'settings')} onClick={() => toggle('settings')}>
          Aa
        </button>
      </nav>
      {bad && <div className="panel" role="alert">{t(lang, 'notFound')}</div>}

      {open === 'versions' && (
        <div className="panel">
          <h2>{t(lang, 'versions')}</h2>
          <div className="row">
            {versions.map((v) => (
              <button key={v.id} className="opt" aria-pressed={v.id === versionId} onClick={() => switchTo(v.id)}>
                {v.abbrev}
                <small>{v.name}</small>
              </button>
            ))}
            {upcoming.map((v) => (
              <span key={v.id} className="opt soon" aria-disabled>
                {v.abbrev}
                <small>{v.lang === 'ta' ? 'விரைவில் வரும்' : 'Coming soon'}</small>
              </span>
            ))}
          </div>
          {book && (
            <>
              <h2>{t(lang, 'compare')}</h2>
              <div className="row">
                {versions
                  .filter((v) => v.id !== versionId)
                  .map((v) => (
                    <button key={v.id} className="opt" aria-pressed={p.compareWith === v.id} onClick={() => writePrefs({ compareWith: p.compareWith === v.id ? null : v.id })}>
                      {v.abbrev}
                    </button>
                  ))}
              </div>
            </>
          )}
        </div>
      )}

      {open === 'settings' && (
        <div className="panel">
          <h2>{t(lang, 'theme')}</h2>
          <div className="row">
            {themes.map(([k, label]) => (
              <button key={k} className="opt" aria-pressed={p.theme === k} onClick={() => writePrefs({ theme: k })}>
                {t(lang, label)}
              </button>
            ))}
          </div>
          <h2>{t(lang, 'textSize')}</h2>
          <div className="row">
            <button className="opt" onClick={() => writePrefs({ textSize: Math.max(14, p.textSize - 2) })} aria-label={t(lang, 'smallerText')}>A−</button>
            <span style={{ minWidth: 48, textAlign: 'center' }}>{p.textSize}</span>
            <button className="opt" onClick={() => writePrefs({ textSize: Math.min(36, p.textSize + 2) })} aria-label={t(lang, 'largerText')}>A+</button>
          </div>
          <h2>{t(lang, 'uiLanguage')}</h2>
          <div className="row">
            <button className="opt" aria-pressed={lang === 'en'} onClick={() => changeLanguage('en')}>English</button>
            <button className="opt" aria-pressed={lang === 'ta'} onClick={() => changeLanguage('ta')}>தமிழ்</button>
          </div>
        </div>
      )}
    </div>
  );
}
