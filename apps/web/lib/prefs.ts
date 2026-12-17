'use client';
import type { Lang } from '@bible/core';
import { useEffect, useState } from 'react';

// Per-browser preferences, in localStorage only. No account, no server.
export type Theme = 'system' | 'light' | 'dark' | 'sepia';
export interface Prefs {
  theme: Theme;
  textSize: number;
  uiLang: Lang;
  compareWith: string | null;
  lastVersion: string | null;
  currentVersion: string | null;
  /** The Bible last read in each language: the language button switches back to it. */
  langVersion: Partial<Record<Lang, string>>;
  /** Where the reader last was: continue reading on the home page. */
  lastRead: { v: string; book: number; chapter: number; verse: number } | null;
}
const DEFAULTS: Prefs = { theme: 'system', textSize: 20, uiLang: 'en', compareWith: null, lastVersion: null, currentVersion: null, langVersion: {}, lastRead: null };
import { PREFS_KEY as KEY } from './noflash';
const EVENT = 'bible-prefs';

export function readPrefs(): Prefs {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return DEFAULTS;
  }
}

export function applyPrefs(p: Prefs) {
  const html = document.documentElement;
  html.dataset.theme = p.theme;
  html.style.setProperty('--fs', `${p.textSize}px`);
  html.lang = p.uiLang;
}

export function writePrefs(patch: Partial<Prefs>) {
  const next = { ...readPrefs(), ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  applyPrefs(next);
  window.dispatchEvent(new Event(EVENT));
}

/** Server render uses defaults; real values arrive right after hydration. */
export function usePrefs(): Prefs {
  const [p, setP] = useState<Prefs>(DEFAULTS);
  useEffect(() => {
    const sync = () => setP(readPrefs());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return p;
}

export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const dataUrl = (version: string, slug: string, chapter: number) => `${BASE}/data/${version}/${slug}/${chapter}.json`;
export const packUrl = (version: string) => `${BASE}/data/${version}/all.json`;
