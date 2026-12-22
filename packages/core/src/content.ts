import type { Lang } from './books';

/** Entry in the remote/bundled manifest.json produced by the content pipeline. */
export interface VersionInfo {
  id: string; // "kjv"
  abbrev: string; // "KJV"
  short?: string; // header chip label when abbrev is long ("O.V." for "தமிழ் O.V.")
  name: string; // "King James Version"
  lang: Lang;
  licence: string; // "Public domain"
  attribution: string; // shown on the version info screen
  /** One short credit line for shared verses (licensed texts); falls back to `attribution`. */
  shareCredit?: string;
  packVersion: string; // content release, e.g. "2026.12.16"
  verseCount: number;
  bytes: { json: number; sqlite: number };
}

export interface Manifest {
  generatedAt: string;
  versions: VersionInfo[];
  /** Versions announced but not yet shippable (e.g. awaiting licence). */
  upcoming?: Pick<VersionInfo, 'id' | 'abbrev' | 'name' | 'lang'>[];
}

/** Compact pack: [book-1][chapter-1][verse-1] = text. Empty string = verse absent in this version. */
export type CompactPack = string[][][];

/**
 * Everything the UI needs from content. Phase 1 spike: bundled compact JSON.
 * Week 3+: an expo-sqlite implementation of the same interface adds offline FTS search.
 */
export interface ContentStore {
  versions(): VersionInfo[];
  chapter(versionId: string, book: number, chapter: number): Promise<string[]>;
  /** The whole version, for offline search. */
  pack(versionId: string): Promise<CompactPack>;
}

export function compactStore(manifest: Manifest, packs: Record<string, () => Promise<CompactPack> | CompactPack>): ContentStore {
  const cache = new Map<string, CompactPack>();
  const pack = async (versionId: string) => {
    let p = cache.get(versionId);
    if (!p) {
      const load = packs[versionId];
      if (!load) throw new Error(`version not available: ${versionId}`);
      p = await load();
      cache.set(versionId, p);
    }
    return p;
  };
  return {
    versions: () => manifest.versions.filter((v) => v.id in packs),
    pack,
    async chapter(versionId, book, chapter) {
      return (await pack(versionId))[book - 1]?.[chapter - 1] ?? [];
    },
  };
}

/**
 * Switching the app's language also switches the Bible to that language, so Tamil readers get a Tamil Bible
 * in one tap. Returns the version to open, or null to stay put (already in that language, or none available).
 * Prefers the version last used in that language, then the first one listed.
 */
export function versionForLanguage(
  versions: Pick<VersionInfo, 'id' | 'lang'>[],
  lang: Lang,
  currentId: string,
  remembered: Partial<Record<Lang, string>> = {},
): string | null {
  if (versions.find((v) => v.id === currentId)?.lang === lang) return null;
  const inLang = versions.filter((v) => v.lang === lang);
  if (!inLang.length) return null;
  return inLang.find((v) => v.id === remembered[lang])?.id ?? inLang[0]!.id;
}
