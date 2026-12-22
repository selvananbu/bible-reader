import type { Lang } from '@bible/core';

/**
 * Which app this build is. One codebase makes a separate store app per language:
 *   en  – English only (English menus and English Bibles)
 *   ta  – Tamil Bibles first (English Bibles to compare), English menus by default (Tamil menus optional)
 *   all – both languages with a switch (the web preview and the Expo Go phone preview)
 * Set at build time with EXPO_PUBLIC_APP_VARIANT (see app.config.js and eas.json).
 */
export type VariantId = 'en' | 'ta' | 'all';

const raw = process.env.EXPO_PUBLIC_APP_VARIANT;
export const VARIANT_ID: VariantId = raw === 'en' || raw === 'ta' ? raw : 'all';

/** Languages this app offers, first one is the default. */
export const LANGS: Lang[] = VARIANT_ID === 'en' ? ['en'] : VARIANT_ID === 'ta' ? ['ta', 'en'] : ['en', 'ta'];
export const DEFAULT_LANG: Lang = LANGS[0]!;

/** Menu language a new reader starts with. The Tamil app uses English menus around the Tamil Bible. */
export const DEFAULT_UI_LANG: Lang = VARIANT_ID === 'ta' ? 'en' : DEFAULT_LANG;

/**
 * In the Tamil app the menu language and the Bible are separate choices: switching the menus to English or Tamil
 * never changes the Bible, and book names follow the Bible being read. Elsewhere one switch changes both.
 */
export const MENUS_SEPARATE = VARIANT_ID === 'ta';

/** True when there is no language to switch between, so language controls are hidden. */
export const SINGLE_LANGUAGE = LANGS.length === 1;

export const offersLang = (lang: Lang) => LANGS.includes(lang);
