'use client';
import {
  formatRange, fromKey, greekTextFor, lexBucketOf, lexLookup, ORIGINAL_ATTRIBUTION, ORIGINAL_URL, originalLanguage, originalWords, partOfSpeech, t,
  type GreekText, type Lang, type LexEntry, type OriginalBook, type OriginalWord, type VerseKey, type VersionInfo,
} from '@bible/core';
import { useEffect, useRef, useState } from 'react';
import { loadLexicon, loadOriginal } from '@/lib/packs';
import { slugOf } from '@/lib/slug';

/** The verse in Hebrew or Greek, word by word, with a lexicon entry for the tapped word. */
export function OriginalText({ verseKey, version, lang, onClose }: { verseKey: VerseKey; version: VersionInfo; lang: Lang; onClose: () => void }) {
  const ref = fromKey(verseKey);
  const language = originalLanguage(ref.book);
  const [text, setText] = useState<GreekText>(greekTextFor(version.id));
  const [book, setBook] = useState<OriginalBook | null>(null);
  const [failed, setFailed] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [entry, setEntry] = useState<LexEntry | null | 'loading'>(null);
  const lexRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (entry && entry !== 'loading') lexRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [entry]);

  useEffect(() => {
    let live = true;
    setBook(null);
    setFailed(false);
    setPicked(null);
    loadOriginal(slugOf(ref.book))
      .then((b) => live && setBook(b))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [ref.book, verseKey]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const words: OriginalWord[] = originalWords(book, verseKey, text);
  const pick = (i: number) => {
    if (picked === i) return setPicked(null);
    setPicked(i);
    const strong = words[i]?.[3];
    if (!strong) return setEntry(null);
    setEntry('loading');
    loadLexicon(lexBucketOf(strong))
      .then((b) => setEntry(lexLookup(b, strong)))
      .catch(() => setEntry(null));
  };
  const w = picked !== null ? words[picked] : undefined;

  return (
    <div className="xrefs original" role="dialog" aria-label={t(lang, 'original')}>
      <div className="xrefs-head">
        <strong>
          {t(lang, 'original')} · {formatRange(verseKey, null, lang)} · {t(lang, language)}
        </strong>
        <button className="act close" onClick={onClose} aria-label={t(lang, 'close')}>✕</button>
      </div>
      {language === 'greek' && (
        <div className="row" role="group" style={{ marginBottom: 10 }}>
          {(['tr', 'critical'] as const).map((g) => (
            <button key={g} className="opt" aria-pressed={text === g} onClick={() => (setText(g), setPicked(null))}>
              {t(lang, g === 'tr' ? 'textTR' : 'textCritical')}
            </button>
          ))}
        </div>
      )}
      {failed && <p role="alert">{t(lang, 'originalOffline')}</p>}
      {!book && !failed && <p className="hint" aria-busy>…</p>}
      {book && words.length === 0 && <p className="hint">{t(lang, 'noOriginal')}</p>}
      {words.length > 0 && (
        <>
          <p className="hint" style={{ margin: '0 0 8px' }}>{t(lang, 'tapWord')}</p>
          <ol className={`words ${language}`} dir={language === 'hebrew' ? 'rtl' : 'ltr'}>
            {words.map((wd, i) => (
              <li key={i}>
                <button className="word" aria-pressed={picked === i} onClick={() => pick(i)}>
                  <span className="w-orig" lang={language === 'hebrew' ? 'he' : 'grc'}>{wd[0]}</span>
                  <span className="w-tr" dir="ltr">{wd[1]}</span>
                  <span className="w-gl" dir="ltr">{wd[2]}</span>
                </button>
              </li>
            ))}
          </ol>
        </>
      )}
      {w && (
        <div className="lex" aria-live="polite" ref={lexRef}>
          {entry === 'loading' && <p className="hint">…</p>}
          {entry && entry !== 'loading' && (
            <>
              <p className="lex-head">
                <span className="lex-lemma" lang={language === 'hebrew' ? 'he' : 'grc'}>{entry[0]}</span> <span className="hint">{entry[1]}</span>
              </p>
              <p className="lex-meta">
                {partOfSpeech(entry[2])} · {t(lang, 'strongs')} {w[3]} · <strong>{entry[3]}</strong>
              </p>
              <p className="lex-def">{entry[4]}</p>
            </>
          )}
          {entry === null && <p className="hint">{w[2]}</p>}
        </div>
      )}
      <p className="hint" style={{ fontSize: 12, marginBottom: 0 }}>
        <a href={ORIGINAL_URL} target="_blank" rel="noreferrer">{ORIGINAL_ATTRIBUTION}</a>
      </p>
    </div>
  );
}
