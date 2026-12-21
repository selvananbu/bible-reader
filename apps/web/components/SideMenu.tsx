'use client';
import { BOOKS, LEGAL_PAGES, bookName, chapterCount, t, type Lang } from '@bible/core';
import Link from 'next/link';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { overlayClosed, overlayOpened } from '@/lib/overlay';
import { BASE } from '@/lib/prefs';
import { slugOf } from '@/lib/slug';

export interface SideMenuHandle {
  open: () => void;
}

/**
 * Website side menu: a drawer from the left with the main pages and every book, each opening to its chapters.
 * A modal dialog, so the tap on the backdrop that closes it never reaches the page underneath (guidelines rule 1).
 */
export const SideMenu = forwardRef<SideMenuHandle, { lang: Lang; versionId: string; book?: number; chapter?: number }>(
  function SideMenu({ lang, versionId, book, chapter }, ref) {
    const dlg = useRef<HTMLDialogElement>(null);
    const [openBook, setOpenBook] = useState<number | null>(book ?? null);
    useImperativeHandle(ref, () => ({
      open: () => {
        const d = dlg.current;
        if (!d || d.open) return;
        setOpenBook(book ?? null);
        d.showModal();
        overlayOpened();
        // Bring the current book into view.
        requestAnimationFrame(() => d.querySelector('[data-current="true"]')?.scrollIntoView({ block: 'center' }));
      },
    }));
    useEffect(() => {
      const d = dlg.current;
      if (!d) return;
      const onClose = () => overlayClosed(false);
      d.addEventListener('close', onClose);
      return () => d.removeEventListener('close', onClose);
    }, []);
    const close = () => dlg.current?.close();

    const links: [string, string][] = [
      ['/', t(lang, 'home')],
      [`/search/?v=${versionId}`, t(lang, 'search')],
      ['/marks/', t(lang, 'myMarks')],
      ['/meditation/', t(lang, 'meditation')],
    ];
    const group = (testament: 'OT' | 'NT') => (
      <section className="dm-group" aria-label={t(lang, testament === 'OT' ? 'oldTestament' : 'newTestament')}>
        <h3>{t(lang, testament === 'OT' ? 'oldTestament' : 'newTestament')}</h3>
        <ul>
          {BOOKS.filter((b) => b.testament === testament).map((b) => {
            const count = chapterCount(b.no);
            const expanded = openBook === b.no;
            return (
              <li key={b.no} data-current={b.no === book ? 'true' : undefined}>
                {count === 1 ? (
                  <Link className={`dm-book${b.no === book ? ' current' : ''}`} href={`/${versionId}/${slugOf(b.no)}/1/`} onClick={close}>
                    {bookName(b.no, lang)}
                  </Link>
                ) : (
                  <button className={`dm-book${b.no === book ? ' current' : ''}`} aria-expanded={expanded} onClick={() => setOpenBook(expanded ? null : b.no)}>
                    <span>{bookName(b.no, lang)}</span>
                    <span aria-hidden className="dm-caret">{expanded ? '▴' : '▾'}</span>
                  </button>
                )}
                {expanded && count > 1 && (
                  <div className="dm-chapters" role="group" aria-label={bookName(b.no, lang)}>
                    {Array.from({ length: count }, (_, i) => i + 1).map((c) => (
                      <Link
                        key={c}
                        className="dm-ch"
                        aria-current={b.no === book && c === chapter ? 'page' : undefined}
                        href={`/${versionId}/${slugOf(b.no)}/${c}/`}
                        onClick={close}
                      >
                        {c}
                      </Link>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    );

    return (
      <dialog ref={dlg} className="drawer" aria-label={t(lang, 'menu')} onClick={(e) => e.target === dlg.current && close()}>
        <div className="dm-body">
          <div className="dm-head">
            <span className="brand-link">
              <img src={`${BASE}/logo.png`} width={32} height={32} alt="" />
              <span className="brand-word">{t(lang, 'appName')}</span>
            </span>
            <button className="act close" onClick={close} aria-label={t(lang, 'close')}>✕</button>
          </div>
          <nav className="dm-links" aria-label={t(lang, 'menu')}>
            {links.map(([href, label]) => (
              <Link key={href} href={href} onClick={close}>{label}</Link>
            ))}
          </nav>
          <h2 className="dm-title">{t(lang, 'books')}</h2>
          {group('OT')}
          {group('NT')}
          <nav className="dm-legal" aria-label={t(lang, 'aboutAndLegal')}>
            {LEGAL_PAGES.map((p) => (
              <Link key={p.path} href={p.path} onClick={close}>{t(lang, p.label)}</Link>
            ))}
          </nav>
        </div>
      </dialog>
    );
  },
);
