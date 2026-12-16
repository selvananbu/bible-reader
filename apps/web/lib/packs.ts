'use client';
import type { CompactPack, LexBucket, OriginalBook, XrefData } from '@bible/core';
import { BASE, packUrl } from './prefs';

// One download per file per visit; failed loads can be retried.
const cache = new Map<string, Promise<unknown>>();
function load<T>(url: string): Promise<T> {
  let p = cache.get(url) as Promise<T> | undefined;
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url}: ${r.status}`);
      return r.json() as Promise<T>;
    });
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

/** Whole version (about 1.3 MB compressed): search and cross-reference previews. */
export const loadPack = (versionId: string) => load<CompactPack>(packUrl(versionId));
/** Cross-references for one book (OpenBible.info, CC BY). */
export const loadXrefs = (osisLower: string) => load<XrefData>(`${BASE}/data/xrefs/${osisLower}.json`);
/** Hebrew or Greek words for one book (STEPBible, CC BY 4.0). */
export const loadOriginal = (osisLower: string) => load<OriginalBook>(`${BASE}/data/original/${osisLower}.json`);
/** One lexicon bucket, e.g. "H7" or "G0". */
export const loadLexicon = (bucket: string) => load<LexBucket>(`${BASE}/data/original/lex/${bucket}.json`);
