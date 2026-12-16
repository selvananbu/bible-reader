'use client';
import { bookName, t, type VersionInfo } from '@bible/core';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { dataUrl, usePrefs } from '@/lib/prefs';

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

/** Chapter text is in the static HTML; a compare version (FR-12) is fetched as a small JSON file. */
export function Chapter({ versionId, book, slug, chapter, verses, versions, prev, next }: Props) {
  const p = usePrefs();
  const lang = p.uiLang;
  const other = p.compareWith && p.compareWith !== versionId ? versions.find((v) => v.id === p.compareWith) : undefined;
  const current = versions.find((v) => v.id === versionId)!;
  const [alt, setAlt] = useState<string[] | null>(null);
  const [wide, setWide] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 768px)');
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    setAlt(null);
    if (!other) return;
    let live = true;
    fetch(dataUrl(other.id, slug, chapter))
      .then((r) => r.json())
      .then((d: string[]) => live && setAlt(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [other?.id, slug, chapter]);

  // Re-apply the #v hash once the page (and any compare text) has laid out.
  useEffect(() => {
    const id = decodeURIComponent(location.hash.slice(1));
    if (id) document.getElementById(id)?.scrollIntoView();
  }, [alt]);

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
      <div className="verses">
        {verses.map((text, i) => (
          <p className="v" id={`v${i + 1}`} key={i}>
            <span className="n">{i + 1}</span>
            <span>
              {text || absent}
              {other && !sideBySide && alt && (
                <span className="alt">
                  <b>{other.abbrev}</b>
                  {alt[i] || absent}
                </span>
              )}
            </span>
            {sideBySide && <span className="alt">{alt ? alt[i] || absent : ''}</span>}
          </p>
        ))}
      </div>
      <nav className="pager">
        {prev ? <Link href={prev}>‹ {t(lang, 'previous')}</Link> : <span />}
        {next ? <Link href={next}>{t(lang, 'next')} ›</Link> : <span />}
      </nav>
      <footer>
        {current.attribution} · {t(lang, 'noAds')}
      </footer>
    </main>
  );
}
