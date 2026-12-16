import type { Lang } from './books';

/** Entry in the remote/bundled manifest.json produced by the content pipeline. */
export interface VersionInfo {
  id: string; // "kjv"
  abbrev: string; // "KJV"
  name: string; // "King James Version"
  lang: Lang;
  licence: string; // "Public domain"
  attribution: string; // shown on the version info screen and in shared verses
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
}

export function compactStore(manifest: Manifest, packs: Record<string, () => Promise<CompactPack> | CompactPack>): ContentStore {
  const cache = new Map<string, CompactPack>();
  return {
    versions: () => manifest.versions.filter((v) => v.id in packs),
    async chapter(versionId, book, chapter) {
      let pack = cache.get(versionId);
      if (!pack) {
        const load = packs[versionId];
        if (!load) throw new Error(`version not available: ${versionId}`);
        pack = await load();
        cache.set(versionId, pack);
      }
      return pack[book - 1]?.[chapter - 1] ?? [];
    },
  };
}
