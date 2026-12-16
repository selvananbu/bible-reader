import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Highlight, Marks } from '@bible/core';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Scheme } from './theme';

// Highlights, bookmarks and notes, stored on this device only (FR-11).
const KEY = 'bible.marks.v1';

interface Ctx {
  marks: Marks;
  update: (fn: (m: Marks) => Marks) => void;
}
const MarksContext = createContext<Ctx | null>(null);

export function MarksProvider({ children }: { children: ReactNode }) {
  const [marks, setMarks] = useState<Marks>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => raw && setMarks(JSON.parse(raw)))
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(marks)).catch(() => {});
  }, [marks, ready]);

  const value = useMemo<Ctx>(() => ({ marks, update: (fn) => setMarks((m) => fn(m)) }), [marks]);
  return <MarksContext.Provider value={value}>{children}</MarksContext.Provider>;
}

export function useMarks(): Ctx {
  const ctx = useContext(MarksContext);
  if (!ctx) throw new Error('useMarks outside MarksProvider');
  return ctx;
}

/** Verse background per highlight; softer on dark backgrounds so text stays readable. */
export const highlightBg = (h: Highlight, scheme: Scheme): string => {
  const dark = scheme === 'dark';
  return {
    yellow: dark ? 'rgba(255,214,10,0.18)' : 'rgba(255,214,10,0.32)',
    green: dark ? 'rgba(52,199,89,0.18)' : 'rgba(52,199,89,0.26)',
    blue: dark ? 'rgba(10,132,255,0.22)' : 'rgba(10,132,255,0.22)',
    pink: dark ? 'rgba(255,55,140,0.2)' : 'rgba(255,55,140,0.22)',
  }[h];
};
export const SWATCH: Record<Highlight, string> = { yellow: '#FFD60A', green: '#34C759', blue: '#0A84FF', pink: '#FF378C' };
