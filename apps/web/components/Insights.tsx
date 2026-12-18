'use client';
import {
  bookName, cardsFor, entitiesFor, entityName, entityText, regionLabel, FAMILY_ROLES, formatRange, fromKey, INSIGHTS_ATTRIBUTION, mapUrl, t,
  type CardData, type Entity, type Lang, type VerseKey, type VersionInfo,
} from '@bible/core';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { loadCards, loadEntities, loadInsightIndex } from '@/lib/packs';
import { slugOf } from '@/lib/slug';

const ICON = { person: '👤', place: '📍', group: '👥' } as const;

/** Insights for a verse: reviewed-by-hand fact cards first, then the people, places and groups it names. */
export function Insights({ verseKey, version, lang, onClose }: { verseKey: VerseKey; version: VersionInfo; lang: Lang; onClose: () => void }) {
  const ref = fromKey(verseKey);
  const [all, setAll] = useState<Entity[] | null>(null);
  const [items, setItems] = useState<{ id: number; e: Entity }[] | null>(null);
  const [cards, setCards] = useState<CardData | null>(null);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [open, setOpen] = useState<number | null>(null); // expanded entity (also reached through family links)

  useEffect(() => {
    let live = true;
    setItems(null);
    setOpen(null);
    Promise.all([loadEntities(), loadInsightIndex(slugOf(ref.book))])
      .then(([ents, idx]) => {
        if (!live) return;
        setAll(ents);
        const list = entitiesFor(idx, verseKey, ents);
        setItems(list);
        if (list.length === 1) setOpen(list[0]!.id);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [verseKey, ref.book, retry]);

  useEffect(() => {
    loadCards().then(setCards, () => setCards({ cards: [], index: {} }));
  }, []);
  const facts = cardsFor(cards, verseKey, lang);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const link = (k: VerseKey) => {
    const r = fromKey(k);
    return `/${version.id}/${slugOf(r.book)}/${r.chapter}/#v${r.verse}`;
  };
  // A family member opened from a card that isn't in this verse is shown at the top.
  const extra = open !== null && items && !items.some((x) => x.id === open) && all ? [{ id: open, e: all[open]! }] : [];

  return (
    <div className="xrefs insights" role="dialog" aria-label={t(lang, 'insights')}>
      <div className="xrefs-head">
        <strong>
          {t(lang, 'insights')} · {formatRange(verseKey, null, lang)}
        </strong>
        <button className="act close" onClick={onClose} aria-label={t(lang, 'close')}>✕</button>
      </div>
      {failed && (
        <div role="alert">
          <p>{t(lang, 'insightsOffline')}</p>
          <button className="opt" onClick={() => (setFailed(false), setRetry((n) => n + 1))}>{t(lang, 'tryAgain')}</button>
        </div>
      )}
      {!items && !failed && <p className="hint" aria-busy>…</p>}
      {facts.length > 0 && (
        <section className="facts" aria-label={t(lang, 'didYouKnow')}>
          <h3 className="sec-title">💡 {t(lang, 'didYouKnow')}</h3>
          {facts.map((c) => (
            <article key={c.id} className="fact">
              <div className="fact-meta">
                <span className="fact-cat">{t(lang, `cat_${c.category}`)}</span>
                {c.status === 'draft' && <span className="fact-draft">{t(lang, 'draftCard')}</span>}
              </div>
              <h4 lang={c.shownTitle === c.title ? 'en' : undefined}>{c.shownTitle}</h4>
              <p lang={c.shownBody === c.body ? 'en' : undefined}>{c.shownBody}</p>
              {lang === 'ta' && !c.ta && <p className="hint">{t(lang, 'englishOnly')}</p>}
              <details>
                <summary>{t(lang, 'sourcesLabel')}</summary>
                <ul>
                  {c.sources.map((s) => (
                    <li key={s.url}>
                      <a href={s.url} target="_blank" rel="noreferrer">{s.title}</a>
                    </li>
                  ))}
                </ul>
              </details>
            </article>
          ))}
        </section>
      )}
      {items && items.length === 0 && facts.length === 0 && <p className="hint">{t(lang, 'noInsights')}</p>}
      {items && items.length > 0 && facts.length > 0 && <h3 className="sec-title">👤 {t(lang, 'peoplePlaces')}</h3>}
      <ul className="ent-list">
        {[...extra, ...(items ?? [])].map(({ id, e }) => {
          const expanded = open === id;
          return (
            <li key={id} className={`ent ${e.k}`}>
              <button className="ent-head" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : id)}>
                <span className="ent-ico" aria-hidden>{ICON[e.k]}</span>
                <span className="ent-title">
                  <strong>{entityName(e, lang)}</strong>
                  <small>
                    {lang === 'ta' && e.t ? `${e.n} · ` : ''}
                    {entityText(e, lang).brief || t(lang, e.k)}
                  </small>
                </span>
                <span className="chev" aria-hidden>{expanded ? '▾' : '▸'}</span>
              </button>
              {expanded && (
                <div className="ent-body">
                  {entityText(e, lang).summary && <p lang={entityText(e, lang).english ? 'en' : lang}>{entityText(e, lang).summary}</p>}
                  {e.fam && all && (
                    <dl className="ent-fam">
                      {FAMILY_ROLES.filter((r) => e.fam?.[r]?.length).map((role) => (
                        <div key={role}>
                          <dt>{t(lang, role)}</dt>
                          <dd>
                            {e.fam![role]!.map((fid) => (
                              <button key={fid} className="fam-chip" onClick={() => setOpen(fid)}>
                                {entityName(all[fid], lang)}
                              </button>
                            ))}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  )}
                  <p className="hint">
                    {regionLabel(e.tribe, lang) && <>{t(lang, 'tribe')}: {regionLabel(e.tribe, lang)} · </>}
                    {regionLabel(e.area, lang) && <>{t(lang, 'region')}: {regionLabel(e.area, lang)} · </>}
                    {e.count ? t(lang, 'mentions', { n: e.count }) : ''}
                  </p>
                  <div className="row">
                    {e.first && e.first !== verseKey && (
                      <Link className="act" href={link(e.first)} onClick={onClose}>
                        {t(lang, 'firstMention')}: {bookName(fromKey(e.first).book, lang)} {fromKey(e.first).chapter}:{fromKey(e.first).verse}
                      </Link>
                    )}
                    {e.geo && (
                      <a className="act" href={mapUrl(e.geo)} target="_blank" rel="noreferrer">
                        📍 {t(lang, 'onMap')}
                      </a>
                    )}
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="hint" style={{ fontSize: 12, marginBottom: 0 }}>
        <a href="https://www.STEPBible.org" target="_blank" rel="noreferrer">{INSIGHTS_ATTRIBUTION}</a>
      </p>
    </div>
  );
}
