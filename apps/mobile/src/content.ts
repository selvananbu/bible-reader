import { compactStore, type CompactPack, type Manifest, type XrefData } from '@bible/core';

const manifest = require('../assets/content/manifest.json') as Manifest;

// Bundled packs: the app reads fully offline from first launch.
// Week 3+: swap for the SQLite store (same ContentStore interface) and download packs from the CDN.
const packs: Record<string, () => CompactPack> = {
  kjv: () => require('../assets/content/kjv.json'),
  bsb: () => require('../assets/content/bsb.json'),
};

export const store = compactStore(manifest, packs);
export const upcoming = manifest.upcoming ?? [];
export const DEFAULT_VERSION = 'kjv';

// Cross-references (OpenBible.info, CC BY): one bundled file, parsed on first use.
let xrefs: XrefData | null = null;
export const getXrefs = (): XrefData => (xrefs ??= require('../assets/content/xrefs-all.json') as XrefData);
