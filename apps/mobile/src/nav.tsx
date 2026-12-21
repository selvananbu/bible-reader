import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export type Screen = 'home' | 'read' | 'meditation';
export type Panel = 'versions' | 'books' | 'settings' | 'marks' | 'search' | 'find' | null;
/** A study tool to open on a verse once the reader shows it (from Home's study tools). */
export type PendingTool = { tool: 'xrefs' | 'original'; verse: number } | null;

interface Nav {
  screen: Screen;
  go: (s: Screen) => void;
  panel: Panel;
  openPanel: (p: Panel) => void;
  searchQ: string;
  search: (q: string) => void;
  pending: PendingTool;
  setPending: (p: PendingTool) => void;
}

const NavContext = createContext<Nav | null>(null);

/** Plain state navigation: three screens and shared sheets, no navigation library needed. */
export function NavProvider({ children }: { children: ReactNode }) {
  const [screen, go] = useState<Screen>('home');
  const [panel, openPanel] = useState<Panel>(null);
  const [searchQ, setSearchQ] = useState('');
  const [pending, setPending] = useState<PendingTool>(null);
  const value = useMemo<Nav>(
    () => ({
      screen,
      go,
      panel,
      openPanel,
      searchQ,
      search: (q) => {
        setSearchQ(q);
        openPanel('search');
      },
      pending,
      setPending,
    }),
    [screen, panel, searchQ, pending],
  );
  return <NavContext.Provider value={value}>{children}</NavContext.Provider>;
}

export function useNav(): Nav {
  const ctx = useContext(NavContext);
  if (!ctx) throw new Error('useNav outside NavProvider');
  return ctx;
}
