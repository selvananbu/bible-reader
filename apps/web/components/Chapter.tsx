'use client';
import { tapsBlocked } from '@/lib/overlay';
import { bookName, t, toKey, type VersionInfo } from '@bible/core';
import Link from 'next/link';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMarks } from '@/lib/marks';
import { dataUrl, usePrefs, writePrefs } from '@/lib/prefs';
import { VerseActions } from './VerseActions';

interface Props {
  versionId: string;
  book: number;
  slug: string;
  chapter: number;
  verses: string[];
  versions: VersionInfo[];
  prev: string | null;
  next: string | null;
}

/** Puts a verse just below the header (measured now, not from a CSS variable that may not be set yet). */
function placeVerse(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const below = document.querySelector('.head')?.getBoundingClientRect().bottom ?? 0;
  window.scrollBy(0, el.getBoundingClientRect().top - below - 8);
}

/** Chapter text is in the static HTML; a compare version (FR-12) is fetched as a small JSON file. */
export function Chapter({ versionId, book, slug, chapter, verses, versions, prev, next }: Props) {
  const p = usePrefs();
  const lang = p.uiLang;
  const other = p.compareWith && p.compareWith !== versionId ? versions.find((v) => v.id === p.compareWith) : undefined;
  const current = versions.find((v) => v.id === versionId)!;
  const [alt, setAlt] = useState<string[] | null>(null);
  const [wide, setWide] = useState(false);
  const [selected, setSelected] = useState<number[]>([]);
  const marks = useMarks();

  // Tap a verse to select it (tap again to deselect); Escape clears.
  const toggle = (n: number) => setSelected((s) => (s.includes(n) ? s.filter((x) => x !== n) : [...s, n].sort((a, b) => a - b)));
  useEffect(() => setSelected([]), [versionId, slug, chapter]);
  useEffect(() => writePrefs({ currentVersion: versionId }), [versionId]);

  // Remember the verse at the top of the screen, for "Continue reading" on the home page.
  useEffect(() => {
    const save = () => {
      const below = (document.querySelector('.head') as HTMLElement | null)?.getBoundingClientRect().bottom ?? 0;
      const first = Array.from(document.querySelectorAll<HTMLElement>('.v[id]')).find((el) => el.getBoundingClientRect().bottom > below + 8);
      const verse = first ? Number(first.id.slice(1)) : 1;
      writePrefs({ lastRead: { v: versionId, book, chapter, verse } });
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(save, 400);
    };
    const first = setTimeout(save, 800);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      clearTimeout(first);
      clearTimeout(timer);
      window.removeEventListener('scroll', onScroll);
    };
  }, [versionId, book, chapter]);

  // Arriving from the home page with ?open=xrefs|original#vN: select that verse and open the panel.
  const [openPanel, setOpenPanel] = useState<'xrefs' | 'original' | null>(null);
  useEffect(() => {
    const open = new URLSearchParams(location.search).get('open');
    const n = Number(location.hash.replace('#v', ''));
    if ((open === 'xrefs' || open === 'original') && n >= 1 && n <= verses.length) {
      setSelected([n]);
      setOpenPanel(open);
    }
  }, [verses.length]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSelected([]);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const [altFailed, setAltFailed] = useState(false);
  useEffect(() => {
    setAlt(null);
    setAltFailed(false);
    if (!other) return;
    let live = true;
    fetch(dataUrl(other.id, slug, chapter))
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((d: string[]) => live && setAlt(d))
      .catch(() => live && setAltFailed(true));
    return () => {
      live = false;
    };
  }, [other?.id, slug, chapter]);

  // Re-apply the #v hash once the page (and any compare text) has laid out, but only while the reader hasn't
  // moved: once they scroll, tap or press a key, the reader wins and the page never jumps back (guideline 2).
  const moved = useRef(false);
  useEffect(() => {
    moved.current = false;
    const mark = () => (moved.current = true);
    const evs = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
    evs.forEach((e) => window.addEventListener(e, mark, { passive: true }));
    // Any other scroll (scrollbar, keyboard, assistive tech) counts too, once the landing verse has left its place.
    const onScroll = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
      if (Math.abs(el.getBoundingClientRect().top - margin) > 80) moved.current = true;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      evs.forEach((e) => window.removeEventListener(e, mark));
      window.removeEventListener('scroll', onScroll);
    };
  }, [slug, chapter]);
  useLayoutEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) placeVerse(id);
  }, [slug, chapter]);

  // Fonts (Tamil especially) can arrive after the jump to the #v verse and change line heights: place it again
  // once they have loaded, unless the reader has moved by then.
  useEffect(() => {
    let live = true;
    document.fonts?.ready.then(() => {
      if (!live || moved.current) return;
      const id = decodeURIComponent(location.hash.slice(1));
      if (id) placeVerse(id);
    });
    return () => {
      live = false;
    };
  }, [slug, chapter]);

  // Where the reader is (the first verse below the header, and how far down the screen), kept up to date as they
  // scroll, so that when the second Bible's text lands they stay exactly on the same words (Safari has no scroll anchoring).
  const place = useRef<{ id: string; top: number } | null>(null);
  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const below = document.querySelector('.head')?.getBoundingClientRect().bottom ?? 0;
      const el = Array.from(document.querySelectorAll<HTMLElement>('.v[id]')).find((v) => v.getBoundingClientRect().bottom > below + 1);
      place.current = el ? { id: el.id, top: el.getBoundingClientRect().top } : null;
    };
    const onScroll = () => (frame ||= requestAnimationFrame(read));
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => (cancelAnimationFrame(frame), window.removeEventListener('scroll', onScroll));
  }, [slug, chapter]);
  useLayoutEffect(() => {
    if (!alt) return;
    if (moved.current) {
      const at = place.current;
      const el = at && document.getElementById(at.id);
      if (el) window.scrollBy(0, el.getBoundingClientRect().top - at.top);
      return;
    }
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) placeVerse(id);
  }, [alt]);

  // Landing on a verse (from search, a link or Home): give it a short glow so the reader sees exactly where
  // they are. Verse 1 (a plain chapter start) doesn't flash.
  useEffect(() => {
    let off: number | undefined;
    const flash = () => {
      const m = location.hash.match(/^#v(\d+)$/);
      const el = m && Number(m[1]) > 1 ? document.getElementById(`v${m[1]}`) : null;
      if (!el) return;
      el.classList.remove('flash');
      void el.offsetWidth; // restart the animation if it's the same verse again
      el.classList.add('flash');
      window.clearTimeout(off);
      off = window.setTimeout(() => el.classList.remove('flash'), 1700);
    };
    const first = window.setTimeout(flash, 350);
    window.addEventListener('hashchange', flash);
    return () => {
      window.clearTimeout(first);
      window.clearTimeout(off);
      window.removeEventListener('hashchange', flash);
    };
  }, [slug, chapter]);

  const sideBySide = !!other && wide;
  const absent = <span className="absent">—</span>;
  return (
    <main className={sideBySide ? 'wide' : undefined}>
      <h1 className="ref">
        {bookName(book, lang)} {chapter} <small style={{ color: 'var(--muted)', fontSize: 16 }}>{current.abbrev}</small>
      </h1>
      {sideBySide && (
        <div className="cols" aria-hidden>
          <span />
          <span>{current.name}</span>
          <span>{other!.name}</span>
        </div>
      )}
      {other && altFailed && (
        <p className="hint" role="alert">
          {t(lang, 'downloadFailed', { v: other.abbrev })}
        </p>
      )}
      <div className="verses" lang={current.lang}>
        {verses.map((text, i) => {
          const n = i + 1;
          const mark = marks[toKey({ book, chapter, verse: n })];
          const isSel = selected.includes(n);
          const cls = ['v', mark?.highlight ? `hl-${mark.highlight}` : '', isSel ? 'sel' : ''].filter(Boolean).join(' ');
          return (
            <p
              className={cls}
              id={`v${n}`}
              key={i}
              tabIndex={0}
              role="button"
              aria-pressed={isSel}
              onClick={(e) => {
                if ((e.target as HTMLElement).closest('a')) return;
                if (tapsBlocked()) return; // the tap that closed the share sheet only closes it
                toggle(n);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  const selecting = !isSel;
                  toggle(n);
                  // Keyboard users go straight to the verse actions instead of tabbing through the rest of the chapter.
                  if (selecting) setTimeout(() => document.querySelector<HTMLElement>('.actions button')?.focus(), 50);
                }
              }}
            >
              <span className="n">
                {n}
                {mark?.bookmark && <span className="mk" aria-label={t(lang, 'bookmark')}> ★</span>}
              </span>
              <span>
                {text === '↑' ? <span className="absent" title={t(lang, 'joinedVerse')}>↑</span> : text || absent}
                {mark?.note && <span className="note-text">✎ {mark.note}</span>}
                {other && !sideBySide && alt && (
                  <span className="alt">
                    <b>{other.abbrev}</b>
                    {alt[i] || absent}
                  </span>
                )}
              </span>
              {sideBySide && <span className="alt">{alt ? alt[i] || absent : ''}</span>}
            </p>
          );
        })}
      </div>
      <nav className="pager">
        {prev ? <Link href={prev}>‹ {t(lang, 'previous')}</Link> : <span />}
        {next ? <Link href={next}>{t(lang, 'next')} ›</Link> : <span />}
      </nav>
      {selected.length > 0 && (
        <VerseActions
          book={book}
          chapter={chapter}
          slug={slug}
          selected={selected}
          verses={verses}
          version={current}
          marks={marks}
          lang={lang}
          initialPanel={openPanel}
          onClear={() => {
            setSelected([]);
            setOpenPanel(null);
          }}
        />
      )}
      <footer>
        {current.attribution} · {t(lang, 'noAds')}
      </footer>
    </main>
  );
}
