'use client';
import { BOOKS, t } from '@bible/core';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { usePrefs } from '@/lib/prefs';

function Item({ href, active, label, children }: { href: string; active: boolean; label: string; children: ReactNode }) {
  return (
    <Link href={href} className="bn-item" aria-current={active ? 'page' : undefined}>
      <span className="bn-ico" aria-hidden>{children}</span>
      <span className="bn-lbl">{label}</span>
    </Link>
  );
}

/** Phones: a visible, labelled bottom bar (older readers rarely discover hidden menus or icon-only controls). */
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
        <svg width="24" height="24" viewBox="0 0 24 24" {...stroke}><path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z" /></svg>
      </Item>
      <Item href={p.lastRead ? `/${p.lastRead.v}/${slugFor(p.lastRead.book)}/${p.lastRead.chapter}/#v${p.lastRead.verse}` : `/${v}/`} active={reading || /^\/[a-z]+\/?$/.test(path) && path !== '/'} label={t(lang, 'books')}>
        <svg width="24" height="24" viewBox="0 0 24 24" {...stroke}><path d="M4 5.5C7 4 10 4.3 12 6v13c-2-1.7-5-2-8-.5zM20 5.5C17 4 14 4.3 12 6v13c2-1.7 5-2 8-.5z" /></svg>
      </Item>
      <Item href={`/search/?v=${v}`} active={path.startsWith('/search')} label={t(lang, 'search')}>
        <svg width="24" height="24" viewBox="0 0 24 24" {...stroke}><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></svg>
      </Item>
      <Item href="/marks/" active={path.startsWith('/marks')} label={t(lang, 'myMarks')}>
        <svg width="24" height="24" viewBox="0 0 24 24" {...stroke}><path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9z" /></svg>
      </Item>
    </nav>
  );
}

const slugFor = (book: number) => BOOKS[book - 1]!.osis.toLowerCase();
