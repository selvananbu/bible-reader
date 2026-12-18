'use client';
import { confirmGuarded } from '@/lib/overlay';
import { bookName, exportMarks, fromKey, importMarks, listMarks, removeMark, t, type VersionInfo } from '@bible/core';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { readMarks, useMarks, writeMarks } from '@/lib/marks';
import { dataUrl, usePrefs } from '@/lib/prefs';
import { slugOf } from '@/lib/slug';

type Filter = 'all' | 'bookmarks' | 'highlights' | 'notes';

/** Every highlight, bookmark and note, newest first, with export and import. */
export function MyMarks({ versions }: { versions: VersionInfo[] }) {
  const p = usePrefs();
  const lang = p.uiLang;
  const marks = useMarks();
  const version = versions.find((v) => v.id === (p.currentVersion ?? p.lastVersion)) ?? versions[0]!;
  const [filter, setFilter] = useState<Filter>('all');
  const [texts, setTexts] = useState<Record<string, string[]>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const items = useMemo(
    () =>
      listMarks(marks).filter((m) =>
        filter === 'all' ? true : filter === 'bookmarks' ? m.bookmark : filter === 'highlights' ? m.highlight : m.note,
      ),
    [marks, filter],
  );

  // Fetch the text of each chapter that holds a mark (one small JSON per chapter).
  useEffect(() => {
    const chapters = new Set(items.map((m) => { const r = fromKey(m.key); return `${r.book}:${r.chapter}`; }));
    for (const c of chapters) {
      const id = `${version.id}:${c}`;
      if (texts[id]) continue;
      const [b, ch] = c.split(':').map(Number) as [number, number];
      fetch(dataUrl(version.id, slugOf(b), ch))
        .then((r) => r.json())
        .then((vs: string[]) => setTexts((t) => ({ ...t, [id]: vs })))
        .catch(() => {});
    }
  }, [items, version.id]);

  const download = () => {
    const blob = new Blob([exportMarks(readMarks())], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bible-marks-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const upload = async (f: File) => {
    try {
      const r = importMarks(readMarks(), await f.text());
      writeMarks(r.marks);
      setMsg(`${t(lang, 'imported')}: ${r.added}`);
    } catch {
      setMsg(t(lang, 'importFailed'));
    }
  };

  const filters: [Filter, Parameters<typeof t>[1]][] = [['all', 'all'], ['bookmarks', 'bookmarks'], ['highlights', 'highlights'], ['notes', 'notes']];
  return (
    <main>
      <h1 className="ref">{t(lang, 'myMarks')}</h1>
      <div className="row" style={{ marginBottom: 16 }}>
        {filters.map(([f, k]) => (
          <button key={f} className="opt" aria-pressed={filter === f} onClick={() => setFilter(f)}>{t(lang, k)}</button>
        ))}
      </div>
      {msg && <p role="status" style={{ color: 'var(--muted)' }}>{msg}</p>}
      {items.length === 0 ? (
        <p style={{ color: 'var(--muted)', lineHeight: 1.6 }}>{t(lang, 'noMarks')}</p>
      ) : (
        <div className="marks-list">
          {items.map((m) => {
            const r = fromKey(m.key);
            const text = texts[`${version.id}:${r.book}:${r.chapter}`]?.[r.verse - 1];
            return (
              <div key={m.key} className="mark-row">
              <Link className="mark-item" href={`/${version.id}/${slugOf(r.book)}/${r.chapter}/#v${r.verse}`}>
                <span className="ref">
                  {m.highlight && <span className={`dot hl-${m.highlight}`} aria-label={t(lang, `color_${m.highlight}`)} />}
                  {bookName(r.book, lang)} {r.chapter}:{r.verse}
                  {m.bookmark && <span className="mk">★</span>}
                </span>
                {text && <span className="txt" style={{ display: 'block' }}>{text}</span>}
                {m.note && <span className="note-text">✎ {m.note}</span>}
              </Link>
              <button
                className="mark-remove"
                aria-label={`${t(lang, 'removeMark')}: ${bookName(r.book, lang)} ${r.chapter}:${r.verse}`}
                title={t(lang, 'removeMark')}
                onClick={() => {
                  if (confirmGuarded(t(lang, 'removeMarkConfirm', { ref: `${bookName(r.book, lang)} ${r.chapter}:${r.verse}` }))) writeMarks(removeMark(readMarks(), m.key));
                }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
              </button>
              </div>
            );
          })}
        </div>
      )}
      <div className="row" style={{ marginTop: 24 }}>
        <button className="opt" onClick={download} disabled={!Object.keys(marks).length}>⇩ {t(lang, 'exportMarks')}</button>
        <button className="opt" onClick={() => file.current?.click()}>⇧ {t(lang, 'importMarks')}</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </div>
      <p style={{ color: 'var(--muted)', fontSize: 14, marginTop: 16 }}>{t(lang, 'noAds')}</p>
    </main>
  );
}
