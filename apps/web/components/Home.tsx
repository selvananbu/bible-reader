'use client';
import { shareGuarded } from '@/lib/overlay';
import {
  bookName, dailyVerseKey, formatShare, formatToday, fromKey, greetingKey, listMarks, needsNotice, SECTIONS, sectionBooks, chapterCount, t,
  type Lang, type VersionInfo,
} from '@bible/core';
import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useMarks } from '@/lib/marks';
import { loadPack } from '@/lib/packs';
import { dataUrl, useHydrated, usePrefs } from '@/lib/prefs';
import { slugOf } from '@/lib/slug';
import { openSearch } from '@/lib/search-open';
import { absolute } from '@/lib/site';

const openPanel = (which: 'versions' | 'settings') => window.dispatchEvent(new CustomEvent('bible:open', { detail: which }));
const verseText = (v: string, book: number, chapter: number, verse: number) =>
  fetch(dataUrl(v, slugOf(book), chapter))
    .then((r) => r.json() as Promise<string[]>)
    .then((vs) => vs[verse - 1] ?? '');

/** Home: search, date and greeting, verse of the day, continue reading, jumps, quick access, marks, study tools. */
export function Home({ versions }: { versions: VersionInfo[] }) {
  const p = usePrefs();
  const lang = p.uiLang;
  const version = versions.find((v) => v.id === (p.currentVersion ?? p.lastRead?.v)) ?? versions[0]!;
  const hydrated = useHydrated();
  const [now, setNow] = useState<Date | null>(null); // client clock only: the page is pre-built
  useEffect(() => setNow(new Date()), []);
  const greet = now ? greetingKey(now) : 'greetMorning';

  return (
    <main className="home">
      <header className="hello" aria-labelledby="greet">
        <p className="hello-date">{now ? formatToday(now, lang) : <span className="sk" style={{ width: '11em', height: '1.15em' }} />}</p>
        <h1 id="greet">{now ? t(lang, greet) : <span className="sk" style={{ width: '8em', height: '1em', margin: '.1em 0' }} />}</h1>
      </header>

      <VerseOfDay version={version} lang={lang} greet={greet} />
      {/* The first-run "Start reading" card is hidden for now; Continue shows once reading starts. */}
      {hydrated ? p.lastRead && <ContinueCard lang={lang} last={{ ...p.lastRead, v: version.id }} /> : <ContinueSkeleton />}
      <JumpTo lang={lang} versionId={version.id} />
      <QuickAccess lang={lang} versionId={version.id} />
      <MarksPreview lang={lang} versionId={version.id} />
      <StudyTools lang={lang} last={p.lastRead ?? { v: version.id, book: 43, chapter: 3, verse: 16 }} />
    </main>
  );
}

/** Before the page runs: a placeholder in the continue card's shape, shown only to readers who have one (html[data-last]). */
function ContinueSkeleton() {
  return (
    <div className="card continue sk-continue" aria-hidden>
      <p className="eyebrow"><span className="sk" style={{ width: '9em', height: '.9em' }} /></p>
      <p className="cont-ref"><span className="sk" style={{ width: '7em', height: '1.2em' }} /></p>
      <p className="hint" style={{ margin: '2px 0 8px' }}><span className="sk" style={{ width: '4em', height: '.9em' }} /></p>
      <p className="excerpt">
        <span className="sk sk-line" />
        <span className="sk sk-line" style={{ width: '70%' }} />
      </p>
    </div>
  );
}

