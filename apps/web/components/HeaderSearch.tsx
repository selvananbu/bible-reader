'use client';
import { addRecent, popularRows, suggest, t, type Suggestion } from '@bible/core';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { overlayClosed, overlayOpened } from '@/lib/overlay';
import { usePrefs } from '@/lib/prefs';
import { onOpenSearch, readRecent, writeRecent } from '@/lib/search-open';
import { slugOf } from '@/lib/slug';

type Row = Suggestion | { kind: 'recent'; q: string; label: string };

const Icon = ({ kind }: { kind: Row['kind'] }) => {
  const p = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  if (kind === 'recent') return <svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></svg>;
  if (kind === 'search') return <svg {...p}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>;
  return <svg {...p}><path d="M4 5.5C7 4 10 4.3 12 6v13c-2-1.7-5-2-8-.5zM20 5.5C17 4 14 4.3 12 6v13c2-1.7 5-2 8-.5z" /></svg>;
};

/**
 * The search, opened from a button rather than always on screen: a box across the top of the page, the page dimmed
 * behind it, and suggestions underneath (recent searches, or popular passages, before anything is typed; then the
 * reference, matching books and a word search). The tap on the dimmed page only closes it (guideline 1).
 */
export function HeaderSearch({ defaultVersion }: { defaultVersion: string }) {
  const p = usePrefs();
  const lang = p.uiLang;
  const versionId = p.currentVersion ?? defaultVersion;
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(
    () =>
      onOpenSearch(() => {
        opener.current = document.activeElement;
        setRecent(readRecent());
        setQ('');
        setActive(0);
        setOpen(true);
      }),
    [],
  );
  useEffect(() => {
    if (!open) return;
    overlayOpened();
    input.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
      overlayClosed(false);
      (opener.current as HTMLElement | null)?.focus?.();
    };
  }, [open]);

  const rows: Row[] = q.trim()
    ? suggest(q, lang)
    : recent.length
      ? recent.map((r) => ({ kind: 'recent' as const, q: r, label: r }))
      : popularRows(lang);

  const close = () => setOpen(false);
  const choose = (row: Row) => {
    if (row.kind === 'recent') {
      const s = suggest(row.q, lang)[0];
      return choose(s?.kind === 'ref' ? s : { kind: 'search', q: row.q, label: row.q });
    }
    const remember = row.kind === 'search' ? row.q : row.label;
    const next = addRecent(readRecent(), remember);
    writeRecent(next);
    setOpen(false);
    if (row.kind === 'ref') router.push(`/${versionId}/${slugOf(row.book)}/${row.chapter}/${row.wholeChapter ? '' : `#v${row.verse}`}`);
    else if (row.kind === 'book') router.push(`/${versionId}/${slugOf(row.book)}/1/`);
    else router.push(`/search/?v=${versionId}&q=${encodeURIComponent(row.q)}`);
  };
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') return (e.preventDefault(), close());
    if (e.key === 'ArrowDown') return (e.preventDefault(), setActive((a) => Math.min(rows.length - 1, a + 1)));
    if (e.key === 'ArrowUp') return (e.preventDefault(), setActive((a) => Math.max(0, a - 1)));
    if (e.key === 'Enter' && rows[active]) return (e.preventDefault(), choose(rows[active]!));
  };

  if (!open) return null;
  const listId = 'hs-list';
  return (
    <div className="hs" role="dialog" aria-modal="true" aria-label={t(lang, 'openSearch')}>
      <div className="hs-backdrop" onClick={close} />
      <div className="hs-panel">
        <div className="hs-bar">
          <button className="hs-back" onClick={close} aria-label={t(lang, 'closeSearch')}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <div className="hs-field">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
            <input
              ref={input}
              value={q}
              onChange={(e) => (setQ(e.target.value), setActive(0))}
              onKeyDown={onKey}
              placeholder={t(lang, 'goTo')}
              aria-label={t(lang, 'openSearch')}
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={rows[active] ? `hs-row-${active}` : undefined}
              enterKeyHint="search"
              autoComplete="off"
              spellCheck={false}
            />
            {q && (
              <button className="hs-clear" onClick={() => (setQ(''), input.current?.focus())} aria-label={t(lang, 'clearRecent')}>✕</button>
            )}
          </div>
        </div>
        <div className="hs-list">
          {!q.trim() && (
            <div className="hs-head">
              <span>{t(lang, recent.length ? 'recentSearches' : 'popularPassages')}</span>
              {recent.length > 0 && (
                <button className="hs-link" onClick={() => (writeRecent([]), setRecent([]), input.current?.focus())}>{t(lang, 'clearRecent')}</button>
              )}
            </div>
          )}
          <ul id={listId} role="listbox" aria-label={t(lang, 'openSearch')}>
            {rows.map((row, i) => (
              <li
                key={`${row.kind}-${row.label}`}
                id={`hs-row-${i}`}
                role="option"
                aria-selected={i === active}
                className={i === active ? 'on' : undefined}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(row)}
              >
                <span className="hs-ico"><Icon kind={row.kind} /></span>
                <span className="hs-label">{row.kind === 'search' ? t(lang, 'searchFor', { q: row.q }) : row.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
