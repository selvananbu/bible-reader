'use client';
import {
  bookName, dailyVerseKey, formatShare, fromKey, greetingKey, listMarks, needsNotice, parseReference, SECTIONS, sectionBooks, t,
  type Lang, type VersionInfo,
} from '@bible/core';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useMarks } from '@/lib/marks';
import { loadPack } from '@/lib/packs';
import { BASE, dataUrl, usePrefs, writePrefs } from '@/lib/prefs';
import { slugOf } from '@/lib/slug';

const openPanel = (which: 'versions' | 'settings') => window.dispatchEvent(new CustomEvent('bible:open', { detail: which }));
const verseText = (v: string, book: number, chapter: number, verse: number) =>
  fetch(dataUrl(v, slugOf(book), chapter))
    .then((r) => r.json() as Promise<string[]>)
    .then((vs) => vs[verse - 1] ?? '');

/** Home: welcome, continue reading, verse of the day and meditation, quick access, jumps, marks, study tools. */
export function Home({ versions }: { versions: VersionInfo[] }) {
  const p = usePrefs();
  const lang = p.uiLang;
  const version = versions.find((v) => v.id === (p.currentVersion ?? p.lastRead?.v)) ?? versions[0]!;
  const [now, setNow] = useState<Date | null>(null); // client clock only: the page is pre-built
  useEffect(() => setNow(new Date()), []);
  const first = !p.lastRead;

  return (
    <main className="home">
      <section className={`welcome ${now ? greetingKey(now) : ''}`} aria-labelledby="greet">
        <div className="welcome-text">
          <h1 id="greet">{now ? t(lang, greetingKey(now)) : ' '}</h1>
          <p>{t(lang, first ? 'homeTaglineFirst' : 'homeTagline')}</p>
        </div>
        <TimeArt kind={now ? greetingKey(now) : null} />
      </section>

      <GoTo versionId={version.id} lang={lang} />

      <div className="home-grid">
        <div className="home-main">
          {p.lastRead ? <ContinueCard lang={lang} last={p.lastRead} /> : <StartCard lang={lang} versionId={version.id} />}
          <QuickAccess lang={lang} versionId={version.id} />
        </div>
        <div className="home-side">
          <VerseOfDay version={version} lang={lang} />
          <MarksPreview lang={lang} versionId={version.id} />
        </div>
      </div>

      <JumpTo lang={lang} versionId={version.id} />
      <StudyTools lang={lang} last={p.lastRead ?? { v: version.id, book: 43, chapter: 3, verse: 16 }} />
    </main>
  );
}

function TimeArt({ kind }: { kind: string | null }) {
  if (!kind) return null;
  const c = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const };
  return (
    <svg className="time-art" width="64" height="48" viewBox="0 0 64 48" aria-hidden>
      {kind === 'greetEvening' ? (
        <>
          <path d="M40 8a16 16 0 1 0 14 22A13 13 0 0 1 40 8z" {...c} />
          <path d="M18 10v4M16 12h4M12 24v3M10.5 25.5h3" {...c} />
        </>
      ) : kind === 'greetAfternoon' ? (
        <>
          <circle cx="32" cy="22" r="9" {...c} />
          <path d="M32 5v5M32 34v5M15 22h5M44 22h5M20 10l3.5 3.5M40.5 30.5 44 34M44 10l-3.5 3.5M23.5 30.5 20 34" {...c} />
        </>
      ) : (
        <>
          <path d="M18 34a14 14 0 0 1 28 0" {...c} />
          <path d="M8 40h48M32 8v6M14 18l4 4M50 18l-4 4" {...c} />
        </>
      )}
    </svg>
  );
}

function GoTo({ versionId, lang }: { versionId: string; lang: Lang }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = q.trim();
    if (!text) return;
    const r = parseReference(text);
    router.push(r ? `/${versionId}/${slugOf(r.book)}/${r.chapter}/#v${r.verse}` : `/search/?v=${versionId}&q=${encodeURIComponent(text)}`);
  };
  return (
    <form className="goto-lg" role="search" onSubmit={submit}>
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t(lang, 'goTo')} aria-label={t(lang, 'goTo')} enterKeyHint="go" />
    </form>
  );
}

