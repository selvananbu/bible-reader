import AsyncStorage from '@react-native-async-storage/async-storage';
import { versionForLanguage, type Lang } from '@bible/core';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { DEFAULT_VERSION, store } from './content';
import { PALETTES, resolveScheme, type Palette, type Scheme, type ThemeMode } from './theme';
import { DEFAULT_UI_LANG, MENUS_SEPARATE, offersLang } from './variant';

export interface Settings {
  theme: ThemeMode;
  textSize: number; // pt, 14..36 (FR-10)
  uiLang: Lang;
  version: string;
  previousVersion: string | null; // long-press on the version chip toggles to this (FR-5)
  compareWith: string | null; // parallel view (FR-12)
  langVersion: Partial<Record<Lang, string>>; // the Bible last read in each language
  book: number;
  chapter: number;
  verse: number;
  dailyVerse: boolean; // local notification, off until the person turns it on
  notifyHour: number; // 0..23
  started: boolean; // has opened the reader at least once
  onboarded: boolean; // has finished or skipped the first-run tour
  recentSearches: string[]; // newest first, on this device only
}

const DEFAULTS: Settings = {
  theme: 'system',
  textSize: 20,
  uiLang: DEFAULT_UI_LANG,
  version: DEFAULT_VERSION,
  previousVersion: null,
  compareWith: null,
  langVersion: {},
  book: 43,
  chapter: 1,
  verse: 1,
  dailyVerse: false,
  notifyHour: 7,
  started: false,
  onboarded: false,
  recentSearches: [],
};

const KEY = 'bible.settings.v1';

interface Ctx {
  s: Settings;
  set: (patch: Partial<Settings>) => void;
  switchVersion: (id: string) => void;
  /** Change the app's language; the Bible follows to that language when one is available. */
  switchLanguage: (lang: Lang) => void;
  /** Language for book names and references: the Bible's own language in the Tamil app, else the menu language. */
  nameLang: Lang;
  colors: Palette;
  scheme: Scheme;
  ready: boolean;
}

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);
  const system = useColorScheme();

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (!raw) return;
        const saved = { ...DEFAULTS, ...JSON.parse(raw) } as Settings;
        // A setting saved by another build (or the web preview) may name a language or Bible this app doesn't have.
        if (!offersLang(saved.uiLang)) saved.uiLang = DEFAULT_UI_LANG;
        if (!store.versions().some((v) => v.id === saved.version)) saved.version = DEFAULTS.version;
        if (saved.compareWith && !store.versions().some((v) => v.id === saved.compareWith)) saved.compareWith = null;
        setS(saved);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, [s, ready]);

  // Stable setters: safe to use in effects and listeners without re-subscribing.
  const set = useCallback((patch: Partial<Settings>) => setS((cur) => ({ ...cur, ...patch })), []);
  const switchVersion = useCallback(
    (id: string) =>
      setS((cur) => {
        if (id === cur.version) return cur;
        const lang = store.versions().find((v) => v.id === id)?.lang;
        return {
          ...cur,
          version: id,
          previousVersion: cur.version,
          compareWith: cur.compareWith === id ? null : cur.compareWith,
          langVersion: lang ? { ...cur.langVersion, [lang]: id } : cur.langVersion,
        };
      }),
    [],
  );
  const switchLanguage = useCallback(
    (lang: Lang) =>
      setS((cur) => {
        if (MENUS_SEPARATE) return { ...cur, uiLang: lang };
        const versions = store.versions();
        const target = versionForLanguage(versions, lang, cur.version, cur.langVersion);
        if (!target) return { ...cur, uiLang: lang };
        const fromLang = versions.find((v) => v.id === cur.version)?.lang;
        return {
          ...cur,
          uiLang: lang,
          version: target,
          previousVersion: cur.version,
          compareWith: cur.compareWith === target ? null : cur.compareWith,
          langVersion: fromLang ? { ...cur.langVersion, [fromLang]: cur.version } : cur.langVersion,
        };
      }),
    [],
  );

  const value = useMemo<Ctx>(() => {
    const scheme = resolveScheme(s.theme, system);
    const nameLang: Lang = MENUS_SEPARATE ? (store.versions().find((v) => v.id === s.version)?.lang ?? s.uiLang) : s.uiLang;
    return { s, ready, scheme, colors: PALETTES[scheme], set, switchVersion, switchLanguage, nameLang };
  }, [s, ready, system, set, switchVersion, switchLanguage]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings outside SettingsProvider');
  return ctx;
}
