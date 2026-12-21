'use client';
import type { ReactNode } from 'react';
import { usePrefs } from '@/lib/prefs';

/** Shows a page's text in the reader's chosen language only: English by default, Tamil once they switch to it. */
export function ByLang({ en, ta }: { en: ReactNode; ta: ReactNode }) {
  const { uiLang } = usePrefs();
  return uiLang === 'ta' ? <div lang="ta">{ta}</div> : <div lang="en">{en}</div>;
}
