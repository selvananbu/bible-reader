import type { Lang } from '@bible/core';
import APPS from '../apps.json';

/**
 * Which app this build is. One codebase makes a separate store app per language; each app's settings are in
 * apps.json (see docs/new-language-app.md):
 *   en  – English only
 *   ta  – Tamil Bibles first (English Bibles to compare), English menus by default (Tamil menus optional)
 *   all – both languages with one switch (the web preview and the Expo Go phone preview)
 * Set at build time with EXPO_PUBLIC_APP_VARIANT (see app.config.js and eas.json).
 */
type AppEntry = {
  langs: string[];
  defaultUiLang: string;
  menusSeparate: boolean;
  bundled: string[];
  defaultVersion: string;
};
const apps = APPS as unknown as Record<string, AppEntry>;
const raw = process.env.EXPO_PUBLIC_APP_VARIANT ?? '';
export const VARIANT_ID: string = raw && raw !== '_doc' && apps[raw] ? raw : 'all';
const app = apps[VARIANT_ID]!;

/** Languages this app offers (Bibles and menus); the first is the language of its main Bible. */
export const LANGS = app.langs as Lang[];
export const DEFAULT_LANG: Lang = LANGS[0]!;

/** Menu language a new reader starts with. The Tamil app uses English menus around the Tamil Bible. */
export const DEFAULT_UI_LANG = app.defaultUiLang as Lang;

/**
 * Language apps (Tamil, and any future one) keep the menu language and the Bible separate: switching the menus
 * never changes the Bible, and book names follow the Bible being read. Elsewhere one switch changes both.
 */
export const MENUS_SEPARATE = app.menusSeparate;

/** The Bible a new reader starts in (always one of the app's built-in Bibles). */
export const DEFAULT_VERSION = app.defaultVersion;

/** True when there is no language to switch between, so language controls are hidden. */
export const SINGLE_LANGUAGE = LANGS.length === 1;

export const offersLang = (lang: Lang) => LANGS.includes(lang);
