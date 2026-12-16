'use client';
import type { Marks } from '@bible/core';
import { useEffect, useState } from 'react';

// Marks live in this browser only (localStorage). Export/import moves them between devices.
const KEY = 'bible.marks.v1';
const EVENT = 'bible-marks';

export function readMarks(): Marks {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}') as Marks;
  } catch {
    return {};
  }
}

export function writeMarks(next: Marks) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {}
  window.dispatchEvent(new Event(EVENT));
}

export function useMarks(): Marks {
  const [m, setM] = useState<Marks>({});
  useEffect(() => {
    const sync = () => setM(readMarks());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return m;
}
