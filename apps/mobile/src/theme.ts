export type ThemeMode = 'system' | 'light' | 'dark' | 'sepia';
export type Scheme = 'light' | 'dark' | 'sepia';

export interface Palette {
  bg: string;
  surface: string;
  text: string;
  muted: string;
  accent: string;
  border: string;
  verseNo: string;
  chipBg: string;
}

// Text/background pairs chosen for WCAG AA (body text contrast >= 7:1).
export const PALETTES: Record<Scheme, Palette> = {
  light: { bg: '#FFFFFF', surface: '#F4F5F7', text: '#1A1C1E', muted: '#5B6168', accent: '#1F5FBF', border: '#DADDE1', verseNo: '#1F5FBF', chipBg: '#E8EEF8' },
  dark: { bg: '#121416', surface: '#1E2124', text: '#E8EAED', muted: '#A3A9B0', accent: '#8AB4F8', border: '#33373C', verseNo: '#8AB4F8', chipBg: '#24303F' },
  sepia: { bg: '#F6EFE0', surface: '#EDE3CF', text: '#3B2F22', muted: '#6E5E4A', accent: '#8A4B12', border: '#D9CBB0', verseNo: '#8A4B12', chipBg: '#E8D9BC' },
};

export const resolveScheme = (mode: ThemeMode, system: 'light' | 'dark' | null | undefined): Scheme =>
  mode === 'system' ? (system === 'dark' ? 'dark' : 'light') : mode;
