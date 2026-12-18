import type { CardData, CompactPack, Entity, InsightIndex, LexBucket, OriginalBook } from '@bible/core';
import { Directory, File, Paths } from 'expo-file-system';
import { Platform } from 'react-native';

/**
 * Large study data (Hebrew/Greek words and lexicon) is not bundled in the app: it is downloaded from the
 * website's static data the first time it's needed, then kept on the device so it works offline after that.
 */
/** The public website; shared verses link to the passage there. */
export const SITE = 'https://selvananbu.github.io/bible-reader';
const SITE_DATA = `${SITE}/data`;
/** On the web preview (served at <site>/app/), use the same site's data; native apps use the public site. */
export const DATA_BASE =
  Platform.OS === 'web' && typeof window !== 'undefined' && /\/app(\/|$)/.test(window.location.pathname)
    ? `${window.location.origin}${window.location.pathname.replace(/\/app(\/.*)?$/, '')}/data`
    : SITE_DATA;

const memory = new Map<string, Promise<unknown>>();
const cacheDir = Platform.OS === 'web' ? null : new Directory(Paths.cache, 'bible-data');
// Downloaded Bibles are kept with the app's documents (the system may clear the cache, not documents).
const packDir = Platform.OS === 'web' ? null : new Directory(Paths.document, 'bibles');

async function fromDiskOrNetwork<T>(path: string, dir: Directory | null = cacheDir, fresh = false): Promise<T> {
  const file = dir ? new File(dir, path.replace(/\//g, '__')) : null;
  if (fresh) {
    // Small data that changes between app updates (fact cards): try the network first, keep the saved copy for offline.
    try {
      const res = await fetch(`${DATA_BASE}/${path}`, { cache: 'no-store' });
      if (res.ok) {
        const text = await res.text();
        const data = JSON.parse(text) as T;
        if (file && dir) {
          try {
            if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
            await file.write(text);
          } catch {
            // caching is best-effort
          }
        }
        return data;
      }
    } catch {
      // offline: fall back to the saved copy below
    }
  }
  if (file?.exists) {
    try {
      return JSON.parse(await file.text()) as T;
    } catch {
      file.delete(); // corrupt cache: fetch again
    }
  }
  const res = await fetch(`${DATA_BASE}/${path}`);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  const text = await res.text();
  const data = JSON.parse(text) as T;
  if (file && dir) {
    try {
      if (!dir.exists) dir.create({ intermediates: true, idempotent: true });
      await file.write(text);
    } catch {
      // caching is best-effort
    }
  }
  return data;
}

function load<T>(path: string, dir?: Directory | null, fresh = false): Promise<T> {
  let p = memory.get(path) as Promise<T> | undefined;
  if (!p) {
    p = fromDiskOrNetwork<T>(path, dir === undefined ? cacheDir : dir, fresh);
    p.catch(() => memory.delete(path));
    memory.set(path, p);
  }
  return p;
}

export const loadOriginal = (osisLower: string) => load<OriginalBook>(`original/${osisLower}.json`);
export const loadLexicon = (bucket: string) => load<LexBucket>(`original/lex/${bucket}.json`);
export const loadEntities = () => load<Entity[]>('insights/entities.json', undefined, true);
export const loadInsightIndex = (osisLower: string) => load<InsightIndex>(`insights/${osisLower}.json`);
export const loadCards = () => load<CardData>('insights/cards.json', undefined, true);
/** A Bible version not bundled with the app (e.g. Tamil): downloaded once, then read offline. */
export const loadVersionPack = (id: string) => load<CompactPack>(`${id}/all.json`, packDir);
/** Whether a downloadable version is already on the device (no network needed to open it). */
export const isVersionDownloaded = (id: string) => (packDir ? new File(packDir, `${id}__all.json`).exists : false);

/** Link to a passage on the website, e.g. …/kjv/john/3/#v16 (opens the verse for whoever receives a share). */
export const passageUrl = (versionId: string, osis: string, chapter: number, verse: number) =>
  `${SITE}/${versionId}/${osis.toLowerCase()}/${chapter}/#v${verse}`;
