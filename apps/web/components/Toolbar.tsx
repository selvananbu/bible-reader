'use client';
import { BOOKS, bookName, t, versionForLanguage, type Lang, type VersionInfo } from '@bible/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { overlayClosed, overlayOpened } from '@/lib/overlay';
import { openSearch } from '@/lib/search-open';
import { BASE, usePrefs, writePrefs, type Theme } from '@/lib/prefs';
import { SideMenu, type SideMenuHandle } from './SideMenu';
import { ThemeToggle } from './ThemeToggle';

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
  const header = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLElement>(null);
  const anchor = useRef(''); // verse at the top when the version panel opened
  const menu = useRef<SideMenuHandle>(null);

  // An open panel is an overlay: the tap or click outside it only closes it (guidelines rule 1), Escape too.
  useEffect(() => {
    if (!open) return;
    overlayOpened();
    const onClick = (e: MouseEvent) => {
      if (header.current?.contains(e.target as Node)) return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(null);
    document.addEventListener('click', onClick, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('keydown', onKey);
      overlayClosed(false); // the outside tap is stopped above, so no grace needed
    };
  }, [open]);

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
  // The verse the reader is at: the first one whose top is in view below the header. At the start of a chapter
  // (verse 1 not yet scrolled away) there is no place to carry, so the other version opens at its top too.
  const topVerse = () => {
    const below = header.current?.getBoundingClientRect().bottom ?? 0;
    const els = Array.from(document.querySelectorAll<HTMLElement>('.v[id]'));
    const first = els[0]?.getBoundingClientRect();
    if (!first || first.top >= below - 4) return '';
    return els.find((el) => el.getBoundingClientRect().top >= below - 12)?.id ?? '';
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
    const rel = location.pathname.slice(BASE.length).replace(/\/$/, '');
    const onBookList = versions.some((v) => rel === `/${v.id}`);
    if (book && chapter) router.push(`/${id}/${slug(book)}/${chapter}/${hash ? `#${hash}` : ''}`);
    else if (location.pathname.includes('/search')) {
      const q = new URLSearchParams(location.search).get('q') ?? '';
      router.replace(`/search/?v=${id}&q=${encodeURIComponent(q)}`);
    } else if (onBookList) router.push(`/${id}/`);
    else writePrefs({ currentVersion: id }); // home, my marks, meditation, about and legal pages: stay on the page
    setOpen(null);
  };
  // The language button also switches the Bible to that language (to the one last read in it), when there is one.
  const changeLanguage = (lang: Lang) => {
    const target = versionForLanguage(versions, lang, versionId, p.langVersion);
    if (target) switchTo(target, { uiLang: lang, langVersion: { ...p.langVersion, [current.lang]: versionId, [lang]: target } });
    else writePrefs({ uiLang: lang });
  };

  const themes: [Theme, Parameters<typeof t>[1]][] = [['system', 'themeSystem'], ['light', 'themeLight'], ['dark', 'themeDark'], ['sepia', 'themeSepia']];
  return (
    <div className="head" ref={header}>
      <nav className="bar" ref={bar} aria-label={t(lang, 'appName')}>
        <button className="chip icon desktop-only" aria-label={t(lang, 'menu')} aria-haspopup="dialog" onClick={() => menu.current?.open()}>
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <Link className={`brand-link${hideGoto ? '' : ' compact'}`} href="/" aria-label={`${t(lang, 'appName')}, ${t(lang, 'home')}`}>
          <img src={`${BASE}/logo.png`} width={32} height={32} alt="" />
          <span className="brand-word" aria-hidden>{t(lang, 'appName')}</span>
        </Link>
        <Link className={`chip book-chip${book ? '' : ' desktop-only'}`} href={`/${versionId}/`} aria-label={t(lang, 'chooseBook')}>
          {book ? <FitLabel text={`${bookName(book, lang).replace(/^([123]) /, '$1\u00A0')} ${chapter}`} /> : t(lang, 'books')}
        </Link>
        <button className="chip" aria-expanded={open === 'versions'} onClick={() => toggle('versions')}>
          {other ? (
            <span className="vstack">
              <b>{current.short ?? current.abbrev}</b> <i>+ {other.short ?? other.abbrev}</i>
            </span>
          ) : (
            (current.short ?? current.abbrev)
          )}
          <span className={`caret${other ? ' caret-cmp' : ''}`} aria-hidden>{"\u00a0▾"}</span>
        </button>
        <span className="spacer" />
        <button className="chip icon desktop-only" onClick={openSearch} aria-label={t(lang, 'openSearch')} aria-haspopup="dialog">
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
        </button>
        <Link className="chip icon desktop-only" href="/marks/" aria-label={t(lang, 'myMarks')}>★</Link>
        <span className="desktop-only"><ThemeToggle /></span>
        <button
          className={`chip lang-chip push${book ? ' on-reading' : ''}`}
          onClick={() => changeLanguage(lang === 'en' ? 'ta' : 'en')}
          aria-label={`${lang === 'en' ? 'தமிழ்' : 'English'}: ${t(lang, 'switchLang')}`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18" /></svg>
          <span lang={lang === 'en' ? 'ta' : 'en'}>{lang === 'en' ? 'தமிழ்' : 'English'}</span>
        </button>
        <button className="chip icon aa-chip" aria-expanded={open === 'settings'} aria-label={t(lang, 'settings')} onClick={() => toggle('settings')}>
          Aa
        </button>
      </nav>

      {open === 'versions' && (
        <div className="panel pop pop-left versions-panel">
          <h2>{t(lang, 'versions')}</h2>
          {(['en', 'ta'] as Lang[]).map((g) => {
            const list = versions.filter((v) => v.lang === g);
            const soon = upcoming.filter((v) => v.lang === g);
            if (!list.length && !soon.length) return null;
            return (
              <div key={g} className="vgroup">
                <h3 lang={g}>{g === 'en' ? 'English' : 'தமிழ்'}</h3>
                {list.map((v) => {
                  const reading = v.id === versionId;
                  const comparing = !reading && p.compareWith === v.id;
                  return (
                    <div key={v.id} className={`vrow${reading ? ' reading' : ''}${comparing ? ' comparing' : ''}`}>
                      <button className="vmain" aria-current={reading ? 'true' : undefined} onClick={() => switchTo(v.id)}>
                        <span className="vtitle">
                          <strong>{v.abbrev}</strong>
                          {reading && <span className="vbadge solid">✓ {t(lang, 'readingNow')}</span>}
                          {comparing && <span className="vbadge">⇄ {t(lang, 'comparing')}</span>}
                        </span>
                        <small>{v.name}</small>
                      </button>
                      {book && !reading && !comparing && (
                        <button className="opt" onClick={() => writePrefs({ compareWith: v.id })} aria-label={`${t(lang, 'compare')} ${v.abbrev}`}>
                          {t(lang, 'compare')}
                        </button>
                      )}
                      {comparing && (
                        <button className="vstop" onClick={() => writePrefs({ compareWith: null })} aria-label={`${t(lang, 'stopComparing')} ${v.abbrev}`} title={t(lang, 'stopComparing')}>
                          ✕
                        </button>
                      )}
                    </div>
                  );
                })}
                {soon.map((v) => (
                  <div key={v.id} className="vrow soon" aria-disabled>
                    <span className="vmain">
                      <strong>{v.abbrev}</strong>
                      <small>{t(lang, 'comingSoon')}</small>
                    </span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {open === 'settings' && (
        <div className="panel pop pop-right">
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
      <SideMenu ref={menu} lang={lang} versionId={versionId} book={book} chapter={chapter} />
    </div>
  );
}

/**
 * The book name in the phone header: wraps only between words, at most two lines; if the longest word still
 * doesn't fit, it steps down 1 px at a time (to 13 px Tamil, 14 px English). Never "…", never a split word.
 */
function FitLabel({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [fit, setFit] = useState<{ text: string; px: number | null }>({ text, px: null });
  const px = fit.text === text ? fit.px : null;
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !matchMedia('(max-width: 640px)').matches) return;
    const chip = el.parentElement!;
    const size = parseFloat(getComputedStyle(el).fontSize);
    const floor = /[\u0B80-\u0BFF]/.test(text) ? 13 : 14;
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = Array.from(range.getClientRects());
    const lines = new Set(rects.map((r) => Math.round(r.top))).size;
    const box = chip.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(chip).paddingRight) || 0;
    const spills = rects.some((r) => r.right > box.right - pad + 1);
    if ((lines > 2 || spills) && size > floor) setFit({ text, px: size - 1 });
  });
  return (
    <span ref={ref} className="fit-label" style={px ? { fontSize: px } : undefined}>
      {text}
    </span>
  );
}
