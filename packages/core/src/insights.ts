import type { VerseKey } from './verseKey';

/**
 * Insights (Phase 2): people, places and groups named in a verse, from STEPBible TIPNR (CC BY 4.0).
 * entities.json is one list; per-book files map a verse key to entity indexes.
 */
export type FamilyRole = 'father' | 'mother' | 'siblings' | 'spouses' | 'children';
export interface Entity {
  k: 'person' | 'place' | 'group';
  n: string; // English name (ESV/KJV form)
  d: string; // short label, e.g. "Man living at the time of the Patriarchs"
  b: string; // brief description
  s: string; // short description
  fam?: Partial<Record<FamilyRole, number[]>>;
  tribe?: string;
  geo?: [number, number];
  area?: string;
  first?: VerseKey;
  count?: number;
}
export type InsightIndex = Record<string, number[]>;

export const INSIGHTS_ATTRIBUTION = 'People and places: STEP Bible (STEPBible.org), CC BY 4.0. Descriptions written with AI and checked by STEPBible.';
export const FAMILY_ROLES: FamilyRole[] = ['father', 'mother', 'spouses', 'children', 'siblings'];

/** Entities in a verse: people first, then places, then groups; duplicates removed. */
export function entitiesFor(index: InsightIndex | null | undefined, key: VerseKey, all: Entity[] | null | undefined): { id: number; e: Entity }[] {
  if (!index || !all) return [];
  const ids = [...new Set(index[String(key)] ?? [])];
  const order = { person: 0, place: 1, group: 2 } as const;
  return ids
    .map((id) => ({ id, e: all[id]! }))
    .filter((x) => x.e)
    .sort((a, b) => order[a.e.k] - order[b.e.k]);
}

/** OpenStreetMap link for a place's coordinates (opens in the browser or a maps app). */
export const mapUrl = ([lat, lon]: [number, number]) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=11/${lat}/${lon}`;