function ContinueCard({ lang, last }: { lang: Lang; last: { v: string; book: number; chapter: number; verse: number } }) {
  const [text, setText] = useState('');
  useEffect(() => {
    verseText(last.v, last.book, last.chapter, last.verse).then(setText).catch(() => {});
  }, [last.v, last.book, last.chapter, last.verse]);
  const href = `/${last.v}/${slugOf(last.book)}/${last.chapter}/#v${last.verse}`;
  return (
    <Link className="card continue" href={href} aria-label={`${t(lang, 'continueReading')}: ${bookName(last.book, lang)} ${last.chapter}, ${t(lang, 'verseN', { n: last.verse })}`}>
      <p className="eyebrow cont-head">
        <span>{t(lang, 'continueReading')}</span>
        <span aria-hidden className="chev">›</span>
      </p>
      <p className="cont-ref">
        <strong>
          {bookName(last.book, lang)} {last.chapter}
        </strong>{' '}
        <span className="pill">{last.v.toUpperCase()}</span>
      </p>
      <p className="hint" style={{ margin: '2px 0 8px' }}>{t(lang, 'verseN', { n: last.verse })}</p>
      {text ? (
        <p className="excerpt">“{text}”</p>
      ) : (
        <p className="excerpt" aria-hidden>
          <span className="sk sk-line" />
          <span className="sk sk-line" style={{ width: '70%' }} />
        </p>
      )}
    </Link>
  );
}

