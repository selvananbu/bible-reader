'use client';
import type { Lang } from '@bible/core';
import { useSyncExternalStore } from 'react';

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

// Saved prefs, read straight from storage: the first client render after hydration already has them (no frame of defaults).
let cachedRaw: string | null | undefined;
let cached: Prefs = DEFAULTS;
function snapshot(): Prefs {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {}
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = readPrefs();
  }
  return cached;
}
function subscribe(fn: () => void) {
  window.addEventListener(EVENT, fn);
  window.addEventListener('storage', fn);
  return () => {
    window.removeEventListener(EVENT, fn);
    window.removeEventListener('storage', fn);
  };
}
/** The pre-built page uses defaults; the browser's saved values apply in the same pass as hydration. */
export function usePrefs(): Prefs {
  return useSyncExternalStore(subscribe, snapshot, () => DEFAULTS);
}

const noop = () => () => {};
/** False in the pre-built page, true once the page is running in the browser. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

export const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
export const dataUrl = (version: string, slug: string, chapter: number) => `${BASE}/data/${version}/${slug}/${chapter}.json`;
export const packUrl = (version: string) => `${BASE}/data/${version}/all.json`;
