'use client';
import { bookName, fromKey, highlightParts, parseReference, searchPack, suggestQuery, t, type CompactPack, type SearchScope, type VersionInfo } from '@bible/core';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { loadPack } from '@/lib/packs';
import { usePrefs } from '@/lib/prefs';
import { slugOf } from '@/lib/slug';

const PAGE = 50;
type ScopeKey = 'all' | 'OT' | 'NT' | `b${number}`;
const toScope = (k: ScopeKey): SearchScope => (k === 'all' || k === 'OT' || k === 'NT' ? k : { book: Number(k.slice(1)) });

/** FR-9: offline word search. The query lives in the URL (?q=…&v=…) so results can be shared and bookmarked. */
export function Search({ versions }: { versions: VersionInfo[] }) {
  const params = useSearchParams();
  const router = useRouter();
  const p = usePrefs();
  const lang = p.uiLang;
  const urlQ = params.get('q') ?? '';
  const versionId = params.get('v') ?? p.currentVersion ?? versions[0]!.id;
  const version = versions.find((v) => v.id === versionId) ?? versions[0]!;
  const [input, setInput] = useState(urlQ);
  const [scope, setScope] = useState<ScopeKey>('all');
  const [pack, setPack] = useState<CompactPack | null>(null);
  const [failed, setFailed] = useState(false);
  const [shown, setShown] = useState(PAGE);

  useEffect(() => setInput(urlQ), [urlQ]);
  useEffect(() => setShown(PAGE), [urlQ, scope, version.id]);
  useEffect(() => {
    let live = true;
    setPack(null);
    setFailed(false);
    loadPack(version.id)
      .then((pk) => live && setPack(pk))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [version.id]);

  // Nothing found? Try again with misspelt words corrected, and say so (with a way back).
  const [strict, setStrict] = useState(false);
  useEffect(() => setStrict(false), [urlQ]);
  const isRef = !!parseReference(urlQ);
  const plainHits = useMemo(() => (pack && urlQ ? searchPack(pack, urlQ, { limit: 1 }).total : 0), [pack, urlQ]);
  const corrected = useMemo(() => {
    if (!pack || !urlQ || strict || isRef) return null;
    return searchPack(pack, urlQ, { limit: 1 }).total ? null : suggestQuery(pack, urlQ);
  }, [pack, urlQ, strict]);
  const q = corrected ?? urlQ;
  const result = useMemo(() => (pack && q ? searchPack(pack, q, { scope: toScope(scope), limit: 2000 }) : null), [pack, q, scope]);
  const ref = parseReference(urlQ);

  // Books that have hits, for the scope chips (counted over the whole Bible).
  const byBook = useMemo(() => {
    if (!pack || !q) return [];
    const all = searchPack(pack, q, { limit: 100000 });
    const counts = new Map<number, number>();
    for (const h of all.hits) counts.set(fromKey(h.key).book, (counts.get(fromKey(h.key).book) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
  }, [pack, q]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = input.trim();
    setScope('all');
    router.replace(`/search/?v=${version.id}&q=${encodeURIComponent(q)}`);
  };

  return (
    <main>
      <h1 className="ref">{t(lang, 'search')}</h1>
      <form onSubmit={submit} className="search-form" role="search">
        <input
          className="goto search-input"
          type="search"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t(lang, 'searchPlaceholder')}
          aria-label={t(lang, 'search')}
          autoFocus={!urlQ}
          enterKeyHint="search"
        />
        <button className="act" type="submit" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5 21 21" /></svg>
          {t(lang, 'search')}
        </button>
      </form>
      <p className="hint">
        {version.name} · {t(lang, 'searchHint')}
      </p>

      {ref && (
        <p>
          <Link className="act" style={{ display: 'inline-flex', alignItems: 'center' }} href={`/${version.id}/${slugOf(ref.book)}/${ref.chapter}/#v${ref.verse}`}>
            → {bookName(ref.book, lang)} {ref.chapter}
            {ref.wholeChapter ? '' : `:${ref.verse}`}
          </Link>
        </p>
      )}

      {urlQ && !pack && !failed && <p className="hint" aria-busy>…</p>}
      {failed && <p role="alert">{t(lang, 'downloadFailed', { v: version.abbrev })}</p>}

      {/* A Bible reference is answered by its own link: no "0 verses" or spelling fix under it. */}
      {result && !(isRef && !plainHits) && (
        <>
          {corrected && (
            <p>
              {t(lang, 'showingFor', { q: corrected })}
              <br />
              <button className="link-btn" onClick={() => setStrict(true)}>{t(lang, 'searchInstead', { q: urlQ })}</button>
            </p>
          )}
          <div className="row" style={{ margin: '12px 0' }} role="group" aria-label="Scope">
            {(['all', 'OT', 'NT'] as const).map((k) => (
              <button key={k} className="opt" aria-pressed={scope === k} onClick={() => setScope(k)}>
                {k === 'all' ? t(lang, 'scopeAll') : t(lang, k === 'OT' ? 'oldTestament' : 'newTestament')}
              </button>
            ))}
          </div>
          <div className="scope-books" role="group" aria-label={t(lang, 'books')}>
            {byBook.map(([b, n]) => (
              <button key={b} className="opt" aria-pressed={scope === `b${b}`} onClick={() => setScope(`b${b}`)}>
                {bookName(b, lang)} <small style={{ display: 'inline', marginLeft: 4 }}>{n}</small>
              </button>
            ))}
          </div>
          <p className="hint" role="status">
            {result.total.toLocaleString()} {t(lang, result.total === 1 ? 'resultOne' : 'results')}
          </p>
          {result.total === 0 && <p>{t(lang, 'noResults')}</p>}
          <ol className="results">
            {result.hits.slice(0, shown).map((h) => {
              const r = fromKey(h.key);
              return (
                <li key={h.key}>
                  <Link href={`/${version.id}/${slugOf(r.book)}/${r.chapter}/#v${r.verse}`} className="result">
                    <span className="result-ref">
                      {bookName(r.book, lang)} {r.chapter}:{r.verse}
                    </span>
                    <span className="result-text">
                      {highlightParts(h.text, h.ranges).map((part, i) => (part.match ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>))}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
          {result.hits.length > shown && (
            <button className="act" onClick={() => setShown((n) => n + PAGE)} style={{ marginTop: 12 }}>
              {t(lang, 'showMore')} ({Math.min(PAGE, result.hits.length - shown)})
            </button>
          )}
          {result.total > result.hits.length && shown >= result.hits.length && (
            <p className="hint">{`${result.hits.length.toLocaleString()} / ${result.total.toLocaleString()}. Narrow the search to see the rest.`}</p>
          )}
        </>
      )}
    </main>
  );
}
