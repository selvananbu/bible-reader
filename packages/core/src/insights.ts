import type { VerseKey } from './verseKey';

/**
 * Insights (Phase 2): people, places and groups named in a verse, from STEPBible TIPNR (CC BY 4.0).
 * entities.json is one list; per-book files map a verse key to entity indexes.
 */
export type FamilyRole = 'father' | 'mother' | 'siblings' | 'spouses' | 'children';
export interface Entity {
  k: 'person' | 'place' | 'group';
  n: string; // English name (ESV/KJV form)
  t?: string; // Tamil Bible spelling, when matched with confidence (build_tamil_names.py)
  tb?: string; // Tamil one-line description (hand-translated, most-mentioned entries only)
  ts?: string; // Tamil paragraph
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

/** Hand-written "Did you know?" cards (archaeology, customs, geography, history), each with sources. */
export type CardCategory = 'archaeology' | 'customs' | 'geography' | 'history' | 'language';
export interface FactCard {
  id: string;
  category: CardCategory;
  title: string;
  body: string;
  refs: string[];
  sources: { title: string; url: string }[];
  /** 'draft' cards show a "not yet reviewed" badge until a person has checked them. */
  status: 'draft' | 'reviewed';
  reviewedBy?: string;
  ta?: { title: string; body: string };
}
export interface CardData {
  cards: FactCard[];
  index: Record<string, number[]>;
}

/** Cards for a verse; Tamil readers get the Tamil text when a card has one. */
export function cardsFor(data: CardData | null | undefined, key: VerseKey, lang: 'en' | 'ta' = 'en'): (FactCard & { shownTitle: string; shownBody: string })[] {
  if (!data) return [];
  return [...new Set(data.index[String(key)] ?? [])]
    .map((i) => data.cards[i]!)
    .filter(Boolean)
    .map((c) => ({ ...c, shownTitle: lang === 'ta' && c.ta ? c.ta.title : c.title, shownBody: lang === 'ta' && c.ta ? c.ta.body : c.body }));
}

/** The name to show: the Tamil Bible's spelling in Tamil when we have it, otherwise the English name. */
export function entityName(e: Pick<Entity, 'n' | 't'> | undefined, lang: 'en' | 'ta' = 'en'): string {
  if (!e) return '';
  return lang === 'ta' && e.t ? e.t : e.n;
}

const TA_PLACES: Record<string, string> = {
  Judah: 'யூதா', Levi: 'லேவி', Benjamin: 'பென்யமீன்', Asher: 'ஆசேர்', Simeon: 'சிமியோன்', Manasseh: 'மனாசே', Gad: 'காத்',
  Reuben: 'ரூபன்', Ephraim: 'எப்பிராயீம்', Issachar: 'இசக்கார்', Naphtali: 'நப்தலி', Zebulun: 'செபுலோன்', Dan: 'தாண்',
  Edom: 'ஏதோம்', Israel: 'இஸ்ரவேல்', Canaan: 'கானான்', Egypt: 'எகிப்து', Sinai: 'சீனாய்', Arabia: 'அரேபியா',
  Ammon: 'அம்மோன்', Syria: 'சீரியா', Moab: 'மோவாப்', Mesopotamia: 'மெசொப்பொத்தாமியா', Persia: 'பெர்சியா',
  Persian: 'பெர்சியா', Assyria: 'அசீரியா', Italy: 'இத்தாலியா', Midian: 'மீதியான்', Philistia: 'பெலிஸ்தியா', Cush: 'எத்தியோப்பியா',
  Judea: 'யூதேயா', Asia: 'ஆசியா', Cyprus: 'சீப்புரு', Greece: 'கிரேக்கு', 'Early Patriarch': 'ஆதி முற்பிதாக்கள்',
};

/**
 * A tribe or region label from STEPBible, cleaned up ('>' means none) and, in Tamil, translated:
 * "Tribe of Judah" -> "யூதா கோத்திரம்", "Edom" -> "ஏதோம்", "Tribe of Judah(?)" -> "யூதா கோத்திரம் (?)".
 */
export function regionLabel(raw: string | undefined, lang: 'en' | 'ta' = 'en'): string {
  let s = (raw ?? '').replace(/^>/, '').trim();
  if (!s) return '';
  if (lang !== 'ta') return s;
  const unsure = /\?/.test(s);
  s = s.replace(/\s*\(?\?\)?.*$/, '').trim();
  const then = s.match(/^Tribe of (\w+) then (\w+)$/);
  if (then && TA_PLACES[then[1]!] && TA_PLACES[then[2]!]) return `${TA_PLACES[then[1]!]}, பின்பு ${TA_PLACES[then[2]!]} கோத்திரம்`;
  const tribe = s.match(/^Tribe of (\w+)$/);
  const out = tribe ? (TA_PLACES[tribe[1]!] ? `${TA_PLACES[tribe[1]!]} கோத்திரம்` : null) : TA_PLACES[s] ?? null;
  if (!out) return (raw ?? '').replace(/^>/, '').trim();
  return unsure ? `${out} (?)` : out;
}

/** One-line and paragraph descriptions in the reader's language, with whether they had to fall back to English. */
export function entityText(e: Pick<Entity, 'b' | 'd' | 's' | 'tb' | 'ts'>, lang: 'en' | 'ta' = 'en'): { brief: string; summary: string; english: boolean } {
  if (lang === 'ta' && e.tb) return { brief: e.tb, summary: e.ts ?? '', english: false };
  return { brief: e.b || e.d, summary: e.s, english: lang === 'ta' };
}
