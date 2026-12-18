'use client';
import { formatShare, HIGHLIGHTS, needsNotice, setHighlight, setNote, t, toggleBookmark, toKey, type Highlight, type Lang, type Marks, type VersionInfo } from '@bible/core';
import { useEffect, useState } from 'react';
import { readMarks, writeMarks } from '@/lib/marks';
import { CrossRefs } from './CrossRefs';
import { OriginalText } from './OriginalText';
import { Insights } from './Insights';
import { BASE } from '@/lib/prefs';

interface Props {
  book: number;
  chapter: number;
  slug: string;
  selected: number[]; // verse numbers
  verses: string[];
  version: VersionInfo;
  marks: Marks;
  lang: Lang;
  /** Panel to open straight away (from the home page's study tools). */
  initialPanel?: 'xrefs' | 'original' | null;
  onClear: () => void;
}

/** Bottom action bar for the selected verses: copy, share, highlight, bookmark, note. */
export function VerseActions({ book, chapter, slug, selected, verses, version, marks, lang, initialPanel, onClear }: Props) {
  const [toast, setToast] = useState<string | null>(null);
  const [noteOpen, setNoteOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [xrefsOpen, setXrefsOpen] = useState(initialPanel === 'xrefs');
  const [origOpen, setOrigOpen] = useState(initialPanel === 'original');
  const [peopleOpen, setPeopleOpen] = useState(false);
  const keys = selected.map((v) => toKey({ book, chapter, verse: v }));
  const single = keys.length === 1 ? keys[0]! : null;
  const allBookmarked = keys.every((k) => marks[k]?.bookmark);
  const sharedColor = keys.every((k) => marks[k]?.highlight && marks[k]?.highlight === marks[keys[0]!]?.highlight) ? marks[keys[0]!]?.highlight : undefined;

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(id);
  }, [toast]);
  useEffect(() => {
    setNoteOpen(false);
    setXrefsOpen(initialPanel === 'xrefs');
    setOrigOpen(initialPanel === 'original');
    setPeopleOpen(false);
  }, [selected.join(','), initialPanel]);

  const text = () =>
    formatShare({
      book,
      chapter,
      verses: selected.map((n) => ({ n, text: verses[n - 1] ?? '' })),
      lang,
      versionAbbrev: version.abbrev,
      notice: needsNotice(version.licence) ? (version.shareCredit ?? version.attribution) : undefined,
      url: `${location.origin}${BASE}/${version.id}/${slug}/${chapter}/#v${Math.min(...selected)}`,
    });

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text());
      setToast(t(lang, 'copied'));
    } catch {
      setToast('Copy failed');
    }
  };
  const share = async () => {
    const body = text();
    if (navigator.share) {
      try {
        await navigator.share({ text: body });
        return;
      } catch (e) {
        if ((e as DOMException)?.name === 'AbortError') return;
      }
    }
    await copy();
  };
  const apply = (fn: (m: Marks) => Marks) => writeMarks(fn(readMarks()));
  const color = (c: Highlight) => apply((m) => setHighlight(m, keys, sharedColor === c ? null : c));

  return (
    <div className="actions" role="toolbar" aria-label={`${selected.length} ${t(lang, 'selected')}`}>
      {toast && <div className="toast" role="status">{toast}</div>}
      {peopleOpen && single && <Insights verseKey={single} version={version} lang={lang} onClose={() => setPeopleOpen(false)} />}
      {origOpen && single && <OriginalText verseKey={single} version={version} lang={lang} onClose={() => setOrigOpen(false)} />}
      {xrefsOpen && single && <CrossRefs verseKey={single} version={version} lang={lang} onClose={() => setXrefsOpen(false)} />}
      {noteOpen && single && (
        <form
          className="note-edit"
          onSubmit={(e) => {
            e.preventDefault();
            apply((m) => setNote(m, single, draft));
            setNoteOpen(false);
          }}
        >
          <textarea autoFocus value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t(lang, 'notePlaceholder')} rows={3} aria-label={t(lang, 'note')} />
          <div className="row">
            <button type="button" className="opt" onClick={() => setNoteOpen(false)}>{t(lang, 'cancel')}</button>
            <button type="submit" className="opt" aria-pressed>{t(lang, 'save')}</button>
          </div>
        </form>
      )}
      <div className="actions-row">
        <span className="count">{selected.length} {t(lang, 'selected')}</span>
        <div className="swatches" role="group" aria-label={t(lang, 'highlight')}>
          {HIGHLIGHTS.map((c) => (
            <button key={c} className={`swatch hl-${c}`} aria-pressed={sharedColor === c} aria-label={sharedColor === c ? t(lang, 'removeHighlight') : `${t(lang, 'highlight')}: ${t(lang, `color_${c}`)}`} onClick={() => color(c)} />
          ))}
        </div>
        <button className="act close" onClick={onClear} aria-label={t(lang, 'clearSelection')}>✕</button>
      </div>
      <div className="actions-btns">
        <button className="act" aria-pressed={allBookmarked} onClick={() => apply((m) => toggleBookmark(m, keys))}>
          <span className="ico">{allBookmarked ? '★' : '☆'}</span>
          <span className="lbl">{t(lang, 'bookmark')}</span>
        </button>
        {single && (
          <button className="act" onClick={() => (setXrefsOpen(false), setOrigOpen(false), setPeopleOpen(false), setDraft(marks[single]?.note ?? ''), setNoteOpen(true))}>
            <span className="ico">✎</span>
            <span className="lbl">{t(lang, 'note')}</span>
          </button>
        )}
        {single && (
          <button className="act" aria-expanded={xrefsOpen} onClick={() => (setNoteOpen(false), setOrigOpen(false), setPeopleOpen(false), setXrefsOpen((o) => !o))}>
            <span className="ico">⇄</span>
            <span className="lbl">{t(lang, 'crossRefsShort')}</span>
          </button>
        )}
        {single && (
          <button className="act" aria-expanded={origOpen} onClick={() => (setNoteOpen(false), setXrefsOpen(false), setPeopleOpen(false), setOrigOpen((o) => !o))}>
            <span className="ico">א</span>
            <span className="lbl">{t(lang, 'original')}</span>
          </button>
        )}
        {single && (
          <button className="act" aria-expanded={peopleOpen} onClick={() => (setNoteOpen(false), setXrefsOpen(false), setOrigOpen(false), setPeopleOpen((o) => !o))}>
            <span className="ico">💡</span>
            <span className="lbl">{t(lang, 'insightsShort')}</span>
          </button>
        )}
        {!single && (
          <button className="act" onClick={copy}>
            <span className="ico">⧉</span>
            <span className="lbl">{t(lang, 'copy')}</span>
          </button>
        )}
        <button className="act" onClick={share}>
          <span className="ico">↗</span>
          <span className="lbl">{t(lang, 'share')}</span>
        </button>
      </div>
    </div>
  );
}
