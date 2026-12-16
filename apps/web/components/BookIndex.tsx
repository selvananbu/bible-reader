'use client';
import { BOOKS, t } from '@bible/core';
import Link from 'next/link';
import { usePrefs } from '@/lib/prefs';

/** FR-7: every chapter of every book, two taps from here. */
export function BookIndex({ versionId }: { versionId: string }) {
  const { uiLang: lang } = usePrefs();
  return (
    <>
      {(['OT', 'NT'] as const).map((tm) => (
        <section key={tm}>
          <h2 style={{ fontSize: 14, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--muted)', marginTop: 24 }}>
            {t(lang, tm === 'OT' ? 'oldTestament' : 'newTestament')}
          </h2>
          {BOOKS.filter((b) => b.testament === tm).map((b) => (
            <details className="bk" key={b.no}>
              <summary>{b.name[lang]}</summary>
              <div className="chapters">
                {b.verses.map((_, i) => (
                  <Link key={i} href={`/${versionId}/${b.osis.toLowerCase()}/${i + 1}/`}>
                    {i + 1}
                  </Link>
                ))}
              </div>
            </details>
          ))}
        </section>
      ))}
    </>
  );
}
