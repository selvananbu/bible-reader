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

// Tamil text uses Noto Sans Tamil (bundled with the app) with more line spacing: Tamil letters carry vowel
// signs above and below the line, and the phone's default fonts vary in quality between devices.
const TAMIL = /[\u0B80-\u0BFF]/;
export const TAMIL_FONT = 'NotoSansTamil_400Regular';
export const TAMIL_FONT_BOLD = 'NotoSansTamil_600SemiBold';
export const isTamil = (text: string | undefined | null) => !!text && TAMIL.test(text);
/** Style for a piece of scripture or user text: Tamil gets its font and taller lines; anything else is unchanged. */
/**
 * Tamil font and line height for a piece of text (null for English). Line height by use: 1.8 for scripture
 * (the default), 1.6 for interface text, 1.35 for titles. Never under 1.35, or vowel signs can be clipped.
 */
export function scriptStyle(text: string | undefined | null, size: number, bold = false, ratio = 1.8) {
  return isTamil(text) ? { fontFamily: bold ? TAMIL_FONT_BOLD : TAMIL_FONT, fontWeight: 'normal' as const, lineHeight: Math.round(size * Math.max(1.35, ratio)) } : null;
}
