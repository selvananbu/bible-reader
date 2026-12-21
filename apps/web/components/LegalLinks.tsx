'use client';
import { LEGAL_PAGES, t } from '@bible/core';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { usePrefs } from '@/lib/prefs';

/** The about and legal pages, as a quiet row of links at the foot of the home page and of each of those pages. */
export function LegalLinks() {
  const { uiLang: lang } = usePrefs();
  const path = usePathname();
  return (
    <nav className="legal-links" aria-label={t(lang, 'aboutAndLegal')}>
      {LEGAL_PAGES.map((p) => (
        <Link key={p.path} href={p.path} aria-current={path === p.path || path === p.path.slice(0, -1) ? 'page' : undefined}>
          {t(lang, p.label)}
        </Link>
      ))}
    </nav>
  );
}