function ContinueCard({ lang, last }: { lang: Lang; last: { v: string; book: number; chapter: number; verse: number } }) {
  const [text, setText] = useState('');
  useEffect(() => {
    verseText(last.v, last.book, last.chapter, last.verse).then(setText).catch(() => {});
  }, [last.v, last.book, last.chapter, last.verse]);
  const href = `/${last.v}/${slugOf(last.book)}/${last.chapter}/#v${last.verse}`;
  return (
    <section className="card continue" aria-labelledby="cont">
      <p className="eyebrow" id="cont">{t(lang, 'continueReading')}</p>
      <p className="cont-ref">
        <strong>
          {bookName(last.book, lang)} {last.chapter}
        </strong>{' '}
        <span className="pill">{last.v.toUpperCase()}</span>
      </p>
      <p className="hint" style={{ margin: '2px 0 8px' }}>{t(lang, 'verseN', { n: last.verse })}</p>
      {text && <p className="excerpt">“{text}”</p>}
      <Link className="btn-primary" href={href}>
        {t(lang, 'continueReading')} <span aria-hidden>→</span>
      </Link>
    </section>
  );
}

function StartCard({ lang, versionId }: { lang: Lang; versionId: string }) {
  const p = usePrefs();
  const sizes: [number, string][] = [[17, 'A'], [20, 'A'], [24, 'A']];
  return (
    <>
      <section className="card" aria-labelledby="comfy">
        <h2 id="comfy" className="card-title">{t(lang, 'makeComfortable')}</h2>
        <p className="eyebrow">{t(lang, 'uiLanguage')}</p>
        <div className="seg" role="radiogroup" aria-label={t(lang, 'uiLanguage')}>
          <button role="radio" aria-checked={lang === 'en'} onClick={() => writePrefs({ uiLang: 'en' })}>English</button>
          <button role="radio" aria-checked={lang === 'ta'} onClick={() => writePrefs({ uiLang: 'ta' })} lang="ta">தமிழ்</button>
        </div>
        <p className="eyebrow">{t(lang, 'textSize')}</p>
        <div className="seg" role="radiogroup" aria-label={t(lang, 'textSize')}>
          {sizes.map(([px, label], i) => (
            <button key={px} role="radio" aria-checked={p.textSize === px} onClick={() => writePrefs({ textSize: px })} style={{ fontSize: 15 + i * 4 }}>
              {label}
            </button>
          ))}
        </div>
        <p className="sample" style={{ fontSize: p.textSize }}>In the beginning was the Word</p>
      </section>
      <section className="card continue" aria-labelledby="start">
        <p className="eyebrow" id="start">{t(lang, 'startReading')}</p>
        <p style={{ margin: '0 0 12px' }}>{t(lang, 'startBody')}</p>
        <Link className="btn-primary" href={`/${versionId}/john/1/`}>
          {t(lang, 'startBtn')} <span aria-hidden>→</span>
        </Link>
        <a className="btn-secondary" href="#jump">{t(lang, 'chooseBook')}</a>
      </section>
    </>
  );
}

