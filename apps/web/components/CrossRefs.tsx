'use client';
import { crossRefsFor, formatRange, fromKey, t, XREF_ATTRIBUTION, type CompactPack, type CrossRef, type Lang, type VerseKey, type VersionInfo } from '@bible/core';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { loadPack, loadXrefs } from '@/lib/packs';
import { slugOf } from '@/lib/slug';

const FIRST = 8;

/** Related verses for one verse, ranked by OpenBible.info votes, with the text in the current version. */
export function CrossRefs({ verseKey, version, lang, onClose }: { verseKey: VerseKey; version: VersionInfo; lang: Lang; onClose: () => void }) {
  const [refs, setRefs] = useState<CrossRef[] | null>(null);
  const [pack, setPack] = useState<CompactPack | null>(null);
  const [all, setAll] = useState(false);
  const [failed, setFailed] = useState(false);
  const from = fromKey(verseKey);

  useEffect(() => {
    let live = true;
    setRefs(null);
    setAll(false);
    loadXrefs(slugOf(from.book))
      .then((d) => live && setRefs(crossRefsFor(d, verseKey)))
      .catch(() => live && setFailed(true));
    loadPack(version.id)
      .then((p) => live && setPack(p))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [verseKey, version.id, from.book]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const text = (k: VerseKey) => {
    const r = fromKey(k);
    return pack?.[r.book - 1]?.[r.chapter - 1]?.[r.verse - 1] ?? '';
  };
  const shown = refs ? (all ? refs : refs.slice(0, FIRST)) : [];

  return (
    <div className="xrefs" role="dialog" aria-label={t(lang, 'crossRefs')}>
      <div className="xrefs-head">
        <strong>
          {t(lang, 'crossRefs')} · {formatRange(verseKey, null, lang)}
        </strong>
        <button className="act close" onClick={onClose} aria-label={t(lang, 'close')}>✕</button>
      </div>
      {failed && <p role="alert">Could not load cross-references. Check your connection.</p>}
      {!refs && !failed && <p className="hint" aria-busy>…</p>}
      {refs && refs.length === 0 && <p className="hint">{t(lang, 'noCrossRefs')}</p>}
      <ol className="xref-list">
        {shown.map((r) => {
          const to = fromKey(r.start);
          const preview = text(r.start);
          return (
            <li key={`${r.start}-${r.end}`}>
              <Link className="xref" href={`/${version.id}/${slugOf(to.book)}/${to.chapter}/#v${to.verse}`} onClick={onClose}>
                <span className="xref-ref">{formatRange(r.start, r.end, lang)}</span>
                {preview && (
                  <span className="xref-text">
                    {preview}
                    {r.end ? ' …' : ''}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ol>
      {refs && refs.length > FIRST && !all && (
        <button className="act" onClick={() => setAll(true)}>
          {t(lang, 'showAll')} ({refs.length})
        </button>
      )}
      <p className="hint" style={{ fontSize: 12, marginBottom: 0 }}>
        <a href="https://www.openbible.info/labs/cross-references/" target="_blank" rel="noreferrer">
          {XREF_ATTRIBUTION}
        </a>
      </p>
    </div>
  );
}