function VerseOfDay({ version, lang, greet }: { version: VersionInfo; lang: Lang; greet: string }) {
  const [state, setState] = useState<{ key: number; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);
  const held = useRef(false);
  useEffect(() => {
    const key = dailyVerseKey(new Date());
    const r = fromKey(key);
    verseText(version.id, r.book, r.chapter, r.verse).then((text) => setState({ key, text })).catch(() => {});
  }, [version.id]);
  if (!state)
    return (
      <section className="votd-hero pending" aria-busy aria-label={t(lang, 'dailyVerse')}>
        <p className="eyebrow">{t(lang, 'dailyVerse')}</p>
        <div className="votd-text" aria-hidden>
          <span className="sk sk-line" />
          <span className="sk sk-line" />
          <span className="sk sk-line" />
          <span className="sk sk-line" style={{ width: '62%' }} />
        </div>
        <p className="votd-ref" aria-hidden><span className="sk" style={{ width: '9em', height: '1em' }} /></p>
        <p className="hint" aria-hidden><span className="sk" style={{ width: '11em', height: '.9em' }} /></p>
      </section>
    );
  const r = fromKey(state.key);
  const href = `/${version.id}/${slugOf(r.book)}/${r.chapter}/#v${r.verse}`;
  const share = async () => {
    const body = formatShare({
      book: r.book, chapter: r.chapter, verses: [{ n: r.verse, text: state.text }], lang, versionAbbrev: version.abbrev,
      notice: needsNotice(version.licence) ? (version.shareCredit ?? version.attribution) : undefined, url: absolute(href),
    });
    if (await shareGuarded({ text: body })) return;
    await navigator.clipboard.writeText(body).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  // Tap opens the verse; press and hold (or right-click) shares it.
  const onDown = () => {
    held.current = false;
    timer.current = window.setTimeout(() => {
      held.current = true;
      void share();
    }, 450);
  };
  const cancel = () => window.clearTimeout(timer.current);
  return (
    <Link
      href={href}
      className={`votd-hero ${greet}`}
      aria-labelledby="votd"
      aria-describedby="votd-hint"
      onPointerDown={onDown}
      onPointerUp={cancel}
      onPointerLeave={cancel}
      onPointerCancel={cancel}
      onClick={(e) => held.current && e.preventDefault()}
      onContextMenu={(e) => (e.preventDefault(), cancel(), void share())}
    >
      <p className="eyebrow" id="votd">{t(lang, 'dailyVerse')}</p>
      <p className="votd-text" lang={version.lang}>“{state.text}”</p>
      <p className="votd-ref">
        <span>{bookName(r.book, lang)} {r.chapter}:{r.verse} · {version.abbrev}</span>
        <span aria-hidden>→</span>
      </p>
      {lang === 'ta' && version.lang !== 'ta' && <p className="hint">{t(lang, 'tamilSoon')}</p>}
      <p className="hint" id="votd-hint">{copied ? t(lang, 'copied') : t(lang, 'votdHint')}</p>
    </Link>
  );
}

function Tile({ href, onClick, icon, label, sub }: { href?: string; onClick?: () => void; icon: ReactNode; label: string; sub?: string }) {
  const body = (
    <>
      <span className="tile-ico" aria-hidden>{icon}</span>
      <span className="tile-txt">
        <span className="tile-lbl">{label}</span>
        {sub && <span className="tile-sub">{sub}</span>}
      </span>
      <span className="tile-chev" aria-hidden>›</span>
    </>
  );
  return href ? <Link className="tile" href={href}>{body}</Link> : <button className="tile" onClick={onClick}>{body}</button>;
}

const ic = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

function QuickAccess({ lang, versionId }: { lang: Lang; versionId: string }) {
  return (
    <section aria-labelledby="qa">
      <h2 className="sec" id="qa">{t(lang, 'quickAccess')}</h2>
      <div className="tiles">
        <Tile href="#jump" label={t(lang, 'books')} icon={<svg {...ic}><path d="M4 5.5C7 4 10 4.3 12 6v13c-2-1.7-5-2-8-.5zM20 5.5C17 4 14 4.3 12 6v13c2-1.7 5-2 8-.5z" /></svg>} />
        <Tile onClick={openSearch} label={t(lang, 'search')} icon={<svg {...ic}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>} />
        <Tile href="/marks/" label={t(lang, 'myMarks')} icon={<svg {...ic}><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" /></svg>} />
        <Tile href="/meditation/" label={t(lang, 'meditation')} sub={t(lang, 'about5min')} icon={<svg {...ic}><path d="M5 19c0-8 6-13 14-14-1 8-6 14-14 14z" /><path d="M5 19 13 11" /></svg>} />
      </div>
    </section>
  );
}

/** Quick jumps: whole testaments and the familiar sections. A tile opens its books in a bottom sheet: book, then chapter. */
function JumpTo({ lang, versionId }: { lang: Lang; versionId: string }) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [sec, setSec] = useState<(typeof SECTIONS)[number] | null>(null);
  const [book, setBook] = useState<number | null>(null);
  const open = (s: (typeof SECTIONS)[number]) => {
    setSec(s);
    setBook(null);
    dlg.current?.showModal();
  };
  const close = () => dlg.current?.close();
  return (
    <section id="jump" aria-labelledby="jump-h" className="jump">
      <h2 className="sec" id="jump-h">{t(lang, 'jumpTo')}</h2>
      <div className="jump-tabs">
        {SECTIONS.map((s) => (
          <button key={s.key} className={`jtab ${s.key}`} onClick={() => open(s)} aria-haspopup="dialog">
            <span>{t(lang, s.key)}</span>
            <small>{t(lang, 'booksCount', { n: s.last - s.first + 1 })}</small>
          </button>
        ))}
      </div>
      <dialog ref={dlg} className="sheet" aria-labelledby="sheet-h" onClick={(e) => e.target === dlg.current && close()}>
        {sec && (
          <div className="sheet-body">
            <div className="sheet-head">
              {book ? (
                <button className="link-btn" onClick={() => setBook(null)}>‹ {t(lang, sec.key)}</button>
              ) : (
                <span />
              )}
              <button className="act close" onClick={close} aria-label={t(lang, 'close')}>✕</button>
            </div>
            <h3 id="sheet-h">{book ? bookName(book, lang) : t(lang, sec.key)}</h3>
            {!book && (
              <div className={`jump-books ${lang}`}>
                {sectionBooks(sec.key).map((b) =>
                  chapterCount(b) === 1 ? (
                    <Link key={b} className="jbook" href={`/${versionId}/${slugOf(b)}/1/`} onClick={close}>
                      <span className="jb-name">{bookName(b, lang)}</span>
                      <small>{t(lang, 'oneChapter')}</small>
                    </Link>
                  ) : (
                    <button key={b} className="jbook" onClick={() => setBook(b)}>
                      <span className="jb-name">{bookName(b, lang)}</span>
                      <small>{t(lang, 'chaptersN', { n: chapterCount(b) })}</small>
                    </button>
                  ),
                )}
              </div>
            )}
            {book && (
              <>
                <p className="hint">{t(lang, 'chooseChapter')}</p>
                <div className="chapter-grid">
                  {Array.from({ length: chapterCount(book) }, (_, i) => i + 1).map((c) => (
                    <Link key={c} className="jchap" href={`/${versionId}/${slugOf(book)}/${c}/`} onClick={close}>{c}</Link>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </dialog>
    </section>
  );
}

function MarksPreview({ lang, versionId }: { lang: Lang; versionId: string }) {
  const marks = useMarks();
  const items = listMarks(marks).slice(0, 3);
  const [texts, setTexts] = useState<Record<number, string>>({});
  useEffect(() => {
    loadPack(versionId)
      .then((pk) => setTexts(Object.fromEntries(items.map((m) => { const r = fromKey(m.key); return [m.key, pk[r.book - 1]?.[r.chapter - 1]?.[r.verse - 1] ?? '']; }))))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [versionId, items.map((m) => m.key).join(',')]);
  return (
    <section aria-labelledby="mm">
      <div className="sec-row">
        <h2 className="sec" id="mm">{t(lang, 'myMarks')}</h2>
        {items.length > 0 && <Link href="/marks/">{t(lang, 'seeAll')} ›</Link>}
      </div>
      {items.length === 0 ? (
        <p className="empty">{t(lang, 'noMarks')}</p>
      ) : (
        <div className="marks-list">
          {items.map((m) => {
            const r = fromKey(m.key);
            const kind = m.note ? 'markNote' : m.bookmark ? 'markBookmark' : 'markHighlight';
            return (
              <Link key={m.key} className={`mark-item mp ${m.highlight ? `bar-${m.highlight}` : ''}`} href={`/${versionId}/${slugOf(r.book)}/${r.chapter}/#v${r.verse}`}>
                <span className="ref">
                  {bookName(r.book, lang)} {r.chapter}:{r.verse}
                  <span className="kind">{m.note ? '✎' : m.bookmark ? '★' : '●'} {t(lang, kind)}</span>
                </span>
                {texts[m.key] && <span className="txt clamp2">{texts[m.key]}</span>}
                {m.note && <span className="note-text">✎ {m.note}</span>}
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

function StudyTools({ lang, last }: { lang: Lang; last: { v: string; book: number; chapter: number; verse: number } }) {
  const at = (open: string) => `/${last.v}/${slugOf(last.book)}/${last.chapter}/?open=${open}#v${last.verse}`;
  const Row = ({ href, onClick, icon, title, desc }: { href?: string; onClick?: () => void; icon: ReactNode; title: string; desc: string }) => {
    const inner = (
      <>
        <span className="row-ico" aria-hidden>{icon}</span>
        <span className="row-text">
          <strong>{title}</strong>
          <small>{desc}</small>
        </span>
        <span className="chev" aria-hidden>›</span>
      </>
    );
    return href ? <Link className="tool-row" href={href}>{inner}</Link> : <button className="tool-row" onClick={onClick}>{inner}</button>;
  };
  return (
    <section aria-labelledby="st">
      <h2 className="sec" id="st">{t(lang, 'studyTools')}</h2>
      <div className="tools">
        {Row({ onClick: () => openPanel('versions'), title: t(lang, 'compareVersions'), desc: t(lang, 'compareDesc'), icon: <svg {...ic}><rect x="3" y="4" width="8" height="16" rx="1.5" /><rect x="13" y="4" width="8" height="16" rx="1.5" /></svg> })}
        {Row({ href: at('xrefs'), title: t(lang, 'crossRefs'), desc: t(lang, 'crossRefsDesc'), icon: <svg {...ic}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></svg> })}
        {Row({ href: at('original'), title: t(lang, 'originalLong'), desc: t(lang, 'originalDesc'), icon: <span style={{ fontSize: 20, fontWeight: 700 }}>א</span> })}
      </div>
    </section>
  );
}
