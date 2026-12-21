'use client';
import { bookName, fromKey, meditationFor, setNote, t, type VersionInfo } from '@bible/core';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { readMarks, writeMarks } from '@/lib/marks';
import { dataUrl, usePrefs } from '@/lib/prefs';
import { slugOf } from '@/lib/slug';

/**
 * Today's meditation: the verse of the day in five short steps (read, notice, reflect, pray, carry).
 * One step per screen, no timers, no streaks. A reflection is optional and saved only as a note on this device.
 */
export function Meditation({ versions }: { versions: VersionInfo[] }) {
  const p = usePrefs();
  const lang = p.uiLang;
  const version = versions.find((v) => v.id === p.currentVersion) ?? versions[0]!;
  const [today, setToday] = useState<Date | null>(null);
  useEffect(() => setToday(new Date()), []);
  const med = useMemo(() => (today ? meditationFor(today) : null), [today]);
  const [text, setText] = useState('');
  const [step, setStep] = useState(-1); // -1 = intro, steps.length = finished
  const [reflection, setReflection] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!med) return;
    const r = fromKey(med.key);
    fetch(dataUrl(version.id, slugOf(r.book), r.chapter))
      .then((res) => res.json() as Promise<string[]>)
      .then((vs) => setText(vs[r.verse - 1] ?? ''))
      .catch(() => {});
    setReflection(readMarks()[med.key]?.note ?? '');
  }, [med, version.id]);

  useEffect(() => {
    document.getElementById('med-step')?.focus();
  }, [step]);

  if (!med) return <main className="med" aria-busy />;
  const r = fromKey(med.key);
  const ref = `${bookName(r.book, lang)} ${r.chapter}:${r.verse}`;
  const steps = med.steps;
  const cur = step >= 0 && step < steps.length ? steps[step]! : null;
  const save = () => {
    writeMarks(setNote(readMarks(), med.key, reflection));
    setSaved(true);
  };

  return (
    <main className="med">
      <p className="eyebrow">{t(lang, 'meditation')} · {t(lang, 'about5min')}</p>
      <blockquote className="med-verse">
        <p>{text || '…'}</p>
        <footer>
          {ref} · {version.abbrev}
        </footer>
      </blockquote>

      {step === -1 && (
        <div className="med-card">
          <p>{t(lang, 'meditationDesc')}.</p>
          <ol className="med-outline">
            {steps.map((s) => (
              <li key={s.id}>{s.title[lang]}</li>
            ))}
          </ol>
          <button className="btn-primary" onClick={() => setStep(0)}>
            {t(lang, 'begin')} <span aria-hidden>→</span>
          </button>
        </div>
      )}

      {cur && (
        <div className="med-card" aria-live="polite">
          <p className="hint">{t(lang, 'stepOf', { n: step + 1, total: steps.length })}</p>
          <div className="med-dots" aria-hidden>
            {steps.map((s, i) => (
              <span key={s.id} className={i <= step ? 'on' : ''} />
            ))}
          </div>
          <h1 id="med-step" tabIndex={-1} className="med-title">{cur.title[lang]}</h1>
          <p className="med-body">{cur.body[lang]}</p>
          {cur.id === 'reflect' && (
            <div className="med-reflect">
              <label htmlFor="refl" className="hint">{t(lang, 'yourReflection')}</label>
              <textarea id="refl" rows={4} value={reflection} onChange={(e) => (setReflection(e.target.value), setSaved(false))} />
              {reflection.trim() && (
                <button className="btn-ghost" onClick={save} disabled={saved}>
                  {saved ? `✓ ${t(lang, 'reflectionSaved')}` : t(lang, 'save')}
                </button>
              )}
            </div>
          )}
          <div className="med-nav">
            <button className="btn-ghost" onClick={() => setStep((s) => s - 1)}>
              <span aria-hidden>←</span> {t(lang, 'prevStep')}
            </button>
            <button
              className="btn-primary"
              onClick={() => {
                if (cur.id === 'reflect' && reflection.trim() && !saved) save();
                setStep((s) => s + 1);
              }}
            >
              {step === steps.length - 1 ? t(lang, 'done') : t(lang, 'nextStep')} <span aria-hidden>→</span>
            </button>
          </div>
        </div>
      )}

      {step >= steps.length && (
        <div className="med-card med-done">
          <p className="med-title" id="med-step" tabIndex={-1}>🕊</p>
          <p className="med-body">{lang === 'ta' ? 'இன்றைய நாள் சமாதானமாக இருப்பதாக.' : 'Go in peace today.'}</p>
          <div className="med-nav">
            <Link className="btn-ghost" href={`/${version.id}/${slugOf(r.book)}/${r.chapter}/#v${r.verse}`}>
              {t(lang, 'openRef', { ref })}
            </Link>
            <Link className="btn-primary" href="/">{t(lang, 'home')}</Link>
          </div>
        </div>
      )}
    </main>
  );
}
