'use client';
import { BOOKS, t } from '@bible/core';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { usePrefs } from '@/lib/prefs';
import { openSearch } from '@/lib/search-open';

function Item({ href, active, label, children }: { href: string; active: boolean; label: string; children: ReactNode }) {
  return (
    <Link href={href} className="bn-item" aria-current={active ? 'page' : undefined}>
      <span className="bn-ico" aria-hidden>{children}</span>
      <span className="bn-lbl">{label}</span>
    </Link>
  );
}

/** Phones: a visible, labelled bottom bar (same icon set as the app: outline when idle, filled when selected) (older readers rarely discover hidden menus or icon-only controls). */
export function BottomNav({ defaultVersion }: { defaultVersion: string }) {
  const p = usePrefs();
  const path = usePathname() ?? '/';
  const v = p.currentVersion ?? defaultVersion;
  const lang = p.uiLang;
  const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const reading = /^\/[a-z]+\/[a-z0-9]+\/\d+\/?$/.test(path);
  return (
    <nav className="bottom-nav" aria-label={t(lang, 'appName')}>
      <Item href="/" active={path === '/'} label={t(lang, 'home')}>
        <svg width="24" height="24" viewBox="0 0 24 24" {...stroke}><path className="fillable" d="M4 10.5 12 4l8 6.5V20h-5.5v-5.5h-5V20H4z" /></svg>
      </Item>
      <Item href={p.lastRead ? `/${v}/${slugFor(p.lastRead.book)}/${p.lastRead.chapter}/#v${p.lastRead.verse}` : `/${v}/`} active={reading || (/^\/[a-z]+\/?$/.test(path) && !/^\/(search|marks|meditation|privacy|terms|credits|about|accessibility)\/?$/.test(path))} label={t(lang, 'books')}>
        <svg width="24" height="24" viewBox="0 0 24 24" {...stroke}><path className="fillable" d="M4 5.5C7 4 10 4.3 12 6v13c-2-1.7-5-2-8-.5zM20 5.5C17 4 14 4.3 12 6v13c2-1.7 5-2 8-.5z" /></svg>
      </Item>
      <button type="button" className="bn-item" onClick={openSearch} aria-current={path.startsWith('/search') ? 'page' : undefined} aria-haspopup="dialog">
        <span className="bn-ico" aria-hidden>
          <svg width="24" height="24" viewBox="0 0 24 24" {...stroke}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
        </span>
        <span className="bn-lbl">{t(lang, 'search')}</span>
      </button>
      <Item href="/marks/" active={path.startsWith('/marks')} label={t(lang, 'myMarks')}>
        <svg width="24" height="24" viewBox="0 0 24 24" {...stroke}><path className="fillable" d="M6.5 4h11v16.5L12 16.8l-5.5 3.7z" /></svg>
      </Item>
    </nav>
  );
}

const slugFor = (book: number) => BOOKS[book - 1]!.osis.toLowerCase();
