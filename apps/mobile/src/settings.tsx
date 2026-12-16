import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Lang } from '@bible/core';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { DEFAULT_VERSION } from './content';
import { PALETTES, resolveScheme, type Palette, type Scheme, type ThemeMode } from './theme';

export interface Settings {
  theme: ThemeMode;
  textSize: number; // pt, 14..36 (FR-10)
  uiLang: Lang;
  version: string;
  previousVersion: string | null; // long-press on the version chip toggles to this (FR-5)
  compareWith: string | null; // parallel view (FR-12)
  book: number;
  chapter: number;
  verse: number;
  dailyVerse: boolean; // local notification, off until the person turns it on
  notifyHour: number; // 0..23
}

const DEFAULTS: Settings = {
  theme: 'system',
  textSize: 20,
  uiLang: 'en',
  version: DEFAULT_VERSION,
  previousVersion: null,
  compareWith: null,
  book: 43,
  chapter: 1,
  verse: 1,
  dailyVerse: false,
  notifyHour: 7,
};

const KEY = 'bible.settings.v1';

interface Ctx {
  s: Settings;
  set: (patch: Partial<Settings>) => void;
  switchVersion: (id: string) => void;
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
      .then((raw) => raw && setS({ ...DEFAULTS, ...JSON.parse(raw) }))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(s)).catch(() => {});
  }, [s, ready]);

  const value = useMemo<Ctx>(() => {
    const scheme = resolveScheme(s.theme, system);
    return {
      s,
      ready,
      scheme,
      colors: PALETTES[scheme],
      set: (patch) => setS((cur) => ({ ...cur, ...patch })),
      switchVersion: (id) =>
        setS((cur) => (id === cur.version ? cur : { ...cur, version: id, previousVersion: cur.version, compareWith: cur.compareWith === id ? null : cur.compareWith })),
    };
  }, [s, ready, system]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Ctx {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings outside SettingsProvider');
  return ctx;
}