function VerseOfDay({ version, lang }: { version: VersionInfo; lang: Lang }) {
  const [state, setState] = useState<{ key: number; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const key = dailyVerseKey(new Date());
    const r = fromKey(key);
    verseText(version.id, r.book, r.chapter, r.verse).then((text) => setState({ key, text })).catch(() => {});
  }, [version.id]);
  if (!state) return <section className="card daily" aria-busy><p className="eyebrow">{t(lang, 'dailyVerse')}</p><p className="skeleton" /></section>;
  const r = fromKey(state.key);
  const href = `/${version.id}/${slugOf(r.book)}/${r.chapter}/#v${r.verse}`;
  const share = async () => {
    const body = formatShare({
      book: r.book, chapter: r.chapter, verses: [{ n: r.verse, text: state.text }], lang, versionAbbrev: version.abbrev,
      notice: needsNotice(version.licence) ? version.attribution : undefined, url: `${location.origin}${BASE}${href}`,
    });
    try {
      if (navigator.share) return void (await navigator.share({ text: body }));
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return;
    }
    await navigator.clipboard.writeText(body).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };
  return (
    <section className="card daily" aria-labelledby="votd">
      <p className="eyebrow" id="votd"><span aria-hidden>❝ </span>{t(lang, 'dailyVerse')}</p>
      <p className="votd-text">{state.text}</p>
      <p className="votd-ref">{bookName(r.book, lang)} {r.chapter}:{r.verse} · {version.abbrev}</p>
      {lang === 'ta' && <p className="hint">{t(lang, 'tamilSoon')}</p>}
      <div className="row">
        <button className="btn-ghost" onClick={share}>{copied ? t(lang, 'copied') : t(lang, 'share')}</button>
        <Link className="btn-ghost" href={href}>{t(lang, 'open')} <span aria-hidden>→</span></Link>
      </div>
      <Link className="meditate" href="/meditation/">
        <span className="med-ico" aria-hidden>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 21c-4-3-7-6-7-10a7 7 0 0 1 14 0c0 4-3 7-7 10z" /><path d="M12 8v5M9.5 10.5h5" /></svg>
        </span>
        <span>
          <strong>{t(lang, 'meditation')}</strong>
          <small>{t(lang, 'meditationDesc')} · {t(lang, 'about5min')}</small>
        </span>
        <span aria-hidden className="chev">›</span>
      </Link>
    </section>
  );
}

function Tile({ href, onClick, icon, label, sub }: { href?: string; onClick?: () => void; icon: ReactNode; label: string; sub?: string }) {
  const body = (
    <>
      <span className="tile-ico" aria-hidden>{icon}</span>
      <span className="tile-lbl">{label}</span>
      {sub && <span className="tile-sub">{sub}</span>}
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
        <Tile href={`/search/?v=${versionId}`} label={t(lang, 'search')} icon={<svg {...ic}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>} />
        <Tile href="/marks/" label={t(lang, 'myMarks')} icon={<svg {...ic}><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" /></svg>} />
        <Tile onClick={() => openPanel('settings')} label={t(lang, 'textSize')} sub={t(lang, 'textSizeSub')} icon={<span style={{ fontWeight: 700, fontSize: 18 }}>Aa</span>} />
      </div>
    </section>
  );
}

/** Quick jumps: whole testaments and the familiar sections of the Bible. */
function JumpTo({ lang, versionId }: { lang: Lang; versionId: string }) {
  const [open, setOpen] = useState<string>('oldTestament');
  const books = sectionBooks(open as (typeof SECTIONS)[number]['key']);
  return (
    <section id="jump" aria-labelledby="jump-h" className="jump">
      <h2 className="sec" id="jump-h">{t(lang, 'jumpTo')}</h2>
      <div className="jump-tabs" role="tablist" aria-label={t(lang, 'jumpTo')}>
        {SECTIONS.map((s) => (
          <button key={s.key} role="tab" aria-selected={open === s.key} className={`jtab ${s.key}`} onClick={() => setOpen(s.key)}>
            <span>{t(lang, s.key)}</span>
            <small>{t(lang, 'booksCount', { n: s.last - s.first + 1 })}</small>
          </button>
        ))}
      </div>
      <div className="jump-books" role="tabpanel">
        {books.map((b) => (
          <Link key={b} className="jbook" href={`/${versionId}/${slugOf(b)}/1/`}>
            {bookName(b, lang)}
          </Link>
        ))}
      </div>
      <p className="hint">
        <Link href={`/${versionId}/`}>{t(lang, 'chooseBook')} →</Link>
      </p>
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
