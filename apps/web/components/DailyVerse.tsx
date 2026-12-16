'use client';
import { bookName, dailyVerseKey, fromKey, t, type VersionInfo } from '@bible/core';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { dataUrl, usePrefs } from '@/lib/prefs';
import { slugOf } from '@/lib/slug';

/** Same verse as the mobile notification for today's date; computed in the browser. */
export function DailyVerse({ versions }: { versions: VersionInfo[] }) {
  const p = usePrefs();
  const version = versions.find((v) => v.id === (p.currentVersion ?? p.lastVersion)) ?? versions[0]!;
  const [state, setState] = useState<{ key: number; text: string } | null>(null);

  useEffect(() => {
    const key = dailyVerseKey(new Date());
    const r = fromKey(key);
    fetch(dataUrl(version.id, slugOf(r.book), r.chapter))
      .then((res) => res.json())
      .then((vs: string[]) => setState({ key, text: vs[r.verse - 1] ?? '' }))
      .catch(() => {});
  }, [version.id]);

  if (!state) return <div className="daily" aria-busy />;
  const r = fromKey(state.key);
  return (
    <div className="daily">
      <div className="label">{t(p.uiLang, 'dailyVerse')}</div>
      <p>{state.text}</p>
      <Link href={`/${version.id}/${slugOf(r.book)}/${r.chapter}/#v${r.verse}`}>
        {bookName(r.book, p.uiLang)} {r.chapter}:{r.verse} · {version.abbrev}
      </Link>
    </div>
  );
}
